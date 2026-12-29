import { GameEngine } from './game/engine.js';
import { LevelManager } from './levels/levelManager.js';
import { Renderer } from './graphics/renderer.js';
import { AudioManager } from './audio/audioManager.js';

const canvas = document.getElementById('game-canvas');
const hudLevel = document.getElementById('hud-level');
const hudBpm = document.getElementById('hud-bpm');
const hudScore = document.getElementById('hud-score');
const hudCombo = document.getElementById('hud-combo');

const overlayMenu = document.getElementById('overlay-menu');
const overlayPause = document.getElementById('overlay-pause');
const overlayResult = document.getElementById('overlay-result');

const levelButtonsContainer = document.getElementById('level-buttons');
const btnStart = document.getElementById('btn-start');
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

function showOverlay(target) {
  [overlayMenu, overlayPause, overlayResult].forEach((el) => el.classList.remove('active'));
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
  onLevelEnd: ({ won, level, score, maxCombo, perfects, goods, misses }) => {
    btnPause.disabled = true;
    resultTitle.textContent = won ? `Level ${level.id} Complete!` : 'Crucible Shattered';
    resultSummary.textContent = `Score: ${score} (Target: ${level.targetScore}) • Max Combo: ${maxCombo}x • Perfect: ${perfects} | Good: ${goods} | Miss: ${misses}`;
    btnNextLevel.style.display = won && levelManager.hasNextLevel() ? 'inline-block' : 'none';
    showOverlay(overlayResult);
  },
});

function buildLevelButtons() {
  levelButtonsContainer.innerHTML = '';
  levelManager.getAllLevels().forEach((lvl) => {
    const btn = document.createElement('button');
    btn.className = `level-btn ${lvl.id === selectedLevel ? 'selected' : ''}`;
    btn.textContent = `L${lvl.id}`;
    btn.title = `${lvl.name} (${lvl.bpm} BPM)`;
    btn.addEventListener('click', () => {
      selectedLevel = lvl.id;
      btnStart.textContent = `Start Level ${lvl.id}`;
      document.querySelectorAll('.level-btn').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
    });
    levelButtonsContainer.appendChild(btn);
  });
}

function startSelectedLevel(levelNum = selectedLevel) {
  selectedLevel = levelNum;
  audioManager.ensureContext();
  showOverlay(null);
  btnPause.disabled = false;
  engine.startLevel(levelNum);
}

btnStart.addEventListener('click', () => startSelectedLevel(selectedLevel));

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
  btnMute.textContent = muted ? '🔇 Muted' : '🔊 Sound On';
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'KeyJ') {
    if (engine.state === 'PLAYING') {
      e.preventDefault();
      engine.handleStrike();
    }
  } else if (e.code === 'Escape') {
    if (engine.state === 'PLAYING') {
      engine.pause();
      showOverlay(overlayPause);
    } else if (engine.state === 'PAUSED') {
      showOverlay(null);
      engine.resume();
    }
  }
});

canvas.addEventListener('mousedown', () => {
  if (engine.state === 'PLAYING') {
    engine.handleStrike();
  }
});

buildLevelButtons();
renderer.renderIdle();
