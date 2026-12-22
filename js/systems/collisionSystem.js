import { LOGICAL_WIDTH, PIT_WATER_Y, TOKEN } from '../constants.js';
import { circleCircleIntersect, circleRectIntersect } from '../utils.js';

/**
 * Resolves token collisions with unguarded/guarded ledges, collector vials,
 * other tokens, and the rushing hydroelectric turbine pit water below.
 */
export function resolveTokenCollisions(tokens, ledges, collectors, playerRig, windForce, dt) {
  const delivered = [];
  const lost = [];
  const savedInWind = [];

  for (const token of tokens) {
    if (token.delivered || token.lost) continue;

    token.grounded = false;
    token.dangerEdge = false;

    // 1. Ledge surfaces and optional guard rails
    for (const ledge of ledges) {
      const withinX = token.x + token.r * 0.65 >= ledge.x && token.x - token.r * 0.65 <= ledge.x + ledge.w;
      const topY = ledge.y;

      if (withinX && token.vy >= 0 && token.y + token.r >= topY && token.y - token.r <= topY + 14) {
        token.y = topY - token.r;
        if (Math.abs(token.vy) > 130) {
          token.vy = -token.vy * TOKEN.BOUNCE;
        } else {
          token.vy = 0;
        }
        token.grounded = true;

        // Edge proximity indicator for unguarded ledges
        const nearLeft = !ledge.guardLeft && token.x - ledge.x < 42;
        const nearRight = !ledge.guardRight && (ledge.x + ledge.w) - token.x < 42;
        if (nearLeft || nearRight) {
          token.dangerEdge = true;
        }
      }

      // Guard rail walls on safe sides (primarily Level 1 starter stage)
      const nearVerticalBand = token.y + token.r > ledge.y - 46 && token.y - token.r < ledge.y + ledge.h;
      if (ledge.guardLeft && nearVerticalBand && token.x - token.r < ledge.x + 8 && token.x > ledge.x - 16) {
        token.x = ledge.x + 8 + token.r;
        token.vx = Math.abs(token.vx) * 0.45;
      }
      if (ledge.guardRight && nearVerticalBand && token.x + token.r > ledge.x + ledge.w - 8 && token.x < ledge.x + ledge.w + 16) {
        token.x = ledge.x + ledge.w - 8 - token.r;
        token.vx = -Math.abs(token.vx) * 0.45;
      }
    }

    // 2. Soft magnetic funnel toward nearest collector vial when reasonably close
    for (const col of collectors) {
      const dx = col.centerX - token.x;
      const dy = col.centerY - token.y;
      const d = Math.hypot(dx, dy);

      if (d < 120 && d > 4 && !token.anchored) {
        const pull = (1 - d / 120) * 320;
        token.vx += (dx / d) * pull * dt;
        token.vy += (dy / d) * (pull * 0.45) * dt;
      }

      // Check capture inside collector mouth or body
      if (circleRectIntersect(token.x, token.y, token.r * 0.85, col.x - 4, col.y - 6, col.w + 8, col.h + 6)) {
        token.delivered = true;
        delivered.push({ token, collector: col });
        break;
      }
    }

    if (token.delivered) continue;

    // 3. Player rig gentle guidance aura when horizontally close (cradling toward nearest collector)
    const horizDist = Math.abs(token.x - playerRig.x);
    if (horizDist < 105 && !token.anchored && Math.abs(windForce) < 90 && collectors.length) {
      let nearestCol = collectors[0];
      let bestDist = Infinity;
      for (const col of collectors) {
        const d = Math.abs(col.centerX - token.x);
        if (d < bestDist) {
          bestDist = d;
          nearestCol = col;
        }
      }
      if (bestDist > 24 && token.grounded) {
        const dir = Math.sign(nearestCol.centerX - token.x);
        token.vx += dir * 68 * dt;
      }
    }

    // 4. Bonus detection if player anchors a token near an unguarded edge during a wind gust
    if (token.anchored && token.dangerEdge && Math.abs(windForce) > 90 && !token.savedInWind) {
      token.savedInWind = true;
      savedInWind.push(token);
    }

    // 5. Pit fall / out-of-bounds lose condition for lightweight token
    if (token.y - token.r > PIT_WATER_Y || token.x < -45 || token.x > LOGICAL_WIDTH + 45) {
      token.lost = true;
      lost.push(token);
    }
  }

  // 6. Elastic token-to-token separation so pearls don't overlap awkwardly
  for (let i = 0; i < tokens.length; i++) {
    const a = tokens[i];
    if (a.delivered || a.lost) continue;
    for (let j = i + 1; j < tokens.length; j++) {
      const b = tokens[j];
      if (b.delivered || b.lost) continue;
      if (circleCircleIntersect(a.x, a.y, a.r, b.x, b.y, b.r)) {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.max(0.001, Math.hypot(dx, dy));
        const overlap = (a.r + b.r - d) * 0.5;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;

        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const relVel = rvx * nx + rvy * ny;
        if (relVel < 0) {
          const jImp = -0.65 * relVel;
          a.vx -= jImp * nx;
          a.vy -= jImp * ny;
          b.vx += jImp * nx;
          b.vy += jImp * ny;
        }
      }
    }
  }

  return { delivered, lost, savedInWind };
}
