function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Tiny valid 1-sample silent WAV data URI used to switch iOS Safari into active playback audio session
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

// =====================================================
// Original High-Tempo Synth-Rock Arena Battle BGM
// Key: D Minor | BPM: 158 | 16-bar seamless loop (256 16th-note steps)
// =====================================================
const BGM_BPM = 158;
const STEP_SEC = 60 / BGM_BPM / 4; // 16th note duration (~0.0949s)
const TOTAL_STEPS = 256; // 16 bars * 16 steps

const BAR_CHORDS = [
  { root: 38, tones: [50, 53, 57, 62] }, // 0: Dm
  { root: 34, tones: [46, 50, 53, 58] }, // 1: Bb
  { root: 36, tones: [48, 52, 55, 60] }, // 2: C
  { root: 33, tones: [45, 49, 52, 55] }, // 3: A7
  { root: 38, tones: [50, 53, 57, 62] }, // 4: Dm
  { root: 34, tones: [46, 50, 53, 58] }, // 5: Bb
  { root: 36, tones: [48, 52, 55, 60] }, // 6: C
  { root: 33, tones: [45, 49, 52, 57] }, // 7: A
  { root: 43, tones: [55, 58, 62, 67] }, // 8: Gm
  { root: 38, tones: [50, 53, 57, 62] }, // 9: Dm
  { root: 34, tones: [46, 50, 53, 58] }, // 10: Bb
  { root: 36, tones: [48, 52, 55, 60] }, // 11: C
  { root: 43, tones: [55, 58, 62, 67] }, // 12: Gm
  { root: 33, tones: [45, 49, 52, 55] }, // 13: A7
  { root: 38, tones: [50, 53, 57, 62] }, // 14: Dm
  { root: 33, tones: [45, 49, 52, 57] }, // 15: A7 turnaround
];

const LEAD_EVENTS = [
  // Bar 0 (Dm)
  [0, 74, 3], [3, 77, 3], [6, 76, 2], [8, 74, 2], [10, 72, 2], [12, 69, 4],
  // Bar 1 (Bb)
  [16, 70, 3], [19, 74, 3], [22, 72, 2], [24, 70, 4], [28, 69, 4],
  // Bar 2 (C)
  [32, 72, 3], [35, 76, 3], [38, 74, 2], [40, 72, 2], [42, 74, 2], [44, 76, 4],
  // Bar 3 (A7)
  [48, 73, 4], [52, 76, 2], [54, 74, 2], [56, 73, 4], [60, 69, 4],

  // Bar 4 (Dm)
  [64, 74, 2], [66, 76, 2], [68, 77, 4], [72, 81, 3], [75, 79, 3], [78, 77, 2],
  // Bar 5 (Bb)
  [80, 74, 3], [83, 77, 3], [86, 74, 2], [88, 70, 4], [92, 74, 4],
  // Bar 6 (C)
  [96, 76, 3], [99, 79, 3], [102, 77, 2], [104, 76, 2], [106, 74, 2], [108, 72, 4],
  // Bar 7 (A -> lift)
  [112, 73, 6], [118, 76, 2], [120, 79, 4], [124, 81, 4],

  // Bar 8 (Gm - climax)
  [128, 82, 4], [132, 81, 2], [134, 79, 2], [136, 77, 2], [138, 79, 2], [140, 82, 4],
  // Bar 9 (Dm)
  [144, 81, 4], [148, 77, 2], [150, 74, 2], [152, 77, 4], [156, 81, 4],
  // Bar 10 (Bb)
  [160, 79, 3], [163, 77, 3], [166, 74, 2], [168, 77, 4], [172, 79, 4],
  // Bar 11 (C)
  [176, 81, 3], [179, 79, 3], [182, 76, 2], [184, 79, 4], [188, 84, 4],

  // Bar 12 (Gm - peak)
  [192, 82, 3], [195, 86, 3], [198, 84, 2], [200, 82, 2], [202, 81, 2], [204, 79, 4],
  // Bar 13 (A7)
  [208, 81, 4], [212, 79, 2], [214, 76, 2], [216, 73, 4], [220, 76, 4],
  // Bar 14 (Dm)
  [224, 74, 6], [230, 77, 2], [232, 81, 4], [236, 77, 4],
  // Bar 15 (A7 turnaround)
  [240, 76, 3], [243, 79, 3], [246, 76, 2], [248, 73, 4], [252, 76, 2], [254, 73, 2],
];

const LEAD_MAP = new Map();
for (const [step, midi, dur] of LEAD_EVENTS) {
  LEAD_MAP.set(step, { midi, dur });
}

const ARP_PATTERN = [0, 1, 2, 3, 2, 1, 3, 2, 0, 2, 1, 3, 2, 3, 1, 2];

export class SoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.unlocked = false;
    this.iosHtmlAudioUnlocked = false;
    this.silentAudioEl = null;

    // BGM state
    this.bgmEnabled = true;
    this.bgmVolume = 0.55;
    this.bgmDucking = false;
    this.bgmMasterGain = null;
    this.masterCompressor = null;
    this.noiseBuffer = null;
    this.bgmTimerId = null;
    this.bgmNextStepTime = 0;
    this.bgmCurrentStep = 0;
    this.bgmRunning = false;
  }

  configureIosPlaybackSession() {
    // iOS 17+ Safari AudioSession API: allows Web Audio to play even when iPhone silent switch is ON
    try {
      if (typeof navigator !== 'undefined' && navigator.audioSession) {
        navigator.audioSession.type = 'playback';
      }
    } catch {
      // Ignore if unsupported
    }

    // Fallback for older iOS Safari: trigger a tiny silent <audio> element inside user gesture
    if (!this.iosHtmlAudioUnlocked && typeof Audio !== 'undefined') {
      try {
        if (!this.silentAudioEl) {
          this.silentAudioEl = new Audio(SILENT_WAV_DATA_URI);
          this.silentAudioEl.setAttribute('playsinline', '');
          this.silentAudioEl.muted = false;
        }
        const p = this.silentAudioEl.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            this.iosHtmlAudioUnlocked = true;
          }).catch(() => {});
        } else {
          this.iosHtmlAudioUnlocked = true;
        }
      } catch {
        // Ignore
      }
    }
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.ctx.onstatechange = () => {
          if (this.ctx && this.ctx.state === 'running') {
            this.unlocked = true;
            this.updateBgmGain();
            if (this.bgmEnabled) this.startBgmLoop();
          }
        };
      }
    }
    if (this.ctx && !this.masterCompressor) {
      if (typeof this.ctx.createDynamicsCompressor === 'function') {
        this.masterCompressor = this.ctx.createDynamicsCompressor();
        this.masterCompressor.threshold.value = -10;
        this.masterCompressor.knee.value = 12;
        this.masterCompressor.ratio.value = 4;
        this.masterCompressor.connect(this.ctx.destination);
      } else {
        this.masterCompressor = this.ctx.destination;
      }
    }
    if (this.ctx && !this.bgmMasterGain) {
      this.bgmMasterGain = this.ctx.createGain();
      this.bgmMasterGain.gain.value = this.getEffectiveBgmGain();
      this.bgmMasterGain.connect(this.masterCompressor);
    }
    if (this.ctx && !this.noiseBuffer) {
      const len = Math.floor(this.ctx.sampleRate * 0.25);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    return this.ctx;
  }

  getEffectiveBgmGain() {
    if (!this.bgmEnabled) return 0;
    const base = Math.max(0, Math.min(1, this.bgmVolume)) * 0.85;
    return this.bgmDucking ? base * 0.35 : base;
  }

  updateBgmGain() {
    if (!this.ctx || !this.bgmMasterGain) return;
    const target = this.getEffectiveBgmGain();
    try {
      this.bgmMasterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.03);
    } catch {
      this.bgmMasterGain.gain.value = target;
    }
  }

  // MUST be called from a real user gesture (touchstart/touchend/pointerup/click/keydown)
  unlockFromGesture() {
    this.configureIosPlaybackSession();
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      ctx.resume()
        .then(() => {
          if (ctx.state === 'running') {
            this.unlocked = true;
            this.updateBgmGain();
            if (this.bgmEnabled) this.startBgmLoop();
          }
        })
        .catch(() => {});
    }

    // Play a 1-sample silent Web Audio buffer inside the gesture callstack
    if (!this.unlocked) {
      try {
        const buffer = ctx.createBuffer(1, 1, 22050);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start(0);
        if (ctx.state === 'running') {
          this.unlocked = true;
        }
      } catch {
        // Retry on next gesture
      }
    }

    if (ctx.state === 'running') {
      this.unlocked = true;
      this.updateBgmGain();
      if (this.bgmEnabled) this.startBgmLoop();
    }
  }

  // Backward-compatible alias
  unlock() {
    this.unlockFromGesture();
  }

  installAutoUnlock() {
    // Do NOT create AudioContext before the first user gesture (breaks iOS Safari audio unlock!)
    const onGesture = () => {
      if (!this.enabled && !this.bgmEnabled) return;
      if (!this.ctx || !this.unlocked || this.ctx.state !== 'running') {
        this.unlockFromGesture();
      } else if (this.bgmEnabled && !this.bgmRunning) {
        this.startBgmLoop();
      }
    };

    for (const evt of ['touchstart', 'touchend', 'pointerdown', 'pointerup', 'keydown', 'click']) {
      window.addEventListener(evt, onGesture, { capture: true, passive: true });
    }

    // Pause BGM cleanly when app/tab goes to background; resume on return
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        if (this.ctx && this.ctx.state !== 'running' && (this.enabled || this.bgmEnabled)) {
          this.ctx.resume().catch(() => {});
        }
        if (this.bgmEnabled && this.ctx && this.ctx.state === 'running') {
          this.startBgmLoop();
        }
      } else {
        this.stopBgmLoop();
      }
    });
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
  }

  setBgmEnabled(enabled, fromUserGesture = false) {
    this.bgmEnabled = Boolean(enabled);
    if (this.ctx) {
      this.updateBgmGain();
    }
    if (this.bgmEnabled) {
      if (fromUserGesture) {
        this.unlockFromGesture();
      } else if (this.ctx && this.ctx.state === 'running') {
        this.startBgmLoop();
      }
    } else {
      this.stopBgmLoop();
    }
  }

  setBgmVolume(vol) {
    this.bgmVolume = Math.max(0, Math.min(1, Number(vol) || 0));
    this.updateBgmGain();
  }

  setBgmDucking(duck) {
    this.bgmDucking = Boolean(duck);
    this.updateBgmGain();
  }

  startBgmLoop() {
    if (!this.bgmEnabled || this.bgmRunning) return;
    if (!this.ctx || this.ctx.state !== 'running') return;

    this.bgmRunning = true;
    this.bgmNextStepTime = this.ctx.currentTime + 0.04;
    this.updateBgmGain();

    const scheduleAheadSec = 0.14;
    const tick = () => {
      if (!this.bgmRunning || !this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') {
        return;
      }
      if (this.bgmNextStepTime < this.ctx.currentTime - 0.25) {
        this.bgmNextStepTime = this.ctx.currentTime + 0.04;
      }
      while (this.bgmNextStepTime < this.ctx.currentTime + scheduleAheadSec) {
        this.scheduleBgmStep(this.bgmCurrentStep, this.bgmNextStepTime);
        this.bgmNextStepTime += STEP_SEC;
        this.bgmCurrentStep = (this.bgmCurrentStep + 1) % TOTAL_STEPS;
      }
    };

    tick();
    this.bgmTimerId = setInterval(tick, 28);
  }

  stopBgmLoop() {
    this.bgmRunning = false;
    if (this.bgmTimerId !== null) {
      clearInterval(this.bgmTimerId);
      this.bgmTimerId = null;
    }
  }

  scheduleBgmStep(step, time) {
    const ctx = this.ctx;
    const dest = this.bgmMasterGain;
    if (!ctx || !dest) return;

    const bar = Math.floor(step / 16);
    const beatStep = step % 16;
    const chord = BAR_CHORDS[bar];

    // 1. Driving 8th-note Rock Bass
    if (beatStep % 2 === 0) {
      const octaveBoost = beatStep === 6 || beatStep === 14 ? 12 : 0;
      this.playBgmBass(time, midiToFreq(chord.root + octaveBoost), STEP_SEC * 1.75);
    }

    // 2. Crisp 16th-note Arena Arpeggio
    const arpNote = chord.tones[ARP_PATTERN[beatStep]];
    this.playBgmArp(time, midiToFreq(arpNote + 12), STEP_SEC * 0.85, bar >= 8 ? 0.15 : 0.11);

    // 3. Power Chord Stab
    if (beatStep === 0 || beatStep === 6 || beatStep === 10) {
      this.playBgmPadChord(time, chord.tones.slice(0, 3), STEP_SEC * (beatStep === 0 ? 4.2 : 2.5));
    }

    // 4. Heroic Lead Synth Melody
    const lead = LEAD_MAP.get(step);
    if (lead) {
      this.playBgmLead(time, midiToFreq(lead.midi), STEP_SEC * lead.dur * 0.94, bar >= 8);
    }

    // 5. Energetic Arena Drums
    const isFillBar = bar === 7 || bar === 15;
    if (beatStep === 0 || beatStep === 6 || beatStep === 8 || (beatStep === 14 && !isFillBar)) {
      this.playBgmKick(time);
    }
    if (beatStep === 4 || beatStep === 12) {
      this.playBgmSnare(time, 0.3);
    }
    if (isFillBar && beatStep >= 12) {
      this.playBgmSnare(time, beatStep === 15 ? 0.34 : 0.22);
    }
    if (beatStep % 2 === 0 || (bar >= 8 && beatStep % 4 === 3)) {
      this.playBgmHat(time, beatStep % 4 === 2 ? 0.13 : 0.08);
    }
  }

  playBgmLead(time, freq, duration, intense) {
    const ctx = this.ctx;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.004, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(intense ? 3800 : 3000, time);
    filter.frequency.exponentialRampToValueAtTime(1500, time + duration);

    const peak = intense ? 0.28 : 0.23;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.012);
    gain.gain.setValueAtTime(peak * 0.82, time + Math.max(0.02, duration - 0.03));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.03);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmMasterGain);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + duration + 0.04);
    osc2.stop(time + duration + 0.04);
  }

  playBgmBass(time, freq, duration) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(680, time);
    filter.frequency.exponentialRampToValueAtTime(240, time + duration);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.4, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmMasterGain);

    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  playBgmArp(time, freq, duration, peak) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(gain);
    gain.connect(this.bgmMasterGain);
    osc.start(time);
    osc.stop(time + duration + 0.015);
  }

  playBgmPadChord(time, midiNotes, duration) {
    const ctx = this.ctx;
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1250, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.12, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    filter.connect(gain);
    gain.connect(this.bgmMasterGain);

    for (const midi of midiNotes) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(midiToFreq(midi), time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + duration + 0.02);
    }
  }

  playBgmKick(time) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(155, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);

    gain.gain.setValueAtTime(0.55, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.13);

    osc.connect(gain);
    gain.connect(this.bgmMasterGain);
    osc.start(time);
    osc.stop(time + 0.14);
  }

  playBgmSnare(time, peak = 0.28) {
    const ctx = this.ctx;
    if (!this.noiseBuffer) return;

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1850, time);
    filter.Q.value = 0.9;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(peak, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmMasterGain);
    noise.start(time);
    noise.stop(time + 0.12);
  }

  playBgmHat(time, peak = 0.09) {
    const ctx = this.ctx;
    if (!this.noiseBuffer) return;

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(7200, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(peak, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmMasterGain);
    noise.start(time);
    noise.stop(time + 0.05);
  }

  // =====================================================
  // Combat SFX
  // =====================================================
  playTone(freqStart, freqEnd, duration, type = 'sine', gainPeak = 0.15) {
    if (!this.enabled) return;
    if (!this.ctx || this.ctx.state !== 'running') return;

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
    gain.connect(this.masterCompressor || this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playCastCue() {
    this.playTone(540, 880, 0.14, 'triangle', 0.2);
  }

  playLeap() {
    this.playTone(260, 440, 0.13, 'sine', 0.15);
  }

  playIcePulse(hitIndex = 0) {
    const base = 240 + hitIndex * 65;
    this.playTone(base, base * 0.45, 0.12, 'sawtooth', 0.11);
  }

  playHit() {
    this.playTone(190, 75, 0.16, 'square', 0.22);
  }

  playAilment() {
    this.playTone(320, 120, 0.28, 'sawtooth', 0.24);
    setTimeout(() => this.playTone(170, 85, 0.25, 'square', 0.2), 80);
  }

  playPerfectDodge() {
    this.playTone(660, 990, 0.12, 'triangle', 0.18);
    setTimeout(() => this.playTone(990, 1320, 0.16, 'triangle', 0.16), 75);
  }
}
