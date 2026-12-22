import { FLYWHEEL, PALETTE, PIT_WATER_Y, THERMAL } from '../constants.js';
import { clamp } from '../utils.js';

/**
 * Renders interactive game sprites: ledges, collector vials, flywheel-coil alembic nodes,
 * pure elixir tokens, and the mobile operator rig.
 */
export class EntityRenderer {
  renderLedges(ctx, ledges, time) {
    for (const ledge of ledges) {
      ctx.save();
      // Support struts down into the turbine pit
      ctx.fillStyle = '#182c34';
      ctx.fillRect(ledge.x + 28, ledge.y + ledge.h, 14, PIT_WATER_Y - ledge.y);
      ctx.fillRect(ledge.x + ledge.w - 42, ledge.y + ledge.h, 14, PIT_WATER_Y - ledge.y);

      // Diagonal truss lines
      ctx.strokeStyle = 'rgba(73, 110, 122, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ledge.x + 42, ledge.y + ledge.h);
      ctx.lineTo(ledge.x + ledge.w - 42, ledge.y + 85);
      ctx.moveTo(ledge.x + ledge.w - 42, ledge.y + ledge.h);
      ctx.lineTo(ledge.x + 42, ledge.y + 85);
      ctx.stroke();

      // Main deck slab
      const slabGrad = ctx.createLinearGradient(0, ledge.y, 0, ledge.y + ledge.h);
      slabGrad.addColorStop(0, '#4f7380');
      slabGrad.addColorStop(0.28, '#2d4a54');
      slabGrad.addColorStop(1, '#14252c');
      ctx.fillStyle = slabGrad;
      ctx.beginPath();
      ctx.roundRect(ledge.x, ledge.y, ledge.w, ledge.h, 5);
      ctx.fill();

      // Brass deck top strip
      ctx.fillStyle = '#c89b54';
      ctx.fillRect(ledge.x + 4, ledge.y, ledge.w - 8, 4);

      // Hazard stripes at unguarded drop-off edges
      const pulse = 0.65 + Math.sin(time * 5) * 0.25;
      if (!ledge.guardLeft) {
        this._drawEdgeHazard(ctx, ledge.x, ledge.y + 4, 22, ledge.h - 4, pulse);
      } else {
        this._drawGuardRail(ctx, ledge.x, ledge.y - 44);
      }

      if (!ledge.guardRight) {
        this._drawEdgeHazard(ctx, ledge.x + ledge.w - 22, ledge.y + 4, 22, ledge.h - 4, pulse);
      } else {
        this._drawGuardRail(ctx, ledge.x + ledge.w - 8, ledge.y - 44);
      }

      ctx.restore();
    }
  }

  _drawEdgeHazard(ctx, x, y, w, h, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#122126';
    for (let sx = -8; sx < w + 8; sx += 9) {
      ctx.beginPath();
      ctx.moveTo(x + sx, y + h);
      ctx.lineTo(x + sx + 5, y + h);
      ctx.lineTo(x + sx + 12, y);
      ctx.lineTo(x + sx + 7, y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawGuardRail(ctx, x, y) {
    ctx.save();
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(x, y, 8, 46);
    ctx.fillStyle = PALETTE.brassBright;
    ctx.beginPath();
    ctx.arc(x + 4, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  renderCollectors(ctx, collectors, time) {
    for (const col of collectors) {
      ctx.save();
      const cx = col.centerX;

      // Ambient inviting aura
      const aura = ctx.createRadialGradient(cx, col.centerY, 10, cx, col.centerY, 68 + Math.sin(time * 3) * 5);
      aura.addColorStop(0, `rgba(56, 228, 215, ${0.22 + col.catchFlash * 0.45})`);
      aura.addColorStop(1, 'rgba(56, 228, 215, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, col.centerY, 72, 0, Math.PI * 2);
      ctx.fill();

      // Base brass pedestal
      ctx.fillStyle = '#9b6e2f';
      ctx.beginPath();
      ctx.roundRect(col.x - 5, col.y + col.h - 10, col.w + 10, 12, 4);
      ctx.fill();

      // Glass beaker silhouette
      ctx.fillStyle = 'rgba(10, 36, 44, 0.72)';
      ctx.beginPath();
      ctx.roundRect(col.x, col.y + 8, col.w, col.h - 14, [6, 6, 14, 14]);
      ctx.fill();

      // Sloshing pure cyan elixir inside
      const innerH = (col.h - 22) * Math.max(0.06, col.displayFill);
      const liquidTop = col.y + col.h - 10 - innerH;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(col.x + 4, col.y + 10, col.w - 8, col.h - 18, [4, 4, 11, 11]);
      ctx.clip();

      const liqGrad = ctx.createLinearGradient(0, liquidTop, 0, col.y + col.h);
      liqGrad.addColorStop(0, '#99fdf3');
      liqGrad.addColorStop(0.35, '#38e4d7');
      liqGrad.addColorStop(1, '#0e858c');
      ctx.fillStyle = liqGrad;
      ctx.beginPath();
      ctx.moveTo(col.x, col.y + col.h);
      for (let lx = col.x; lx <= col.x + col.w; lx += 8) {
        const wave = Math.sin(lx * 0.14 + time * 5.2) * 2.5;
        ctx.lineTo(lx, liquidTop + wave);
      }
      ctx.lineTo(col.x + col.w, col.y + col.h);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Glass rim & specular highlight
      ctx.strokeStyle = col.catchFlash > 0.1 ? '#b2fff8' : 'rgba(143, 249, 239, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(col.x, col.y + 8, col.w, col.h - 14, [6, 6, 14, 14]);
      ctx.stroke();

      // Funnel lip
      ctx.fillStyle = PALETTE.brassBright;
      ctx.beginPath();
      ctx.roundRect(col.x - 6, col.y + 2, col.w + 12, 9, 4);
      ctx.fill();

      // Label plaque
      ctx.font = '700 10px ui-monospace, Consolas, monospace';
      ctx.fillStyle = '#bffcf6';
      ctx.textAlign = 'center';
      ctx.fillText(col.label, cx, col.y - 6);

      ctx.restore();
    }
  }

  renderAlembicNodes(ctx, nodes, torqueSystem, playerRig, time) {
    for (const node of nodes) {
      const isLinked = playerRig.linkedNodeId === node.id;
      const isTorqueWarn = torqueSystem.phase === 'warn' && torqueSystem.targetNodeId === node.id;
      const heatRatio = node.heat / THERMAL.MAX_HEAT;

      ctx.save();

      // Outlet copper chute down to ledge
      const chuteGrad = ctx.createLinearGradient(node.x - 8, 0, node.x + 8, 0);
      chuteGrad.addColorStop(0, '#5a3818');
      chuteGrad.addColorStop(0.5, '#d6a456');
      chuteGrad.addColorStop(1, '#4c2c12');
      ctx.fillStyle = chuteGrad;
      ctx.fillRect(node.x - 7, node.y + 42, 14, node.outletY - (node.y + 42));
      ctx.fillStyle = PALETTE.brassBright;
      ctx.fillRect(node.x - 13, node.outletY - 5, 26, 8);

      // Torque warning pulsing target ring
      if (isTorqueWarn) {
        const wPulse = 0.55 + Math.sin(time * 22) * 0.35;
        ctx.strokeStyle = `rgba(255, 118, 72, ${wPulse})`;
        ctx.lineWidth = 4;
        ctx.setLineDash([10, 7]);
        ctx.beginPath();
        ctx.arc(node.x, node.y, 76, time * 4, time * 4 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Backspin active jagged electric aura
      if (node.backspinActive) {
        ctx.strokeStyle = '#ff574b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        const spikes = 16;
        for (let i = 0; i <= spikes; i++) {
          const a = (i / spikes) * Math.PI * 2 + time * 9;
          const rad = i % 2 === 0 ? 79 : 66;
          const px = node.x + Math.cos(a) * rad;
          const py = node.y + Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // Linked selection highlight halo
      if (isLinked) {
        ctx.strokeStyle = node.backspinActive
          ? 'rgba(244, 86, 75, 0.8)'
          : playerRig.spinning
            ? 'rgba(56, 228, 215, 0.9)'
            : 'rgba(242, 203, 124, 0.5)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(node.x, node.y, 68, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Outer heat warning glow
      if (heatRatio > 0.58) {
        const g = ctx.createRadialGradient(node.x, node.y, 20, node.x, node.y, 82);
        const a = clamp((heatRatio - 0.58) * 0.95, 0, 0.45);
        g.addColorStop(0, `rgba(244, 86, 75, ${a})`);
        g.addColorStop(1, 'rgba(244, 86, 75, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(node.x, node.y, 82, 0, Math.PI * 2);
        ctx.fill();
      }

      // Flywheel backing frame & copper electromagnetic coil wraps
      ctx.fillStyle = '#18313a';
      ctx.beginPath();
      ctx.arc(node.x, node.y, 50, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6c4d1f';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Rotating brass flywheel spokes
      ctx.save();
      ctx.translate(node.x, node.y);
      ctx.rotate(node.angle);
      ctx.strokeStyle = node.backspinActive ? '#ff6d63' : '#e6bc70';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, 42, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 41, Math.sin(a) * 41);
        ctx.stroke();
      }
      ctx.restore();

      // Glass alembic vapor bulb in the center
      ctx.save();
      ctx.beginPath();
      ctx.arc(node.x, node.y, 29, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(7, 25, 32, 0.9)';
      ctx.fill();
      ctx.clip();

      // Rising vapor fractions (cyan pure, amber volatile, violet residue)
      const heatTint = heatRatio > 0.65 ? `rgba(244, 86, 75, ${(heatRatio - 0.6) * 0.85})` : 'rgba(245, 158, 11, 0.14)';
      ctx.fillStyle = heatTint;
      ctx.fillRect(node.x - 30, node.y - 30, 60, 60);

      // Condensing cyan meniscus rises with progress
      const fillH = 58 * (node.condenseProgress / 100);
      if (fillH > 1) {
        const fy = node.y + 29 - fillH;
        const grad = ctx.createLinearGradient(0, fy, 0, node.y + 29);
        grad.addColorStop(0, '#a0fff5');
        grad.addColorStop(1, '#12a3a6');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(node.x - 30, node.y + 30);
        for (let vx = -30; vx <= 30; vx += 6) {
          ctx.lineTo(node.x + vx, fy + Math.sin(vx * 0.2 + node.vaporPhase) * 2.5);
        }
        ctx.lineTo(node.x + 30, node.y + 30);
        ctx.closePath();
        ctx.fill();
      }

      // Floating mini fraction bubbles
      for (let b = 0; b < 3; b++) {
        const bx = node.x + Math.sin(node.vaporPhase + b * 2.1) * 14;
        const by = node.y + 18 - ((node.vaporPhase * 16 + b * 19) % 44);
        ctx.fillStyle = b === 0 ? '#5ef6ea' : b === 1 ? '#fbbf24' : '#c4b5fd';
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        ctx.arc(bx, by, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Bulb outline + specular arc
      ctx.strokeStyle = node.optimal ? '#68fff0' : node.overheating ? '#ff7d73' : '#9ed4dc';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(node.x, node.y, 29, 0, Math.PI * 2);
      ctx.stroke();

      // Vent flash steam ring
      if (node.ventFlash > 0) {
        ctx.strokeStyle = `rgba(223, 246, 248, ${node.ventFlash})`;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(node.x, node.y, 38 + (1 - node.ventFlash) * 24, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Diegetic RPM Arc (left) with Green Optimal Zone
      this._drawRpmGauge(ctx, node.x, node.y, node);

      // Diegetic Heat Arc (right)
      this._drawHeatGauge(ctx, node.x, node.y, node);

      // Compact node label + percentage readout
      ctx.font = '700 11px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e8f6f8';
      ctx.fillText(node.label, node.x, node.y - 68);

      const statusText = node.backspinActive
        ? 'BACKSPIN! HOLD SPACE'
        : node.heat >= THERMAL.CRITICAL_THRESHOLD
          ? 'OVERHEAT! PRESS Q'
          : node.optimal
            ? `CONDENSING ${Math.round(node.condenseProgress)}%`
            : `${Math.round(node.condenseProgress)}% PURE`;

      ctx.font = '700 10px ui-monospace, Consolas, monospace';
      ctx.fillStyle = node.backspinActive || node.heat >= THERMAL.CRITICAL_THRESHOLD
        ? '#ff8e86'
        : node.optimal
          ? '#68fff0'
          : '#9dbdc5';
      ctx.fillText(statusText, node.x, node.y + 72);

      ctx.restore();
    }
  }

  _drawRpmGauge(ctx, cx, cy, node) {
    const r = 58;
    const start = Math.PI * 0.72;
    const end = Math.PI * 1.28;
    const span = end - start;

    // Background arc
    ctx.strokeStyle = 'rgba(20, 46, 56, 0.9)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, r, start, end);
    ctx.stroke();

    // Green optimal band segment
    const optStart = start + (FLYWHEEL.OPTIMAL_MIN / FLYWHEEL.MAX_RPM) * span;
    const optEnd = start + (FLYWHEEL.OPTIMAL_MAX / FLYWHEEL.MAX_RPM) * span;
    ctx.strokeStyle = 'rgba(70, 224, 148, 0.45)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, cy, r, optStart, optEnd);
    ctx.stroke();

    // Active RPM fill
    const ratio = clamp(node.rpm / FLYWHEEL.MAX_RPM, 0, 1);
    const col = node.backspinActive
      ? '#ff5b4e'
      : node.optimal
        ? '#46e094'
        : node.rpm >= FLYWHEEL.OVERDRIVE_THRESHOLD
          ? '#f59e0b'
          : '#38e4d7';
    if (ratio > 0.01) {
      ctx.strokeStyle = col;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r, start, start + ratio * span);
      ctx.stroke();
    }
  }

  _drawHeatGauge(ctx, cx, cy, node) {
    const r = 58;
    const start = Math.PI * 0.28;
    const end = -Math.PI * 0.28;
    const span = start - end;

    // Background arc
    ctx.strokeStyle = 'rgba(20, 46, 56, 0.9)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, r, end, start);
    ctx.stroke();

    // Fill from bottom to top
    const ratio = clamp(node.heat / THERMAL.MAX_HEAT, 0, 1);
    const col = ratio >= 0.85 ? '#ff574b' : ratio >= 0.65 ? '#f59e0b' : '#58c9b9';
    if (ratio > 0.01) {
      ctx.strokeStyle = col;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r, start - ratio * span, start);
      ctx.stroke();
    }
  }

  renderTokens(ctx, tokens, time) {
    for (const token of tokens) {
      if (token.delivered || token.lost) continue;
      ctx.save();

      // Trail
      if (token.trail.length > 1) {
        ctx.strokeStyle = token.anchored ? 'rgba(242, 203, 124, 0.35)' : 'rgba(56, 228, 215, 0.32)';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        token.trail.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
      }

      // Edge danger pulse ring
      if (token.dangerEdge && !token.anchored) {
        const dp = 0.5 + Math.sin(time * 16) * 0.4;
        ctx.strokeStyle = `rgba(245, 158, 11, ${dp})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(token.x, token.y, token.r + 7, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Anchor clamp golden halo
      if (token.anchored) {
        ctx.strokeStyle = '#f2cb7c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(token.x, token.y, token.r + 5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Pure elixir orb body
      const grad = ctx.createRadialGradient(
        token.x - 5,
        token.y - 6,
        2,
        token.x,
        token.y,
        token.r
      );
      grad.addColorStop(0, '#e8fffd');
      grad.addColorStop(0.35, '#59f6e8');
      grad.addColorStop(0.85, '#12a3ac');
      grad.addColorStop(1, '#09525c');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(token.x, token.y, token.r, 0, Math.PI * 2);
      ctx.fill();

      // Brass equatorial band rotates as token rolls
      ctx.save();
      ctx.translate(token.x, token.y);
      ctx.rotate(token.rollAngle);
      ctx.strokeStyle = 'rgba(242, 203, 124, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-token.r + 2, 0);
      ctx.lineTo(token.r - 2, 0);
      ctx.stroke();
      ctx.restore();

      // Outer specular rim
      ctx.strokeStyle = 'rgba(202, 255, 251, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(token.x, token.y, token.r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }
  }

  renderPlayerRig(ctx, rig, nodes, time) {
    ctx.save();

    // Link coil energy beam to nearest alembic node
    const linked = nodes.find((n) => n.id === rig.linkedNodeId);
    if (linked) {
      ctx.save();
      const beamColor = rig.spinning
        ? linked.backspinActive
          ? 'rgba(255, 110, 96, 0.88)'
          : 'rgba(56, 228, 215, 0.85)'
        : rig.anchoring
          ? 'rgba(242, 203, 124, 0.7)'
          : 'rgba(56, 228, 215, 0.22)';
      ctx.strokeStyle = beamColor;
      ctx.lineWidth = rig.spinning ? 5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(rig.x, rig.y + 24);
      const segs = 10;
      for (let i = 1; i < segs; i++) {
        const t = i / segs;
        const bx = rig.x + (linked.x - rig.x) * t;
        const by = (rig.y + 24) + (linked.y - (rig.y + 24)) * t;
        const wobble = rig.spinning ? Math.sin(t * Math.PI * 5 + time * 26) * 7 : 0;
        ctx.lineTo(bx + wobble, by);
      }
      ctx.lineTo(linked.x, linked.y);
      ctx.stroke();
      ctx.restore();
    }

    // Anchor magnetic clamp field below rig
    if (rig.anchoring) {
      const cone = ctx.createLinearGradient(rig.x, rig.y + 24, rig.x, 540);
      cone.addColorStop(0, 'rgba(242, 203, 124, 0.28)');
      cone.addColorStop(1, 'rgba(242, 203, 124, 0.04)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(rig.x - 28, rig.y + 28);
      ctx.lineTo(rig.x + 28, rig.y + 28);
      ctx.lineTo(rig.x + 175, 548);
      ctx.lineTo(rig.x - 175, 548);
      ctx.closePath();
      ctx.fill();
    }

    // Guide pulse shockwave visual
    if (rig.pulseVisual > 0) {
      ctx.strokeStyle = `rgba(56, 228, 215, ${rig.pulseVisual * 0.8})`;
      ctx.lineWidth = 4;
      const rad = 36 + (1 - rig.pulseVisual) * 185;
      ctx.beginPath();
      ctx.arc(rig.x, rig.y + 180, rad, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Rig carriage on overhead rail
    const x = rig.x;
    const y = rig.y;

    // Wheels
    for (const wx of [x - 28, x + 28]) {
      ctx.save();
      ctx.translate(wx, y - 6);
      ctx.rotate(rig.wheelAngle);
      ctx.fillStyle = '#324d57';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.brassBright;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.lineTo(8, 0);
      ctx.stroke();
      ctx.restore();
    }

    // Chassis body
    const bodyGrad = ctx.createLinearGradient(0, y - 2, 0, y + 32);
    bodyGrad.addColorStop(0, '#f2cb7c');
    bodyGrad.addColorStop(0.35, '#c49142');
    bodyGrad.addColorStop(1, '#5e3f16');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.roundRect(x - rig.width / 2, y - 2, rig.width, 28, 8);
    ctx.fill();
    ctx.strokeStyle = '#33220a';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Central dynamo core indicator
    const coreColor = rig.spinning ? '#68fff0' : rig.anchoring ? '#fde047' : '#2a7c87';
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(x, y + 12, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0e2229';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Emitter coil nozzle underneath
    ctx.fillStyle = '#25424c';
    ctx.beginPath();
    ctx.moveTo(x - 16, y + 26);
    ctx.lineTo(x + 16, y + 26);
    ctx.lineTo(x + 10, y + 40);
    ctx.lineTo(x - 10, y + 40);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();
  }
}
