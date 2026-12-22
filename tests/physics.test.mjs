import test from 'node:test';
import assert from 'node:assert/strict';

import {
  clamp,
  circleCircleIntersect,
  circleRectIntersect,
  computePurityGrade,
  formatTime,
} from '../js/utils.js';
import { getLevelConfig, LEVELS } from '../js/levels.js';
import { AlembicNode } from '../js/entities/alembicNode.js';
import { ElixirToken } from '../js/entities/elixirToken.js';
import { CollectorVial } from '../js/entities/collectorVial.js';
import { PlayerRig } from '../js/entities/playerRig.js';
import { resolveTokenCollisions } from '../js/systems/collisionSystem.js';
import { GameState } from '../js/state.js';

test('formatTime formats seconds as mm:ss', () => {
  assert.equal(formatTime(0), '00:00');
  assert.equal(formatTime(65.8), '01:05');
  assert.equal(formatTime(-4), '00:00');
});

test('collision helpers detect overlaps accurately', () => {
  assert.equal(circleRectIntersect(50, 50, 10, 45, 45, 20, 20), true);
  assert.equal(circleRectIntersect(10, 10, 5, 45, 45, 20, 20), false);
  assert.equal(circleCircleIntersect(0, 0, 10, 15, 0, 10), true);
  assert.equal(circleCircleIntersect(0, 0, 5, 20, 0, 5), false);
});

test('computePurityGrade awards S, A, and B grades properly', () => {
  assert.equal(computePurityGrade(60, 0, 50, 65), 'S');
  assert.equal(computePurityGrade(80, 1, 75, 65), 'A');
  assert.equal(computePurityGrade(96, 2, 140, 65), 'B');
});

test('level blueprints satisfy layout and difficulty invariants', () => {
  assert.equal(LEVELS.length, 2);

  const l1 = getLevelConfig(1);
  assert.equal(l1.wind.enabled, false);
  assert.equal(l1.torque.enabled, false);
  assert.equal(l1.guided, true);
  assert.equal(l1.targetElixirs, 3);

  const l2 = getLevelConfig(2);
  assert.equal(l2.wind.enabled, true);
  assert.equal(l2.torque.enabled, true);
  assert.equal(l2.nodes.length, 3);
  assert.equal(l2.targetElixirs, 5);

  // Every collector vial bottom must rest flush on a ledge surface
  for (const lvl of LEVELS) {
    for (const col of lvl.collectors) {
      const bottomY = col.y + col.h;
      const supported = lvl.ledges.some(
        (ledge) =>
          Math.abs(ledge.y - bottomY) <= 1 &&
          col.x >= ledge.x &&
          col.x + col.w <= ledge.x + ledge.w
      );
      assert.equal(supported, true, `Collector ${col.id} in level ${lvl.id} must rest flush on a ledge`);
    }
  }
});

test('AlembicNode condenses pure elixirs, vents heat, and stabilizes backspin', () => {
  const node = new AlembicNode({ id: 'T1', label: 'TEST', x: 300, y: 340, startHeat: 75, startRpm: 72 });
  assert.equal(node.heat, 75);

  const ventRes = node.vent();
  assert.equal(ventRes.vented, true);
  assert.equal(ventRes.wasHot, true);
  assert.ok(node.heat < 75);

  // Drive node inside the green optimal RPM band until condensation completes
  let condensedCount = 0;
  for (let i = 0; i < 60 * 6; i++) {
    const keepInOptimal = node.rpm < 88;
    const res = node.update(1 / 60, keepInOptimal, false);
    if (res.condensed) condensedCount += 1;
    if (node.heat > 85) node.vent();
  }
  assert.ok(condensedCount >= 1, 'Expected at least one pure elixir condensation');

  // Apply and recover from backspin torque spike
  node.applyBackspin(4.0);
  assert.equal(node.backspinActive, true);
  assert.ok(node.rpm < 0);

  let stabilized = false;
  for (let i = 0; i < 60 * 3; i++) {
    const res = node.update(1 / 60, true, false);
    if (res.stabilized) {
      stabilized = true;
      break;
    }
  }
  assert.equal(stabilized, true, 'Driving a spiked node should stabilize backspin');
});

test('ElixirToken resists wind gusts when anchored', () => {
  const freeToken = new ElixirToken(300, 480, 0, 0);
  freeToken.grounded = true;
  const anchoredToken = new ElixirToken(300, 480, 0, 0);
  anchoredToken.grounded = true;

  for (let i = 0; i < 60; i++) {
    freeToken.update(1 / 60, 220, false);
    anchoredToken.update(1 / 60, 220, true);
  }

  assert.ok(freeToken.x > anchoredToken.x + 40, 'Unanchored token should drift much farther in wind');
});

test('resolveTokenCollisions captures tokens in collector vials and detects pit falls', () => {
  const ledges = [{ id: 'g', x: 100, y: 500, w: 400, h: 20, guardLeft: false, guardRight: false }];
  const collectors = [new CollectorVial({ id: 'C', label: 'VIAL', x: 300, y: 428, w: 72, h: 72 })];
  const rig = new PlayerRig(320);

  const hitTok = new ElixirToken(336, 470, 0, 0);
  const fallTok = new ElixirToken(50, 700, 0, 200);

  const res = resolveTokenCollisions([hitTok, fallTok], ledges, collectors, rig, 0, 1 / 60);
  assert.equal(res.delivered.length, 1);
  assert.equal(res.lost.length, 1);
});

test('GameState transitions cleanly across start, pause, win, and lose', () => {
  const state = new GameState();
  const l1 = getLevelConfig(1);
  state.startLevel(l1);
  assert.equal(state.status, 'playing');
  assert.equal(state.targetElixirs, 3);

  state.togglePause();
  assert.equal(state.status, 'paused');
  state.togglePause();
  assert.equal(state.status, 'playing');

  state.recordHeat(62);
  state.elapsed = 45;
  state.completeStage(l1);
  assert.equal(state.status, 'win');
  assert.equal(state.grade, 'S');
  assert.ok(state.score > 0);

  const state2 = new GameState();
  state2.startLevel(l1);
  state2.failStage('Overheat');
  assert.equal(state2.status, 'lose');
  assert.equal(state2.loseReason, 'Overheat');
  assert.equal(clamp(150, 0, 100), 100);
});
