import { GameEngine } from './engine.js';
import { formatTime } from './utils.js';

const canvas = document.getElementById('game-canvas');

const els = {
  levelBadge: document.getElementById('hud-level-badge'),
  elixirVials: document.getElementById('hud-elixir-vials'),
  elixirCount: document.getElementById('hud-elixir-count'),
  integrityDots: document.getElementById('hud-integrity-dots'),
  windPill: document.getElementById('hud-wind-pill'),
  windText: document.getElementById('hud-wind-text'),
  torquePill: document.getElementById('hud-torque-pill'),
  torqueText: document.getElementById('hud-torque-text'),
  time: document.getElementById('hud-time'),
  score: document.getElementById('hud-score'),
  tip: document.getElementById('hud-tip'),

  btnLevel1: document.getElementById('btn-level-1'),
  btnLevel2: document.getElementById('btn-level-2'),
  btnPause: document.getElementById('btn-pause'),
  btnMute: document.getElementById('btn-mute'),
  btnRestart: document.getElementById('btn-restart'),

  overlayTitle: document.getElementById('overlay-title'),
  overlayPause: document.getElementById('overlay-pause'),
  overlayWin: document.getElementById('overlay-win'),
  overlayLose: document.getElementById('overlay-lose'),

  startLevel1: document.getElementById('start-level-1'),
  startLevel2: document.getElementById('start-level-2'),
  btnPlay: document.getElementById('btn-play'),

  btnResume: document.getElementById('btn-resume'),
  btnPauseRestart: document.getElementById('btn-pause-restart'),
  btnPauseMenu: document.getElementById('btn-pause-menu'),

  winBadge: document.getElementById('win-badge'),
  winSubtitle: document.getElementById('win-subtitle'),
  winGrade: document.getElementById('win-grade'),
  winTime: document.getElementById('win-time'),
  winHeat: document.getElementById('win-heat'),
  winScore: document.getElementById('win-score'),
  btnNextLevel: document.getElementById('btn-next-level'),
  btnWinReplay: document.getElementById('btn-win-replay'),
  btnWinMenu: document.getElementById('btn-win-menu'),

  loseReason: document.getElementById('lose-reason'),
  loseElixirs: document.getElementById('lose-elixirs'),
  loseTime: document.getElementById('lose-time'),
  loseHeat: document.getElementById('lose-heat'),
  loseScore: document.getElementById('lose-score'),
  btnRetry: document.getElementById('btn-retry'),
  btnLoseMenu: document.getElementById('btn-lose-menu'),
};

let selectedStartLevel = 1;

function renderDots(container, total, active, baseClass, activeClass, inactiveClass) {
  container.innerHTML = '';
  for (let i = 0; i < total; i++) {
    const dot = document.createElement('span');
    dot.className = i < active ? `${baseClass} ${activeClass}`.trim() : `${baseClass} ${inactiveClass}`.trim();
    container.appendChild(dot);
  }
}

function updateHud(snapshot) {
  els.levelBadge.textContent = snapshot.levelCode;
  els.elixirCount.textContent = `${snapshot.elixirsCollected}/${snapshot.targetElixirs}`;
  els.time.textContent = formatTime(snapshot.elapsed);
  els.score.textContent = String(snapshot.score);
  els.tip.textContent = snapshot.tip;

  renderDots(els.elixirVials, snapshot.targetElixirs, snapshot.elixirsCollected, 'vial-dot', 'filled', '');
  renderDots(els.integrityDots, snapshot.maxIntegrity, snapshot.integrity, 'integrity-dot', '', 'lost');

  // Wind pill state
  els.windPill.className = 'metric-pill status-pill';
  if (snapshot.windPhase === 'calm') {
    els.windPill.classList.add('calm');
    els.windText.textContent = 'CALM';
  } else if (snapshot.windPhase === 'warn') {
    els.windPill.classList.add('warn');
    els.windText.textContent = snapshot.windDirection > 0 ? 'WARN →' : 'WARN ←';
  } else {
    els.windPill.classList.add('danger');
    els.windText.textContent = snapshot.windDirection > 0 ? 'GUST →' : 'GUST ←';
  }

  // Torque pill state
  els.torquePill.className = 'metric-pill status-pill';
  if (snapshot.torqueStatus === 'steady') {
    els.torquePill.classList.add('calm');
    els.torqueText.textContent = 'STEADY';
  } else if (snapshot.torqueStatus === 'warn') {
    els.torquePill.classList.add('warn');
    els.torqueText.textContent = 'SURGE!';
  } else {
    els.torquePill.classList.add('danger');
    els.torqueText.textContent = 'BACKSPIN!';
  }

  // Top level buttons & mute/pause states
  els.btnLevel1.classList.toggle('active', snapshot.levelId === 1);
  els.btnLevel2.classList.toggle('active', snapshot.levelId === 2);
  els.btnMute.textContent = snapshot.muted ? '🔇' : '🔊';
  els.btnPause.textContent = snapshot.status === 'paused' ? '▶' : '⏸';

  // Sync overlay visibility
  els.overlayTitle.classList.toggle('visible', snapshot.status === 'title');
  els.overlayPause.classList.toggle('visible', snapshot.status === 'paused');
  els.overlayWin.classList.toggle('visible', snapshot.status === 'win');
  els.overlayLose.classList.toggle('visible', snapshot.status === 'lose');

  if (snapshot.status === 'win') {
    els.winBadge.textContent = snapshot.levelId === 1 ? 'LEVEL 1 CLEARED' : 'MASTER ALCHEMIST';
    els.winSubtitle.textContent = snapshot.levelId === 1
      ? 'Calm turbine pit complete! Ready for wind gusts and backspin torque spikes?'
      : 'All multi-node pure elixirs isolated through gale gusts and torque spikes!';
    els.winGrade.textContent = snapshot.grade;
    els.winGrade.className = `stat-value grade-${snapshot.grade.toLowerCase()}`;
    els.winTime.textContent = formatTime(snapshot.elapsed);
    els.winHeat.textContent = `${Math.round(snapshot.peakHeat)}%`;
    els.winScore.textContent = String(snapshot.score);
    els.btnNextLevel.textContent = snapshot.levelId === 1 ? 'LEVEL 2: GALE →' : 'PLAY AGAIN';
  } else if (snapshot.status === 'lose') {
    els.loseReason.textContent = snapshot.loseReason;
    els.loseElixirs.textContent = `${snapshot.elixirsCollected}/${snapshot.targetElixirs}`;
    els.loseTime.textContent = formatTime(snapshot.elapsed);
    els.loseHeat.textContent = `${Math.round(snapshot.peakHeat)}%`;
    els.loseScore.textContent = String(snapshot.score);
  }
}

const engine = new GameEngine(canvas, updateHud);

function selectTitleLevel(id) {
  selectedStartLevel = id;
  els.startLevel1.classList.toggle('selected', id === 1);
  els.startLevel2.classList.toggle('selected', id === 2);
  engine.loadScene(id, true);
}

// Title modal bindings
els.startLevel1.addEventListener('click', () => selectTitleLevel(1));
els.startLevel2.addEventListener('click', () => selectTitleLevel(2));
els.btnPlay.addEventListener('click', () => engine.startLevel(selectedStartLevel));

// Top HUD buttons
els.btnLevel1.addEventListener('click', () => {
  selectedStartLevel = 1;
  engine.selectAndStartLevel(1);
});
els.btnLevel2.addEventListener('click', () => {
  selectedStartLevel = 2;
  engine.selectAndStartLevel(2);
});
els.btnPause.addEventListener('click', () => engine.togglePause());
els.btnMute.addEventListener('click', () => engine.toggleMute());
els.btnRestart.addEventListener('click', () => engine.restartLevel());

// Pause overlay buttons
els.btnResume.addEventListener('click', () => engine.togglePause());
els.btnPauseRestart.addEventListener('click', () => engine.restartLevel());
els.btnPauseMenu.addEventListener('click', () => engine.returnToMenu());

// Win overlay buttons
els.btnNextLevel.addEventListener('click', () => engine.nextLevel());
els.btnWinReplay.addEventListener('click', () => engine.restartLevel());
els.btnWinMenu.addEventListener('click', () => engine.returnToMenu());

// Lose overlay buttons
els.btnRetry.addEventListener('click', () => engine.restartLevel());
els.btnLoseMenu.addEventListener('click', () => engine.returnToMenu());

engine.start();
