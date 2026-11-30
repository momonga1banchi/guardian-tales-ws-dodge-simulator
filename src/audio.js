function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Tiny valid 1-sample silent WAV data URI used to switch iOS Safari into active playback audio session
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

// =====================================================
// Original Symphonic-Rock / Electronic Arena Battle BGM
// Key: E Minor | Default BPM: 148 (adjustable 110..200 + Tap Tempo)
// 16-bar dynamic arrangement (256 16th-note steps):
//   Bars 0..3:  Intro / Driving riff + staccato strings buildup
//   Bars 4..7:  A-section heroic motif + palm-muted rock guitar
//   Bars 8..11: B-section soaring Arena chorus (brass/lead octave + crash)
//   Bars 12..15: Final climax + bar-15 snare/tom break into loop!
// =====================================================
const TOTAL_STEPS = 256;

// Progression in E minor (classic dramatic RPG PvP arena harmony)
// Em -> C -> D -> Bm | Em -> C -> Am -> B7 | C -> D -> Em -> G | Am -> B7 -> Em -> B7
const BAR_HARMONY = [
  { root: 40, fifth: 47, tones: [52, 55, 59, 64] }, // 0: Em
  { root: 36, fifth: 43, tones: [48, 52, 55, 60] }, // 1: C
  { root: 38, fifth: 45, tones: [50, 54, 57, 62] }, // 2: D
  { root: 35, fifth: 42, tones: [47, 50, 54, 59] }, // 3: Bm

  { root: 40, fifth: 47, tones: [52, 55, 59, 64] }, // 4: Em
  { root: 36, fifth: 43, tones: [48, 52, 55, 60] }, // 5: C
  { root: 33, fifth: 40, tones: [45, 48, 52, 57] }, // 6: Am
  { root: 35, fifth: 42, tones: [47, 51, 54, 57] }, // 7: B7 (dominant lift!)

  { root: 36, fifth: 43, tones: [48, 52, 55, 60] }, // 8: C (Chorus!)
  { root: 38, fifth: 45, tones: [50, 54, 57, 62] }, // 9: D
  { root: 40, fifth: 47, tones: [52, 55, 59, 64] }, // 10: Em
  { root: 43, fifth: 50, tones: [55, 59, 62, 67] }, // 11: G

  { root: 33, fifth: 40, tones: [45, 48, 52, 57] }, // 12: Am
  { root: 35, fifth: 42, tones: [47, 51, 54, 57] }, // 13: B7
  { root: 40, fifth: 47, tones: [52, 55, 59, 64] }, // 14: Em
  { root: 35, fifth: 42, tones: [47, 51, 54, 59] }, // 15: B7 turnaround
];

// Punchy rhythmic guitar power-chord pattern per bar (0 = rest, 1 = palm-mute chug, 2 = open accent)
const GUITAR_GROOVE = [2, 0, 1, 1, 2, 0, 1, 0, 1, 1, 2, 0, 1, 0, 2, 1];
const GUITAR_CHORUS = [2, 0, 1, 2, 0, 1, 2, 0, 2, 0, 1, 2, 0, 1, 2, 1];

// Dramatic brass/synth lead phrase: [step, midiNote, durSteps, accent(0/1)]
const LEAD_PHRASES = [
  // Bars 0..3: Tense sharp staccato battle riff (leaves breathing room!)
  [0, 64, 2, 1], [3, 67, 2, 1], [6, 66, 2, 0], [8, 64, 3, 1], [12, 71, 3, 1],
  [16, 72, 3, 1], [20, 71, 2, 0], [22, 67, 2, 0], [24, 64, 4, 1],
  [32, 66, 2, 1], [35, 69, 2, 1], [38, 71, 2, 0], [40, 74, 4, 1], [44, 71, 3, 0],
  [48, 71, 4, 1], [54, 69, 2, 0], [56, 66, 4, 1], [60, 67, 2, 0], [62, 69, 2, 1],

  // Bars 4..7: Driving verse melody climbing in tension
  [64, 71, 4, 1], [68, 74, 2, 0], [70, 76, 2, 1], [72, 74, 3, 0], [75, 71, 3, 1], [78, 67, 2, 0],
  [80, 72, 5, 1], [86, 71, 2, 0], [88, 67, 4, 1], [92, 71, 4, 0],
  [96, 69, 3, 1], [99, 72, 3, 1], [102, 76, 2, 1], [104, 74, 4, 0], [108, 72, 4, 0],
  [112, 71, 6, 1], [118, 74, 2, 1], [120, 75, 4, 1], [124, 78, 4, 1],

  // Bars 8..11: Explosive Symphonic Arena Chorus (high soaring brass + synth!)
  [128, 79, 5, 1], [134, 76, 2, 0], [136, 79, 3, 1], [139, 81, 3, 1], [142, 79, 2, 0],
  [144, 78, 5, 1], [150, 74, 2, 0], [152, 78, 4, 1], [156, 81, 4, 1],
  [160, 83, 6, 1], [166, 79, 2, 0], [168, 76, 4, 1], [172, 79, 4, 1],
  [176, 86, 5, 1], [182, 83, 2, 0], [184, 79, 4, 1], [188, 83, 4, 1],

  // Bars 12..15: Final Climax -> Dramatic Turnaround
  [192, 81, 4, 1], [196, 83, 2, 0], [198, 84, 2, 1], [200, 83, 3, 0], [203, 81, 3, 1], [206, 79, 2, 0],
  [208, 78, 5, 1], [214, 75, 2, 1], [216, 78, 4, 1], [220, 83, 4, 1],
  [224, 88, 6, 1], [230, 83, 2, 0], [232, 79, 4, 1], [236, 76, 4, 0],
  [240, 78, 3, 1], [243, 81, 3, 1], [246, 79, 2, 0], [248, 78, 4, 1], [252, 75, 4, 1],
];

const LEAD_MAP = new Map();
for (const [step, midi, dur, accent] of LEAD_PHRASES) {
  LEAD_MAP.set(step, { midi, dur, accent });
}

// Fast energetic staccato string ostinato pattern (indices into chord.tones)
const STRING_OSTINATO = [0, 2, 1, 3, 2, 3, 1, 2, 0, 3, 2, 1, 3, 2, 1, 3];

function createDistortionCurve(amount = 42) {
  const n = 512;
  const curve = new Float32Array(n);
  const k = amount;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
  }
  return curve;
}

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
    this.bgmBpm = 148;
    this.bgmDucking = false;
    this.bgmMasterGain = null;
    this.bgmReverbSend = null;
    this.guitarShaper = null;
    this.guitarBus = null;
    this.masterCompressor = null;
    this.noiseBuffer = null;
    this.bgmTimerId = null;
    this.bgmNextStepTime = 0;
    this.bgmCurrentStep = 0;
    this.bgmRunning = false;
  }

  getStepSec() {
    const bpm = Math.max(90, Math.min(220, Number(this.bgmBpm) || 148));
    return 60 / bpm / 4;
  }

  configureIosPlaybackSession() {
    try {
      if (typeof navigator !== 'undefined' && navigator.audioSession) {
        navigator.audioSession.type = 'playback';
      }
    } catch {
      // Ignore if unsupported
    }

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

  buildReverbImpulse(ctx, seconds = 1.25, decay = 2.8) {
    const sr = ctx.sampleRate || 44100;
    const len = Math.floor(sr * seconds);
    const impulse = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
        data[i] = (Math.random() * 2 - 1) * env;
      }
    }
    return impulse;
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
        this.masterCompressor.threshold.value = -12;
        this.masterCompressor.knee.value = 14;
        this.masterCompressor.ratio.value = 4.5;
        this.masterCompressor.connect(this.ctx.destination);
      } else {
        this.masterCompressor = this.ctx.destination;
      }
    }

    if (this.ctx && !this.bgmMasterGain) {
      this.bgmMasterGain = this.ctx.createGain();
      this.bgmMasterGain.gain.value = this.getEffectiveBgmGain();
      this.bgmMasterGain.connect(this.masterCompressor);

      // Stereo hall reverb send for rich orchestral / arena depth
      if (typeof this.ctx.createConvolver === 'function') {
        const convolver = this.ctx.createConvolver();
        convolver.buffer = this.buildReverbImpulse(this.ctx, 1.15, 2.9);
        const revFilter = this.ctx.createBiquadFilter();
        revFilter.type = 'lowpass';
        revFilter.frequency.value = 3400;
        const revReturn = this.ctx.createGain();
        revReturn.gain.value = 0.28;

        this.bgmReverbSend = this.ctx.createGain();
        this.bgmReverbSend.gain.value = 0.7;
        this.bgmReverbSend.connect(convolver);
        convolver.connect(revFilter);
        revFilter.connect(revReturn);
        revReturn.connect(this.bgmMasterGain);
      }

      // Dedicated overdriven rock guitar bus (WaveShaper + guitar cabinet lowpass/mid-bump)
      if (typeof this.ctx.createWaveShaper === 'function') {
        this.guitarBus = this.ctx.createGain();
        this.guitarBus.gain.value = 1.0;

        this.guitarShaper = this.ctx.createWaveShaper();
        this.guitarShaper.curve = createDistortionCurve(36);
        this.guitarShaper.oversample = '2x';

        const cabHP = this.ctx.createBiquadFilter();
        cabHP.type = 'highpass';
        cabHP.frequency.value = 120;

        const cabLP = this.ctx.createBiquadFilter();
        cabLP.type = 'lowpass';
        cabLP.frequency.value = 2600;
        cabLP.Q.value = 1.1;

        const cabOut = this.ctx.createGain();
        cabOut.gain.value = 0.26;

        this.guitarBus.connect(this.guitarShaper);
        this.guitarShaper.connect(cabHP);
        cabHP.connect(cabLP);
        cabLP.connect(cabOut);
        cabOut.connect(this.bgmMasterGain);
        if (this.bgmReverbSend) cabOut.connect(this.bgmReverbSend);
      } else {
        this.guitarBus = this.bgmMasterGain;
      }
    }

    if (this.ctx && !this.noiseBuffer) {
      const len = Math.floor(this.ctx.sampleRate * 0.6);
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
    const base = Math.max(0, Math.min(1, this.bgmVolume)) * 0.9;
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

  unlock() {
    this.unlockFromGesture();
  }

  installAutoUnlock() {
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

  setBgmBpm(bpm) {
    this.bgmBpm = Math.max(90, Math.min(220, Math.round(Number(bpm) || 148)));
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
        const stepSec = this.getStepSec();
        this.scheduleBgmStep(this.bgmCurrentStep, this.bgmNextStepTime, stepSec);
        this.bgmNextStepTime += stepSec;
        this.bgmCurrentStep = (this.bgmCurrentStep + 1) % TOTAL_STEPS;
      }
    };

    tick();
    this.bgmTimerId = setInterval(tick, 24);
  }

  stopBgmLoop() {
    this.bgmRunning = false;
    if (this.bgmTimerId !== null) {
      clearInterval(this.bgmTimerId);
      this.bgmTimerId = null;
    }
  }

  scheduleBgmStep(step, time, stepSec = this.getStepSec()) {
    const ctx = this.ctx;
    if (!ctx || !this.bgmMasterGain) return;

    const bar = Math.floor(step / 16);
    const beatStep = step % 16;
    const harmony = BAR_HARMONY[bar];
    const isChorus = bar >= 8;
    const isBreakBar = bar === 7 || bar === 15;

    // 1. Overdriven Rock Guitar Power Chords (palm-muted chugs + open accents)
    const gPat = isChorus ? GUITAR_CHORUS[beatStep] : GUITAR_GROOVE[beatStep];
    if (gPat > 0 && !(isBreakBar && beatStep >= 12)) {
      const dur = gPat === 2 ? stepSec * 2.1 : stepSec * 0.72;
      this.playPowerGuitar(time, harmony.root + 12, harmony.fifth + 12, dur, gPat === 2);
    }

    // 2. Punchy Sub/Rock Bass (tight 8th-note pump + octave groove)
    if (beatStep % 2 === 0 && !(isBreakBar && beatStep >= 14)) {
      const oct = beatStep === 6 || beatStep === 14 ? 12 : 0;
      const accent = beatStep === 0 || beatStep === 8;
      this.playBass(time, midiToFreq(harmony.root + oct), stepSec * 1.8, accent);
    }

    // 3. Urgent Symphonic Staccato Strings (Arena tension!)
    if (beatStep % 2 === 0 || (isChorus && beatStep % 4 === 3)) {
      const sTone = harmony.tones[STRING_OSTINATO[beatStep]];
      this.playStaccatoString(time, midiToFreq(sTone + (isChorus ? 12 : 0)), stepSec * 1.2, isChorus ? 0.14 : 0.1);
    }

    // 4. Heroic Brass / Synth Lead with Vibrato (octave doubled in Chorus!)
    const lead = LEAD_MAP.get(step);
    if (lead) {
      this.playHeroicLead(
        time,
        midiToFreq(lead.midi),
        stepSec * lead.dur * 0.96,
        isChorus,
        Boolean(lead.accent)
      );
    }

    // 5. Dynamic Rock/Electro Drum Kit
    // Crash cymbal on section hits (bars 0, 4, 8, 12)
    if (beatStep === 0 && (bar === 0 || bar === 4 || bar === 8 || bar === 12)) {
      this.playCrash(time, bar === 8 ? 0.24 : 0.17);
    }

    // Kick drum (driving double-kick feel in chorus)
    const kickHit = isChorus
      ? beatStep === 0 || beatStep === 3 || beatStep === 6 || beatStep === 8 || beatStep === 10 || (beatStep === 14 && !isBreakBar)
      : beatStep === 0 || beatStep === 6 || beatStep === 8 || (beatStep === 14 && !isBreakBar);
    if (kickHit) {
      this.playKick(time, beatStep === 0 || beatStep === 8 ? 0.65 : 0.48);
    }

    // Snare with ghost notes + bar 7/15 dramatic tom/snare break fill
    if (beatStep === 4 || beatStep === 12) {
      this.playSnare(time, 0.34);
    } else if (isChorus && (beatStep === 7 || beatStep === 15) && !isBreakBar) {
      this.playSnare(time, 0.11); // Tight ghost snare
    }

    if (isBreakBar && beatStep >= 10) {
      if (beatStep === 10 || beatStep === 11) this.playTom(time, 185);
      if (beatStep === 12 || beatStep === 13) this.playTom(time, 145);
      if (beatStep === 14) this.playSnare(time, 0.3);
      if (beatStep === 15) this.playSnare(time, 0.38);
    }

    // Crisp Hi-hat groove (closed 16ths + open off-beat accent)
    if (!isBreakBar || beatStep < 12) {
      const isOpen = isChorus && (beatStep === 2 || beatStep === 10);
      if (isOpen) {
        this.playHat(time, 0.13, 0.13);
      } else if (beatStep % 2 === 0) {
        this.playHat(time, 0.085, 0.035);
      } else if (isChorus) {
        this.playHat(time, 0.04, 0.025);
      }
    }
  }

  playPowerGuitar(time, rootMidi, fifthMidi, duration, isOpen) {
    const ctx = this.ctx;
    const gain = ctx.createGain();
    const peak = isOpen ? 0.42 : 0.24;

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.007);
    gain.gain.exponentialRampToValueAtTime(isOpen ? peak * 0.55 : 0.0001, time + duration);
    if (isOpen) {
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.04);
    }
    gain.connect(this.guitarBus);

    for (const midi of [rootMidi, fifthMidi, rootMidi + 12]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(midiToFreq(midi), time);
      osc.connect(gain);
      osc.start(time);
      osc.stop(time + duration + 0.05);
    }
  }

  playHeroicLead(time, freq, duration, isChorus, accent) {
    const ctx = this.ctx;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(accent ? 4400 : 3200, time);
    filter.frequency.exponentialRampToValueAtTime(1650, time + duration);

    const gain = ctx.createGain();
    const peak = isChorus ? 0.26 : 0.2;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.014);
    gain.gain.setValueAtTime(peak * 0.85, time + Math.max(0.025, duration - 0.04));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.06);

    filter.connect(gain);
    gain.connect(this.bgmMasterGain);
    if (this.bgmReverbSend) gain.connect(this.bgmReverbSend);

    // Subtle expressive vibrato on longer notes
    let lfo = null;
    let lfoGain = null;
    if (duration >= 0.24) {
      lfo = ctx.createOscillator();
      lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(5.8, time);
      lfoGain.gain.setValueAtTime(0, time);
      lfoGain.gain.linearRampToValueAtTime(freq * 0.009, time + 0.14);
      lfo.connect(lfoGain);
      lfo.start(time);
      lfo.stop(time + duration + 0.07);
    }

    // Thick detuned brass/lead stack (+ lower octave body during chorus)
    const freqs = isChorus ? [freq, freq * 1.0045, freq * 0.9955, freq * 0.5] : [freq, freq * 1.004, freq * 0.996];
    for (let i = 0; i < freqs.length; i++) {
      const osc = ctx.createOscillator();
      osc.type = i === 3 ? 'sawtooth' : i === 0 ? 'sawtooth' : 'square';
      // Crisp brass pitch scoop on accented notes
      if (accent && i < 3) {
        osc.frequency.setValueAtTime(freqs[i] * 0.975, time);
        osc.frequency.exponentialRampToValueAtTime(freqs[i], time + 0.022);
      } else {
        osc.frequency.setValueAtTime(freqs[i], time);
      }
      if (lfoGain && i < 3) lfoGain.connect(osc.frequency);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + duration + 0.07);
    }
  }

  playStaccatoString(time, freq, duration, peak) {
    const ctx = this.ctx;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(Math.min(3600, freq * 2.4), time);
    filter.Q.value = 0.85;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    filter.connect(gain);
    gain.connect(this.bgmMasterGain);
    if (this.bgmReverbSend) gain.connect(this.bgmReverbSend);

    for (const detune of [0.996, 1.004]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq * detune, time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + duration + 0.02);
    }
  }

  playBass(time, freq, duration, accent) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    sub.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    sub.frequency.setValueAtTime(freq * 0.5, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(accent ? 860 : 580, time);
    filter.frequency.exponentialRampToValueAtTime(190, time + duration);

    const peak = accent ? 0.42 : 0.3;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmMasterGain);

    osc.start(time);
    sub.start(time);
    osc.stop(time + duration + 0.02);
    sub.stop(time + duration + 0.02);
  }

  playKick(time, peak = 0.6) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, time);
    osc.frequency.exponentialRampToValueAtTime(40, time + 0.095);

    gain.gain.setValueAtTime(peak, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.13);

    osc.connect(gain);
    gain.connect(this.bgmMasterGain);
    osc.start(time);
    osc.stop(time + 0.14);
  }

  playTom(time, startFreq) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 0.48, time + 0.12);

    gain.gain.setValueAtTime(0.42, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);

    osc.connect(gain);
    gain.connect(this.bgmMasterGain);
    if (this.bgmReverbSend) gain.connect(this.bgmReverbSend);
    osc.start(time);
    osc.stop(time + 0.15);
  }

  playSnare(time, peak = 0.32) {
    const ctx = this.ctx;
    // Snare body tone
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(210, time);
    body.frequency.exponentialRampToValueAtTime(115, time + 0.07);
    bodyGain.gain.setValueAtTime(peak * 0.75, time);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.08);
    body.connect(bodyGain);
    bodyGain.connect(this.bgmMasterGain);
    body.start(time);
    body.stop(time + 0.09);

    // Snare wire noise snap
    if (!this.noiseBuffer) return;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, time);
    filter.Q.value = 0.75;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(peak, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.13);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmMasterGain);
    if (this.bgmReverbSend) gain.connect(this.bgmReverbSend);
    noise.start(time);
    noise.stop(time + 0.14);
  }

  playHat(time, peak = 0.08, dur = 0.035) {
    const ctx = this.ctx;
    if (!this.noiseBuffer) return;

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(7600, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(peak, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmMasterGain);
    noise.start(time);
    noise.stop(time + dur + 0.01);
  }

  playCrash(time, peak = 0.2) {
    const ctx = this.ctx;
    if (!this.noiseBuffer) return;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(4200, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(peak, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.52);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmMasterGain);
    if (this.bgmReverbSend) gain.connect(this.bgmReverbSend);
    noise.start(time);
    noise.stop(time + 0.55);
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
    this.playTone(540, 880, 0.14, 'triangle', 0.22);
  }

  playLeap() {
    this.playTone(260, 440, 0.13, 'sine', 0.16);
  }

  playIcePulse(hitIndex = 0) {
    const base = 240 + hitIndex * 65;
    this.playTone(base, base * 0.45, 0.12, 'sawtooth', 0.12);
  }

  playHit() {
    this.playTone(190, 75, 0.16, 'square', 0.24);
  }

  playAilment() {
    this.playTone(320, 120, 0.28, 'sawtooth', 0.26);
    setTimeout(() => this.playTone(170, 85, 0.25, 'square', 0.22), 80);
  }

  playPerfectDodge() {
    this.playTone(660, 990, 0.12, 'triangle', 0.2);
    setTimeout(() => this.playTone(990, 1320, 0.16, 'triangle', 0.18), 75);
  }
}
