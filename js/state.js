import { SCORE } from './constants.js';
import { computePurityGrade } from './utils.js';

/**
 * Central state container and transition rules for G0517: Dynamo Alembic.
 */
export class GameState {
  constructor() {
    this.status = 'title'; // 'title' | 'playing' | 'paused' | 'win' | 'lose'
    this.levelId = 1;
    this.elixirsCollected = 0;
    this.targetElixirs = 3;
    this.integrity = 3;
    this.maxIntegrity = 3;
    this.score = 0;
    this.elapsed = 0;
    this.peakHeat = 0;
    this.loseReason = '';
    this.grade = 'A';
  }

  startLevel(levelConfig) {
    this.status = 'playing';
    this.levelId = levelConfig.id;
    this.elixirsCollected = 0;
    this.targetElixirs = levelConfig.targetElixirs;
    this.integrity = levelConfig.startingIntegrity;
    this.maxIntegrity = levelConfig.startingIntegrity;
    this.score = 0;
    this.elapsed = 0;
    this.peakHeat = 0;
    this.loseReason = '';
    this.grade = 'A';
  }

  recordHeat(heatValue) {
    if (heatValue > this.peakHeat) {
      this.peakHeat = Math.min(100, heatValue);
    }
  }

  addScore(points) {
    this.score += Math.round(points);
  }

  completeStage(levelConfig) {
    if (this.status !== 'playing') return;
    this.status = 'win';
    const integrityLost = this.maxIntegrity - this.integrity;
    this.addScore(SCORE.STAGE_CLEAR_BONUS + this.integrity * SCORE.RESERVE_BONUS);
    this.grade = computePurityGrade(
      this.peakHeat,
      integrityLost,
      this.elapsed,
      levelConfig.targetTime
    );
  }

  failStage(reason) {
    if (this.status !== 'playing') return;
    this.status = 'lose';
    this.loseReason = reason;
  }

  togglePause() {
    if (this.status === 'playing') {
      this.status = 'paused';
      return true;
    }
    if (this.status === 'paused') {
      this.status = 'playing';
      return true;
    }
    return false;
  }
}
