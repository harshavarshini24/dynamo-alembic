import { FLYWHEEL, THERMAL } from '../constants.js';
import { clamp } from '../utils.js';

export class AlembicNode {
  constructor(def) {
    this.id = def.id;
    this.label = def.label;
    this.x = def.x;
    this.y = def.y;
    this.outletX = def.outletX ?? def.x;
    this.outletY = def.outletY ?? def.y + 105;
    this.ejectVx = def.ejectVx ?? 0;
    this.heatScale = def.heatScale ?? 1;
    this.condenseScale = def.condenseScale ?? 1;

    this.rpm = def.startRpm ?? 0;
    this.heat = def.startHeat ?? 10;
    this.condenseProgress = 0;
    this.angle = 0;
    this.ventCooldown = 0;
    this.meltdownTimer = 0;
    this.flashTimer = 0;
    this.ventFlash = 0;
    this.vaporPhase = Math.random() * Math.PI * 2;
    this.backspinActive = false;
    this.backspinTimer = 0;
    this.overheating = false;
    this.optimal = false;
    this.driven = false;
    this.spawnCount = 0;
    this.hitRadius = 74;
  }

  applyBackspin(duration = 4.2) {
    this.backspinActive = true;
    this.backspinTimer = duration;
    this.rpm = clamp(this.rpm + FLYWHEEL.BACKSPIN_IMPULSE, FLYWHEEL.MIN_RPM, FLYWHEEL.MAX_RPM);
    this.heat = clamp(this.heat + THERMAL.BACKSPIN_HEAT_BURST, 0, THERMAL.MAX_HEAT);
    this.flashTimer = 0.6;
  }

  stabilize() {
    if (!this.backspinActive) return false;
    this.backspinActive = false;
    this.backspinTimer = 0;
    this.rpm = Math.max(this.rpm, 36);
    this.heat = Math.max(0, this.heat - 10);
    this.flashTimer = 0.35;
    return true;
  }

  vent() {
    if (this.ventCooldown > 0) return { vented: false, wasHot: false };
    const wasHot = this.heat >= THERMAL.WARN_THRESHOLD;
    this.heat = Math.max(0, this.heat - THERMAL.VENT_COOL_AMOUNT);
    this.rpm = Math.max(0, this.rpm - THERMAL.VENT_RPM_PENALTY);
    this.meltdownTimer = 0;
    this.ventCooldown = THERMAL.VENT_COOLDOWN;
    this.ventFlash = 0.55;
    return { vented: true, wasHot };
  }

  update(dt, isDriven, isAnchoring) {
    this.driven = isDriven;
    this.vaporPhase += dt * (2.2 + Math.abs(this.rpm) * 0.03);
    this.ventCooldown = Math.max(0, this.ventCooldown - dt);
    this.flashTimer = Math.max(0, this.flashTimer - dt);
    this.ventFlash = Math.max(0, this.ventFlash - dt);

    let stabilized = false;

    if (this.backspinActive) {
      this.backspinTimer -= dt;
      this.heat += THERMAL.BACKSPIN_HEAT_RATE * this.heatScale * dt;
      if (isDriven) {
        this.rpm += FLYWHEEL.SPIN_ACCEL * 1.45 * dt;
        if (this.rpm >= 26) {
          stabilized = this.stabilize();
        }
      } else {
        this.rpm = clamp(this.rpm - 26 * dt, FLYWHEEL.MIN_RPM, FLYWHEEL.MAX_RPM);
      }
      if (this.backspinTimer <= 0 && this.backspinActive) {
        this.backspinActive = false;
      }
    } else if (isDriven) {
      this.rpm += FLYWHEEL.SPIN_ACCEL * dt;
    } else {
      // Gentle friction toward 0
      if (this.rpm > 0) {
        this.rpm = Math.max(0, this.rpm - FLYWHEEL.FRICTION * dt);
      } else if (this.rpm < 0) {
        this.rpm = Math.min(0, this.rpm + FLYWHEEL.FRICTION * 1.4 * dt);
      }
    }

    this.rpm = clamp(this.rpm, FLYWHEEL.MIN_RPM, FLYWHEEL.MAX_RPM);
    this.angle += (this.rpm * 0.095) * dt;

    // Thermal dynamics
    const inOptimal = this.rpm >= FLYWHEEL.OPTIMAL_MIN && this.rpm <= FLYWHEEL.OPTIMAL_MAX;
    const inOverdrive = this.rpm >= FLYWHEEL.OVERDRIVE_THRESHOLD;
    this.optimal = inOptimal && !this.backspinActive;

    if (isDriven) {
      const heatRate = inOverdrive
        ? THERMAL.OVERDRIVE_HEAT_RATE
        : THERMAL.SPIN_HEAT_RATE * (0.65 + Math.max(0, this.rpm) / 140);
      this.heat += heatRate * this.heatScale * dt;
    } else if (!this.backspinActive) {
      const coolBonus = isAnchoring ? 2.5 : 0;
      this.heat -= (THERMAL.PASSIVE_COOL + coolBonus) * dt;
    }

    if (inOverdrive && !isDriven) {
      this.heat += 5.5 * dt;
    }

    this.heat = clamp(this.heat, 0, THERMAL.MAX_HEAT);
    this.overheating = this.heat >= THERMAL.WARN_THRESHOLD;

    // Vapor fraction condensation
    let condensed = false;
    if (!this.backspinActive) {
      if (this.optimal) {
        this.condenseProgress += FLYWHEEL.CONDENSE_RATE * this.condenseScale * dt;
      } else if (this.rpm > 24 && this.rpm < FLYWHEEL.OVERDRIVE_THRESHOLD) {
        this.condenseProgress += FLYWHEEL.CONDENSE_RATE_LOW * this.condenseScale * dt;
      } else if (this.rpm >= FLYWHEEL.OVERDRIVE_THRESHOLD) {
        // Overheating stalls pure condensation slightly (volatile boil-off)
        this.condenseProgress += 11 * dt;
      } else {
        this.condenseProgress = Math.max(0, this.condenseProgress - 4.5 * dt);
      }

      if (this.condenseProgress >= 100) {
        this.condenseProgress = 0;
        this.spawnCount += 1;
        condensed = true;
      }
    }

    // Meltdown grace timer
    let meltedDown = false;
    if (this.heat >= THERMAL.MAX_HEAT - 0.1) {
      this.meltdownTimer += dt;
      if (this.meltdownTimer >= THERMAL.MELTDOWN_GRACE) {
        meltedDown = true;
      }
    } else {
      this.meltdownTimer = Math.max(0, this.meltdownTimer - dt * 1.8);
    }

    return { condensed, stabilized, meltedDown };
  }
}
