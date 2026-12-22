import {
  FIXED_DT,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  MAX_FRAME_DT,
  PIT_WATER_Y,
  RIG,
  SCORE,
  TOKEN,
} from './constants.js';
import { SoundEngine } from './audio.js';
import { getLevelConfig } from './levels.js';
import { ParticleSystem } from './particles.js';
import { PlayerRig } from './entities/playerRig.js';
import { AlembicNode } from './entities/alembicNode.js';
import { ElixirToken } from './entities/elixirToken.js';
import { CollectorVial } from './entities/collectorVial.js';
import { WindSystem } from './systems/windSystem.js';
import { TorqueSystem } from './systems/torqueSystem.js';
import { resolveTokenCollisions } from './systems/collisionSystem.js';
import { BackgroundRenderer } from './renderer/backgroundRenderer.js';
import { EntityRenderer } from './renderer/entityRenderer.js';
import { HudRenderer } from './renderer/hudRenderer.js';
import { InputController } from './input.js';
import { GameState } from './state.js';
import { dist } from './utils.js';

export class GameEngine {
  constructor(canvas, onHudUpdate) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onHudUpdate = onHudUpdate;

    this.state = new GameState();
    this.sound = new SoundEngine();
    this.particles = new ParticleSystem();
    this.windSystem = new WindSystem();
    this.torqueSystem = new TorqueSystem();
    this.bgRenderer = new BackgroundRenderer();
    this.entityRenderer = new EntityRenderer();
    this.hudRenderer = new HudRenderer();

    this.levelConfig = getLevelConfig(1);
    this.playerRig = new PlayerRig(this.levelConfig.playerStartX);
    this.nodes = [];
    this.collectors = [];
    this.tokens = [];

    this.accumulator = 0;
    this.lastTime = 0;
    this.renderTime = 0;
    this.hudSyncTimer = 0;
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.hitstopTimer = 0;
    this.rafId = null;

    this.input = new InputController(canvas, {
      onVent: (px, py) => this.handleVent(px, py),
      onPulse: () => this.handlePulse(),
      onRestart: () => this.restartLevel(),
      onPauseToggle: () => this.togglePause(),
      onMuteToggle: () => this.toggleMute(),
      onSelectLevel: (id) => this.selectAndStartLevel(id),
      onPointerInteract: (px, py) => this.handlePointerInteract(px, py),
      onConfirm: () => {
        if (this.state.status === 'title') this.startLevel(this.levelConfig.id);
        else if (this.state.status === 'win') this.nextLevel();
        else if (this.state.status === 'lose') this.restartLevel();
      },
    });

    this.loadScene(1, true);
    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());
  }

  handleResize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(LOGICAL_WIDTH * dpr);
    this.canvas.height = Math.round(LOGICAL_HEIGHT * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  start() {
    this.lastTime = performance.now();
    const tick = (now) => {
      const rawDt = Math.min(MAX_FRAME_DT, Math.max(0, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.accumulator += rawDt;

      while (this.accumulator >= FIXED_DT) {
        this.step(FIXED_DT);
        this.accumulator -= FIXED_DT;
      }

      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  loadScene(levelId, stayOnTitle = false) {
    this.levelConfig = getLevelConfig(levelId);
    this.nodes = this.levelConfig.nodes.map((def) => new AlembicNode(def));
    this.collectors = this.levelConfig.collectors.map((def) => new CollectorVial(def));
    this.tokens = [];
    this.playerRig.reset(this.levelConfig.playerStartX);
    this.particles.clear();
    this.hudRenderer.clearPopups();
    this.windSystem.configure(this.levelConfig.wind);
    this.torqueSystem.configure(this.levelConfig.torque);
    this.shakeTime = 0;
    this.hitstopTimer = 0;

    if (stayOnTitle) {
      this.state.status = 'title';
      this.state.levelId = this.levelConfig.id;
      this.state.targetElixirs = this.levelConfig.targetElixirs;
      this.state.elixirsCollected = 0;
      this.state.integrity = this.levelConfig.startingIntegrity;
      this.state.maxIntegrity = this.levelConfig.startingIntegrity;
    } else {
      this.state.startLevel(this.levelConfig);
    }

    this._emitHud(true);
  }

  startLevel(levelId = this.levelConfig.id) {
    this.sound.unlock();
    this.loadScene(levelId, false);
    this.canvas.focus();
  }

  selectAndStartLevel(levelId) {
    this.sound.unlock();
    if (this.state.status === 'title') {
      this.loadScene(levelId, true);
    } else {
      this.loadScene(levelId, false);
    }
  }

  restartLevel() {
    this.sound.unlock();
    this.loadScene(this.levelConfig.id, false);
    this.canvas.focus();
  }

  nextLevel() {
    const nextId = this.levelConfig.id === 1 ? 2 : 1;
    this.startLevel(nextId);
  }

  returnToMenu() {
    this.loadScene(this.levelConfig.id, true);
  }

  togglePause() {
    if (this.state.togglePause()) {
      this._emitHud(true);
    }
  }

  toggleMute() {
    this.sound.unlock();
    this.sound.toggleMute();
    this._emitHud(true);
  }

  triggerShake(intensity = 7, duration = 0.28) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  handlePointerInteract(px, py) {
    this.sound.unlock();
    if (this.state.status !== 'playing') return;

    // Clicking near a node snaps target right above it
    const clickedNode = this.nodes.find((n) => dist(px, py, n.x, n.y) <= n.hitRadius + 16);
    if (clickedNode) {
      this.playerRig.setTargetX(clickedNode.x);
    } else {
      this.playerRig.setTargetX(px);
    }
  }

  handleVent(px, py) {
    this.sound.unlock();
    if (this.state.status !== 'playing') return;

    let target = null;
    if (typeof px === 'number' && typeof py === 'number') {
      target = this.nodes.find((n) => dist(px, py, n.x, n.y) <= n.hitRadius + 18);
    }
    if (!target && this.playerRig.linkedNodeId) {
      target = this.nodes.find((n) => n.id === this.playerRig.linkedNodeId);
    }
    if (!target) {
      // Fallback: vent the hottest node so the key always feels helpful
      target = [...this.nodes].sort((a, b) => b.heat - a.heat)[0];
    }

    if (target) {
      const result = target.vent();
      if (result.vented) {
        this.sound.playVent();
        this.particles.emitSteam(target.x, target.y - 34, 16, 65, 160);
        this.particles.emitRing(target.x, target.y, 24, 88, '#dff6f8', 0.35);
        if (result.wasHot) {
          this.state.addScore(SCORE.VENT_SAFE);
          this.hudRenderer.addPopup(target.x, target.y - 54, `VENTED! +${SCORE.VENT_SAFE}`, '#8ff9ef');
        } else {
          this.hudRenderer.addPopup(target.x, target.y - 54, 'STEAM VENT', '#cfeef2');
        }
      }
    }
  }

  handlePulse() {
    this.sound.unlock();
    if (this.state.status !== 'playing') return;
    if (!this.playerRig.triggerPulse()) return;

    this.sound.playPulse();
    this.particles.emitRing(this.playerRig.x, this.playerRig.y + 190, 26, 210, '#38e4d7', 0.42);

    let nudgedCount = 0;
    for (const token of this.tokens) {
      if (token.delivered || token.lost) continue;
      if (Math.abs(token.x - this.playerRig.x) <= RIG.PULSE_RANGE) {
        // Smart directional nudge toward nearest collector vial
        let nearest = this.collectors[0];
        let bestDist = Infinity;
        for (const col of this.collectors) {
          const d = Math.abs(col.centerX - token.x);
          if (d < bestDist) {
            bestDist = d;
            nearest = col;
          }
        }
        if (nearest) {
          const dir = Math.sign(nearest.centerX - token.x) || 1;
          token.vx += dir * TOKEN.PULSE_FORCE;
          token.vy -= 145;
          this.particles.emitDroplets(token.x, token.y, '#68fff0', 6, 110);
          nudgedCount += 1;
        }
      }
    }

    if (nudgedCount > 0) {
      this.hudRenderer.addPopup(this.playerRig.x, this.playerRig.y + 92, 'GUIDE PULSE!', '#68fff0');
    }
  }

  _findLinkedNode() {
    let best = null;
    let bestDist = RIG.INTERACT_RANGE;
    for (const node of this.nodes) {
      const d = Math.abs(node.x - this.playerRig.x);
      if (d < bestDist) {
        bestDist = d;
        best = node;
      }
    }
    return best;
  }

  step(dt) {
    this.renderTime += dt;

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime === 0) this.shakeIntensity = 0;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    // Gentle living attract animation on the title screen
    if (this.state.status === 'title') {
      this.bgRenderer.update(dt, 0.12);
      for (const n of this.nodes) {
        n.angle += 0.9 * dt;
        n.vaporPhase += 2.2 * dt;
      }
      this.sound.updateContinuous(0, 0, false);
      return;
    }

    if (this.state.status !== 'playing') {
      this.bgRenderer.update(dt * 0.35, 0);
      this.particles.update(dt, 0);
      this.hudRenderer.update(dt);
      this.sound.updateContinuous(0, 0, false);
      return;
    }

    // Active gameplay update
    this.state.elapsed += dt;

    const axis = this.input.getMoveAxis();
    if (this.input.pointerDown && Math.abs(axis) < 0.01) {
      this.playerRig.setTargetX(this.input.pointerX);
    }

    const wantSpin = this.input.isSpinHeld();
    const wantAnchor = this.input.isAnchorHeld();
    this.playerRig.update(dt, axis, wantSpin, wantAnchor);

    const linkedNode = this._findLinkedNode();
    this.playerRig.linkedNodeId = linkedNode ? linkedNode.id : null;

    // Wind & torque systems
    this.windSystem.update(dt, this.particles, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    this.bgRenderer.update(dt, this.windSystem.normalizedStrength);

    const torqueEvent = this.torqueSystem.update(dt, this.nodes);
    if (torqueEvent.warnStartedNode) {
      this.particles.emitSparks(torqueEvent.warnStartedNode.x, torqueEvent.warnStartedNode.y, '#fbbf24', 10);
    }
    if (torqueEvent.spikedNode) {
      const sn = torqueEvent.spikedNode;
      this.sound.playTorqueSpike();
      this.triggerShake(9, 0.34);
      this.hitstopTimer = 0.04;
      this.particles.emitSparks(sn.x, sn.y, '#ff5b4e', 24);
      this.hudRenderer.addPopup(sn.x, sn.y - 58, 'BACKSPIN SPIKE!', '#ff7a70');
    }

    // Update alembic nodes
    let maxRpmRatio = 0;
    let anyCritical = false;
    for (const node of this.nodes) {
      const isDriven = wantSpin && linkedNode?.id === node.id;
      const result = node.update(dt, isDriven, wantAnchor);
      this.state.recordHeat(node.heat);
      maxRpmRatio = Math.max(maxRpmRatio, Math.max(0, node.rpm) / 100);

      if (node.heat >= 84) {
        anyCritical = true;
        if (Math.random() < 0.35) {
          this.particles.emitSteam(node.x, node.y - 26, 1, 20, 90);
        }
      }

      if (result.stabilized) {
        this.sound.playStabilize();
        this.state.addScore(SCORE.STABILIZE_SPIKE);
        this.particles.emitSparks(node.x, node.y, '#68fff0', 18);
        this.hudRenderer.addPopup(node.x, node.y - 58, `STABILIZED! +${SCORE.STABILIZE_SPIKE}`, '#46e094');
      }

      if (result.condensed) {
        this.sound.playCondense();
        const tok = new ElixirToken(
          node.outletX,
          node.outletY,
          node.ejectVx + (Math.random() - 0.5) * 28,
          TOKEN.SPAWN_SPEED_Y,
          node.id
        );
        this.tokens.push(tok);
        this.state.addScore(SCORE.CONDENSE_PURE);
        this.particles.emitDroplets(node.outletX, node.outletY, '#59f6e8', 14, 145);
        this.hudRenderer.addPopup(node.x, node.y + 44, `PURE ELIXIR! +${SCORE.CONDENSE_PURE}`, '#68fff0');
      }

      if (result.meltedDown) {
        this.sound.playLose();
        this.triggerShake(14, 0.5);
        this.particles.emitSparks(node.x, node.y, '#ff5b4e', 34);
        this.particles.emitSteam(node.x, node.y, 26, 110, 180);
        this.state.failStage(`${node.label} overheated past critical thermal limits! Remember to press Q to vent.`);
        this._emitHud(true);
        return;
      }
    }

    if (anyCritical) {
      this.sound.playOverheatTick();
    }

    // Update lightweight elixir tokens
    const windForce = this.windSystem.force;
    for (const token of this.tokens) {
      const anchoredByRig = wantAnchor && Math.abs(token.x - this.playerRig.x) <= RIG.ANCHOR_RANGE;
      token.update(dt, windForce, anchoredByRig);
    }

    // Resolve collisions
    const colResult = resolveTokenCollisions(
      this.tokens,
      this.levelConfig.ledges,
      this.collectors,
      this.playerRig,
      windForce,
      dt
    );

    for (const item of colResult.savedInWind) {
      this.state.addScore(SCORE.SAVED_TOKEN_WIND);
      this.hudRenderer.addPopup(item.x, item.y - 24, `SAVED! +${SCORE.SAVED_TOKEN_WIND}`, '#f2cb7c');
    }

    for (const item of colResult.delivered) {
      this.state.elixirsCollected += 1;
      this.state.addScore(SCORE.DELIVER_ELIXIR);
      const ratio = this.state.elixirsCollected / this.state.targetElixirs;
      item.collector.registerCapture(ratio);
      this.collectors.forEach((c) => {
        c.fillLevel = Math.min(1, ratio);
      });
      this.sound.playDeliver();
      this.particles.emitDroplets(item.collector.centerX, item.collector.mouthY, '#74f6ea', 20, 175);
      this.particles.emitRing(item.collector.centerX, item.collector.centerY, 16, 78, '#46e094', 0.45);
      this.hudRenderer.addPopup(
        item.collector.centerX,
        item.collector.y - 18,
        `ISOLATED! +${SCORE.DELIVER_ELIXIR}`,
        '#46e094'
      );

      if (this.state.elixirsCollected >= this.state.targetElixirs) {
        this.sound.playWin();
        this.state.completeStage(this.levelConfig);
        this._emitHud(true);
        return;
      }
    }

    for (const lostTok of colResult.lost) {
      this.sound.playSplash();
      this.triggerShake(10, 0.3);
      this.particles.emitSplash(
        Math.max(40, Math.min(LOGICAL_WIDTH - 40, lostTok.x)),
        PIT_WATER_Y
      );
      this.state.integrity = Math.max(0, this.state.integrity - 1);
      this.hudRenderer.addPopup(
        Math.max(70, Math.min(LOGICAL_WIDTH - 70, lostTok.x)),
        PIT_WATER_Y - 40,
        'TOKEN LOST!',
        '#ff7e74'
      );

      if (this.state.integrity <= 0) {
        this.sound.playLose();
        this.state.failStage('All reserve elixir tokens were blown off the unguarded ledges into the turbine pit!');
        this._emitHud(true);
        return;
      }
    }

    // Prune settled tokens
    this.tokens = this.tokens.filter((t) => !t.delivered && !t.lost);

    // Update collectors, particles, and HUD popups
    for (const col of this.collectors) col.update(dt);
    this.particles.update(dt, windForce);
    this.hudRenderer.update(dt);
    this.sound.updateContinuous(maxRpmRatio, this.windSystem.normalizedStrength, true);

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      this._emitHud(false);
    }
  }

  _emitHud(force) {
    if (!this.onHudUpdate) return;
    const anySpiked = this.nodes.some((n) => n.backspinActive);
    this.onHudUpdate({
      force,
      status: this.state.status,
      levelId: this.state.levelId,
      levelCode: this.levelConfig.code,
      levelName: this.levelConfig.name,
      tip: this.levelConfig.tip,
      elixirsCollected: this.state.elixirsCollected,
      targetElixirs: this.state.targetElixirs,
      integrity: this.state.integrity,
      maxIntegrity: this.state.maxIntegrity,
      score: this.state.score,
      elapsed: this.state.elapsed,
      peakHeat: this.state.peakHeat,
      grade: this.state.grade,
      loseReason: this.state.loseReason,
      muted: this.sound.muted,
      windPhase: this.windSystem.phase,
      windDirection: this.windSystem.direction,
      torqueStatus: anySpiked ? 'spike' : this.torqueSystem.phase === 'warn' ? 'warn' : 'steady',
    });
  }

  render() {
    const ctx = this.ctx;
    ctx.save();

    if (this.shakeTime > 0 && this.shakeIntensity > 0) {
      const mag = this.shakeIntensity * (this.shakeTime / 0.35);
      const sx = (Math.random() - 0.5) * mag * 2;
      const sy = (Math.random() - 0.5) * mag * 2;
      ctx.translate(sx, sy);
    }

    this.bgRenderer.render(ctx, this.levelConfig, this.nodes, this.windSystem);
    this.entityRenderer.renderLedges(ctx, this.levelConfig.ledges, this.renderTime);
    this.entityRenderer.renderCollectors(ctx, this.collectors, this.renderTime);
    this.entityRenderer.renderAlembicNodes(ctx, this.nodes, this.torqueSystem, this.playerRig, this.renderTime);
    this.entityRenderer.renderTokens(ctx, this.tokens, this.renderTime);
    this.entityRenderer.renderPlayerRig(ctx, this.playerRig, this.nodes, this.renderTime);
    this.particles.render(ctx);
    this.hudRenderer.render(
      ctx,
      this.state,
      this.levelConfig,
      this.nodes,
      this.tokens,
      this.windSystem,
      this.torqueSystem,
      this.renderTime
    );

    ctx.restore();
  }
}
