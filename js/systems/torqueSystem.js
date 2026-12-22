import { chooseRandom, randomRange } from '../utils.js';

/**
 * Schedules and telegraphs active backspin torque spikes on flywheel-coil alembic nodes.
 */
export class TorqueSystem {
  constructor() {
    this.config = null;
    this.phase = 'idle'; // 'idle' | 'warn'
    this.timer = 0;
    this.targetNodeId = null;
    this.warnDuration = 1.8;
  }

  configure(torqueConfig) {
    this.config = torqueConfig;
    this.phase = 'idle';
    this.targetNodeId = null;
    this.warnDuration = torqueConfig?.warnDuration ?? 1.8;
    this.timer = torqueConfig?.enabled
      ? randomRange(torqueConfig.intervalMin * 0.7, torqueConfig.intervalMax * 0.85)
      : 999;
  }

  getWarningRatio() {
    if (this.phase !== 'warn' || this.warnDuration <= 0) return 0;
    return Math.max(0, Math.min(1, 1 - this.timer / this.warnDuration));
  }

  update(dt, nodes) {
    if (!this.config || !this.config.enabled || !nodes.length) {
      this.phase = 'idle';
      this.targetNodeId = null;
      return { spikedNode: null, warnStartedNode: null };
    }

    this.timer -= dt;
    let spikedNode = null;
    let warnStartedNode = null;

    if (this.phase === 'idle') {
      if (this.timer <= 0) {
        const candidates = nodes.filter((n) => !n.backspinActive);
        const chosen = candidates.length ? chooseRandom(candidates) : chooseRandom(nodes);
        this.targetNodeId = chosen.id;
        this.phase = 'warn';
        this.timer = this.warnDuration;
        warnStartedNode = chosen;
      }
    } else if (this.phase === 'warn') {
      if (this.timer <= 0) {
        const node = nodes.find((n) => n.id === this.targetNodeId);
        if (node) {
          node.applyBackspin(4.2);
          spikedNode = node;
        }
        this.phase = 'idle';
        this.targetNodeId = null;
        this.timer = randomRange(this.config.intervalMin, this.config.intervalMax);
      }
    }

    return { spikedNode, warnStartedNode };
  }
}
