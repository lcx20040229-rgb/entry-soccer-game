// Keyboard and mouse input. WASD / arrows move, Space passes or shoots
// by context, Shift sprints, and a mouse click passes or shoots toward
// the click point. The game always controls the home player nearest
// the ball, switching automatically as play moves.

import { PITCH } from './config.js';

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.click = null;
    this.spacePressed = false;
    this.canvas = canvas;
    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      this.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      if (e.key === ' ') this.spacePressed = true;
      if (e.key === 'Enter') this.enterPressed = true;
      if (e.key.toLowerCase() === 'r') this.restartPressed = true;
      if (e.key.toLowerCase() === 'm') this.mutePressed = true;
    };
    this._onKeyUp = (e) => {
      this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    };
    this._onMouse = (e) => {
      const rect = canvas.getBoundingClientRect();
      const sx = canvas.width / rect.width;
      const sy = canvas.height / rect.height;
      this.click = {
        x: (e.clientX - rect.left) * sx,
        y: (e.clientY - rect.top) * sy,
      };
    };
    this._onBlur = () => this.keys.clear();
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('mousedown', this._onMouse);
    window.addEventListener('blur', this._onBlur);
    this.enterPressed = false;
    this.restartPressed = false;
    this.mutePressed = false;
  }

  moveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('a') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('w') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('s') || this.keys.has('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      x *= Math.SQRT1_2;
      y *= Math.SQRT1_2;
    }
    return { x, y };
  }

  get sprinting() {
    return this.keys.has('Shift');
  }

  consumeSpace() {
    const v = this.spacePressed;
    this.spacePressed = false;
    return v;
  }

  consumeClick() {
    const v = this.click;
    this.click = null;
    return v;
  }

  consumeEnter() {
    const v = this.enterPressed;
    this.enterPressed = false;
    return v;
  }

  consumeRestart() {
    const v = this.restartPressed;
    this.restartPressed = false;
    return v;
  }

  consumeMute() {
    const v = this.mutePressed;
    this.mutePressed = false;
    return v;
  }

  canvasPointToPitch(px, py) {
    return {
      x: Math.max(PITCH.x + 10, Math.min(PITCH.x + PITCH.w - 10, px)),
      y: Math.max(PITCH.y + 10, Math.min(PITCH.y + PITCH.h - 10, py)),
    };
  }
}
