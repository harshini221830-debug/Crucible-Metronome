import { Metronome } from './metronome.js';
import { PlayerState } from './player.js';

export const GAME_STATES = {
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  VICTORY: 'VICTORY',
  GAME_OVER: 'GAME_OVER',
};

/**
 * Core game engine coordinating requestAnimationFrame loop, state machine,
 * separated update/render steps, and reusable level execution.
 */
export class GameEngine {
  constructor({ levelManager, renderer, audioManager, onHudUpdate, onLevelEnd }) {
    this.levelManager = levelManager;
    this.renderer = renderer;
    this.audioManager = audioManager;
    this.onHudUpdate = onHudUpdate;
    this.onLevelEnd = onLevelEnd;

    this.metronome = new Metronome();
    this.player = new PlayerState();

    this.state = GAME_STATES.MENU;
    this.lastTimestamp = 0;
    this.rafId = null;
    this.beatPulse = 0;
    this.feedbackText = '';
    this.feedbackColor = '#ffffff';
    this.feedbackTimer = 0;
    this.beatsRemaining = 0;
  }

  startLevel(levelNumber) {
    const level = this.levelManager.loadLevel(levelNumber);
    this.player.reset();
    this.metronome.configure(level.bpm, level.perfectWindowMs, level.goodWindowMs);
    this.beatsRemaining = level.totalBeats;
    this.beatPulse = 0;
    this.feedbackText = level.name.toUpperCase();
    this.feedbackColor = '#f5b942';
    this.feedbackTimer = 1.2;

    this.state = 'PLAYING';
    this.onHudUpdate(this.getHudSnapshot());
    this.startLoop();
  }

  pause() {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
    }
  }

  resume() {
    if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      this.lastTimestamp = performance.now();
    }
  }

  stopToMenu() {
    this.state = 'MENU';
    this.startLoop();
  }

  handleStrike() {
    if (this.state !== 'PLAYING') return;

    const { judgment } = this.metronome.judgeStrike();
    this.player.applyJudgment(judgment);

    if (judgment === 'PERFECT') {
      this.feedbackText = 'PERFECT!';
      this.feedbackColor = '#f5b942';
      this.audioManager.playHit('perfect');
      this.renderer.spawnSparks(14, '#f5b942');
    } else if (judgment === 'GOOD') {
      this.feedbackText = 'GOOD';
      this.feedbackColor = '#4ade80';
      this.audioManager.playHit('good');
      this.renderer.spawnSparks(7, '#4ade80');
    } else {
      this.feedbackText = 'MISS';
      this.feedbackColor = '#f87171';
      this.audioManager.playHit('miss');
    }

    this.feedbackTimer = 0.65;
    this.onHudUpdate(this.getHudSnapshot());

    if (this.player.integrity <= 0) {
      this.finishLevel(false);
    }
  }

  finishLevel(won) {
    this.state = won ? GAME_STATES.VICTORY : GAME_STATES.GAME_OVER;
    if (won) {
      this.audioManager.playLevelComplete();
    }
    this.onLevelEnd({
      won,
      level: this.levelManager.currentLevel,
      score: this.player.score,
      maxCombo: this.player.maxCombo,
      perfects: this.player.perfects,
      goods: this.player.goods,
      misses: this.player.misses,
    });
  }

  startLoop() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.lastTimestamp = performance.now();

    const tick = (now) => {
      const deltaMs = Math.min(50, now - this.lastTimestamp);
      this.lastTimestamp = now;

      if (this.state === 'PLAYING') {
        this.update(deltaMs);
        this.render();
      } else if (this.state === 'MENU') {
        this.renderer.renderMenuBackground(deltaMs / 1000);
      } else {
        this.render();
      }
      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  update(deltaMs) {
    const deltaSec = deltaMs / 1000;
    const newBeat = this.metronome.update(deltaMs);

    if (newBeat) {
      this.beatPulse = 1;
      const isAccent = this.metronome.beatIndex % 4 === 0;
      this.audioManager.playMetronomeClick(isAccent);
      this.beatsRemaining = Math.max(0, this.beatsRemaining - 1);

      if (this.beatsRemaining === 0) {
        const level = this.levelManager.currentLevel;
        const won = this.player.score >= level.targetScore;
        this.finishLevel(won);
        return;
      }
    }

    this.beatPulse = Math.max(0, this.beatPulse - deltaSec * 3.5);
    this.feedbackTimer = Math.max(0, this.feedbackTimer - deltaSec);
    this.player.coolDown(deltaSec);
    this.renderer.updateParticles(deltaSec);
    this.onHudUpdate(this.getHudSnapshot());
  }

  render() {
    this.renderer.render({
      level: this.levelManager.currentLevel,
      phase: this.metronome.phase,
      beatPulse: this.beatPulse,
      beatsRemaining: this.beatsRemaining,
      player: this.player,
      feedbackText: this.feedbackTimer > 0 ? this.feedbackText : '',
      feedbackColor: this.feedbackColor,
    });
  }

  getHudSnapshot() {
    const level = this.levelManager.currentLevel;
    return {
      levelNumber: level ? level.id : 1,
      totalLevels: this.levelManager.getTotalLevels(),
      bpm: level ? level.bpm : 80,
      score: this.player.score,
      combo: this.player.combo,
    };
  }
}
