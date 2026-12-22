import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from './constants.js';

/**
 * Unified keyboard and mouse/pointer input manager mapped to logical canvas coordinates.
 */
export class InputController {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.keys = new Set();
    this.pointerDown = false;
    this.pointerRightDown = false;
    this.pointerX = LOGICAL_WIDTH / 2;
    this.pointerY = LOGICAL_HEIGHT / 2;
    this.pointerActive = false;
    this._bind();
  }

  _toLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = LOGICAL_WIDTH / Math.max(1, rect.width);
    const scaleY = LOGICAL_HEIGHT / Math.max(1, rect.height);
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  _bind() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      const gameKeys = [
        'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
        'Space', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyQ', 'KeyE',
      ];
      if (gameKeys.includes(code)) {
        e.preventDefault();
      }

      if (e.repeat) return;
      this.keys.add(code);

      if (code === 'KeyQ' || code === 'KeyW' || code === 'ArrowUp') {
        this.callbacks.onVent?.();
      } else if (code === 'KeyE') {
        this.callbacks.onPulse?.();
      } else if (code === 'KeyR') {
        this.callbacks.onRestart?.();
      } else if (code === 'KeyP' || code === 'Escape') {
        this.callbacks.onPauseToggle?.();
      } else if (code === 'KeyM') {
        this.callbacks.onMuteToggle?.();
      } else if (code === 'Digit1') {
        this.callbacks.onSelectLevel?.(1);
      } else if (code === 'Digit2') {
        this.callbacks.onSelectLevel?.(2);
      } else if (code === 'Enter') {
        this.callbacks.onConfirm?.();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pointerDown = false;
      this.pointerRightDown = false;
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      this.canvas.focus();
      const pt = this._toLogical(e.clientX, e.clientY);
      this.pointerX = pt.x;
      this.pointerY = pt.y;
      this.pointerActive = true;

      if (e.button === 2) {
        this.pointerRightDown = true;
        this.callbacks.onVent?.(pt.x, pt.y);
      } else {
        this.pointerDown = true;
        this.callbacks.onPointerInteract?.(pt.x, pt.y);
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.pointerDown && !this.pointerActive) return;
      const pt = this._toLogical(e.clientX, e.clientY);
      this.pointerX = pt.x;
      this.pointerY = pt.y;
    });

    window.addEventListener('pointerup', () => {
      this.pointerDown = false;
      this.pointerRightDown = false;
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  getMoveAxis() {
    let axis = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) axis -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) axis += 1;
    return axis;
  }

  isSpinHeld() {
    return this.keys.has('Space') || this.pointerDown;
  }

  isAnchorHeld() {
    return (
      this.keys.has('ShiftLeft') ||
      this.keys.has('ShiftRight') ||
      this.keys.has('KeyS') ||
      this.keys.has('ArrowDown')
    );
  }
}
