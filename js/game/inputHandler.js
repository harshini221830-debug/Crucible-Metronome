/**
 * Dedicated input handler for keyboard and pointer/mouse actions.
 * Decouples raw DOM events from the game engine.
 */
export class InputHandler {
  constructor(canvas, { onStrike, onTogglePause }) {
    this.canvas = canvas;
    this.onStrike = onStrike;
    this.onTogglePause = onTogglePause;

    this._handleKeyDown = this._handleKeyDown.bind(this);
    this._handleMouseDown = this._handleMouseDown.bind(this);

    window.addEventListener('keydown', this._handleKeyDown);
    this.canvas.addEventListener('mousedown', this._handleMouseDown);
  }

  _handleKeyDown(e) {
    if (e.code === 'Space' || e.code === 'KeyJ') {
      e.preventDefault();
      this.onStrike();
    } else if (e.code === 'Escape') {
      this.onTogglePause();
    }
  }

  _handleMouseDown() {
    this.onStrike();
  }

  destroy() {
    window.removeEventListener('keydown', this._handleKeyDown);
    this.canvas.removeEventListener('mousedown', this._handleMouseDown);
  }
}
