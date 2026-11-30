function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Tiny valid 1-sample silent WAV data URI used to switch iOS Safari into active playback audio session
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

const TOTAL_STEPS = 256; // 16 bars * 16th notes

// =====================================================
// Track 1: "Blue Bullet Homage" (90s Japanese Hard Rock)
// Key: Eb Minor (D#m - half-step down rock guitar tuning!) | Default BPM: 135
// Homage DNA (100% original melody):
//   - Exotic dry sitar-like intro riff + tight muted rock guitar
//   - Driving straight 8-beat rock bass & punchy snare
//   - Expressive overdriven lead guitar with string-bends (choking) & vibrato
//   - Soaring B -> C# -> Ebm -> F# chorus + blazing guitar solo!
// =====================================================
const BB_HARMONY = [
  // Bars 0..3: Intro (Ebm vamp with tense b2/b7 rock push)
  { root: 39, fifth: 46, tones: [51, 54, 58, 63] }, // 0: Ebm
  { root: 39, fifth: 46, tones: [51, 54, 58, 63] }, // 1: Ebm
  { root: 35, fifth: 42, tones: [47, 51, 54, 59] }, // 2: B
  { root: 37, fifth: 44, tones: [49, 53, 56, 61] }, // 3: C#

  // Bars 4..7: Driving Verse (Ebm -> C# -> B -> Bb7)
  { root: 39, fifth: 46, tones: [51, 54, 58, 63] }, // 4: Ebm
  { root: 37, fifth: 44, tones: [49, 53, 56, 61] }, // 5: C#
  { root: 35, fifth: 42, tones: [47, 51, 54, 59] }, // 6: B
  { root: 34, fifth: 41, tones: [46, 50, 53, 56] }, // 7: Bb7

  // Bars 8..11: Explosive Chorus (B -> C# -> Ebm -> F#)
  { root: 35, fifth: 42, tones: [47, 51, 54, 59] }, // 8: B
  { root: 37, fifth: 44, tones: [49, 53, 56, 61] }, // 9: C#
  { root: 39, fifth: 46, tones: [51, 54, 58, 63] }, // 10: Ebm
  { root: 42, fifth: 49, tones: [54, 58, 61, 66] }, // 11: F#

  // Bars 12..15: Guitar Solo & Turnaround (G#m -> Bb7 -> Ebm -> Bb7)
  { root: 44, fifth: 51, tones: [56, 59, 63, 68] }, // 12: G#m
  { root: 34, fifth: 41, tones: [46, 50, 53, 56] }, // 13: Bb7
  { root: 39, fifth: 46, tones: [51, 54, 58, 63] }, // 14: Ebm
  { root: 34, fifth: 41, tones: [46, 50, 53, 58] }, // 15: Bb7 break
];

// Exotic sitar-like pluck riff for Intro (bars 0..3) and bar 14-15 echo:
// [step, midiNote, durSteps, slideFromSemitones]
const BB_SITAR_EVENTS = [
  // Bar 0 (Ebm phrygian-spice riff)
  [0, 63, 2, 0], [2, 63, 1, 0], [3, 64, 2, -1], [5, 63, 1, 0], [6, 61, 2, 0],
  [8, 63, 2, 0], [10, 66, 2, -1], [12, 64, 2, 0], [14, 63, 2, 0],
  // Bar 1 (Ebm turnaround riff)
  [16, 63, 2, 0], [18, 63, 1, 0], [19, 64, 2, -1], [21, 63, 1, 0], [22, 61, 2, 0],
  [24, 66, 2, -1], [26, 68, 2, 0], [28, 70, 2, -1], [30, 66, 2, 0],
  // Bar 2 (B - full band slams in!)
  [32, 71, 3, -1], [35, 70, 2, 0], [37, 66, 3, 0], [40, 71, 2, 0], [42, 70, 2, 0], [44, 66, 4, 0],
  // Bar 3 (C# - building climb)
  [48, 73, 3, -1], [51, 70, 2, 0], [53, 68, 3, 0], [56, 73, 2, 0], [58, 75, 2, -1], [60, 73, 2, 0], [62, 70, 2, 0],
];

// Hard-rock lead guitar / vocal-style melody:
// [step, midiNote, durSteps, bendSemitones (0=normal, 1=half-bend, 2=whole-bend), vibrato(0/1)]
const BB_LEAD_EVENTS = [
  // Bars 2..3: Heavy guitar doubles the intro punch
  [32, 59, 4, 0, 0], [36, 58, 2, 0, 0], [38, 54, 2, 0, 0], [40, 59, 4, 1, 0], [44, 58, 4, 0, 0],
  [48, 61, 4, 0, 0], [52, 63, 2, 1, 0], [54, 61, 2, 0, 0], [56, 65, 4, 1, 1], [60, 61, 2, 0, 0],

  // Bars 4..7: Cool driving verse melody (punchy & syncopated)
  [64, 70, 3, 0, 0], [67, 70, 2, 0, 0], [69, 73, 3, 1, 0], [72, 70, 4, 0, 1], [76, 66, 2, 0, 0], [78, 68, 2, 0, 0],
  [80, 68, 4, 1, 0], [84, 66, 2, 0, 0], [86, 65, 2, 0, 0], [88, 68, 4, 0, 1], [92, 70, 4, 0, 0],
  [96, 71, 3, 0, 0], [99, 71, 2, 0, 0], [101, 70, 3, 0, 0], [104, 66, 4, 0, 1], [108, 68, 2, 0, 0], [110, 70, 2, 0, 0],
  [112, 70, 6, 2, 1], [118, 70, 2, 0, 0], [120, 73, 4, 1, 1], [124, 74, 4, 1, 1],

  // Bars 8..11: Explosive "Blue Bullet" Homage Chorus (high soaring rock guitar!)
  [128, 75, 5, 2, 1], [133, 73, 2, 0, 0], [135, 71, 3, 0, 0], [138, 75, 3, 1, 0], [141, 78, 3, 2, 1],
  [144, 77, 5, 1, 1], [149, 75, 2, 0, 0], [151, 73, 3, 0, 0], [154, 75, 3, 0, 0], [157, 77, 3, 1, 0],
  [160, 78, 6, 2, 1], [166, 75, 2, 0, 0], [168, 73, 3, 0, 0], [171, 75, 5, 1, 1],
  [176, 82, 5, 2, 1], [181, 80, 2, 0, 0], [183, 78, 3, 0, 0], [186, 75, 6, 1, 1],

  // Bars 12..15: Blazing Hard-Rock Guitar Solo!
  [192, 80, 3, 2, 1], [195, 78, 2, 0, 0], [197, 75, 2, 0, 0], [199, 78, 2, 0, 0],
  [201, 80, 2, 1, 0], [203, 82, 3, 2, 1], [206, 80, 2, 0, 0],
  [208, 82, 4, 2, 1], [212, 80, 2, 0, 0], [214, 77, 2, 0, 0], [216, 78, 4, 1, 1], [220, 74, 4, 0, 1],
  [224, 75, 6, 2, 1], [230, 78, 2, 0, 0], [232, 82, 4, 2, 1], [236, 87, 4, 2, 1],
  [240, 86, 4, 1, 1], [244, 82, 2, 0, 0], [246, 80, 2, 0, 0], [248, 77, 4, 1, 1], [252, 74, 3, 0, 0],
];

const BB_SITAR_MAP = new Map();
for (const [step, midi, dur, slide] of BB_SITAR_EVENTS) {
  BB_SITAR_MAP.set(step, { midi, dur, slide });
}
const BB_LEAD_MAP = new Map();
for (const [step, midi, dur, bend, vib] of BB_LEAD_EVENTS) {
  BB_LEAD_MAP.set(step, { midi, dur, bend, vib });
}

// Tight hard-rock guitar chug patterns (0=rest, 1=palm-mute, 2=open power chord)
const BB_GUITAR_INTRO = [1, 0, 1, 0, 2, 0, 1, 1, 1, 0, 1, 0, 2, 0, 1, 0];
const BB_GUITAR_VERSE = [2, 0, 1, 1, 2, 0, 1, 0, 1, 0, 2, 0, 1, 1, 2, 0];
const BB_GUITAR_CHORUS = [2, 0, 1, 2, 0, 1, 2, 0, 2, 0, 1, 2, 0, 1, 2, 1];

// =====================================================
// Track 2: "Symphonic Arena" (Original Orchestral-Rock)
// Key: E Minor | Default BPM: 148
// =====================================================
const SYM_HARMONY = [
  { root: 40, fifth: 47, tones: [52, 55, 59, 64] },
  { root: 36, fifth: 43, tones: [48, 52, 55, 60] },
  { root: 38, fifth: 45, tones: [50, 54, 57, 62] },
  { root: 35, fifth: 42, tones: [47, 50, 54, 59] },
  { root: 40, fifth: 47, tones: [52, 55, 59, 64] },
  { root: 36, fifth: 43, tones: [48, 52, 55, 60] },
  { root: 33, fifth: 40, tones: [45, 48, 52, 57] },
  { root: 35, fifth: 42, tones: [47, 51, 54, 57] },
  { root: 36, fifth: 43, tones: [48, 52, 55, 60] },
  { root: 38, fifth: 45, tones: [50, 54, 57, 62] },
  { root: 40, fifth: 47, tones: [52, 55, 59, 64] },
  { root: 43, fifth: 50, tones: [55, 59, 62, 67] },
  { root: 33, fifth: 40, tones: [45, 48, 52, 57] },
  { root: 35, fifth: 42, tones: [47, 51, 54, 57] },
  { root: 40, fifth: 47, tones: [52, 55, 59, 64] },
  { root: 35, fifth: 42, tones: [47, 51, 54, 59] },
];

const SYM_LEAD_PHRASES = [
  [0, 64, 2, 1], [3, 67, 2, 1], [6, 66, 2, 0], [8, 64, 3, 1], [12, 71, 3, 1],
  [16, 72, 3, 1], [20, 71, 2, 0], [22, 67, 2, 0], [24, 64, 4, 1],
  [32, 66, 2, 1], [35, 69, 2, 1], [38, 71, 2, 0], [40, 74, 4, 1], [44, 71, 3, 0],
  [48, 71, 4, 1], [54, 69, 2, 0], [56, 66, 4, 1], [60, 67, 2, 0], [62, 69, 2, 1],
  [64, 71, 4, 1], [68, 74, 2, 0], [70, 76, 2, 1], [72, 74, 3, 0], [75, 71, 3, 1], [78, 67, 2, 0],
  [80, 72, 5, 1], [86, 71, 2, 0], [88, 67, 4, 1], [92, 71, 4, 0],
  [96, 69, 3, 1], [99, 72, 3, 1], [102, 76, 2, 1], [104, 74, 4, 0], [108, 72, 4, 0],
  [112, 71, 6, 1], [118, 74, 2, 1], [120, 75, 4, 1], [124, 78, 4, 1],
  [128, 79, 5, 1], [134, 76, 2, 0], [136, 79, 3, 1], [139, 81, 3, 1], [142, 79, 2, 0],
  [144, 78, 5, 1], [150, 74, 2, 0], [152, 78, 4, 1], [156, 81, 4, 1],
  [160, 83, 6, 1], [166, 79, 2, 0], [168, 76, 4, 1], [172, 79, 4, 1],
  [176, 86, 5, 1], [182, 83, 2, 0], [184, 79, 4, 1], [188, 83, 4, 1],
  [192, 81, 4, 1], [196, 83, 2, 0], [198, 84, 2, 1], [200, 83, 3, 0], [203, 81, 3, 1], [206, 79, 2, 0],
  [208, 78, 5, 1], [214, 75, 2, 1], [216, 78, 4, 1], [220, 83, 4, 1],
  [224, 88, 6, 1], [230, 83, 2, 0], [232, 79, 4, 1], [236, 76, 4, 0],
  [240, 78, 3, 1], [243, 81, 3, 1], [246, 79, 2, 0], [248, 78, 4, 1], [252, 75, 4, 1],
];

const SYM_LEAD_MAP = new Map();
for (const [step, midi, dur, accent] of SYM_LEAD_PHRASES) {
  SYM_LEAD_MAP.set(step, { midi, dur, accent });
}

const STRING_OSTINATO = [0, 2, 1, 3, 2, 3, 1, 2, 0, 3, 2, 1, 3, 2, 1, 3];

function createDistortionCurve(amount = 42) {
  const n = 512;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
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
    this.bgmTrack = 'blueBullet'; // 'blueBullet' | 'symphonicArena'
    this.bgmVolume = 0.55;
    this.bgmBpm = 135;
    this.bgmDucking = false;
    this.bgmMasterGain = null;
    this.bgmReverbSend = null;
    this.bgmDelaySend = null;
    this.guitarBus = null;
    this.leadGuitarBus = null;
    this.masterCompressor = null;
    this.noiseBuffer = null;
    this.bgmTimerId = null;
    this.bgmNextStepTime = 0;
    this.bgmCurrentStep = 0;
    this.bgmRunning = false;
  }

  getStepSec() {
    const bpm = Math.max(90, Math.min(220, Number(this.bgmBpm) || 135));
    return 60 / bpm / 4;
  }

  configureIosPlaybackSession() {
    try {
      if (typeof navigator !== 'undefined' && navigator.audioSession) {
        navigator.audioSession.type = 'playback';
      }
    } catch {
      // Ignore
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

  buildReverbImpulse(ctx, seconds = 0.85) {
    const sr = ctx.sampleRate || 44100;
    const len = Math.floor(sr * seconds);
    const impulse = ctx.createBuffer(2, len, sr);
    const decayFactor = Math.exp(-5.5 / len);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let env = 1.0;
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * env;
        env *= decayFactor;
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

      // Stereo rock hall reverb send
      if (typeof this.ctx.createConvolver === 'function') {
        const convolver = this.ctx.createConvolver();
        convolver.buffer = this.buildReverbImpulse(this.ctx, 0.85);
        const revFilter = this.ctx.createBiquadFilter();
        revFilter.type = 'lowpass';
        revFilter.frequency.value = 3400;
        const revReturn = this.ctx.createGain();
        revReturn.gain.value = 0.26;

        this.bgmReverbSend = this.ctx.createGain();
        this.bgmReverbSend.gain.value = 0.7;
        this.bgmReverbSend.connect(convolver);
        convolver.connect(revFilter);
        revFilter.connect(revReturn);
        revReturn.connect(this.bgmMasterGain);
      }

      // Slapback / 8th-note rock delay send for sitar & singing lead guitar!
      if (typeof this.ctx.createDelay === 'function') {
        const delay = this.ctx.createDelay(1.0);
        delay.delayTime.value = 0.22;
        const fb = this.ctx.createGain();
        fb.gain.value = 0.28;
        const dFilter = this.ctx.createBiquadFilter();
        dFilter.type = 'lowpass';
        dFilter.frequency.value = 2800;
        const dReturn = this.ctx.createGain();
        dReturn.gain.value = 0.25;

        this.bgmDelaySend = this.ctx.createGain();
        this.bgmDelaySend.gain.value = 0.65;
        this.bgmDelaySend.connect(delay);
        delay.connect(dFilter);
        dFilter.connect(fb);
        fb.connect(delay);
        dFilter.connect(dReturn);
        dReturn.connect(this.bgmMasterGain);
      }

      // Rhythm Rock Guitar Bus (crunchy power chords + speaker cabinet filter)
      if (typeof this.ctx.createWaveShaper === 'function') {
        this.guitarBus = this.ctx.createGain();
        this.guitarBus.gain.value = 1.0;

        const shaper = this.ctx.createWaveShaper();
        shaper.curve = createDistortionCurve(44);
        shaper.oversample = '2x';

        const cabHP = this.ctx.createBiquadFilter();
        cabHP.type = 'highpass';
        cabHP.frequency.value = 115;

        const cabLP = this.ctx.createBiquadFilter();
        cabLP.type = 'lowpass';
        cabLP.frequency.value = 2700;
        cabLP.Q.value = 1.15;

        const cabOut = this.ctx.createGain();
        cabOut.gain.value = 0.28;

        this.guitarBus.connect(shaper);
        shaper.connect(cabHP);
        cabHP.connect(cabLP);
        cabLP.connect(cabOut);
        cabOut.connect(this.bgmMasterGain);
        if (this.bgmReverbSend) cabOut.connect(this.bgmReverbSend);

        // Singing 90s Hard-Rock Lead Guitar Bus (mid-boosted overdrive -> delay + reverb!)
        this.leadGuitarBus = this.ctx.createGain();
        this.leadGuitarBus.gain.value = 1.0;

        const leadDrive = this.ctx.createWaveShaper();
        leadDrive.curve = createDistortionCurve(62);
        leadDrive.oversample = '2x';

        const midBoost = this.ctx.createBiquadFilter();
        midBoost.type = 'peaking';
        midBoost.frequency.value = 1250;
        midBoost.Q.value = 1.2;
        midBoost.gain.value = 6.5;

        const leadLP = this.ctx.createBiquadFilter();
        leadLP.type = 'lowpass';
        leadLP.frequency.value = 3500;

        const leadOut = this.ctx.createGain();
        leadOut.gain.value = 0.34;

        this.leadGuitarBus.connect(leadDrive);
        leadDrive.connect(midBoost);
        midBoost.connect(leadLP);
        leadLP.connect(leadOut);
        leadOut.connect(this.bgmMasterGain);
        if (this.bgmReverbSend) leadOut.connect(this.bgmReverbSend);
        if (this.bgmDelaySend) leadOut.connect(this.bgmDelaySend);
      } else {
        this.guitarBus = this.bgmMasterGain;
        this.leadGuitarBus = this.bgmMasterGain;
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
    const base = Math.max(0, Math.min(1, this.bgmVolume)) * 0.92;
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

  setBgmTrack(trackId) {
    if (trackId === 'blueBullet' || trackId === 'symphonicArena') {
      if (this.bgmTrack !== trackId) {
        this.bgmTrack = trackId;
        this.bgmCurrentStep = 0; // Start fresh from bar 0 when switching tracks
      }
    }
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
    this.bgmBpm = Math.max(90, Math.min(220, Math.round(Number(bpm) || 135)));
  }

  setBgmDucking(duck) {
    this.bgmDucking = Boolean(duck);
    this.updateBgmGain();
  }

  startBgmLoop() {
    if (!this.bgmEnabled || this.bgmRunning) return;
    if (!this.ctx || this.ctx.state !== 'running') return;

    this.bgmRunning = true;
    this.bgmNextStepTime = this.ctx.currentTime + 0.012;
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
    if (this.bgmTrack === 'symphonicArena') {
      this.scheduleSymphonicStep(step, time, stepSec);
    } else {
      this.scheduleBlueBulletStep(step, time, stepSec);
    }
  }

  // =====================================================
  // Track 1 Scheduler: Blue Bullet Homage (90s Hard Rock)
  // =====================================================
  scheduleBlueBulletStep(step, time, stepSec) {
    const ctx = this.ctx;
    if (!ctx || !this.bgmMasterGain) return;

    const bar = Math.floor(step / 16);
    const beatStep = step % 16;
    const harmony = BB_HARMONY[bar];
    const isIntro = bar < 4;
    const isIntroSparse = bar < 2;
    const isChorus = bar >= 8 && bar < 12;
    const isSolo = bar >= 12;
    const isBreakBar = bar === 3 || bar === 7 || bar === 15;

    // 1. Signature Exotic Sitar-like Intro Riff
    const sitar = BB_SITAR_MAP.get(step);
    if (sitar) {
      this.playSitarPluck(time, midiToFreq(sitar.midi), stepSec * sitar.dur * 1.15, sitar.slide);
    }

    // 2. Crunchy Half-Step-Down Rock Rhythm Guitar
    const gPattern = isIntro ? BB_GUITAR_INTRO : isChorus || isSolo ? BB_GUITAR_CHORUS : BB_GUITAR_VERSE;
    const gHit = gPattern[beatStep];
    if (gHit > 0 && !(isBreakBar && beatStep >= 12)) {
      const open = gHit === 2 && !isIntroSparse;
      const dur = open ? stepSec * 2.2 : stepSec * 0.68;
      this.playPowerGuitar(time, harmony.root + 12, harmony.fifth + 12, dur, open);
    }
    // Classic rock break stabs on bar 3 / 7 / 15
    if (isBreakBar && (beatStep === 12 || beatStep === 14)) {
      this.playPowerGuitar(time, harmony.root + 12, harmony.fifth + 12, stepSec * 1.1, true);
    }

    // 3. Driving 8th-Note Rock Picked Bass
    if (beatStep % 2 === 0 && !(isIntroSparse && beatStep % 4 === 2)) {
      let bassMidi = harmony.root;
      if (beatStep === 14 && !isIntroSparse) bassMidi = harmony.fifth;
      else if (beatStep === 6 && (isChorus || isSolo)) bassMidi = harmony.root + 12;
      const accent = beatStep === 0 || beatStep === 8 || beatStep === 12;
      this.playBass(time, midiToFreq(bassMidi), stepSec * 1.85, accent);
    }

    // 4. Singing Overdriven Hard-Rock Lead Guitar (with string bends & vibrato!)
    const lead = BB_LEAD_MAP.get(step);
    if (lead) {
      this.playRockLeadGuitar(
        time,
        midiToFreq(lead.midi),
        stepSec * lead.dur * 0.96,
        lead.bend,
        Boolean(lead.vib),
        isChorus || isSolo
      );
    }

    // 5. Subtle warm rock organ/synth pad under Chorus & Solo for stadium bigness
    if ((isChorus || isSolo) && beatStep === 0) {
      this.playStaccatoString(time, midiToFreq(harmony.tones[2] + 12), stepSec * 8.0, 0.08);
    }

    // 6. Straight 8-Beat Hard Rock Drums
    if (beatStep === 0 && (bar === 2 || bar === 4 || bar === 8 || bar === 12 || bar === 14)) {
      this.playCrash(time, bar === 8 ? 0.28 : 0.2);
    }

    const kick =
      beatStep === 0 ||
      beatStep === 6 ||
      beatStep === 8 ||
      (!isIntroSparse && beatStep === 10) ||
      (isChorus && beatStep === 3);
    if (kick && !(isBreakBar && beatStep >= 13)) {
      this.playKick(time, beatStep === 0 || beatStep === 8 ? 0.68 : 0.5);
    }

    if (beatStep === 4 || (beatStep === 12 && !isBreakBar)) {
      this.playSnare(time, isIntroSparse ? 0.24 : 0.36);
    }

    // Punchy Hard-Rock Tom & Snare Fills on section transitions
    if (isBreakBar && beatStep >= 10) {
      if (bar === 15) {
        if (beatStep === 10 || beatStep === 11) this.playTom(time, 200);
        if (beatStep === 12 || beatStep === 13) this.playTom(time, 155);
        if (beatStep === 14) this.playTom(time, 118);
        if (beatStep === 15) this.playSnare(time, 0.4);
      } else {
        if (beatStep === 12 || beatStep === 14) this.playSnare(time, 0.38);
        if (beatStep === 15) this.playTom(time, 150);
      }
    }

    // Crisp 8th-note driving rock hi-hats (open sizzle in chorus/solo!)
    if (!isBreakBar || beatStep < 12) {
      if (beatStep % 2 === 0) {
        const isChorusOpen = (isChorus || isSolo) && (beatStep === 2 || beatStep === 6 || beatStep === 10 || beatStep === 14);
        this.playHat(time, isChorusOpen ? 0.12 : 0.09, isChorusOpen ? 0.11 : 0.04);
      }
    }
  }

  // =====================================================
  // Track 2 Scheduler: Symphonic Arena (Original)
  // =====================================================
  scheduleSymphonicStep(step, time, stepSec) {
    const ctx = this.ctx;
    if (!ctx || !this.bgmMasterGain) return;

    const bar = Math.floor(step / 16);
    const beatStep = step % 16;
    const harmony = SYM_HARMONY[bar];
    const isChorus = bar >= 8;
    const isBreakBar = bar === 7 || bar === 15;

    const gPat = isChorus ? BB_GUITAR_CHORUS : BB_GUITAR_VERSE;
    if (gPat[beatStep] > 0 && !(isBreakBar && beatStep >= 12)) {
      const dur = gPat[beatStep] === 2 ? stepSec * 2.1 : stepSec * 0.72;
      this.playPowerGuitar(time, harmony.root + 12, harmony.fifth + 12, dur, gPat[beatStep] === 2);
    }

    if (beatStep % 2 === 0 && !(isBreakBar && beatStep >= 14)) {
      const oct = beatStep === 6 || beatStep === 14 ? 12 : 0;
      this.playBass(time, midiToFreq(harmony.root + oct), stepSec * 1.8, beatStep === 0 || beatStep === 8);
    }

    if (beatStep % 2 === 0 || (isChorus && beatStep % 4 === 3)) {
      const sTone = harmony.tones[STRING_OSTINATO[beatStep]];
      this.playStaccatoString(time, midiToFreq(sTone + (isChorus ? 12 : 0)), stepSec * 1.2, isChorus ? 0.14 : 0.1);
    }

    const lead = SYM_LEAD_MAP.get(step);
    if (lead) {
      this.playHeroicLead(time, midiToFreq(lead.midi), stepSec * lead.dur * 0.96, isChorus, Boolean(lead.accent));
    }

    if (beatStep === 0 && (bar === 0 || bar === 4 || bar === 8 || bar === 12)) {
      this.playCrash(time, bar === 8 ? 0.24 : 0.17);
    }
    const kickHit = isChorus
      ? beatStep === 0 || beatStep === 3 || beatStep === 6 || beatStep === 8 || beatStep === 10 || (beatStep === 14 && !isBreakBar)
      : beatStep === 0 || beatStep === 6 || beatStep === 8 || (beatStep === 14 && !isBreakBar);
    if (kickHit) this.playKick(time, beatStep === 0 || beatStep === 8 ? 0.65 : 0.48);
    if (beatStep === 4 || beatStep === 12) this.playSnare(time, 0.34);
    if (isBreakBar && beatStep >= 10) {
      if (beatStep === 10 || beatStep === 11) this.playTom(time, 185);
      if (beatStep === 12 || beatStep === 13) this.playTom(time, 145);
      if (beatStep === 14) this.playSnare(time, 0.3);
      if (beatStep === 15) this.playSnare(time, 0.38);
    }
    if (!isBreakBar || beatStep < 12) {
      if (beatStep % 2 === 0) this.playHat(time, 0.085, 0.035);
    }
  }

  // =====================================================
  // Instrument Synthesizers
  // =====================================================

  // Dry metallic sitar-like pluck (homage to late-90s J-rock exotic intro riffs)
  playSitarPluck(time, freq, duration, slideSemitones = 0) {
    const ctx = this.ctx;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const bp = ctx.createBiquadFilter();
    const hp = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'square';

    const startFreq = slideSemitones ? freq * Math.pow(2, slideSemitones / 12) : freq;
    osc1.frequency.setValueAtTime(startFreq, time);
    osc2.frequency.setValueAtTime(startFreq * 2.003, time); // Buzzing sympathetic octave harmonic
    if (slideSemitones) {
      osc1.frequency.exponentialRampToValueAtTime(freq, time + 0.055);
      osc2.frequency.exponentialRampToValueAtTime(freq * 2.003, time + 0.055);
    }

    bp.type = 'bandpass';
    bp.Q.value = 3.2;
    bp.frequency.setValueAtTime(Math.min(4200, freq * 3.8), time);
    bp.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 1.6), time + duration);

    hp.type = 'highpass';
    hp.frequency.setValueAtTime(280, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.32, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.04);

    osc1.connect(bp);
    osc2.connect(bp);
    bp.connect(hp);
    hp.connect(gain);
    gain.connect(this.bgmMasterGain);
    if (this.bgmDelaySend) gain.connect(this.bgmDelaySend);
    if (this.bgmReverbSend) gain.connect(this.bgmReverbSend);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + duration + 0.06);
    osc2.stop(time + duration + 0.06);
  }

  // Singing 90s Hard-Rock Overdriven Lead Guitar (with bends/choking & vibrato)
  playRockLeadGuitar(time, freq, duration, bendSemitones = 0, vibrato = false, highEnergy = false) {
    const ctx = this.ctx;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const toneFilter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';

    const bendStartFreq = bendSemitones > 0 ? freq * Math.pow(2, -bendSemitones / 12) : freq;
    const bendTime = bendSemitones === 2 ? 0.085 : 0.055;

    osc1.frequency.setValueAtTime(bendStartFreq, time);
    osc2.frequency.setValueAtTime(bendStartFreq * 1.0035, time);
    if (bendSemitones > 0) {
      osc1.frequency.exponentialRampToValueAtTime(freq, time + bendTime);
      osc2.frequency.exponentialRampToValueAtTime(freq * 1.0035, time + bendTime);
    }

    // Expressive rock vibrato on held notes
    if (vibrato && duration >= 0.22) {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(6.1, time);
      lfoGain.gain.setValueAtTime(0, time);
      lfoGain.gain.linearRampToValueAtTime(freq * 0.013, time + Math.min(0.16, duration * 0.45));
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);
      lfoGain.connect(osc2.frequency);
      lfo.start(time);
      lfo.stop(time + duration + 0.08);
    }

    toneFilter.type = 'lowpass';
    toneFilter.Q.value = 1.4;
    toneFilter.frequency.setValueAtTime(highEnergy ? 3800 : 3000, time);
    toneFilter.frequency.exponentialRampToValueAtTime(1750, time + duration);

    const peak = highEnergy ? 0.62 : 0.48;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.01);
    gain.gain.setValueAtTime(peak * 0.85, time + Math.max(0.02, duration - 0.04));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.07);

    osc1.connect(toneFilter);
    osc2.connect(toneFilter);
    toneFilter.connect(gain);
    gain.connect(this.leadGuitarBus);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + duration + 0.08);
    osc2.stop(time + duration + 0.08);
  }

  playPowerGuitar(time, rootMidi, fifthMidi, duration, isOpen) {
    const ctx = this.ctx;
    const gain = ctx.createGain();
    const peak = isOpen ? 0.44 : 0.25;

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

    let lfoGain = null;
    if (duration >= 0.24) {
      const lfo = ctx.createOscillator();
      lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(5.8, time);
      lfoGain.gain.setValueAtTime(0, time);
      lfoGain.gain.linearRampToValueAtTime(freq * 0.009, time + 0.14);
      lfo.connect(lfoGain);
      lfo.start(time);
      lfo.stop(time + duration + 0.07);
    }

    const freqs = isChorus ? [freq, freq * 1.0045, freq * 0.9955, freq * 0.5] : [freq, freq * 1.004, freq * 0.996];
    for (let i = 0; i < freqs.length; i++) {
      const osc = ctx.createOscillator();
      osc.type = i === 3 ? 'sawtooth' : i === 0 ? 'sawtooth' : 'square';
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
    filter.frequency.setValueAtTime(accent ? 920 : 600, time);
    filter.frequency.exponentialRampToValueAtTime(190, time + duration);

    const peak = accent ? 0.44 : 0.31;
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

  playKick(time, peak = 0.62) {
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

  playSnare(time, peak = 0.34) {
    const ctx = this.ctx;
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(215, time);
    body.frequency.exponentialRampToValueAtTime(112, time + 0.07);
    bodyGain.gain.setValueAtTime(peak * 0.78, time);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.08);
    body.connect(bodyGain);
    bodyGain.connect(this.bgmMasterGain);
    body.start(time);
    body.stop(time + 0.09);

    if (!this.noiseBuffer) return;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2250, time);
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

  playHat(time, peak = 0.09, dur = 0.035) {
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

  playCrash(time, peak = 0.22) {
    const ctx = this.ctx;
    if (!this.noiseBuffer) return;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(4200, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(peak, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.54);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmMasterGain);
    if (this.bgmReverbSend) gain.connect(this.bgmReverbSend);
    noise.start(time);
    noise.stop(time + 0.56);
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

  playMatchStart() {
    this.playTone(587.3, 880, 0.11, 'triangle', 0.2);
    setTimeout(() => this.playTone(880, 1174.6, 0.18, 'triangle', 0.2), 90);
  }
}
