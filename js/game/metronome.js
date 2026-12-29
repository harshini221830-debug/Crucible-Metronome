/**
 * Metronome clock & beat-window evaluator.
 * Tracks BPM, beat phase [0, 1), beat count, and strike timing accuracy.
 */
export class Metronome {
  constructor(bpm = 80, perfectWindowMs = 65, goodWindowMs = 135) {
    this.baseBpm = bpm;
    this.bpm = bpm;
    this.perfectWindowMs = perfectWindowMs;
    this.goodWindowMs = goodWindowMs;

    this.beatIntervalMs = 60000 / this.bpm;
    this.elapsedMs = 0;
    this.beatIndex = 0;
    this.phase = 0; // 0..1 within current beat
    this.lastJudgedBeat = -1;
    this.weightPosition = 0.65; // 0.25..1.0 along pendulum arm
    this.weightFeedbackTimer = 0;
  }

  setWeightPosition(pos) {
    const clamped = Math.max(0.25, Math.min(1.0, pos));
    if (Math.abs(clamped - this.weightPosition) > 0.001) {
      this.weightPosition = clamped;
      this.bpm = Math.round(this.baseBpm * (1.26 - this.weightPosition * 0.4));
      this.beatIntervalMs = 60000 / this.bpm;
      // Preserve beat phase across BPM changes for frame-rate-independent consistency
      this.elapsedMs = (this.beatIndex + this.phase) * this.beatIntervalMs;
      this.weightFeedbackTimer = 0.5;
    }
  }

  slideWeight(delta) {
    this.setWeightPosition(this.weightPosition + delta);
  }

  configure(bpm, perfectWindowMs = 65, goodWindowMs = 135) {
    this.baseBpm = bpm;
    this.bpm = bpm;
    this.perfectWindowMs = perfectWindowMs;
    this.goodWindowMs = goodWindowMs;
    this.weightPosition = 0.65;
    this.beatIntervalMs = 60000 / this.bpm;
    this.reset();
  }

  reset() {
    this.elapsedMs = 0;
    this.beatIndex = 0;
    this.phase = 0;
    this.lastJudgedBeat = -1;
  }

  /**
   * Advances the metronome by deltaMs.
   * Returns true if a new beat boundary was crossed this frame.
   */
  update(deltaMs) {
    this.elapsedMs += deltaMs;
    if (this.weightFeedbackTimer > 0) {
      this.weightFeedbackTimer = Math.max(0, this.weightFeedbackTimer - deltaMs / 1000);
    }
    const currentBeat = Math.floor(this.elapsedMs / this.beatIntervalMs);
    this.phase = (this.elapsedMs % this.beatIntervalMs) / this.beatIntervalMs;

    if (currentBeat > this.beatIndex) {
      this.beatIndex = currentBeat;
      return true;
    }
    return false;
  }

  /**
   * Evaluates a player strike against the nearest beat.
   * Returns { judgment: 'PERFECT' | 'GOOD' | 'MISS', offsetMs: number }.
   */
  judgeStrike() {
    const posInBeat = this.elapsedMs % this.beatIntervalMs;
    const distToPrev = posInBeat;
    const distToNext = this.beatIntervalMs - posInBeat;

    const nearestBeat =
      distToPrev <= distToNext ? this.beatIndex : this.beatIndex + 1;
    const offsetMs = distToPrev <= distToNext ? distToPrev : -distToNext;
    const absOffset = Math.abs(offsetMs);

    if (nearestBeat === this.lastJudgedBeat) {
      return { judgment: 'MISS', offsetMs };
    }

    if (absOffset <= this.perfectWindowMs) {
      this.lastJudgedBeat = nearestBeat;
      return { judgment: 'PERFECT', offsetMs };
    }
    if (absOffset <= this.goodWindowMs) {
      this.lastJudgedBeat = nearestBeat;
      return { judgment: 'GOOD', offsetMs };
    }

    return { judgment: 'MISS', offsetMs };
  }
}
