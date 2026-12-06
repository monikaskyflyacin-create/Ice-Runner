/**
 * Procedural Web Audio API sound effects synthesizer for Frostbound.
 * Generates crisp icy sound effects with zero external audio asset dependencies.
 */
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.volume = 0.65;
  }

  ensureContext() {
    if (!this.enabled) return null;
    if (!this.ctx && typeof window !== "undefined") {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
  }

  setVolume(vol01) {
    this.volume = Math.max(0, Math.min(1, vol01));
  }

  playTone(freq, endFreq, duration, type = "sine", gainPeak = 0.2, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    const peak = Math.max(0.001, gainPeak * this.volume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playJump() {
    this.playTone(270, 560, 0.14, "triangle", 0.16);
  }

  playFreeze() {
    this.playTone(620, 1380, 0.18, "sine", 0.18, 0);
    this.playTone(980, 1760, 0.22, "triangle", 0.14, 0.03);
  }

  playMelt() {
    this.playTone(480, 170, 0.22, "sawtooth", 0.08, 0);
    this.playTone(320, 120, 0.26, "triangle", 0.1, 0.04);
  }

  playCrystal(bonus = false) {
    if (bonus) {
      this.playTone(784, 784, 0.12, "sine", 0.18, 0);
      this.playTone(1046, 1046, 0.16, "sine", 0.18, 0.07);
      this.playTone(1568, 1568, 0.22, "triangle", 0.16, 0.14);
    } else {
      this.playTone(880, 1320, 0.14, "sine", 0.16, 0);
      this.playTone(1320, 1760, 0.16, "triangle", 0.12, 0.05);
    }
  }

  playCheckpoint() {
    this.playTone(523, 523, 0.15, "sine", 0.15, 0);
    this.playTone(659, 659, 0.15, "sine", 0.15, 0.08);
    this.playTone(1046, 1046, 0.26, "triangle", 0.16, 0.16);
  }

  playHurt() {
    this.playTone(220, 75, 0.28, "sawtooth", 0.18, 0);
  }

  playLowEnergy() {
    this.playTone(190, 140, 0.12, "square", 0.07, 0);
  }

  playBossHit() {
    this.playTone(180, 520, 0.18, "sawtooth", 0.18, 0);
    this.playTone(740, 1120, 0.28, "triangle", 0.16, 0.05);
  }

  playPortal() {
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.02, 0.22, "sine", 0.15, idx * 0.07);
    });
  }

  playVictoryFanfare() {
    const chord = [523, 659, 784, 1046, 1318, 1568];
    chord.forEach((n, idx) => {
      this.playTone(n, n, 0.42, "triangle", 0.16, idx * 0.08);
    });
  }
}
