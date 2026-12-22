import { LOGICAL_WIDTH } from '../constants.js';

/**
 * Draws crisp in-canvas diegetic HUD banners: wind gust warnings, torque alerts,
 * floating feedback popups, and guided Level 1 prompts.
 */
export class HudRenderer {
  constructor() {
    this.popups = [];
  }

  clearPopups() {
    this.popups.length = 0;
  }

  addPopup(x, y, text, color = '#68fff0') {
    this.popups.push({
      x,
      y,
      text,
      color,
      life: 0,
      maxLife: 1.15,
    });
  }

  update(dt) {
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life += dt;
      p.y -= 36 * dt;
      if (p.life >= p.maxLife) {
        this.popups.splice(i, 1);
      }
    }
  }

  render(ctx, state, levelConfig, nodes, tokens, windSystem, torqueSystem, time) {
    // 1. Level 1 Guided Onboarding Banner
    if (levelConfig.guided && state.status === 'playing') {
      const prompt = this._getGuidedPrompt(nodes, tokens, state.elixirsCollected);
      if (prompt) {
        this._drawBanner(ctx, LOGICAL_WIDTH / 2, 74, prompt.text, prompt.color, 0.92);
      }
    }

    // 2. Telegraphed Wind Gust Banner (Level 2)
    if (windSystem.phase === 'warn' || windSystem.phase === 'gust') {
      const dirLabel = windSystem.direction > 0 ? '→ → →' : '← ← ←';
      const text = windSystem.phase === 'warn'
        ? `WIND GUST INCOMING ${dirLabel}  (HOLD SHIFT TO ANCHOR)`
        : `GALE ACTIVE ${dirLabel}  KEEP TOKENS ANCHORED`;
      const col = windSystem.phase === 'warn' ? '#fbbf24' : '#68fff0';
      this._drawBanner(ctx, LOGICAL_WIDTH / 2, 72, text, col, 0.94);

      // Subtle animated directional chevrons near sides
      this._drawWindChevrons(ctx, windSystem.direction, windSystem.phase === 'gust', time);
    }

    // 3. Backspin Torque Spike Banner
    const spikedNode = nodes.find((n) => n.backspinActive);
    if (spikedNode) {
      this._drawBanner(
        ctx,
        LOGICAL_WIDTH / 2,
        112,
        `BACKSPIN TORQUE SPIKE AT ${spikedNode.label} — RUSH & HOLD SPACE!`,
        '#ff7e74',
        0.96
      );
    } else if (torqueSystem.phase === 'warn') {
      const warnNode = nodes.find((n) => n.id === torqueSystem.targetNodeId);
      if (warnNode) {
        this._drawBanner(
          ctx,
          LOGICAL_WIDTH / 2,
          112,
          `TORQUE SURGE BUILDING ON ${warnNode.label}`,
          '#fbbf24',
          0.9
        );
      }
    }

    // 4. Critical thermal warning border vignette
    const maxHeat = nodes.reduce((m, n) => Math.max(m, n.heat), 0);
    if (maxHeat >= 78 && state.status === 'playing') {
      const intensity = Math.min(0.45, ((maxHeat - 78) / 22) * 0.42);
      const pulse = 0.72 + Math.sin(time * 12) * 0.28;
      ctx.save();
      ctx.strokeStyle = `rgba(244, 86, 75, ${intensity * pulse})`;
      ctx.lineWidth = 18;
      ctx.strokeRect(0, 0, LOGICAL_WIDTH, 720);
      ctx.restore();
    }

    // 5. Floating score / event popups
    ctx.save();
    ctx.font = '800 15px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'center';
    for (const p of this.popups) {
      const t = p.life / p.maxLife;
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = '#041217';
      ctx.fillText(p.text, p.x + 1, p.y + 1);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.restore();
  }

  _getGuidedPrompt(nodes, tokens, collected) {
    const hotNode = nodes.find((n) => n.heat >= 68);
    if (hotNode) {
      return { text: `STEP: ${hotNode.label} IS WARM — PRESS [Q] TO VENT HEAT`, color: '#fbbf24' };
    }
    const activeTokens = tokens.filter((t) => !t.delivered && !t.lost);
    if (activeTokens.length > 0) {
      return { text: 'STEP: GUIDE ELIXIR TOKEN RIGHT TO THE PURE VIAL ([E] PULSE)', color: '#68fff0' };
    }
    if (collected === 0) {
      return { text: 'STEP 1: MOVE UNDER NODE α & HOLD [SPACE] (OR CLICK) TO CONDENSE', color: '#8ff9ef' };
    }
    if (collected < 3) {
      return { text: `PURE ELIXIRS ${collected}/3 — KEEP RPM IN THE GREEN ARC!`, color: '#46e094' };
    }
    return null;
  }

  _drawBanner(ctx, cx, cy, text, accentColor, alpha = 0.9) {
    ctx.save();
    ctx.font = '700 13px ui-monospace, Consolas, monospace';
    const textW = ctx.measureText(text).width;
    const padX = 20;
    const bw = textW + padX * 2;
    const bh = 30;

    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(6, 20, 26, 0.88)';
    ctx.beginPath();
    ctx.roundRect(cx - bw / 2, cy - bh / 2, bw, bh, 8);
    ctx.fill();

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = accentColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, cy + 0.5);
    ctx.restore();
  }

  _drawWindChevrons(ctx, dir, active, time) {
    ctx.save();
    const alpha = active ? 0.42 : 0.24;
    ctx.strokeStyle = active ? `rgba(104, 255, 240, ${alpha})` : `rgba(251, 191, 36, ${alpha})`;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const shift = ((time * (active ? 190 : 75)) % 60) * dir;
    for (let y = 390; y <= 500; y += 55) {
      for (const baseX of [70, LOGICAL_WIDTH - 70]) {
        const x = baseX + shift * 0.4;
        ctx.beginPath();
        ctx.moveTo(x - 10 * dir, y - 14);
        ctx.lineTo(x + 8 * dir, y);
        ctx.lineTo(x - 10 * dir, y + 14);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}
