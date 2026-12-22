import { randomRange } from './utils.js';

export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.rings = [];
  }

  clear() {
    this.particles.length = 0;
    this.rings.length = 0;
  }

  emitSteam(x, y, count = 8, spread = 45, upward = 120) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'steam',
        x: x + randomRange(-12, 12),
        y: y + randomRange(-6, 6),
        vx: randomRange(-spread, spread),
        vy: randomRange(-upward * 1.15, -upward * 0.55),
        size: randomRange(7, 16),
        grow: randomRange(18, 34),
        life: 0,
        maxLife: randomRange(0.55, 1.05),
        color: '#dff6f8',
        alpha: randomRange(0.32, 0.55),
      });
    }
  }

  emitDroplets(x, y, color = '#38e4d7', count = 12, speed = 150) {
    for (let i = 0; i < count; i++) {
      const angle = randomRange(-Math.PI, Math.PI);
      const mag = randomRange(speed * 0.35, speed);
      this.particles.push({
        kind: 'droplet',
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag - 45,
        size: randomRange(2.5, 5.5),
        grow: -2,
        life: 0,
        maxLife: randomRange(0.38, 0.72),
        color,
        alpha: 0.95,
      });
    }
  }

  emitSparks(x, y, color = '#fbbf24', count = 14) {
    for (let i = 0; i < count; i++) {
      const angle = randomRange(0, Math.PI * 2);
      const mag = randomRange(90, 270);
      this.particles.push({
        kind: 'spark',
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag,
        size: randomRange(2, 4),
        grow: -3,
        life: 0,
        maxLife: randomRange(0.22, 0.45),
        color,
        alpha: 1,
      });
    }
  }

  emitWindStreak(direction, width, height) {
    const startX = direction > 0 ? -40 : width + 40;
    this.particles.push({
      kind: 'wind',
      x: startX,
      y: randomRange(215, height - 110),
      vx: direction * randomRange(760, 1180),
      vy: randomRange(-18, 18),
      size: randomRange(52, 128),
      grow: 0,
      life: 0,
      maxLife: randomRange(0.75, 1.35),
      color: '#a8f0f7',
      alpha: randomRange(0.18, 0.38),
    });
  }

  emitSplash(x, y) {
    for (let i = 0; i < 18; i++) {
      this.particles.push({
        kind: 'droplet',
        x: x + randomRange(-18, 18),
        y,
        vx: randomRange(-140, 140),
        vy: randomRange(-290, -110),
        size: randomRange(3, 6.5),
        grow: -1.5,
        life: 0,
        maxLife: randomRange(0.5, 0.9),
        color: '#5de8ec',
        alpha: 0.9,
      });
    }
    this.emitRing(x, y, 12, 66, '#5de8ec', 0.45);
  }

  emitRing(x, y, startR = 14, endR = 90, color = '#38e4d7', maxLife = 0.4) {
    this.rings.push({ x, y, r: startR, startR, endR, color, life: 0, maxLife });
  }

  update(dt, windForce = 0) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }

      if (p.kind === 'steam') {
        p.vx += windForce * 0.45 * dt;
        p.vx *= 1 - 1.2 * dt;
        p.vy *= 1 - 0.5 * dt;
      } else if (p.kind === 'droplet') {
        p.vy += 580 * dt;
      } else if (p.kind === 'spark') {
        p.vy += 320 * dt;
        p.vx *= 1 - 2.2 * dt;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind !== 'wind') {
        p.size = Math.max(0.5, p.size + p.grow * dt);
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life += dt;
      if (r.life >= r.maxLife) {
        this.rings.splice(i, 1);
        continue;
      }
      const t = r.life / r.maxLife;
      r.r = r.startR + (r.endR - r.startR) * (1 - Math.pow(1 - t, 3));
    }
  }

  render(ctx) {
    ctx.save();
    for (const p of this.particles) {
      const t = p.life / p.maxLife;
      const alpha = p.alpha * (1 - t);
      if (alpha <= 0.01) continue;

      if (p.kind === 'wind') {
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.size * Math.sign(p.vx), p.y);
        ctx.stroke();
      } else if (p.kind === 'spark') {
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = Math.max(1.5, p.size * 0.7);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.025, p.y - p.vy * 0.025);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (const r of this.rings) {
      const t = r.life / r.maxLife;
      ctx.globalAlpha = 0.75 * (1 - t);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3 * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}
