/**
 * Tracks player score, combo, crucible heat, integrity,
 * and smooth 2D character movement & animation state.
 */
export class PlayerState {
  constructor() {
    this.bounds = { minX: 68, maxX: 892 };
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

    // Character physics & animation
    this.x = 480;
    this.y = 432;
    this.vx = 0;
    this.speed = 320;
    this.facing = 1; // 1 = right, -1 = left
    this.walkCycle = 0;
    this.strikeAnim = 0; // 0..1
  }

  updateMovement(deltaSec, moveDir) {
    const targetVx = moveDir * this.speed;
    const accel = 14;
    this.vx += (targetVx - this.vx) * Math.min(1, accel * deltaSec);

    if (Math.abs(this.vx) < 2 && moveDir === 0) {
      this.vx = 0;
    }

    this.x += this.vx * deltaSec;

    // Collision boundaries
    if (this.x < this.bounds.minX) {
      this.x = this.bounds.minX;
      this.vx = 0;
    } else if (this.x > this.bounds.maxX) {
      this.x = this.bounds.maxX;
      this.vx = 0;
    }

    if (moveDir !== 0) {
      this.facing = moveDir > 0 ? 1 : -1;
      this.walkCycle += deltaSec * 12;
    } else {
      this.walkCycle = 0;
    }

    if (this.strikeAnim > 0) {
      this.strikeAnim = Math.max(0, this.strikeAnim - deltaSec * 5);
    }
  }

  triggerStrikeAnim() {
    this.strikeAnim = 1;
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
