import { LOGICAL_HEIGHT, LOGICAL_WIDTH, PALETTE, PIT_WATER_Y, RAIL_Y } from '../constants.js';

/**
 * Renders the atmospheric hydroelectric turbine pit hall, spinning background turbines,
 * brass manifolds, overhead gantry rail, and rushing water below.
 */
export class BackgroundRenderer {
  constructor() {
    this.time = 0;
  }

  update(dt, windRatio = 0) {
    this.time += dt * (1 + windRatio * 0.85);
  }

  render(ctx, levelConfig, nodes, windSystem) {
    const w = LOGICAL_WIDTH;
    const h = LOGICAL_HEIGHT;

    // 1. Deep turbine hall gradient
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#09222b');
    sky.addColorStop(0.45, '#0b2f3a');
    sky.addColorStop(0.82, '#07212b');
    sky.addColorStop(1, '#041218');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // 2. Subtle volumetric overhead lighting shafts
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const lx = 260 + i * 380;
      const beam = ctx.createLinearGradient(lx, 0, lx, 520);
      beam.addColorStop(0, 'rgba(130, 228, 224, 0.11)');
      beam.addColorStop(1, 'rgba(130, 228, 224, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(lx - 90, 0);
      ctx.lineTo(lx + 90, 0);
      ctx.lineTo(lx + 210, 560);
      ctx.lineTo(lx - 210, 560);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 3. Recessed concrete arches & steel ribs
    ctx.save();
    const archCount = 4;
    const archSpan = w / archCount;
    for (let i = 0; i < archCount; i++) {
      const ax = i * archSpan;
      ctx.fillStyle = 'rgba(4, 16, 21, 0.45)';
      ctx.beginPath();
      ctx.moveTo(ax + 24, h);
      ctx.lineTo(ax + 24, 210);
      ctx.arc(ax + archSpan / 2, 210, archSpan / 2 - 24, Math.PI, 0, false);
      ctx.lineTo(ax + archSpan - 24, h);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(92, 134, 146, 0.22)';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Pillar rivets
      ctx.fillStyle = 'rgba(214, 164, 86, 0.28)';
      for (let ry = 160; ry < PIT_WATER_Y - 40; ry += 56) {
        ctx.beginPath();
        ctx.arc(ax + 12, ry, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 4. Giant rotating hydroelectric turbine wheels in the pit background
    this._drawTurbineWheel(ctx, 215, 595, 132, this.time * (0.28 + (levelConfig.id === 2 ? 0.22 : 0)));
    this._drawTurbineWheel(ctx, 640, 610, 154, -this.time * (0.24 + (levelConfig.id === 2 ? 0.2 : 0)));
    this._drawTurbineWheel(ctx, 1065, 595, 132, this.time * (0.3 + (levelConfig.id === 2 ? 0.24 : 0)));

    // 5. Rear horizontal catwalk & brass manifold pipes connecting nodes
    ctx.save();
    ctx.strokeStyle = '#324e57';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, 355);
    ctx.lineTo(w, 355);
    ctx.stroke();

    // Brass steam supply pipe header
    const pipeGrad = ctx.createLinearGradient(0, 222, 0, 238);
    pipeGrad.addColorStop(0, '#f2cb7c');
    pipeGrad.addColorStop(0.5, '#a87834');
    pipeGrad.addColorStop(1, '#4f3513');
    ctx.fillStyle = pipeGrad;
    ctx.fillRect(40, 224, w - 80, 12);

    for (const node of nodes) {
      // Vertical drop pipe from header to alembic node
      const vGrad = ctx.createLinearGradient(node.x - 8, 0, node.x + 8, 0);
      vGrad.addColorStop(0, '#5a3d16');
      vGrad.addColorStop(0.45, '#e8bc6b');
      vGrad.addColorStop(1, '#684517');
      ctx.fillStyle = vGrad;
      ctx.fillRect(node.x - 7, 236, 14, node.y - 236 - 44);

      // Collar flanges
      ctx.fillStyle = PALETTE.brassBright;
      ctx.fillRect(node.x - 13, 233, 26, 6);
      ctx.fillRect(node.x - 12, node.y - 52, 24, 6);
    }
    ctx.restore();

    // 6. Overhead gantry rail for player rig
    ctx.save();
    const railGrad = ctx.createLinearGradient(0, RAIL_Y - 12, 0, RAIL_Y + 12);
    railGrad.addColorStop(0, '#5e7e8a');
    railGrad.addColorStop(0.4, '#2f4954');
    railGrad.addColorStop(1, '#122027');
    ctx.fillStyle = railGrad;
    ctx.fillRect(28, RAIL_Y - 11, w - 56, 20);
    ctx.fillStyle = 'rgba(242, 203, 124, 0.7)';
    ctx.fillRect(28, RAIL_Y - 11, w - 56, 3);
    ctx.fillRect(28, RAIL_Y + 6, w - 56, 2);

    // Rail support brackets
    for (let bx = 90; bx < w - 60; bx += 180) {
      ctx.fillStyle = '#1b313a';
      ctx.fillRect(bx - 6, 0, 12, RAIL_Y - 11);
      ctx.fillStyle = 'rgba(214, 164, 86, 0.45)';
      ctx.fillRect(bx - 9, RAIL_Y - 17, 18, 6);
    }
    ctx.restore();

    // 7. Ambient pit wall warm sconces
    for (const sx of [120, 440, 840, 1160]) {
      const flicker = 0.85 + Math.sin(this.time * 5 + sx) * 0.1;
      const glow = ctx.createRadialGradient(sx, 275, 2, sx, 275, 58);
      glow.addColorStop(0, `rgba(255, 204, 112, ${0.28 * flicker})`);
      glow.addColorStop(1, 'rgba(255, 204, 112, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, 275, 58, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f9cf7e';
      ctx.beginPath();
      ctx.arc(sx, 275, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7.5. Subtle rising hydro-mist motes for atmospheric depth
    ctx.save();
    for (let m = 0; m < 18; m++) {
      const mx = ((m * 137 + this.time * (18 + (m % 4) * 7)) % (w + 60)) - 30;
      const my = PIT_WATER_Y - ((m * 89 + this.time * (14 + (m % 3) * 9)) % 360);
      const ma = 0.06 + (Math.sin(this.time * 1.8 + m) * 0.5 + 0.5) * 0.09;
      ctx.fillStyle = `rgba(175, 245, 248, ${ma})`;
      ctx.beginPath();
      ctx.arc(mx, my, 2 + (m % 3) * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 8. Wind tint wash during active gale
    if (windSystem && windSystem.phase === 'gust') {
      ctx.save();
      const alpha = 0.09 * windSystem.normalizedStrength;
      const g = ctx.createLinearGradient(0, 0, w, 0);
      if (windSystem.direction > 0) {
        g.addColorStop(0, `rgba(110, 231, 245, ${alpha * 1.4})`);
        g.addColorStop(1, 'rgba(110, 231, 245, 0)');
      } else {
        g.addColorStop(0, 'rgba(110, 231, 245, 0)');
        g.addColorStop(1, `rgba(110, 231, 245, ${alpha * 1.4})`);
      }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // 9. Rushing hydroelectric turbine pit water at the bottom
    this._drawPitWater(ctx, w, h);
  }

  _drawTurbineWheel(ctx, cx, cy, r, angle) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    // Outer rim
    ctx.strokeStyle = 'rgba(42, 74, 84, 0.55)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Inner blades
    const blades = 10;
    for (let i = 0; i < blades; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / blades);
      ctx.fillStyle = 'rgba(34, 64, 74, 0.5)';
      ctx.beginPath();
      ctx.moveTo(-7, 24);
      ctx.lineTo(7, 24);
      ctx.lineTo(14, r - 6);
      ctx.lineTo(-4, r - 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Hub
    ctx.fillStyle = 'rgba(214, 164, 86, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(73, 110, 122, 0.55)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  _drawPitWater(ctx, w, h) {
    ctx.save();
    const waterGrad = ctx.createLinearGradient(0, PIT_WATER_Y - 12, 0, h);
    waterGrad.addColorStop(0, 'rgba(24, 134, 148, 0.72)');
    waterGrad.addColorStop(0.35, 'rgba(10, 68, 82, 0.92)');
    waterGrad.addColorStop(1, 'rgba(3, 24, 32, 0.98)');

    ctx.fillStyle = waterGrad;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 24) {
      const wave = Math.sin(x * 0.025 + this.time * 4.2) * 5 + Math.cos(x * 0.048 - this.time * 2.6) * 3;
      ctx.lineTo(x, PIT_WATER_Y + wave);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Foamy highlight crest
    ctx.strokeStyle = 'rgba(143, 249, 239, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 24) {
      const wave = Math.sin(x * 0.025 + this.time * 4.2) * 5 + Math.cos(x * 0.048 - this.time * 2.6) * 3;
      if (x === 0) ctx.moveTo(x, PIT_WATER_Y + wave);
      else ctx.lineTo(x, PIT_WATER_Y + wave);
    }
    ctx.stroke();
    ctx.restore();
  }
}
