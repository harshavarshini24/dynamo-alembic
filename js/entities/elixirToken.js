import { TOKEN } from '../constants.js';
import { clamp } from '../utils.js';

let nextTokenId = 1;

export class ElixirToken {
  constructor(x, y, vx = 0, vy = TOKEN.SPAWN_SPEED_Y, sourceNodeId = null) {
    this.id = nextTokenId++;
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.r = TOKEN.RADIUS;
    this.sourceNodeId = sourceNodeId;
    this.grounded = false;
    this.anchored = false;
    this.delivered = false;
    this.lost = false;
    this.savedInWind = false;
    this.shimmer = Math.random() * Math.PI * 2;
    this.age = 0;
    this.dangerEdge = false;
    this.rollAngle = 0;
    this.trail = [];
  }

  update(dt, windForce, isAnchored) {
    if (this.delivered || this.lost) return;
    this.age += dt;
    this.shimmer += dt * 4.5;
    this.anchored = isAnchored;

    // Record short trail for visual clarity
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 7) this.trail.shift();

    // Apply gravity
    this.vy += TOKEN.GRAVITY * dt;

    // Apply wind force (anchored tokens resist 82% of wind!)
    const windFactor = isAnchored ? 0.18 : 1.0;
    this.vx += windForce * TOKEN.WIND_MULTIPLIER * windFactor * dt;

    // Damping / friction
    if (this.grounded) {
      const friction = isAnchored ? TOKEN.ANCHOR_DAMPING : TOKEN.GROUND_FRICTION;
      this.vx *= Math.max(0, 1 - friction * dt);
    } else {
      this.vx *= Math.max(0, 1 - TOKEN.AIR_DRAG * dt);
    }

    this.vx = clamp(this.vx, -TOKEN.MAX_SPEED_X, TOKEN.MAX_SPEED_X);
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.rollAngle += (this.vx / this.r) * dt;
  }
}
