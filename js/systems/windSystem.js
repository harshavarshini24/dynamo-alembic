import { randomRange } from '../utils.js';

/**
 * Manages telegraphed periodic wind gusts sweeping across hydroelectric turbine pits.
 */
export class WindSystem {
  constructor() {
    this.config = null;
    this.phase = 'calm'; // 'calm' | 'warn' | 'gust'
    this.timer = 0;
    this.direction = 1; // +1 right, -1 left
    this.strength = 0;
    this.targetStrength = 0;
    this.streakTimer = 0;
  }

  configure(windConfig) {
    this.config = windConfig;
    this.phase = 'calm';
    this.strength = 0;
    this.targetStrength = 0;
    this.direction = Math.random() < 0.5 ? -1 : 1;
    this.timer = windConfig?.enabled
      ? randomRange(windConfig.intervalMin * 0.72, windConfig.intervalMax * 0.85)
      : 999;
    this.streakTimer = 0;
  }

  get force() {
    return this.direction * this.strength;
  }

  get normalizedStrength() {
    if (!this.config || !this.config.enabled) return 0;
    return Math.min(1, this.strength / Math.max(1, this.config.strengthMax));
  }

  update(dt, particles, width, height) {
    if (!this.config || !this.config.enabled) {
      this.phase = 'calm';
      this.strength = 0;
      return;
    }

    this.timer -= dt;

    if (this.phase === 'calm') {
      this.strength = Math.max(0, this.strength - 180 * dt);
      if (this.timer <= 0) {
        this.phase = 'warn';
        this.direction = Math.random() < 0.5 ? -1 : 1;
        this.targetStrength = randomRange(this.config.strengthMin, this.config.strengthMax);
        this.timer = this.config.warnDuration;
      }
    } else if (this.phase === 'warn') {
      this.strength = Math.max(0, this.strength - 120 * dt);
      this.streakTimer -= dt;
      if (this.streakTimer <= 0) {
        particles.emitWindStreak(this.direction, width, height);
        this.streakTimer = 0.24;
      }
      if (this.timer <= 0) {
        this.phase = 'gust';
        this.timer = this.config.gustDuration;
      }
    } else if (this.phase === 'gust') {
      const ramp = Math.min(1, (this.config.gustDuration - this.timer) * 2.4);
      const tail = Math.min(1, this.timer * 2.0);
      this.strength = this.targetStrength * Math.min(ramp, tail);

      this.streakTimer -= dt;
      if (this.streakTimer <= 0) {
        particles.emitWindStreak(this.direction, width, height);
        this.streakTimer = 0.065;
      }

      if (this.timer <= 0) {
        this.phase = 'calm';
        this.timer = randomRange(this.config.intervalMin, this.config.intervalMax);
      }
    }
  }
}
