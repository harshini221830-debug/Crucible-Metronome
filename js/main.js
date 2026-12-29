import { GameEngine, GAME_STATES } from './game/engine.js';
import { InputHandler } from './game/inputHandler.js';
import { LevelManager } from './levels/levelManager.js';
import { Renderer } from './graphics/renderer.js';
import { AudioManager } from './audio/audioManager.js';

const canvas = document.getElementById('game-canvas');
const hudLevel = document.getElementById('hud-level');
const hudBpm = document.getElementById('hud-bpm');
const hudScore = document.getElementById('hud-score');
const hudCombo = document.getElementById('hud-combo');

const overlayMenu = document.getElementById('overlay-menu');
const overlayLevels = document.getElementById('overlay-levels');
const overlayInstructions = document.getElementById('overlay-instructions');
const overlaySettings = document.getElementById('overlay-settings');
const overlayCredits = document.getElementById('overlay-credits');
const overlayPause = document.getElementById('overlay-pause');
const overlayResult = document.getElementById('overlay-result');

const levelButtonsContainer = document.getElementById('level-buttons');
const btnStart = document.getElementById('btn-start');
const btnOpenLevels = document.getElementById('btn-open-levels');
const btnOpenInstructions = document.getElementById('btn-open-instructions');
const btnOpenSettings = document.getElementById('btn-open-settings');
const btnOpenCredits = document.getElementById('btn-open-credits');

const btnLevelsBack = document.getElementById('btn-levels-back');
const btnInstructionsBack = document.getElementById('btn-instructions-back');
const btnSettingsBack = document.getElementById('btn-settings-back');
const btnCreditsBack = document.getElementById('btn-credits-back');

const settingAudio = document.getElementById('setting-audio');
const settingVolume = document.getElementById('setting-volume');
const settingSparks = document.getElementById('setting-sparks');

const btnPause = document.getElementById('btn-pause');
const btnMute = document.getElementById('btn-mute');
const btnResume = document.getElementById('btn-resume');
const btnRestart = document.getElementById('btn-restart');
const btnMenu = document.getElementById('btn-menu');
const btnNextLevel = document.getElementById('btn-next-level');
const btnRetry = document.getElementById('btn-retry');
const btnResultMenu = document.getElementById('btn-result-menu');
const resultTitle = document.getElementById('result-title');
const resultSummary = document.getElementById('result-summary');

const levelManager = new LevelManager();
const renderer = new Renderer(canvas);
const audioManager = new AudioManager();

let selectedLevel = 1;

const allOverlays = [
  overlayMenu,
  overlayLevels,
  overlayInstructions,
  overlaySettings,
  overlayCredits,
  overlayPause,
  overlayResult,
];

function showOverlay(target) {
  allOverlays.forEach((el) => el.classList.remove('active'));
  if (target) target.classList.add('active');
}

const engine = new GameEngine({
  levelManager,
  renderer,
  audioManager,
  onHudUpdate: ({ levelNumber, totalLevels, bpm, score, combo }) => {
    hudLevel.textContent = `${levelNumber} / ${totalLevels}`;
    hudBpm.textContent = bpm;
    hudScore.textContent = score;
    hudCombo.textContent = `${combo}x`;
  },
  onLevelEnd: ({ won, level, score, elapsedSeconds, accuracyPct, achievements, maxCombo, perfects, goods, misses }) => {
    btnPause.disabled = true;
    if (won) {
      levelManager.recordVictory(level.id, score, achievements);
      buildLevelButtons();
    }
    if (won && level.id === 5) {
      resultTitle.textContent = '👑 GRAND VICTORY: CRUCIBLE MASTERED!';
    } else {
      resultTitle.textContent = won ? `Level ${level.id} Complete!` : 'Crucible Shattered';
    }
    const badgeText = achievements && achievements.length > 0 ? ` • Achievements: ${achievements.join(', ')}` : '';
    resultSummary.textContent = `Score: ${score} • Time: ${elapsedSeconds.toFixed(1)}s • Accuracy: ${accuracyPct}% • Max Combo: ${maxCombo}x (P:${perfects} G:${goods} M:${misses})${badgeText}`;
    btnNextLevel.style.display = won && levelManager.hasNextLevel() ? 'inline-block' : 'none';
    showOverlay(overlayResult);
  },
});

function buildLevelButtons() {
  levelButtonsContainer.innerHTML = '';
  levelManager.getAllLevels().forEach((lvl) => {
    const unlocked = levelManager.isLevelUnlocked(lvl.id);
    const best = levelManager.bestScores[lvl.id];
    const card = document.createElement('button');
    card.className = 'level-card';
    card.disabled = !unlocked;
    card.innerHTML = `
      <div>
        <strong>${unlocked ? '' : '🔒 '}Level ${lvl.id}: ${lvl.name}</strong><br />
        <span>${lvl.environment.name}${best ? ` • Best: ${best}` : ''}</span>
      </div>
      <span>${lvl.bpm} BPM</span>
    `;
    if (unlocked) {
      card.addEventListener('click', () => startSelectedLevel(lvl.id));
    }
    levelButtonsContainer.appendChild(card);
  });
}

function startSelectedLevel(levelNum = selectedLevel) {
  selectedLevel = levelNum;
  audioManager.ensureContext();
  showOverlay(null);
  btnPause.disabled = false;
  engine.startLevel(levelNum);
}

// Main Menu navigation
btnStart.addEventListener('click', () => startSelectedLevel(selectedLevel));
btnOpenLevels.addEventListener('click', () => showOverlay(overlayLevels));
btnOpenInstructions.addEventListener('click', () => showOverlay(overlayInstructions));
btnOpenSettings.addEventListener('click', () => showOverlay(overlaySettings));
btnOpenCredits.addEventListener('click', () => showOverlay(overlayCredits));

btnLevelsBack.addEventListener('click', () => showOverlay(overlayMenu));
btnInstructionsBack.addEventListener('click', () => showOverlay(overlayMenu));
btnSettingsBack.addEventListener('click', () => showOverlay(overlayMenu));
btnCreditsBack.addEventListener('click', () => showOverlay(overlayMenu));

// Settings controls
settingAudio.addEventListener('change', (e) => {
  audioManager.muted = !e.target.checked;
  btnMute.textContent = audioManager.muted ? '🔇 Muted' : '🔊 Sound On';
});

settingVolume.addEventListener('input', (e) => {
  const vol = Number(e.target.value) / 100;
  audioManager.setVolume(vol);
  settingAudio.checked = vol > 0;
  btnMute.textContent = audioManager.muted ? '🔇 Muted' : '🔊 Sound On';
});

settingSparks.addEventListener('change', (e) => {
  renderer.sparksEnabled = e.target.checked;
});

// Pause & Result controls
btnPause.addEventListener('click', () => {
  if (engine.state === 'PLAYING') {
    engine.pause();
    showOverlay(overlayPause);
  }
});

btnResume.addEventListener('click', () => {
  showOverlay(null);
  engine.resume();
});

btnRestart.addEventListener('click', () => startSelectedLevel(selectedLevel));

btnMenu.addEventListener('click', () => {
  btnPause.disabled = true;
  engine.stopToMenu();
  showOverlay(overlayMenu);
});

btnNextLevel.addEventListener('click', () => {
  const next = levelManager.getNextLevelNumber();
  startSelectedLevel(next);
});

btnRetry.addEventListener('click', () => startSelectedLevel(selectedLevel));

btnResultMenu.addEventListener('click', () => {
  engine.stopToMenu();
  showOverlay(overlayMenu);
});

btnMute.addEventListener('click', () => {
  const muted = audioManager.toggleMute();
  settingAudio.checked = !muted;
  btnMute.textContent = muted ? '🔇 Muted' : '🔊 Sound On';
});

const inputHandler = new InputHandler(canvas, {
  onStrike: () => {
    if (engine.state === GAME_STATES.PLAYING) {
      engine.handleStrike();
    }
  },
  onTogglePause: () => {
    if (engine.state === GAME_STATES.PLAYING) {
      engine.pause();
      showOverlay(overlayPause);
    } else if (engine.state === GAME_STATES.PAUSED) {
      showOverlay(null);
      engine.resume();
    }
  },
  onRotateGravity: () => {
    if (engine.state === GAME_STATES.PLAYING && levelManager.currentLevel.hasGravityRotate) {
      engine.player.toggleGravityRotation();
      audioManager.playGravityShift();
      renderer.spawnSparks(12, '#38bdf8');
    }
  },
  onWeightDragStart: (x, y) => engine.tryStartWeightDrag(x, y),
  onWeightDragMove: (x, y) => engine.updateWeightDrag(x, y),
  onWeightDragEnd: () => engine.endWeightDrag(),
});

engine.setInputHandler(inputHandler);

buildLevelButtons();
engine.stopToMenu();
