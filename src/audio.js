export class SoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.unlocked = false;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    return this.ctx;
  }

  unlock() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      ctx.resume().catch(() => {});
    }

    // Play a 1-sample silent buffer once on user gesture to reliably unlock iOS Safari Web Audio
    if (!this.unlocked) {
      try {
        const buffer = ctx.createBuffer(1, 1, 22050);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start(0);
        this.unlocked = true;
      } catch {
        // Retry on next gesture
      }
    }
  }

  installAutoUnlock() {
    // Attempt immediate unlock (works in environments that allow autoplay)
    this.unlock();

    // Unlock on the very first touch, tap, click, or keypress anywhere (including mobile pad / keyboard)
    const onGesture = () => {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      if (!this.unlocked || ctx.state !== 'running') {
        this.unlock();
      }
    };

    for (const evt of ['touchstart', 'touchend', 'pointerdown', 'keydown', 'click']) {
      window.addEventListener(evt, onGesture, { capture: true, passive: true });
    }

    // Re-resume when returning from iOS background / Home Screen PWA switch
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && this.enabled && this.ctx) {
        if (this.ctx.state !== 'running') {
          this.ctx.resume().catch(() => {});
        }
      }
    });
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (this.enabled) {
      this.unlock();
    }
  }

  playTone(freqStart, freqEnd, duration, type = 'sine', gainPeak = 0.12) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Never queue oscillators while suspended (prevents stale sound burst when unlocked later)
    if (ctx.state !== 'running') {
      ctx.resume().catch(() => {});
      return;
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playCastCue() {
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
