import { LEVELS } from './levelData.js';

const SAVE_KEY = 'crucible_metronome_save';

/**
 * Manages level loading, progression, and localStorage persistence.
 */
export class LevelManager {
  constructor() {
    this.levels = LEVELS;
    this.currentLevel = this.levels[0];
    this.unlockedLevel = 1;
    this.bestScores = {};
    this.achievements = [];
    this.loadProgress();
  }

  loadProgress() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        this.unlockedLevel = Math.max(1, Math.min(this.levels.length, data.unlockedLevel || 1));
        this.bestScores = data.bestScores || {};
        this.achievements = data.achievements || [];
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  saveProgress() {
    try {
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({
          unlockedLevel: this.unlockedLevel,
          bestScores: this.bestScores,
          achievements: this.achievements,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }

  recordVictory(levelId, score, newAchievements = []) {
    if (levelId >= this.unlockedLevel && levelId < this.levels.length) {
      this.unlockedLevel = levelId + 1;
    }
    this.bestScores[levelId] = Math.max(this.bestScores[levelId] || 0, score);
    for (const ach of newAchievements) {
      if (!this.achievements.includes(ach)) {
        this.achievements.push(ach);
      }
    }
    this.saveProgress();
  }

  isLevelUnlocked(levelId) {
    return levelId <= this.unlockedLevel;
  }

  getAllLevels() {
    return this.levels;
  }

  getTotalLevels() {
    return this.levels.length;
  }

  loadLevel(levelNumber) {
    const found = this.levels.find((lvl) => lvl.id === levelNumber);
    this.currentLevel = found || this.levels[0];
    return this.currentLevel;
  }

  hasNextLevel() {
    return this.currentLevel.id < this.levels.length;
  }

  getNextLevelNumber() {
    return this.hasNextLevel() ? this.currentLevel.id + 1 : 1;
  }
}
