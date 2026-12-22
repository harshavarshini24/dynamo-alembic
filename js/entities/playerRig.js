import { MAX_RIG_X, MIN_RIG_X, RAIL_Y, RIG } from '../constants.js';
import { clamp, damp } from '../utils.js';

export class PlayerRig {
  constructor(startX = 640) {
    this.x = startX;
    this.y = RAIL_Y;
    this.vx = 0;
    this.width = RIG.WIDTH;
    this.height = RIG.HEIGHT;
    this.targetX = null;
    this.beamAlpha = 0;
    this.anchoring = false;
    this.spinning = false;
    this.pulseCooldown = 0;
    this.pulseVisual = 0;
    this.wheelAngle = 0;
    this.bobPhase = 0;
    this.shieldX = startX;
    this.linkedNodeId = null;
  }

  reset(startX) {
    this.x = startX;
    this.vx = 0;
    this.targetX = null;
    this.beamAlpha = 0;
    this.anchoring = false;
    this.spinning = false;
    this.pulseCooldown = 0;
    this.pulseVisual = 0;
    this.linkedNodeId = null;
  }

  setTargetX(x) {
    this.targetX = clamp(x, MIN_RIG_X, MAX_RIG_X);
  }

  clearTargetX() {
    this.targetX = null;
  }

  triggerPulse() {
    if (this.pulseCooldown > 0) return false;
    this.pulseCooldown = RIG.PULSE_COOLDOWN;
    this.pulseVisual = 1;
    return true;
  }

  update(dt, inputAxis, wantSpin, wantAnchor) {
    this.bobPhase += dt * 3.2;
    this.pulseCooldown = Math.max(0, this.pulseCooldown - dt);
    this.pulseVisual = Math.max(0, this.pulseVisual - dt * 3.2);
    this.spinning = wantSpin;
    this.anchoring = wantAnchor;

    if (Math.abs(inputAxis) > 0.01) {
      this.targetX = null;
      this.vx += inputAxis * RIG.ACCEL * dt;
      this.vx = clamp(this.vx, -RIG.SPEED, RIG.SPEED);
    } else if (this.targetX !== null) {
      const diff = this.targetX - this.x;
      if (Math.abs(diff) < 6) {
        this.targetX = null;
        this.vx = damp(this.vx, 0, RIG.DRAG, dt);
      } else {
        const desiredVx = clamp(diff * 8.5, -RIG.SPEED, RIG.SPEED);
        this.vx = damp(this.vx, desiredVx, 12, dt);
      }
    } else {
      this.vx = damp(this.vx, 0, RIG.DRAG, dt);
    }

    this.x += this.vx * dt;
    if (this.x < MIN_RIG_X) {
      this.x = MIN_RIG_X;
      this.vx = 0;
    } else if (this.x > MAX_RIG_X) {
      this.x = MAX_RIG_X;
      this.vx = 0;
    }

    this.wheelAngle += (this.vx / 28) * dt;
    this.shieldX = damp(this.shieldX, this.x, 15, dt);
    this.beamAlpha = damp(this.beamAlpha, (wantSpin || wantAnchor) ? 1 : 0.15, 10, dt);
  }
}
