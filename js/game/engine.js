import { Metronome } from './metronome.js';
import { PlayerState } from './player.js';
import { HazardManager } from './hazards.js';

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
    this.hazards = new HazardManager();

    this.state = GAME_STATES.MENU;
    this.lastTimestamp = 0;
    this.rafId = null;
    this.beatPulse = 0;
    this.feedbackText = '';
    this.feedbackSubtext = '';
    this.feedbackColor = '#ffffff';
    this.feedbackTimer = 0;
    this.beatsRemaining = 0;
    this.syncHoldSeconds = 0;
    this.elapsedSeconds = 0;
    this.inputHandler = null;
    this.isDraggingWeight = false;
  }

  setInputHandler(inputHandler) {
    this.inputHandler = inputHandler;
  }

  getPendulumWeightCoords() {
    const cx = 480;
    const cy = 275;
    const armLen = 136 * this.metronome.weightPosition;
    const swingAngle = Math.sin(this.metronome.phase * Math.PI * 2) * 0.55;
    return {
      cx,
      cy,
      wx: cx + Math.sin(swingAngle) * armLen,
      wy: cy - Math.cos(swingAngle) * armLen,
    };
  }

  tryStartWeightDrag(x, y) {
    if (this.state !== GAME_STATES.PLAYING) return false;
    const { wx, wy } = this.getPendulumWeightCoords();
    const dist = Math.hypot(x - wx, y - wy);
    if (dist <= 26) {
      this.isDraggingWeight = true;
      return true;
    }
    return false;
  }

  updateWeightDrag(x, y) {
    if (!this.isDraggingWeight) return;
    const { cx, cy } = this.getPendulumWeightCoords();
    const dist = Math.hypot(x - cx, y - cy);
    this.metronome.setWeightPosition(dist / 136);
  }

  endWeightDrag() {
    this.isDraggingWeight = false;
  }

  startLevel(levelNumber) {
    const level = this.levelManager.loadLevel(levelNumber);
    this.player.reset();
    if (level.limitedEnergy) {
      this.player.energy = 70;
    }
    this.hazards.reset(level.id);
    this.metronome.configure(level.bpm, level.perfectWindowMs, level.goodWindowMs);
    this.beatsRemaining = level.totalBeats;
    this.syncHoldSeconds = 0;
    this.elapsedSeconds = 0;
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
    if (this.state !== GAME_STATES.PLAYING) return;

    this.player.triggerStrikeAnim();
    const { judgment, offsetMs } = this.metronome.judgeStrike();
    this.player.applyJudgment(judgment);

    const roundedOffset = Math.round(offsetMs);
    const timingHint = Math.abs(roundedOffset) <= 15 ? 'ON BEAT' : roundedOffset < 0 ? `${Math.abs(roundedOffset)}ms EARLY` : `${roundedOffset}ms LATE`;

    if (judgment === 'PERFECT') {
      this.hazards.clearOneOnPerfect();
      this.feedbackText = 'PERFECT!';
      this.feedbackSubtext = timingHint;
      this.feedbackColor = '#f5b942';
      this.audioManager.playHit('perfect');
      this.renderer.spawnSparks(14, '#f5b942');
    } else if (judgment === 'GOOD') {
      this.feedbackText = 'GOOD';
      this.feedbackSubtext = timingHint;
      this.feedbackColor = '#4ade80';
      this.audioManager.playHit('good');
      this.renderer.spawnSparks(7, '#4ade80');
    } else {
      this.feedbackText = 'MISS';
      this.feedbackSubtext = timingHint;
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
    } else {
      this.audioManager.playGameOver();
    }
    const totalHits = this.player.perfects + this.player.goods + this.player.misses;
    const accuracyPct = totalHits > 0 ? Math.round(((this.player.perfects + this.player.goods * 0.6) / totalHits) * 100) : 100;

    const achievements = [];
    if (won && this.levelManager.currentLevel.id === 1) achievements.push('⚒ First Spark');
    if (won && this.levelManager.currentLevel.id === 2 && this.player.gravitySwitches >= 3) {
      this.player.score += 300;
      achievements.push('🌀 Gravity Adept (+300)');
    }
    if (won && this.levelManager.currentLevel.id === 3 && this.player.pressure < 50 && this.player.maxCombo >= 6) {
      this.player.score += 500;
      achievements.push('⚡ Master of Pressure (+500)');
    }
    if (won && this.levelManager.currentLevel.id === 4 && this.player.integrity >= 50 && accuracyPct >= 80) {
      this.player.score += 600;
      achievements.push('🔥 Foundry Survivor (+600)');
    }
    if (won && this.levelManager.currentLevel.id === 5) {
      this.player.score += 1000;
      achievements.push('👑 Crucible Grandmaster (+1000)');
      if (this.elapsedSeconds <= 28) {
        this.player.score += 750;
        achievements.push('⏱ Speed Forge Legend (+750)');
      }
      this.renderer.spawnSparks(45, '#ffd166');
    }
    if (accuracyPct >= 85) achievements.push('🎯 Rhythm Master');
    if (this.player.maxCombo >= 5) achievements.push('🔥 Combo Smith');

    this.onLevelEnd({
      won,
      level: this.levelManager.currentLevel,
      score: this.player.score,
      elapsedSeconds: this.elapsedSeconds,
      accuracyPct,
      achievements,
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
      } else if (this.state === GAME_STATES.VICTORY && this.levelManager.currentLevel.id === 5) {
        this.renderer.updateParticles(deltaMs / 1000);
        if (Math.random() < 0.35) this.renderer.spawnSparks(3, '#ffd166');
        this.render();
      } else {
        this.render();
      }
      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  update(deltaMs) {
    const deltaSec = deltaMs / 1000;
    this.elapsedSeconds += deltaSec;

    if (this.inputHandler) {
      const collision = this.hazards.checkPlayerCollision(this.player.x);
      this.player.speed = 320 * collision.speedMultiplier;
      this.player.updateMovement(deltaSec, this.inputHandler.getMoveDirection(), this.hazards.hazards);
      const slideDir = this.inputHandler.getWeightSlideDirection();
      if (slideDir !== 0) {
        this.metronome.slideWeight(slideDir * deltaSec * 0.9);
      }
    }

    this.hazards.update(deltaSec);

    const newBeat = this.metronome.update(deltaMs);

    if (newBeat) {
      this.beatPulse = 1;
      const isAccent = this.metronome.beatIndex % 4 === 0;
      this.audioManager.playMetronomeClick(isAccent);
      this.beatsRemaining = Math.max(0, this.beatsRemaining - 1);

      // Dual target tempos for Level 2
      const level = this.levelManager.currentLevel;
      if (level.targetTempos && level.targetTempos.length > 1) {
        const half = Math.floor(level.totalBeats / 2);
        const targetIdx = this.beatsRemaining <= half ? 1 : 0;
        const nextTarget = level.targetTempos[targetIdx];
        if (this.metronome.baseBpm !== nextTarget) {
          this.metronome.baseBpm = nextTarget;
          this.metronome.setWeightPosition(this.metronome.weightPosition);
          this.feedbackText = `TEMPO SHIFT: ${nextTarget} BPM!`;
          this.feedbackSubtext = 'ADJUST WEIGHT TO SYNC';
          this.feedbackColor = '#ff9e2c';
          this.feedbackTimer = 1.2;
        }
      }

      if (this.beatsRemaining === 0) {
        const won = this.player.score >= level.targetScore;
        this.finishLevel(won);
        return;
      }
    }

    this.beatPulse = Math.max(0, this.beatPulse - deltaSec * 3.5);
    this.feedbackTimer = Math.max(0, this.feedbackTimer - deltaSec);
    const level = this.levelManager.currentLevel;
    const isSynced = Math.abs(this.metronome.bpm - level.bpm) <= 4;
    if (isSynced) {
      this.syncHoldSeconds += deltaSec;
    } else {
      this.syncHoldSeconds = Math.max(0, this.syncHoldSeconds - deltaSec * 0.5);
    }

    if (level.requiredSyncSeconds && this.syncHoldSeconds >= level.requiredSyncSeconds) {
      this.finishLevel(true);
      return;
    }

    this.player.updateResources(deltaSec, isSynced, level.hasPressure);

    // Collapsing bridge collision detection in Level 4+
    if (level.unstableBridges && !this.player.gravityRotated) {
      const collapsed = Math.sin(this.metronome.beatIndex * 0.9) > 0.35;
      if (collapsed && this.player.x >= 360 && this.player.x <= 600) {
        this.player.integrity = Math.max(0, this.player.integrity - deltaSec * 10);
      }
    }
    this.renderer.updateParticles(deltaSec);
    this.onHudUpdate(this.getHudSnapshot());

    if (this.player.integrity <= 0) {
      this.finishLevel(false);
    }
  }

  render() {
    const level = this.levelManager.currentLevel;
    const isSynced = Math.abs(this.metronome.bpm - level.bpm) <= 4;
    const cycleAngle = (this.metronome.beatIndex + this.metronome.phase) * Math.PI;
    const platformOffset = Math.sin(cycleAngle) * 28 * this.hazards.getPlatformDampening();

    this.renderer.render({
      level,
      phase: this.metronome.phase,
      beatIndex: this.metronome.beatIndex,
      bpm: this.metronome.bpm,
      targetBpm: level.bpm,
      isSynced,
      syncHoldSeconds: this.syncHoldSeconds,
      elapsedSeconds: this.elapsedSeconds,
      platformOffset,
      hazards: this.hazards.hazards,
      weightPosition: this.metronome.weightPosition,
      weightFeedback: this.metronome.weightFeedbackTimer,
      isDraggingWeight: this.isDraggingWeight,
      beatPulse: this.beatPulse,
      beatsRemaining: this.beatsRemaining,
      player: this.player,
      feedbackText: this.feedbackTimer > 0 ? this.feedbackText : '',
      feedbackSubtext: this.feedbackTimer > 0 ? this.feedbackSubtext : '',
      feedbackColor: this.feedbackColor,
    });
  }

  getHudSnapshot() {
    const level = this.levelManager.currentLevel;
    return {
      levelNumber: level ? level.id : 1,
      totalLevels: this.levelManager.getTotalLevels(),
      bpm: this.metronome.bpm,
      score: this.player.score,
      combo: this.player.combo,
    };
  }
}
