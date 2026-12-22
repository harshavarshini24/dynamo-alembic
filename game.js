(() => {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;

  // Overlays & controls
  const overlayStart = document.getElementById('overlay-start');
  const overlayPause = document.getElementById('overlay-pause');
  const overlayWin = document.getElementById('overlay-win');
  const overlayLose = document.getElementById('overlay-lose');

  const btnMute = document.getElementById('btn-mute');
  const btnPause = document.getElementById('btn-pause');
  const btnRestart = document.getElementById('btn-restart');
  const btnStartL1 = document.getElementById('btn-start-l1');
  const btnStartL2 = document.getElementById('btn-start-l2');
  const btnResume = document.getElementById('btn-resume');
  const btnPauseMenu = document.getElementById('btn-pause-menu');
  const btnNextLevel = document.getElementById('btn-next-level');
  const btnWinRestart = document.getElementById('btn-win-restart');
  const btnLoseRestart = document.getElementById('btn-lose-restart');
  const btnLoseMenu = document.getElementById('btn-lose-menu');

  const winTitle = document.getElementById('win-title');
  const winSummary = document.getElementById('win-summary');
  const winElixirs = document.getElementById('win-elixirs');
  const winScore = document.getElementById('win-score');
  const winHeat = document.getElementById('win-heat');

  const loseTitle = document.getElementById('lose-title');
  const loseSummary = document.getElementById('lose-summary');
  const loseElixirs = document.getElementById('lose-elixirs');
  const loseScore = document.getElementById('lose-score');
  const loseLost = document.getElementById('lose-lost');

  // Audio synthesizer (Web Audio API)
  const AudioFX = {
    ctx: null,
    muted: false,
    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    },
    tone(freq, dur = 0.12, type = 'sine', vol = 0.08, slide = 0) {
      const ac = this.ensure();
      if (!ac) return;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ac.currentTime + dur);
      gain.gain.setValueAtTime(vol, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    },
    condense() { this.tone(520, 0.11, 'triangle', 0.07, 180); },
    deposit() { this.tone(660, 0.16, 'sine', 0.09, 240); },
    cool() { this.tone(240, 0.22, 'sawtooth', 0.04, -120); },
    warn() { this.tone(190, 0.18, 'square', 0.05, -35); },
    win() {
      this.tone(523, 0.18, 'triangle', 0.09);
      setTimeout(() => this.tone(659, 0.18, 'triangle', 0.09), 110);
      setTimeout(() => this.tone(784, 0.3, 'triangle', 0.1), 220);
    },
    lose() {
      this.tone(260, 0.22, 'sawtooth', 0.08, -110);
      setTimeout(() => this.tone(180, 0.35, 'sawtooth', 0.08, -90), 180);
    }
  };

  // Elixir definitions
  const ELIXIRS = {
    cyan: { name: 'Azure Vapor', color: '#38e4ff', dark: '#0e5868', glow: 'rgba(56,228,255,0.45)' },
    emerald: { name: 'Verdant Vapor', color: '#39e59f', dark: '#0f5c3d', glow: 'rgba(57,229,159,0.45)' },
    violet: { name: 'Aether Vapor', color: '#b688ff', dark: '#48287a', glow: 'rgba(182,136,255,0.45)' },
    volatile: { name: 'Slag Fume', color: '#ff8a3d', dark: '#70300e', glow: 'rgba(255,138,61,0.5)' }
  };

  // Level definitions
  const LEVELS = [
    {
      id: 1,
      name: 'Level 1: Calm Turbine Pit',
      subtitle: 'Guided starter stage — condense pure elixirs & keep flasks cool.',
      targetElixirs: 6,
      maxLostTokens: 4,
      vaporInterval: 1.55,
      vaporTypes: ['cyan', 'emerald'],
      volatileChance: 0.12,
      heatRate: 21,
      passiveCool: 8.5,
      ventCool: 52,
      windEnabled: false,
      windInterval: 99,
      backspinEnabled: false,
      backspinInterval: 99,
      flasks: [
        { type: 'cyan', x: 300, y: 462, width: 92 },
        { type: 'emerald', x: 660, y: 462, width: 92 }
      ],
      ledges: [
        { x: 140, y: 444, w: 680, guardedLeft: true, guardedRight: true }
      ]
    },
    {
      id: 2,
      name: 'Level 2: Multi-Node Turbine Pit',
      subtitle: 'Wind gusts push tokens off unguarded ledges & backspin torque spikes hit!',
      targetElixirs: 12,
      maxLostTokens: 3,
      vaporInterval: 1.05,
      vaporTypes: ['cyan', 'emerald', 'violet'],
      volatileChance: 0.24,
      heatRate: 28,
      passiveCool: 7.5,
      ventCool: 56,
      windEnabled: true,
      windInterval: 7.5,
      backspinEnabled: true,
      backspinInterval: 9.5,
      flasks: [
        { type: 'cyan', x: 220, y: 462, width: 84 },
        { type: 'emerald', x: 480, y: 462, width: 84 },
        { type: 'violet', x: 740, y: 462, width: 84 }
      ],
      ledges: [
        { x: 110, y: 444, w: 740, guardedLeft: false, guardedRight: false }
      ]
    }
  ];

  // Game state
  const state = {
    mode: 'menu', // menu | playing | paused | win | lose
    levelIndex: 0,
    time: 0,
    score: 0,
    elixirsCollected: 0,
    tokensLost: 0,
    peakHeat: 0,
    turbineAngle: 0,
    screenShake: 0,
    vaporTimer: 0,
    hintTimer: 6,
    wind: { timer: 0, active: false, telegraph: false, dir: 1, strength: 0, duration: 0 },
    backspin: { timer: 0, active: false, telegraph: false, dir: 1, duration: 0 },
    player: {
      x: W / 2,
      y: 292,
      vx: 0,
      width: 96,
      height: 54,
      coilAngle: 0,
      condensing: false,
      venting: false,
      heat: 0,
      charge: 0
    },
    flasks: [],
    vapors: [],
    tokens: [],
    particles: [],
    floats: [],
    windLines: []
  };

  // Input state
  const input = {
    left: false,
    right: false,
    condense: false,
    vent: false,
    pointerActive: false,
    pointerX: W / 2
  };

  // Helper utilities
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const rand = (a, b) => a + Math.random() * (b - a);

  function setOverlay(which) {
    [overlayStart, overlayPause, overlayWin, overlayLose].forEach(el => el.classList.remove('active'));
    if (which) which.classList.add('active');
  }

  function loadLevel(idx) {
    const cfg = LEVELS[idx];
    state.levelIndex = idx;
    state.mode = 'playing';
    state.time = 0;
    state.score = 0;
    state.elixirsCollected = 0;
    state.tokensLost = 0;
    state.peakHeat = 0;
    state.screenShake = 0;
    state.vaporTimer = 0.4;
    state.hintTimer = 7.5;

    state.wind = {
      timer: cfg.windEnabled ? cfg.windInterval : 99,
      active: false,
      telegraph: false,
      dir: Math.random() < 0.5 ? -1 : 1,
      strength: 0,
      duration: 0
    };
    state.backspin = {
      timer: cfg.backspinEnabled ? cfg.backspinInterval : 99,
      active: false,
      telegraph: false,
      dir: 1,
      duration: 0
    };

    state.player = {
      x: W / 2,
      y: 288,
      vx: 0,
      width: 98,
      height: 54,
      coilAngle: 0,
      condensing: false,
      venting: false,
      heat: 0,
      charge: 0
    };

    state.flasks = cfg.flasks.map(f => ({
      ...f,
      heat: 0,
      fill: 0,
      pulse: 0
    }));

    state.vapors = [];
    state.tokens = [];
    state.particles = [];
    state.floats = [];
    state.windLines = [];

    setOverlay(null);
    btnPause.textContent = '⏸ Pause';
  }

  function spawnParticles(x, y, color, count = 10, speed = 90) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(speed * 0.25, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 20,
        r: rand(2, 4.5),
        life: rand(0.35, 0.8),
        maxLife: 0.8,
        color
      });
    }
  }

  function addFloat(x, y, text, color) {
    state.floats.push({ x, y, text, color, life: 1.1 });
  }

  function spawnVapor(cfg) {
    const isVolatile = Math.random() < cfg.volatileChance;
    const type = isVolatile
      ? 'volatile'
      : cfg.vaporTypes[Math.floor(Math.random() * cfg.vaporTypes.length)];
    const margin = 120;
    state.vapors.push({
      type,
      x: rand(margin, W - margin),
      y: H - 56,
      vx: rand(-16, 16),
      vy: rand(-58, -42),
      r: isVolatile ? 16 : 18,
      wobble: Math.random() * Math.PI * 2,
      condensed: 0
    });
  }

  function triggerWin() {
    const cfg = LEVELS[state.levelIndex];
    state.mode = 'win';
    AudioFX.win();
    winTitle.textContent = state.levelIndex < LEVELS.length - 1 ? 'Level 1 Cleared!' : 'Victory — Master Distiller!';
    winSummary.textContent = state.levelIndex < LEVELS.length - 1
      ? 'Calm pit mastered. Ready for wind gusts & backspin torque spikes?'
      : 'You conquered the hydroelectric turbine pits and isolated every pure elixir!';
    winElixirs.textContent = `${state.elixirsCollected}/${cfg.targetElixirs}`;
    winScore.textContent = Math.round(state.score);
    winHeat.textContent = `${Math.round(state.peakHeat)}%`;
    btnNextLevel.style.display = state.levelIndex < LEVELS.length - 1 ? 'inline-block' : 'none';
    setOverlay(overlayWin);
  }

  function triggerLose(reason) {
    state.mode = 'lose';
    AudioFX.lose();
    loseTitle.textContent = reason === 'heat' ? 'Flask Overheated!' : 'Tokens Lost to Turbine Pit!';
    loseSummary.textContent = reason === 'heat'
      ? 'Use Shift / S / Right-Click to vent heat before a flask hits 100%.'
      : 'Guard lightweight elixir tokens against wind gusts along the unguarded ledges.';
    loseElixirs.textContent = state.elixirsCollected;
    loseScore.textContent = Math.round(state.score);
    loseLost.textContent = state.tokensLost;
    setOverlay(overlayLose);
  }

  function update(dt) {
    const cfg = LEVELS[state.levelIndex];
    state.time += dt;
    state.turbineAngle += dt * (cfg.id === 1 ? 1.0 : 1.75);
    if (state.screenShake > 0) state.screenShake = Math.max(0, state.screenShake - dt * 18);
    if (state.hintTimer > 0) state.hintTimer = Math.max(0, state.hintTimer - dt);

    // Wind gust cycle (Level 2)
    if (cfg.windEnabled) {
      state.wind.timer -= dt;
      if (!state.wind.active && !state.wind.telegraph && state.wind.timer <= 2.0) {
        state.wind.telegraph = true;
        state.wind.dir = Math.random() < 0.5 ? -1 : 1;
        AudioFX.warn();
      }
      if (!state.wind.active && state.wind.timer <= 0) {
        state.wind.active = true;
        state.wind.telegraph = false;
        state.wind.duration = 2.6;
        state.wind.strength = 135;
      }
      if (state.wind.active) {
        state.wind.duration -= dt;
        if (Math.random() < 0.65) {
          state.windLines.push({
            x: state.wind.dir > 0 ? -30 : W + 30,
            y: rand(120, 445),
            len: rand(45, 95),
            sp: rand(460, 680) * state.wind.dir,
            alpha: rand(0.25, 0.55)
          });
        }
        if (state.wind.duration <= 0) {
          state.wind.active = false;
          state.wind.strength = 0;
          state.wind.timer = cfg.windInterval;
        }
      }
    }

    // Backspin torque spike cycle (Level 2)
    if (cfg.backspinEnabled) {
      state.backspin.timer -= dt;
      if (!state.backspin.active && !state.backspin.telegraph && state.backspin.timer <= 1.8) {
        state.backspin.telegraph = true;
        state.backspin.dir = Math.random() < 0.5 ? -1 : 1;
        AudioFX.warn();
      }
      if (!state.backspin.active && state.backspin.timer <= 0) {
        state.backspin.active = true;
        state.backspin.telegraph = false;
        state.backspin.duration = 2.2;
        state.screenShake = 6;
        addFloat(state.player.x, state.player.y - 44, 'BACKSPIN TORQUE!', '#ff8a3d');
      }
      if (state.backspin.active) {
        state.backspin.duration -= dt;
        if (state.backspin.duration <= 0) {
          state.backspin.active = false;
          state.backspin.timer = cfg.backspinInterval;
        }
      }
    }

    // Update wind lines
    for (let i = state.windLines.length - 1; i >= 0; i--) {
      const wl = state.windLines[i];
      wl.x += wl.sp * dt;
      if (wl.x < -120 || wl.x > W + 120) state.windLines.splice(i, 1);
    }

    // Player movement
    const p = state.player;
    const moveSpeed = 380;
    let targetVx = 0;
    if (input.left) targetVx -= moveSpeed;
    if (input.right) targetVx += moveSpeed;
    if (!input.left && !input.right && input.pointerActive) {
      const dx = input.pointerX - p.x;
      targetVx = clamp(dx * 7.5, -moveSpeed, moveSpeed);
    }
    if (state.backspin.active) {
      targetVx += state.backspin.dir * 165;
    }
    p.vx += (targetVx - p.vx) * Math.min(1, dt * 11);
    p.x = clamp(p.x + p.vx * dt, 90, W - 90);

    p.condensing = input.condense;
    p.venting = input.vent;

    // Flywheel-coil spin
    const spinTarget = p.condensing ? (state.backspin.active ? -13 : 14) : (p.venting ? -5 : 2.2);
    p.coilAngle += spinTarget * dt;

    // Heat management
    if (p.condensing) {
      p.heat += cfg.heatRate * dt;
    } else if (p.venting) {
      p.heat -= cfg.ventCool * dt;
      if (Math.random() < 0.45) {
        spawnParticles(p.x + rand(-28, 28), p.y - 10, '#bfefff', 1, 55);
      }
    } else {
      p.heat -= cfg.passiveCool * dt;
    }
    p.heat = clamp(p.heat, 0, 100);
    state.peakHeat = Math.max(state.peakHeat, p.heat);

    // Nearest flask receives subtle heat transfer when condensing
    let nearestFlask = state.flasks[0];
    let bestDist = Infinity;
    for (const f of state.flasks) {
      f.pulse = Math.max(0, f.pulse - dt * 2.5);
      const d = Math.abs(f.x - p.x);
      if (d < bestDist) {
        bestDist = d;
        nearestFlask = f;
      }
      if (p.venting && d < 170) {
        f.heat = Math.max(0, f.heat - cfg.ventCool * 0.85 * dt);
      } else {
        f.heat = Math.max(0, f.heat - cfg.passiveCool * 0.8 * dt);
      }
      state.peakHeat = Math.max(state.peakHeat, f.heat);
    }
    if (p.condensing && nearestFlask && bestDist < 175) {
      nearestFlask.heat = Math.min(100, nearestFlask.heat + cfg.heatRate * 0.55 * dt);
      state.peakHeat = Math.max(state.peakHeat, nearestFlask.heat);
    }

    if (p.heat >= 100 || state.flasks.some(f => f.heat >= 100)) {
      triggerLose('heat');
      return;
    }

    // Spawn vapors
    state.vaporTimer -= dt;
    if (state.vaporTimer <= 0) {
      spawnVapor(cfg);
      state.vaporTimer = cfg.vaporInterval * rand(0.75, 1.25);
    }

    // Update vapors
    for (let i = state.vapors.length - 1; i >= 0; i--) {
      const v = state.vapors[i];
      v.wobble += dt * 2.6;
      v.x += (v.vx + Math.sin(v.wobble) * 18) * dt;
      v.y += v.vy * dt;

      if (state.wind.active) {
        v.x += state.wind.dir * 55 * dt;
      }

      // Alembic condenser pull field
      const dx = p.x - v.x;
      const dy = p.y - v.y;
      const dist = Math.hypot(dx, dy);
      if (p.condensing && dist < 138) {
        const pull = state.backspin.active ? -0.9 : 1.0;
        v.x += (dx / Math.max(1, dist)) * 185 * pull * dt;
        v.y += (dy / Math.max(1, dist)) * 185 * pull * dt;
        v.condensed += dt * (state.backspin.active ? 0.8 : 2.1);

        if (v.condensed >= 0.42 || dist < 34) {
          if (v.type === 'volatile') {
            p.heat = Math.min(100, p.heat + 18);
            if (nearestFlask) nearestFlask.heat = Math.min(100, nearestFlask.heat + 14);
            state.screenShake = 7;
            spawnParticles(v.x, v.y, ELIXIRS.volatile.color, 14, 120);
            addFloat(v.x, v.y - 16, 'SLAG SPIKE! +HEAT', '#ff8a3d');
            AudioFX.warn();
          } else {
            // Condense into lightweight Elixir Token
            state.tokens.push({
              type: v.type,
              x: p.x + rand(-10, 10),
              y: p.y + 26,
              vx: clamp(p.vx * 0.25, -90, 90),
              vy: 90,
              r: 13,
              onLedge: false
            });
            spawnParticles(p.x, p.y + 12, ELIXIRS[v.type].color, 10, 95);
            AudioFX.condense();
          }
          state.vapors.splice(i, 1);
          continue;
        }
      }

      if (v.y < 52 || v.x < -30 || v.x > W + 30) {
        state.vapors.splice(i, 1);
      }
    }

    // Update condensed Elixir Tokens
    const ledge = cfg.ledges[0];
    for (let i = state.tokens.length - 1; i >= 0; i--) {
      const t = state.tokens[i];
      t.vy += 320 * dt;
      if (state.wind.active) {
        t.vx += state.wind.dir * state.wind.strength * (t.onLedge ? 1.55 : 0.9) * dt;
      }
      t.x += t.vx * dt;
      t.y += t.vy * dt;

      // Guarded ledge walls (Level 1)
      if (t.onLedge) {
        if (ledge.guardedLeft && t.x - t.r < ledge.x) {
          t.x = ledge.x + t.r;
          t.vx = Math.abs(t.vx) * 0.55;
        }
        if (ledge.guardedRight && t.x + t.r > ledge.x + ledge.w) {
          t.x = ledge.x + ledge.w - t.r;
          t.vx = -Math.abs(t.vx) * 0.55;
        }
      }

      // Ledge collision
      const overLedge = t.x >= ledge.x && t.x <= ledge.x + ledge.w;
      if (overLedge && t.y + t.r >= ledge.y && t.y - t.r <= ledge.y + 18 && t.vy >= 0) {
        t.y = ledge.y - t.r;
        t.vy = 0;
        t.vx *= 0.92;
        t.onLedge = true;

        // Check flask funnel capture
        for (const f of state.flasks) {
          if (Math.abs(t.x - f.x) < f.width * 0.48) {
            if (t.type === f.type) {
              state.elixirsCollected += 1;
              state.score += 120 + Math.round((100 - f.heat) * 0.8);
              f.fill = Math.min(1, f.fill + 1 / Math.max(2, Math.ceil(cfg.targetElixirs / state.flasks.length)));
              f.pulse = 1;
              spawnParticles(f.x, f.y - 12, ELIXIRS[f.type].color, 16, 120);
              addFloat(f.x, f.y - 42, '+1 PURE ELIXIR', ELIXIRS[f.type].color);
              AudioFX.deposit();
              state.tokens.splice(i, 1);
              if (state.elixirsCollected >= cfg.targetElixirs) {
                triggerWin();
                return;
              }
            } else {
              // Mismatched flask causes heat spike & bounce
              f.heat = Math.min(100, f.heat + 12);
              t.vx = (t.x < f.x ? -1 : 1) * 140;
              t.vy = -120;
              t.onLedge = false;
              addFloat(f.x, f.y - 42, 'WRONG FLASK!', '#ff8a3d');
              AudioFX.warn();
            }
            break;
          }
        }
      } else {
        t.onLedge = false;
      }

      // Fell off unguarded ledge into turbine pit
      if (t.y > H + 30) {
        state.tokensLost += 1;
        state.screenShake = 6;
        addFloat(clamp(t.x, 90, W - 90), H - 70, 'TOKEN LOST!', '#ff5b5b');
        AudioFX.warn();
        state.tokens.splice(i, 1);
        if (state.tokensLost >= cfg.maxLostTokens) {
          triggerLose('tokens');
          return;
        }
      }
    }

    // Update particles & floating texts
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 90 * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floats.length - 1; i >= 0; i--) {
      const fl = state.floats[i];
      fl.y -= 34 * dt;
      fl.life -= dt;
      if (fl.life <= 0) state.floats.splice(i, 1);
    }
  }

  function drawBackground(cfg) {
    // Deep hydroelectric turbine pit gradient
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0c1d27');
    g.addColorStop(0.65, '#09151c');
    g.addColorStop(1, '#060c11');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Subtle industrial grid
    ctx.strokeStyle = 'rgba(56, 228, 255, 0.04)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 60) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += 60) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Spinning hydroelectric turbines in the pit
    const turbineCenters = [210, 480, 750];
    turbineCenters.forEach((tx, idx) => {
      ctx.save();
      ctx.translate(tx, H - 35);
      ctx.rotate(state.turbineAngle * (idx % 2 === 0 ? 1 : -1));
      ctx.fillStyle = '#132833';
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(217, 160, 75, 0.25)';
      ctx.lineWidth = 3;
      ctx.stroke();

      for (let b = 0; b < 6; b++) {
        ctx.rotate(Math.PI / 3);
        ctx.fillStyle = 'rgba(217, 160, 75, 0.16)';
        ctx.fillRect(-7, -56, 14, 34);
      }
      ctx.restore();
    });

    // Overhead brass rail for Alembic Carriage
    ctx.fillStyle = '#2a3942';
    ctx.fillRect(60, 266, W - 120, 10);
    ctx.fillStyle = 'rgba(242, 196, 109, 0.45)';
    ctx.fillRect(60, 268, W - 120, 3);

    // Ledge platform
    const ledge = cfg.ledges[0];
    ctx.fillStyle = '#1f323d';
    ctx.fillRect(ledge.x, ledge.y, ledge.w, 16);
    ctx.fillStyle = '#d9a04b';
    ctx.fillRect(ledge.x, ledge.y, ledge.w, 3);

    if (ledge.guardedLeft) {
      ctx.fillStyle = '#b86c3b';
      ctx.fillRect(ledge.x - 10, ledge.y - 36, 12, 52);
    }
    if (ledge.guardedRight) {
      ctx.fillStyle = '#b86c3b';
      ctx.fillRect(ledge.x + ledge.w - 2, ledge.y - 36, 12, 52);
    }
  }

  function drawFlasks() {
    for (const f of state.flasks) {
      const e = ELIXIRS[f.type];
      const hw = f.width * 0.42;

      // Glow
      ctx.save();
      ctx.shadowColor = e.glow;
      ctx.shadowBlur = 14 + f.pulse * 22;

      // Flask body
      ctx.fillStyle = 'rgba(10, 24, 32, 0.85)';
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(f.x - hw, f.y - 16, hw * 2, 58, 14);
      ctx.fill();
      ctx.stroke();

      // Liquid level
      const fillH = 48 * clamp(f.fill, 0.14, 1);
      ctx.fillStyle = e.color;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.roundRect(f.x - hw + 5, f.y + 38 - fillH, (hw - 5) * 2, fillH, 8);
      ctx.fill();
      ctx.restore();

      // Funnel top
      ctx.fillStyle = '#d9a04b';
      ctx.fillRect(f.x - hw * 0.72, f.y - 22, hw * 1.44, 6);

      // Heat bar below flask
      const barW = f.width - 8;
      const barX = f.x - barW / 2;
      const barY = f.y + 50;
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(barX, barY, barW, 8);
      ctx.fillStyle = f.heat > 75 ? '#ff5b5b' : f.heat > 45 ? '#ffb03d' : '#39e59f';
      ctx.fillRect(barX, barY, barW * (f.heat / 100), 8);
    }
  }

  function drawPlayer() {
    const p = state.player;
    ctx.save();
    ctx.translate(p.x, p.y);

    // Condense pull field
    if (p.condensing) {
      const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, 132);
      grad.addColorStop(0, state.backspin.active ? 'rgba(255,138,61,0.34)' : 'rgba(56,228,255,0.32)');
      grad.addColorStop(1, 'rgba(56,228,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, 132, 0, Math.PI * 2);
      ctx.fill();
    }

    // Carriage body
    ctx.fillStyle = '#243a47';
    ctx.strokeStyle = '#f2c46d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-p.width / 2, -22, p.width, 40, 10);
    ctx.fill();
    ctx.stroke();

    // Spinning Flywheel-Coil
    ctx.save();
    ctx.rotate(p.coilAngle);
    ctx.strokeStyle = p.condensing ? '#38e4ff' : '#d9a04b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -2, 19, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(0, 18);
      ctx.stroke();
    }
    ctx.restore();

    // Alembic heat ring
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(-38, 24, 76, 6);
    ctx.fillStyle = p.heat > 75 ? '#ff5b5b' : p.heat > 45 ? '#ffb03d' : '#38e4ff';
    ctx.fillRect(-38, 24, 76 * (p.heat / 100), 6);

    ctx.restore();
  }

  function drawVaporsAndTokens() {
    for (const v of state.vapors) {
      const e = ELIXIRS[v.type];
      ctx.save();
      ctx.shadowColor = e.glow;
      ctx.shadowBlur = 14;
      ctx.fillStyle = e.color;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.arc(v.x, v.y, v.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = v.type === 'volatile' ? 2 : 1.2;
      ctx.stroke();
      if (v.type === 'volatile') {
        ctx.fillStyle = '#1b0a02';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('!', v.x, v.y + 1);
      }
      ctx.restore();
    }

    for (const t of state.tokens) {
      const e = ELIXIRS[t.type];
      ctx.save();
      ctx.shadowColor = e.glow;
      ctx.shadowBlur = 12;
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawEffects() {
    // Wind lines
    for (const wl of state.windLines) {
      ctx.strokeStyle = `rgba(186, 238, 255, ${wl.alpha})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wl.x, wl.y);
      ctx.lineTo(wl.x + wl.len, wl.y);
      ctx.stroke();
    }

    // Particles
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating labels
    ctx.font = 'bold 14px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    for (const fl of state.floats) {
      ctx.globalAlpha = Math.max(0, fl.life);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawHUD(cfg) {
    // Top translucent HUD bar
    ctx.fillStyle = 'rgba(7, 17, 23, 0.72)';
    ctx.fillRect(0, 0, W, 54);
    ctx.strokeStyle = 'rgba(217, 160, 75, 0.25)';
    ctx.beginPath();
    ctx.moveTo(0, 54);
    ctx.lineTo(W, 54);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f2c46d';
    ctx.font = 'bold 14px "Segoe UI", sans-serif';
    ctx.fillText(cfg.name, 18, 23);

    ctx.fillStyle = '#93b0be';
    ctx.font = '12px "Segoe UI", sans-serif';
    ctx.fillText(`Elixirs: ${state.elixirsCollected}/${cfg.targetElixirs}   ·   Score: ${Math.round(state.score)}   ·   Lost: ${state.tokensLost}/${cfg.maxLostTokens}`, 18, 42);

    // Status pills (right side)
    ctx.textAlign = 'right';
    const heatColor = state.player.heat > 75 ? '#ff5b5b' : state.player.heat > 45 ? '#ffb03d' : '#39e59f';
    ctx.fillStyle = heatColor;
    ctx.font = 'bold 13px "Segoe UI", sans-serif';
    ctx.fillText(`Coil Heat: ${Math.round(state.player.heat)}%`, W - 18, 24);

    if (state.wind.active || state.wind.telegraph) {
      ctx.fillStyle = state.wind.active ? '#38e4ff' : '#f2c46d';
      ctx.fillText(
        `${state.wind.active ? 'WIND GUST' : 'WIND INCOMING'} ${state.wind.dir > 0 ? '→' : '←'}`,
        W - 18, 43
      );
    } else if (state.backspin.active || state.backspin.telegraph) {
      ctx.fillStyle = '#ff8a3d';
      ctx.fillText(state.backspin.active ? 'BACKSPIN TORQUE ACTIVE!' : 'TORQUE SPIKE INCOMING!', W - 18, 43);
    } else {
      ctx.fillStyle = '#93b0be';
      ctx.fillText('Hold Space/Click: Condense  |  Shift/S: Vent', W - 18, 43);
    }

    // Guided Level 1 banner
    if (cfg.id === 1 && state.hintTimer > 0 && state.mode === 'playing') {
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(12, 26, 35, 0.85)';
      ctx.fillRect(W / 2 - 250, 68, 500, 32);
      ctx.fillStyle = '#f2c46d';
      ctx.font = '13px "Segoe UI", sans-serif';
      ctx.fillText('Move under rising vapors, hold SPACE/Click to condense, avoid orange slag!', W / 2, 88);
    }
  }

  function render() {
    const cfg = LEVELS[state.levelIndex];
    ctx.save();
    if (state.screenShake > 0) {
      ctx.translate(rand(-state.screenShake, state.screenShake), rand(-state.screenShake, state.screenShake));
    }
    drawBackground(cfg);
    drawFlasks();
    drawVaporsAndTokens();
    drawPlayer();
    drawEffects();
    drawHUD(cfg);
    ctx.restore();
  }

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    if (state.mode === 'playing') {
      update(dt);
    }
    render();
    requestAnimationFrame(loop);
  }

  // Event listeners
  window.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true;
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      input.condense = true;
      if (state.mode === 'playing') e.preventDefault();
    }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'ArrowDown' || e.code === 'KeyS') {
      input.vent = true;
    }
    if (e.code === 'KeyR' && state.mode !== 'menu') loadLevel(state.levelIndex);
    if (e.code === 'KeyP' && (state.mode === 'playing' || state.mode === 'paused')) togglePause();
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') input.condense = false;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'ArrowDown' || e.code === 'KeyS') input.vent = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.pointerActive = true;
    input.pointerX = ((e.clientX - rect.left) / rect.width) * W;
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 2) input.vent = true;
    else input.condense = true;
    AudioFX.ensure();
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 2) input.vent = false;
    else input.condense = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  function togglePause() {
    if (state.mode === 'playing') {
      state.mode = 'paused';
      btnPause.textContent = '▶ Resume';
      setOverlay(overlayPause);
    } else if (state.mode === 'paused') {
      state.mode = 'playing';
      btnPause.textContent = '⏸ Pause';
      setOverlay(null);
    }
  }

  btnMute.addEventListener('click', () => {
    AudioFX.muted = !AudioFX.muted;
    btnMute.textContent = AudioFX.muted ? '🔇 Muted' : '🔊 Sound';
  });
  btnPause.addEventListener('click', togglePause);
  btnRestart.addEventListener('click', () => loadLevel(state.levelIndex));
  btnStartL1.addEventListener('click', () => loadLevel(0));
  btnStartL2.addEventListener('click', () => loadLevel(1));
  btnResume.addEventListener('click', togglePause);
  btnPauseMenu.addEventListener('click', () => { state.mode = 'menu'; setOverlay(overlayStart); });
  btnNextLevel.addEventListener('click', () => loadLevel(Math.min(LEVELS.length - 1, state.levelIndex + 1)));
  btnWinRestart.addEventListener('click', () => loadLevel(state.levelIndex));
  btnLoseRestart.addEventListener('click', () => loadLevel(state.levelIndex));
  btnLoseMenu.addEventListener('click', () => { state.mode = 'menu'; setOverlay(overlayStart); });

  requestAnimationFrame(loop);
})();
