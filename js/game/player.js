/**
 * Tracks player score, combo, crucible heat, and integrity.
 */
export class PlayerState {
  constructor() {
    this.reset();
  }

  reset() {
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.heat = 0; // 0..100
    this.integrity = 100; // 0..100
    this.perfects = 0;
    this.goods = 0;
    this.misses = 0;
  }

  applyJudgment(judgment) {
    if (judgment === 'PERFECT') {
      this.combo += 1;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.score += 100 + this.combo * 10;
      this.heat = Math.min(100, this.heat + 12);
      this.integrity = Math.min(100, this.integrity + 2);
      this.perfects += 1;
    } else if (judgment === 'GOOD') {
      this.combo += 1;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.score += 50 + this.combo * 5;
      this.heat = Math.min(100, this.heat + 6);
      this.goods += 1;
    } else {
      this.combo = 0;
      this.heat = Math.max(0, this.heat - 10);
      this.integrity = Math.max(0, this.integrity - 15);
      this.misses += 1;
    }
  }

  coolDown(deltaSec) {
    this.heat = Math.max(0, this.heat - deltaSec * 4);
  }
}
