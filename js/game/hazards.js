/**
 * Manages cooling slag crust hazards across dangerous foundry areas.
 * Stages: CLEARED -> WARNING -> COOLING -> HARDENED -> CLEARED
 */
export class HazardManager {
  constructor() {
    this.reset();
  }

  reset(strength = 1) {
    this.strength = strength;
    this.hazards = [
      { id: 1, x: 210, width: 110, stage: 'CLEARED', timer: 3.0, hp: strength },
      { id: 2, x: 640, width: 110, stage: 'CLEARED', timer: 6.0, hp: strength },
    ];
    if (strength >= 3) {
      this.hazards.push({ id: 3, x: 425, width: 110, stage: 'CLEARED', timer: 4.5, hp: strength });
    }
  }

  update(deltaSec) {
    for (const h of this.hazards) {
      h.timer -= deltaSec;
      if (h.timer <= 0) {
        if (h.stage === 'CLEARED') {
          h.stage = 'WARNING';
          h.timer = 2.5;
        } else if (h.stage === 'WARNING') {
          h.stage = 'COOLING';
          h.timer = 3.0;
        } else if (h.stage === 'COOLING') {
          h.stage = 'HARDENED';
          h.timer = 6.0;
        } else if (h.stage === 'HARDENED') {
          h.stage = 'CLEARED';
          h.timer = 4.5;
        }
      }
    }
  }

  /**
   * Clears the oldest hardened or cooling crust when the player lands a PERFECT strike.
   */
  clearOneOnPerfect() {
    const target = this.hazards.find((h) => h.stage === 'HARDENED' || h.stage === 'COOLING');
    if (target) {
      target.hp = (target.hp || 1) - 1;
      if (target.hp <= 0) {
        target.stage = 'CLEARED';
        target.timer = 5.0;
        target.hp = this.strength || 1;
      }
      return true;
    }
    return false;
  }

  /**
   * Checks if the player is colliding with a hardened crust.
   * Returns { colliding: boolean, speedMultiplier: number }.
   */
  checkPlayerCollision(playerX) {
    for (const h of this.hazards) {
      if (h.stage === 'HARDENED' && playerX >= h.x && playerX <= h.x + h.width) {
        return { colliding: true, speedMultiplier: 0.4 };
      }
    }
    return { colliding: false, speedMultiplier: 1.0 };
  }

  /**
   * Hardened crusts dampen moving platform paths.
   */
  getPlatformDampening() {
    const hasHardened = this.hazards.some((h) => h.stage === 'HARDENED');
    return hasHardened ? 0.45 : 1.0;
  }
}
