/**
 * Procedural Web Audio synthesizer for G0517: Dynamo Alembic.
 * Zero external audio files — unlocks cleanly on first user gesture.
 */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.unlocked = false;
    this.humOsc = null;
    this.humGain = null;
    this.windGain = null;
    this.windFilter = null;
    this.lastAlarmAt = 0;
  }

  unlock() {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.unlocked = true;
      this._initContinuousBeds();
    } catch {
      this.unlocked = false;
    }
  }

  _initContinuousBeds() {
    if (!this.ctx) return;

    // Flywheel electromagnetic hum
    this.humOsc = this.ctx.createOscillator();
    this.humOsc.type = 'triangle';
    this.humOsc.frequency.value = 60;
    const humFilter = this.ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.value = 260;
    this.humGain = this.ctx.createGain();
    this.humGain.gain.value = 0;
    this.humOsc.connect(humFilter);
    humFilter.connect(this.humGain);
    this.humGain.connect(this.ctx.destination);
    this.humOsc.start();

    // Filtered noise bed for turbine wind gusts
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const windSource = this.ctx.createBufferSource();
    windSource.buffer = noiseBuffer;
    windSource.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 380;
    this.windFilter.Q.value = 1.6;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;

    windSource.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.ctx.destination);
    windSource.start();
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted && this.ctx) {
      const now = this.ctx.currentTime;
      if (this.humGain) this.humGain.gain.setTargetAtTime(0, now, 0.05);
      if (this.windGain) this.windGain.gain.setTargetAtTime(0, now, 0.05);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  updateContinuous(maxRpmRatio, windStrengthRatio, active) {
    if (!this.ctx || !this.unlocked || this.muted || !active) {
      if (this.ctx && this.humGain && this.windGain) {
        const now = this.ctx.currentTime;
        this.humGain.gain.setTargetAtTime(0, now, 0.08);
        this.windGain.gain.setTargetAtTime(0, now, 0.08);
      }
      return;
    }

    const now = this.ctx.currentTime;
    const clampedRpm = Math.max(0, Math.min(1.3, maxRpmRatio));
    this.humOsc.frequency.setTargetAtTime(55 + clampedRpm * 145, now, 0.06);
    this.humGain.gain.setTargetAtTime(clampedRpm * 0.055, now, 0.08);

    const w = Math.max(0, Math.min(1, windStrengthRatio));
    this.windFilter.frequency.setTargetAtTime(280 + w * 640, now, 0.12);
    this.windGain.gain.setTargetAtTime(w * 0.075, now, 0.1);
  }

  _playTone(freqStart, freqEnd, duration, type = 'sine', volume = 0.12) {
    if (!this.ctx || !this.unlocked || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _playNoiseBurst(duration, filterFreq, volume = 0.12, q = 1.1) {
    if (!this.ctx || !this.unlocked || this.muted) return;
    const now = this.ctx.currentTime;
    const frameCount = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, frameCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frameCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / frameCount);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.value = q;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  playVent() {
    this._playNoiseBurst(0.36, 1750, 0.16, 0.9);
    this._playTone(420, 180, 0.22, 'sine', 0.05);
  }

  playCondense() {
    this._playTone(523.25, 783.99, 0.16, 'sine', 0.12);
    setTimeout(() => this._playTone(783.99, 1046.5, 0.22, 'triangle', 0.1), 55);
  }

  playDeliver() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this._playTone(n, n * 1.02, 0.28, 'sine', 0.11), idx * 55);
    });
  }

  playPulse() {
    this._playTone(190, 440, 0.12, 'triangle', 0.11);
    this._playNoiseBurst(0.14, 900, 0.06, 2.2);
  }

  playTorqueSpike() {
    this._playTone(260, 82, 0.34, 'sawtooth', 0.11);
    this._playNoiseBurst(0.2, 2200, 0.09, 3.2);
  }

  playStabilize() {
    this._playTone(392, 587.33, 0.18, 'triangle', 0.12);
  }

  playOverheatTick() {
    if (!this.ctx || !this.unlocked || this.muted) return;
    const now = performance.now();
    if (now - this.lastAlarmAt < 420) return;
    this.lastAlarmAt = now;
    this._playTone(880, 620, 0.09, 'square', 0.045);
  }

  playSplash() {
    this._playNoiseBurst(0.42, 620, 0.18, 0.8);
    this._playTone(260, 95, 0.26, 'sine', 0.09);
  }

  playWin() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((n, i) => {
      setTimeout(() => this._playTone(n, n, 0.42, 'triangle', 0.11), i * 85);
    });
  }

  playLose() {
    const notes = [330, 261.63, 207.65, 146.83];
    notes.forEach((n, i) => {
      setTimeout(() => this._playTone(n, n * 0.94, 0.36, 'sawtooth', 0.08), i * 95);
    });
  }
}
