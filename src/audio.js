export class SoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
  }

  playTone(freqStart, freqEnd, duration, type = 'sine', gainPeak = 0.12) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playCastCue() {
    // Crisp crystalline wind-up chime
    this.playTone(540, 880, 0.14, 'triangle', 0.11);
  }

  playLeap() {
    this.playTone(260, 440, 0.13, 'sine', 0.08);
  }

  playIcePulse(hitIndex = 0) {
    const base = 240 + hitIndex * 65;
    this.playTone(base, base * 0.45, 0.12, 'sawtooth', 0.06);
  }

  playHit() {
    this.playTone(190, 75, 0.16, 'square', 0.14);
  }

  playAilment() {
    this.playTone(320, 120, 0.28, 'sawtooth', 0.16);
    setTimeout(() => this.playTone(170, 85, 0.25, 'square', 0.14), 80);
  }

  playPerfectDodge() {
    this.playTone(660, 990, 0.12, 'triangle', 0.1);
    setTimeout(() => this.playTone(990, 1320, 0.16, 'triangle', 0.09), 75);
  }
}
