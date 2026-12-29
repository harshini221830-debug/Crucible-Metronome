/**
 * Tracks player score, combo, crucible heat, integrity,
 * and smooth 2D character movement & animation state.
 */
export class PlayerState {
  constructor() {
    this.bounds = { minX: 44, maxX: 916, minY: 220, maxY: 440 };
    this.halfWidth = 14;
    this.reset();
  }

  reset() {
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.heat = 45; // 0..100 (optimal 30..80)
    this.energy = 100; // 0..100
    this.cooling = 85; // 0..100
    this.pressure = 30; // 0..100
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
    this.gravityRotated = false;
    this.gravityAngle = 0; // smoothly animated 0 .. PI/2
    this.gravitySwitches = 0;
    this.totalStrikes = 0;
  }

  toggleGravityRotation() {
    this.gravityRotated = !this.gravityRotated;
    this.gravitySwitches += 1;
  }

  updateMovement(deltaSec, moveDir, solidHazards = []) {
    const prevX = this.x;
    const targetVx = moveDir * this.speed;
    const accel = 14;
    this.vx += (targetVx - this.vx) * Math.min(1, accel * deltaSec);

    if (Math.abs(this.vx) < 2 && moveDir === 0) {
      this.vx = 0;
    }

    this.x += this.vx * deltaSec;

    // Solid-surface directional collision against HARDENED slag crusts
    if (!this.gravityRotated) {
      for (const h of solidHazards) {
        if (h.stage !== 'HARDENED') continue;
        const leftEdge = h.x - this.halfWidth;
        const rightEdge = h.x + h.width + this.halfWidth;
        if (this.x > leftEdge && this.x < rightEdge) {
          if (prevX <= leftEdge) {
            this.x = leftEdge;
            this.vx = 0;
          } else if (prevX >= rightEdge) {
            this.x = rightEdge;
            this.vx = 0;
          }
        }
      }
    }

    // Rail & pillar collision boundaries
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

    // Smoothly animate gravity rotation & lane height
    const targetAngle = this.gravityRotated ? Math.PI / 2 : 0;
    const targetY = this.gravityRotated ? 260 : 432;
    const lerpRate = Math.min(1, deltaSec * 12);
    this.gravityAngle += (targetAngle - this.gravityAngle) * lerpRate;
    this.y += (targetY - this.y) * lerpRate;
  }

  triggerStrikeAnim() {
    this.strikeAnim = 1;
    this.totalStrikes += 1;
  }

  applyJudgment(judgment) {
    // Low energy penalizes strike effectiveness
    const hasEnergy = this.energy >= 4;
    this.energy = Math.max(0, this.energy - 4);

    if (judgment === 'PERFECT' && hasEnergy) {
      this.combo += 1;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      const heatBonus = this.heat >= 30 && this.heat <= 80 ? 1.25 : 1;
      this.score += Math.round((100 + this.combo * 10) * heatBonus);
      this.heat = Math.min(100, this.heat + 8);
      this.energy = Math.min(100, this.energy + 10);
      this.cooling = Math.min(100, this.cooling + 5);
      this.pressure = Math.max(0, this.pressure - 12);
      this.integrity = Math.min(100, this.integrity + 2);
      this.perfects += 1;
    } else if (judgment === 'GOOD' && hasEnergy) {
      this.combo += 1;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.score += 50 + this.combo * 5;
      this.heat = Math.min(100, this.heat + 5);
      this.energy = Math.min(100, this.energy + 5);
      this.cooling = Math.min(100, this.cooling + 2);
      this.goods += 1;
    } else {
      this.combo = 0;
      this.heat = Math.max(0, this.heat - 8);
      this.cooling = Math.max(0, this.cooling - 10);
      this.integrity = Math.max(0, this.integrity - 14);
      this.misses += 1;
    }
  }

  updateResources(deltaSec, isSynced, hasPressure = false) {
    // Natural cooling & energy regen when platforms are synced
    this.heat = Math.max(0, this.heat - deltaSec * 3.5);
    if (isSynced) {
      this.energy = Math.min(100, this.energy + deltaSec * 4);
      this.cooling = Math.min(100, this.cooling + deltaSec * 2.5);
      if (hasPressure) this.pressure = Math.max(0, this.pressure - deltaSec * 2);
    } else if (hasPressure) {
      this.pressure = Math.min(100, this.pressure + deltaSec * 5);
    }

    // Overheat, cooling failure, or overpressure drains crucible integrity
    if (this.heat > 85) {
      this.cooling = Math.max(0, this.cooling - deltaSec * 8);
      this.integrity = Math.max(0, this.integrity - deltaSec * 5);
    }
    if (this.cooling < 20) {
      this.integrity = Math.max(0, this.integrity - deltaSec * 4);
    }
    if (hasPressure && this.pressure >= 95) {
      this.integrity = Math.max(0, this.integrity - deltaSec * 6);
    }
  }

  getResourceWarning() {
    if (this.pressure >= 90) return '⚠ PRESSURE CRITICAL!';
    if (this.heat > 85) return '⚠ OVERHEAT! COOLING STRESSED';
    if (this.cooling < 20) return '⚠ COOLING CRITICAL!';
    if (this.energy < 15) return '⚠ LOW ENERGY!';
    if (this.heat < 20) return '⚠ SLAG COOLING!';
    return '';
  }
}
