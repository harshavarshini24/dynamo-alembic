import { damp } from '../utils.js';

export class CollectorVial {
  constructor(def) {
    this.id = def.id;
    this.label = def.label;
    this.x = def.x;
    this.y = def.y;
    this.w = def.w;
    this.h = def.h;
    this.fillLevel = 0;
    this.displayFill = 0;
    this.glowPulse = 0;
    this.catchFlash = 0;
  }

  get centerX() {
    return this.x + this.w / 2;
  }

  get centerY() {
    return this.y + this.h / 2;
  }

  get mouthY() {
    return this.y + 8;
  }

  registerCapture(totalRatio) {
    this.fillLevel = Math.min(1, totalRatio);
    this.catchFlash = 0.85;
  }

  update(dt) {
    this.glowPulse += dt * 3.2;
    this.catchFlash = Math.max(0, this.catchFlash - dt * 2.2);
    this.displayFill = damp(this.displayFill, this.fillLevel, 5.5, dt);
  }
}
