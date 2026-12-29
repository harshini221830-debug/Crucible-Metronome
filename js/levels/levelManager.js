import { LEVELS } from './levelData.js';

/**
 * Manages level loading and progression across the 5 levels.
 */
export class LevelManager {
  constructor() {
    this.levels = LEVELS;
    this.currentLevel = this.levels[0];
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
