/**
 * Dedicated input handler for keyboard and pointer/mouse actions:
 * - Movement (A/D, ArrowLeft/ArrowRight)
 * - Pendulum weight sliding (W/S, ArrowUp/ArrowDown, or mouse drag)
 * - Beat strike (Space, J, or canvas click)
 * - Pause toggle (Escape)
 */
export class InputHandler {
  constructor(canvas, { onStrike, onTogglePause, onRotateGravity, onWeightDragStart, onWeightDragMove, onWeightDragEnd }) {
    this.canvas = canvas;
    this.onStrike = onStrike;
    this.onTogglePause = onTogglePause;
    this.onRotateGravity = onRotateGravity;
    this.onWeightDragStart = onWeightDragStart;
    this.onWeightDragMove = onWeightDragMove;
    this.onWeightDragEnd = onWeightDragEnd;

    this.keys = new Set();
    this.isDraggingWeight = false;

    this._handleKeyDown = this._handleKeyDown.bind(this);
    this._handleKeyUp = this._handleKeyUp.bind(this);
    this._handleMouseDown = this._handleMouseDown.bind(this);
    this._handleMouseMove = this._handleMouseMove.bind(this);
    this._handleMouseUp = this._handleMouseUp.bind(this);

    window.addEventListener('keydown', this._handleKeyDown);
    window.addEventListener('keyup', this._handleKeyUp);
    this.canvas.addEventListener('mousedown', this._handleMouseDown);
    window.addEventListener('mousemove', this._handleMouseMove);
    window.addEventListener('mouseup', this._handleMouseUp);
  }

  getMoveDirection() {
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight');
    return (right ? 1 : 0) - (left ? 1 : 0);
  }

  getWeightSlideDirection() {
    const up = this.keys.has('KeyW') || this.keys.has('ArrowUp');
    const down = this.keys.has('KeyS') || this.keys.has('ArrowDown');
    return (down ? 1 : 0) - (up ? 1 : 0);
  }

  _getCanvasCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  _handleKeyDown(e) {
    this.keys.add(e.code);
    if (e.code === 'Space' || e.code === 'KeyJ') {
      e.preventDefault();
      this.onStrike();
    } else if (e.code === 'KeyG') {
      if (this.onRotateGravity) this.onRotateGravity();
    } else if (e.code === 'Escape') {
      this.onTogglePause();
    }
  }

  _handleKeyUp(e) {
    this.keys.delete(e.code);
  }

  _handleMouseDown(e) {
    const pos = this._getCanvasCoords(e);
    if (this.onWeightDragStart && this.onWeightDragStart(pos.x, pos.y)) {
      this.isDraggingWeight = true;
      return;
    }
    this.onStrike();
  }

  _handleMouseMove(e) {
    if (!this.isDraggingWeight) return;
    const pos = this._getCanvasCoords(e);
    if (this.onWeightDragMove) {
      this.onWeightDragMove(pos.x, pos.y);
    }
  }

  _handleMouseUp() {
    if (this.isDraggingWeight) {
      this.isDraggingWeight = false;
      if (this.onWeightDragEnd) this.onWeightDragEnd();
    }
  }

  destroy() {
    window.removeEventListener('keydown', this._handleKeyDown);
    window.removeEventListener('keyup', this._handleKeyUp);
    this.canvas.removeEventListener('mousedown', this._handleMouseDown);
    window.removeEventListener('mousemove', this._handleMouseMove);
    window.removeEventListener('mouseup', this._handleMouseUp);
  }
}
