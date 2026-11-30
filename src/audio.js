function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Tiny valid 1-sample silent WAV data URI used to switch iOS Safari into active playback audio session
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

const BB_TOTAL_STEPS = 384; // 24 bars * 16th notes (Crimson Velocity — Dark 90s Hard Rock)
const SYM_TOTAL_STEPS = 384; // 24 bars * 16th notes (Colosseum Anthem — Dark Neoclassical Boss Rock)
const NEK_TOTAL_STEPS = 384; // 24 bars * 16th notes (Street Brawl 8-Bit — Aggressive Mid-Boss Rock)
const CYB_TOTAL_STEPS = 384; // 24 bars * 16th notes (Overdrive Chip — Cyber Villain 8-Bit Thrash)
const ABY_TOTAL_STEPS = 384; // 24 bars * 16th notes (Abyss Overlord — Brutal 186 BPM Thrash Metal)

// =====================================================
// Track 1: "Crimson Velocity" (Dark, Gritty 90s Hard-Rock / Heavy Metal)
// Key: Eb Minor / Phrygian bII (E) / Blues Tritone (A) | Default BPM: 144 | 24 Bars
// =====================================================
const BB_HARMONY = [
  // Bars 0..3: Menacing Phrygian-Tritone Intro (Ebm | E bII! | Ebm | A -> Bb7 tritone slam!)
  { root: 39, fifth: 46, b7: 49, tritone: 45, tones: [51, 54, 58, 63] }, // 0: Ebm
  { root: 40, fifth: 47, b7: 50, tritone: 46, tones: [52, 56, 59, 64] }, // 1: E (evil Phrygian bII!)
  { root: 39, fifth: 46, b7: 49, tritone: 45, tones: [51, 54, 58, 63] }, // 2: Ebm
  {
    root: 45, fifth: 52, b7: 55, tritone: 51, tones: [57, 61, 64, 69],
    split: { root: 46, fifth: 53, b7: 56, tritone: 52, tones: [58, 62, 65, 68] },
  }, // 3: A -> Bb7 break

  // Bars 4..7: Snarling Heavy-Rock Verse (Ebm | Ebm | Gb->Ab | A->Bb7 chromatic menace!)
  { root: 39, fifth: 46, b7: 49, tritone: 45, tones: [51, 54, 58, 63] }, // 4: Ebm
  { root: 39, fifth: 46, b7: 49, tritone: 45, tones: [51, 54, 58, 63] }, // 5: Ebm
  {
    root: 42, fifth: 49, b7: 52, tritone: 48, tones: [54, 58, 61, 66],
    split: { root: 44, fifth: 51, b7: 54, tritone: 50, tones: [56, 60, 63, 68] },
  }, // 6: Gb -> Ab
  {
    root: 45, fifth: 52, b7: 55, tritone: 51, tones: [57, 61, 64, 69],
    split: { root: 46, fifth: 53, b7: 56, tritone: 52, tones: [58, 62, 65, 68] },
  }, // 7: A -> Bb7

  // Bars 8..11: Dark Aggressive Pre-Chorus (B | Ebm | E bII! | Bb7 3-hit KI-ME!)
  { root: 35, fifth: 42, b7: 45, tritone: 41, tones: [47, 51, 54, 59] }, // 8: B
  { root: 39, fifth: 46, b7: 49, tritone: 45, tones: [51, 54, 58, 63] }, // 9: Ebm
  { root: 40, fifth: 47, b7: 50, tritone: 46, tones: [52, 56, 59, 64] }, // 10: E (evil bII!)
  { root: 46, fifth: 53, b7: 56, tritone: 52, tones: [58, 62, 65, 68] }, // 11: Bb7 (KI-ME + fill)

  // Bars 12..19: Savage 8-Bar Hard-Rock Chorus (Abm | Ebm | B->Db | Ebm->Bb7 | Abm | Ebm | E evil! | Bb7)
  { root: 44, fifth: 51, b7: 54, tritone: 50, tones: [56, 59, 63, 68], anticipateNext: true }, // 12: Abm
  { root: 39, fifth: 46, b7: 49, tritone: 45, tones: [51, 54, 58, 63], anticipateNext: true }, // 13: Ebm
  {
    root: 35, fifth: 42, b7: 45, tritone: 41, tones: [47, 51, 54, 59],
    split: { root: 37, fifth: 44, b7: 47, tritone: 43, tones: [49, 53, 56, 61] },
    anticipateNext: true,
  }, // 14: B -> Db
  {
    root: 39, fifth: 46, b7: 49, tritone: 45, tones: [51, 54, 58, 63],
    split: { root: 46, fifth: 53, b7: 56, tritone: 52, tones: [58, 62, 65, 68] },
  }, // 15: Ebm -> Bb7
  { root: 44, fifth: 51, b7: 54, tritone: 50, tones: [56, 59, 63, 68], anticipateNext: true }, // 16: Abm
  { root: 39, fifth: 46, b7: 49, tritone: 45, tones: [51, 54, 58, 63], anticipateNext: true }, // 17: Ebm
  { root: 40, fifth: 47, b7: 50, tritone: 46, tones: [52, 56, 59, 64], anticipateNext: true }, // 18: E (evil bII!)
  { root: 46, fifth: 53, b7: 56, tritone: 52, tones: [58, 62, 65, 68] }, // 19: Bb7 alarm!

  // Bars 20..23: Blistering Chromatic-Blues Metal Solo (Ebm->E | Ebm->Db | B->Bb7 | Bb7 chromatic descent!)
  {
    root: 39, fifth: 46, b7: 49, tritone: 45, tones: [51, 54, 58, 63],
    split: { root: 40, fifth: 47, b7: 50, tritone: 46, tones: [52, 56, 59, 64] },
  }, // 20: Ebm -> E
  {
    root: 39, fifth: 46, b7: 49, tritone: 45, tones: [51, 54, 58, 63],
    split: { root: 37, fifth: 44, b7: 47, tritone: 43, tones: [49, 53, 56, 61] },
  }, // 21: Ebm -> Db
  {
    root: 35, fifth: 42, b7: 45, tritone: 41, tones: [47, 51, 54, 59],
    split: { root: 46, fifth: 53, b7: 56, tritone: 52, tones: [58, 62, 65, 68] },
  }, // 22: B -> Bb7
  { root: 46, fifth: 53, b7: 56, tritone: 52, tones: [58, 62, 65, 68] }, // 23: Bb7 chromatic descent!
];

// Razor-sharp aggressive Phrygian-Tritone sitar-rock intro riff:
// [step, midiNote, durSteps, slideFromSemitones]
const BB_SITAR_EVENTS = [
  // Bar 0 (Ebm: Eb-Eb! Gb-Ab-A-Bb-A-Ab-Gb-Eb — mean blues-tritone snarl!)
  [0, 75, 1, 0], [1, 75, 1, 0], [2, 78, 2, 0], [4, 80, 2, 0], [6, 81, 2, -1],
  [8, 82, 2, 0], [10, 81, 1, 0], [11, 80, 1, 0], [12, 78, 2, 0], [14, 75, 2, 0],
  // Bar 1 (E: evil Phrygian bII bite!)
  [16, 76, 1, 0], [17, 76, 1, 0], [18, 80, 2, 0], [20, 83, 2, 0], [22, 82, 2, 0],
  [24, 80, 2, 0], [26, 78, 2, 0], [28, 76, 2, 0], [30, 75, 2, 0],
  // Bar 2 (Full band slams in!)
  [32, 75, 1, 0], [33, 75, 1, 0], [34, 78, 2, 0], [36, 80, 2, 0], [38, 81, 2, -1],
  [40, 82, 4, 0], [44, 80, 2, 0], [46, 78, 2, 0],
  // Bar 3 (A -> Bb7 tritone-dominant slam!)
  [48, 81, 2, 0], [50, 81, 2, 0], [52, 82, 4, -1],
  [56, 74, 2, 0], [58, 77, 2, 0],
];

// Aggressive dark hard-rock lead (selective bends ONLY on climax peaks, cutting 5th harmony in chorus!):
// [step, midiNote, durSteps, bendSemitones, vibrato(0/1), harmMidi(0=none)]
const BB_LEAD_EVENTS = [
  // Bars 2..3: Heavy octave guitar reinforces the Phrygian-tritone intro slam
  [32, 63, 1, 0, 0, 70], [33, 63, 1, 0, 0, 0], [34, 66, 2, 0, 0, 73], [36, 68, 2, 0, 0, 75], [38, 69, 2, 0, 0, 76],
  [40, 70, 4, 0, 1, 77], [44, 68, 2, 0, 0, 75], [46, 66, 2, 0, 0, 73],
  [48, 69, 2, 0, 0, 76], [50, 69, 2, 0, 0, 76], [52, 70, 4, 0, 0, 77],
  [56, 62, 2, 0, 0, 68], [58, 65, 2, 0, 0, 71],

  // Bars 4..7: Gritty Snarling Heavy-Rock Verse!
  // Bar 4 (Ebm)
  [64, 75, 2, 0, 0, 70], [66, 75, 1, 0, 0, 0], [67, 78, 1, 0, 0, 0], [68, 82, 2, 0, 0, 75], [70, 81, 2, 0, 0, 75],
  [72, 80, 2, 0, 0, 75], [74, 78, 2, 0, 0, 73], [76, 75, 4, 0, 0, 70],
  // Bar 5 (Ebm — menacing climb to Db6!)
  [80, 73, 2, 0, 0, 68], [82, 75, 2, 0, 0, 70], [84, 78, 2, 0, 0, 73], [86, 80, 2, 0, 0, 75],
  [88, 81, 2, 0, 0, 75], [90, 82, 2, 0, 0, 77], [92, 85, 4, 0, 1, 80],
  // Bar 6 (Gb -> Ab heavy rock stomp!)
  [96, 82, 2, 0, 0, 78], [98, 82, 1, 0, 0, 0], [99, 80, 1, 0, 0, 0], [100, 78, 2, 0, 0, 73], [102, 82, 2, 0, 0, 78],
  [104, 84, 2, 0, 0, 80], [106, 84, 1, 0, 0, 0], [107, 82, 1, 0, 0, 0], [108, 80, 2, 0, 0, 75], [110, 84, 2, 0, 0, 80],
  // Bar 7 (A -> Bb7 chromatic threat!)
  [112, 85, 2, 0, 0, 81], [114, 81, 2, 0, 0, 76], [116, 85, 4, 0, 0, 81],
  [120, 86, 2, 0, 0, 82], [122, 82, 2, 0, 0, 77], [124, 80, 2, 0, 0, 74], [126, 77, 2, 0, 0, 71],

  // Bars 8..11: Relentless Dark Pre-Chorus -> 3-Hit Band KI-ME!
  // Bar 8 (B)
  [128, 78, 2, 0, 0, 75], [130, 78, 1, 0, 0, 0], [131, 80, 1, 0, 0, 0], [132, 83, 4, 0, 1, 78],
  [136, 82, 2, 0, 0, 78], [138, 80, 2, 0, 0, 75], [140, 78, 4, 0, 0, 75],
  // Bar 9 (Ebm)
  [144, 82, 2, 0, 0, 78], [146, 82, 1, 0, 0, 0], [147, 81, 1, 0, 0, 0], [148, 80, 2, 0, 0, 75], [150, 78, 2, 0, 0, 75],
  [152, 82, 2, 0, 0, 78], [154, 85, 2, 0, 0, 80], [156, 87, 4, 0, 1, 82],
  // Bar 10 (E evil Phrygian bII!)
  [160, 88, 2, 0, 0, 83], [162, 87, 2, 0, 0, 83], [164, 83, 4, 0, 1, 80],
  [168, 80, 2, 0, 0, 76], [170, 83, 2, 0, 0, 80], [172, 86, 4, 0, 0, 82],
  // Bar 11 (Bb7 — 3-hit brutal hard-rock KI-ME!)
  [176, 77, 2, 0, 0, 74], [180, 80, 2, 0, 0, 74], [184, 82, 4, 1, 1, 77],

  // Bars 12..19: Savage 8-Bar Hard-Rock Chorus!
  // Bar 12 (Abm -> anticipates Ebm at 206)
  [192, 83, 4, 0, 1, 80], [196, 82, 2, 0, 0, 75], [198, 80, 2, 0, 0, 75],
  [200, 78, 2, 0, 0, 75], [202, 80, 2, 0, 0, 75], [204, 83, 2, 0, 0, 80], [206, 82, 4, 0, 1, 78],
  // Bar 13 (Ebm -> anticipates B at 222)
  [210, 81, 2, 0, 0, 75], [212, 80, 2, 0, 0, 75], [214, 78, 2, 0, 0, 73],
  [216, 75, 2, 0, 0, 70], [218, 78, 2, 0, 0, 73], [220, 82, 2, 0, 0, 77], [222, 83, 4, 0, 1, 78],
  // Bar 14 (B -> Db -> anticipates Ebm at 238)
  [226, 82, 2, 0, 0, 78], [228, 78, 4, 0, 0, 75],
  [232, 80, 2, 0, 0, 77], [234, 82, 2, 0, 0, 77], [236, 85, 2, 0, 0, 80], [238, 87, 4, 1, 1, 82],
  // Bar 15 (Ebm -> Bb7)
  [242, 85, 2, 0, 0, 80], [244, 82, 4, 0, 0, 78],
  [248, 80, 2, 0, 0, 74], [250, 78, 2, 0, 0, 75], [252, 77, 2, 0, 0, 74], [254, 78, 2, 0, 0, 75],
  // Bar 16 (Abm -> anticipates Ebm at 270)
  [256, 80, 2, 0, 0, 75], [258, 83, 2, 0, 0, 80], [260, 87, 4, 0, 1, 83],
  [264, 85, 2, 0, 0, 80], [266, 83, 2, 0, 0, 80], [268, 82, 2, 0, 0, 75], [270, 82, 4, 0, 1, 78],
  // Bar 17 (Ebm -> anticipates evil E at 286!)
  [274, 81, 2, 0, 0, 75], [276, 80, 2, 0, 0, 75], [278, 78, 2, 0, 0, 73],
  [280, 82, 2, 0, 0, 78], [282, 85, 2, 0, 0, 80], [284, 87, 2, 0, 0, 82], [286, 88, 4, 1, 1, 83],
  // Bar 18 (E evil bII scream -> D6 razor alarm at 302!)
  [290, 87, 2, 0, 0, 83], [292, 85, 2, 0, 0, 80], [294, 83, 4, 0, 0, 80],
  [298, 80, 2, 0, 0, 76], [300, 83, 2, 0, 0, 80], [302, 86, 6, 1, 1, 82],
  // Bar 19 (Bb7 harmonic-minor shred!)
  [308, 83, 2, 0, 0, 80], [310, 82, 2, 0, 0, 77], [312, 80, 2, 0, 0, 74], [314, 78, 2, 0, 0, 75], [316, 77, 4, 0, 1, 74],

  // Bars 20..23: Blistering Chromatic-Blues Metal Guitar Solo!
  [320, 75, 1, 0, 0, 0], [321, 78, 1, 0, 0, 0], [322, 80, 1, 0, 0, 0], [323, 81, 1, 0, 0, 0], [324, 82, 2, 0, 0, 75], [326, 75, 2, 0, 0, 70],
  [328, 76, 1, 0, 0, 0], [329, 80, 1, 0, 0, 0], [330, 83, 1, 0, 0, 0], [331, 85, 1, 0, 0, 0], [332, 83, 2, 0, 0, 76], [334, 80, 2, 0, 0, 76],
  [336, 75, 1, 0, 0, 0], [337, 78, 1, 0, 0, 0], [338, 82, 1, 0, 0, 0], [339, 85, 1, 0, 0, 0], [340, 87, 2, 1, 0, 82], [342, 82, 2, 0, 0, 78],
  [344, 85, 2, 0, 0, 80], [346, 83, 1, 0, 0, 0], [347, 82, 1, 0, 0, 0], [348, 80, 2, 0, 0, 77], [350, 77, 2, 0, 0, 73],
  [352, 78, 2, 0, 0, 75], [354, 75, 2, 0, 0, 71], [356, 83, 2, 0, 0, 78], [358, 82, 2, 0, 0, 78],
  [360, 80, 2, 0, 0, 74], [362, 77, 2, 0, 0, 74], [364, 86, 4, 1, 1, 82],
  // Bar 23: Menacing chromatic descent Bb -> A -> Ab -> G -> Gb -> F!
  [368, 82, 2, 0, 0, 77], [370, 81, 2, 0, 0, 76], [372, 80, 2, 0, 0, 75],
  [374, 79, 2, 0, 0, 74], [376, 78, 2, 0, 0, 73], [378, 77, 2, 0, 0, 72],
];

const BB_SITAR_MAP = new Map();
for (const [step, midi, dur, slide] of BB_SITAR_EVENTS) {
  BB_SITAR_MAP.set(step, { midi, dur, slide });
}
const BB_LEAD_MAP = new Map();
for (const [step, midi, dur, bend, vib, harm = 0] of BB_LEAD_EVENTS) {
  BB_LEAD_MAP.set(step, { midi, dur, bend, vib, harm });
}

// Tight rock rhythm guitar patterns locked cleanly to 8-beat kick & snare (0=rest, 1=palm-mute, 2=open power chord)
const BB_GUITAR_INTRO_SPARSE = [2, 0, 1, 0, 1, 0, 2, 0, 1, 0, 1, 0, 2, 0, 1, 0];
const BB_GUITAR_VERSE = [2, 0, 1, 0, 1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 1, 0];
const BB_GUITAR_PRECHORUS = [2, 0, 1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 0, 2, 0];
const BB_GUITAR_CHORUS = [2, 0, 1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 0, 2, 0];

// =====================================================
// Track 2: "Colosseum Anthem" (Dark Neoclassical Gothic Boss Rock)
// Key: E Minor / Phrygian bII (F) / Harmonic Minor (D#) | Default BPM: 156 | 24 Bars
// =====================================================
const SYM_HARMONY = [
  // Bars 0..3: Gothic Boss Intro (Em | F Phrygian bII! | Em | Bb -> B7 tritone slam!)
  { root: 40, fifth: 47, b7: 50, tritone: 46, tones: [52, 55, 59, 64] }, // 0: Em
  { root: 41, fifth: 48, b7: 51, tritone: 47, tones: [53, 57, 60, 65] }, // 1: F (evil Phrygian bII!)
  { root: 40, fifth: 47, b7: 50, tritone: 46, tones: [52, 55, 59, 64] }, // 2: Em
  {
    root: 46, fifth: 53, b7: 56, tritone: 52, tones: [58, 62, 65, 70],
    split: { root: 47, fifth: 54, b7: 57, tritone: 53, tones: [59, 63, 66, 69] },
  }, // 3: Bb -> B7 break

  // Bars 4..11: Ruthless Neoclassical A-Section (Em | Em | G->A | Bb->B7 | Em | D | C->B7 | Em KI-ME!)
  { root: 40, fifth: 47, b7: 50, tritone: 46, tones: [52, 55, 59, 64] }, // 4: Em
  { root: 40, fifth: 47, b7: 50, tritone: 46, tones: [52, 55, 59, 64] }, // 5: Em
  {
    root: 43, fifth: 50, b7: 53, tritone: 49, tones: [55, 59, 62, 67],
    split: { root: 45, fifth: 52, b7: 55, tritone: 51, tones: [57, 61, 64, 69] },
  }, // 6: G -> A
  {
    root: 46, fifth: 53, b7: 56, tritone: 52, tones: [58, 62, 65, 70],
    split: { root: 47, fifth: 54, b7: 57, tritone: 53, tones: [59, 63, 66, 69] },
  }, // 7: Bb -> B7
  { root: 40, fifth: 47, b7: 50, tritone: 46, tones: [52, 55, 59, 64] }, // 8: Em
  { root: 38, fifth: 45, b7: 48, tritone: 44, tones: [50, 54, 57, 62] }, // 9: D
  {
    root: 36, fifth: 43, b7: 46, tritone: 42, tones: [48, 52, 55, 60],
    split: { root: 47, fifth: 54, b7: 57, tritone: 53, tones: [59, 63, 66, 69] },
  }, // 10: C -> B7
  { root: 40, fifth: 47, b7: 50, tritone: 46, tones: [52, 55, 59, 64] }, // 11: Em (3-hit gothic stop!)

  // Bars 12..19: Furious Dark Arena Chorus (Am | Em | C->D | Em->B7 | Am | Em | F evil! | B7 D#6 scream!)
  { root: 45, fifth: 52, b7: 55, tritone: 51, tones: [57, 60, 64, 69], anticipateNext: true }, // 12: Am
  { root: 40, fifth: 47, b7: 50, tritone: 46, tones: [52, 55, 59, 64], anticipateNext: true }, // 13: Em
  {
    root: 36, fifth: 43, b7: 46, tritone: 42, tones: [48, 52, 55, 60],
    split: { root: 38, fifth: 45, b7: 48, tritone: 44, tones: [50, 54, 57, 62] },
    anticipateNext: true,
  }, // 14: C -> D
  {
    root: 40, fifth: 47, b7: 50, tritone: 46, tones: [52, 55, 59, 64],
    split: { root: 47, fifth: 54, b7: 57, tritone: 53, tones: [59, 63, 66, 69] },
  }, // 15: Em -> B7
  { root: 45, fifth: 52, b7: 55, tritone: 51, tones: [57, 60, 64, 69], anticipateNext: true }, // 16: Am
  { root: 40, fifth: 47, b7: 50, tritone: 46, tones: [52, 55, 59, 64], anticipateNext: true }, // 17: Em
  { root: 41, fifth: 48, b7: 51, tritone: 47, tones: [53, 57, 60, 65], anticipateNext: true }, // 18: F (evil bII!)
  { root: 47, fifth: 54, b7: 57, tritone: 53, tones: [59, 63, 66, 69] }, // 19: B7 gothic alarm!

  // Bars 20..23: Neoclassical Shred Breakdown (Em->F | Em->D | C->B7 | B7 chromatic descent!)
  {
    root: 40, fifth: 47, b7: 50, tritone: 46, tones: [52, 55, 59, 64],
    split: { root: 41, fifth: 48, b7: 51, tritone: 47, tones: [53, 57, 60, 65] },
  }, // 20: Em -> F
  {
    root: 40, fifth: 47, b7: 50, tritone: 46, tones: [52, 55, 59, 64],
    split: { root: 38, fifth: 45, b7: 48, tritone: 44, tones: [50, 54, 57, 62] },
  }, // 21: Em -> D
  {
    root: 36, fifth: 43, b7: 46, tritone: 42, tones: [48, 52, 55, 60],
    split: { root: 47, fifth: 54, b7: 57, tritone: 53, tones: [59, 63, 66, 69] },
  }, // 22: C -> B7
  { root: 47, fifth: 54, b7: 57, tritone: 53, tones: [59, 63, 66, 69] }, // 23: B7 chromatic descent!
];

// Aggressive dark neoclassical gothic boss melody (Castlevania / Dark Arena style!):
// [step, midiNote, durSteps, accent(0/1), harmMidi(0=none)]
const SYM_LEAD_PHRASES = [
  // Bars 0..3: Menacing gothic intro (E-E! G-B-Bb-A-G-F-E!)
  [0, 76, 1, 1, 0], [1, 76, 1, 0, 0], [2, 79, 2, 1, 0], [4, 83, 2, 1, 0], [6, 82, 2, 1, 0],
  [8, 81, 2, 0, 0], [10, 79, 2, 0, 0], [12, 77, 2, 1, 0], [14, 76, 2, 0, 0],
  [16, 77, 1, 1, 0], [17, 77, 1, 0, 0], [18, 81, 2, 1, 0], [20, 84, 2, 1, 0], [22, 83, 2, 0, 0],
  [24, 81, 2, 0, 0], [26, 79, 2, 0, 0], [28, 77, 2, 1, 0], [30, 76, 2, 0, 0],
  // Bar 2 (Full gothic band slams in!)
  [32, 76, 1, 1, 71], [33, 76, 1, 0, 0], [34, 79, 2, 1, 76], [36, 83, 2, 1, 79], [38, 82, 2, 1, 76],
  [40, 83, 4, 1, 79], [44, 81, 2, 0, 76], [46, 79, 2, 0, 74],
  // Bar 3 (Bb -> B7 tritone-to-B7 neoclassical slam!)
  [48, 82, 2, 1, 77], [50, 82, 2, 1, 77], [52, 83, 4, 1, 78],
  [56, 75, 2, 1, 71], [58, 78, 2, 1, 75],

  // Bars 4..11: Ruthless Baroque-Metal A-Section!
  // Bar 4 (Em: rapid baroque harmonic-minor turn!)
  [64, 76, 1, 1, 71], [65, 75, 1, 0, 0], [66, 76, 2, 1, 71], [68, 79, 2, 1, 76], [70, 83, 2, 1, 79],
  [72, 82, 2, 1, 76], [74, 81, 2, 0, 76], [76, 79, 2, 0, 74], [78, 76, 2, 0, 71],
  // Bar 5 (Em — soaring dark climb!)
  [80, 79, 2, 1, 76], [82, 83, 2, 1, 79], [84, 86, 2, 1, 83], [86, 85, 2, 1, 81],
  [88, 86, 2, 1, 83], [90, 87, 2, 1, 83], [92, 88, 4, 1, 83],
  // Bar 6 (G -> A menacing march!)
  [96, 83, 2, 1, 79], [98, 83, 1, 0, 0], [99, 81, 1, 0, 0], [100, 79, 2, 1, 74], [102, 83, 2, 1, 79],
  [104, 85, 2, 1, 81], [106, 85, 1, 0, 0], [107, 83, 1, 0, 0], [108, 81, 2, 1, 76], [110, 85, 2, 1, 81],
  // Bar 7 (Bb -> B7 chromatic villain threat!)
  [112, 86, 2, 1, 82], [114, 82, 2, 1, 77], [116, 86, 4, 1, 82],
  [120, 87, 2, 1, 83], [122, 83, 2, 1, 78], [124, 81, 2, 0, 75], [126, 78, 2, 1, 75],
  // Bar 8 (Em)
  [128, 76, 1, 1, 71], [129, 75, 1, 0, 0], [130, 76, 2, 1, 71], [132, 79, 2, 1, 76], [134, 83, 2, 1, 79],
  [136, 82, 2, 1, 76], [138, 83, 2, 1, 79], [140, 88, 4, 1, 83],
  // Bar 9 (D)
  [144, 86, 2, 1, 81], [146, 86, 1, 0, 0], [147, 84, 1, 0, 0], [148, 81, 2, 1, 74], [150, 86, 2, 1, 81],
  [152, 88, 2, 1, 81], [154, 86, 2, 0, 81], [156, 81, 4, 1, 74],
  // Bar 10 (C -> B7 dark neoclassical descent!)
  [160, 84, 2, 1, 79], [162, 79, 2, 0, 72], [164, 88, 4, 1, 84],
  [168, 87, 2, 1, 83], [170, 83, 2, 0, 78], [172, 81, 2, 0, 75], [174, 78, 2, 1, 75],
  // Bar 11 (Em — 3-hit brutal gothic KI-ME!)
  [176, 76, 2, 1, 71], [180, 79, 2, 1, 76], [184, 83, 4, 1, 76],

  // Bars 12..19: Furious Dark Arena Chorus!
  // Bar 12 (Am -> anticipates Em at 206)
  [192, 84, 4, 1, 81], [196, 83, 2, 0, 76], [198, 81, 2, 0, 76],
  [200, 79, 2, 0, 76], [202, 81, 2, 0, 76], [204, 84, 2, 1, 81], [206, 83, 4, 1, 79],
  // Bar 13 (Em -> anticipates C at 222)
  [210, 82, 2, 1, 76], [212, 81, 2, 0, 76], [214, 79, 2, 0, 74],
  [216, 76, 2, 1, 71], [218, 79, 2, 0, 74], [220, 83, 2, 1, 78], [222, 84, 4, 1, 79],
  // Bar 14 (C -> D -> anticipates Em at 238)
  [226, 83, 2, 0, 79], [228, 79, 4, 1, 76],
  [232, 81, 2, 1, 78], [234, 83, 2, 0, 78], [236, 86, 2, 1, 81], [238, 88, 4, 1, 83],
  // Bar 15 (Em -> B7)
  [242, 86, 2, 0, 81], [244, 83, 4, 1, 79],
  [248, 81, 2, 1, 75], [250, 79, 2, 0, 76], [252, 78, 2, 1, 75], [254, 79, 2, 0, 76],
  // Bar 16 (Am -> anticipates Em at 270)
  [256, 81, 2, 1, 76], [258, 84, 2, 1, 81], [260, 88, 4, 1, 84],
  [264, 86, 2, 0, 81], [266, 84, 2, 0, 81], [268, 83, 2, 0, 76], [270, 83, 4, 1, 79],
  // Bar 17 (Em -> anticipates evil F at 286!)
  [274, 82, 2, 1, 76], [276, 81, 2, 0, 76], [278, 79, 2, 0, 74],
  [280, 83, 2, 1, 79], [282, 86, 2, 1, 81], [284, 88, 2, 1, 83], [286, 89, 4, 1, 84],
  // Bar 18 (F evil Phrygian bII drop -> D#6 gothic scream at 302!)
  [290, 88, 2, 1, 84], [292, 86, 2, 0, 81], [294, 84, 4, 1, 81],
  [298, 81, 2, 0, 77], [300, 84, 2, 1, 81], [302, 87, 6, 1, 83],
  // Bar 19 (B7 harmonic-minor shred!)
  [308, 84, 2, 1, 81], [310, 83, 2, 0, 78], [312, 81, 2, 0, 75], [314, 79, 2, 0, 76], [316, 78, 4, 1, 75],

  // Bars 20..23: Neoclassical Shred Breakdown & Chromatic Descent!
  [320, 76, 1, 1, 0], [321, 79, 1, 0, 0], [322, 81, 1, 0, 0], [323, 82, 1, 0, 0], [324, 83, 2, 1, 76], [326, 76, 2, 0, 71],
  [328, 77, 1, 1, 0], [329, 81, 1, 0, 0], [330, 84, 1, 0, 0], [331, 86, 1, 0, 0], [332, 84, 2, 1, 77], [334, 81, 2, 0, 77],
  [336, 76, 1, 1, 0], [337, 79, 1, 0, 0], [338, 83, 1, 0, 0], [339, 86, 1, 0, 0], [340, 88, 2, 1, 83], [342, 83, 2, 0, 79],
  [344, 86, 2, 1, 81], [346, 84, 1, 0, 0], [347, 83, 1, 0, 0], [348, 81, 2, 1, 78], [350, 78, 2, 0, 74],
  [352, 79, 2, 1, 76], [354, 76, 2, 0, 72], [356, 84, 2, 1, 79], [358, 83, 2, 0, 79],
  [360, 81, 2, 1, 75], [362, 78, 2, 1, 75], [364, 87, 4, 1, 83],
  // Bar 23: Menacing chromatic descent B -> Bb -> A -> Ab -> G -> F# + tom roll!
  [368, 83, 2, 1, 78], [370, 82, 2, 1, 77], [372, 81, 2, 1, 76],
  [374, 80, 2, 1, 75], [376, 79, 2, 1, 74], [378, 78, 2, 1, 73],
];

const SYM_LEAD_MAP = new Map();
for (const [step, midi, dur, accent, harm = 0] of SYM_LEAD_PHRASES) {
  SYM_LEAD_MAP.set(step, { midi, dur, accent, harm });
}

const STRING_OSTINATO = [0, 2, 1, 3, 2, 3, 1, 2, 0, 3, 2, 1, 3, 2, 1, 3];

// =====================================================
// Track 3: "Street Brawl 8-Bit" (Mean, Aggressive 1989 Famicom Mid-Boss Rock)
// Key: G Minor / Blues-Tritone / Phrygian bII | Default BPM: 172 | 24 Bars
// Authentic NES 2A03 channels:
//   - Pulse 1 (25% duty): Snarling minor-blues & chromatic delinquent-boss lead
//   - Pulse 2 (12.5% duty): Harsh power-5th/minor-3rd harmony, evil bII stabs & thrash arps
//   - Triangle: Relentless chromatic-walking punk-metal bassline
//   - Noise + Triangle-drop: Fast 172 BPM punk-thrash beat, brutal stops & machine-gun fills!
// =====================================================
const NEK_HARMONY = [
  // Bars 0..3: Menacing Street-Thug Intro (Gm | Ab (bII evil!) | Gm | Db -> D7 tritone slam!)
  { root: 43, fifth: 50, b7: 53, tritone: 49, tones: [55, 58, 62, 67] }, // 0: Gm
  { root: 44, fifth: 51, b7: 54, tritone: 50, tones: [56, 60, 63, 68] }, // 1: Ab (Phrygian evil!)
  { root: 43, fifth: 50, b7: 53, tritone: 49, tones: [55, 58, 62, 67] }, // 2: Gm (full band!)
  {
    root: 49, fifth: 56, b7: 59, tritone: 55, tones: [61, 65, 68, 73],
    split: { root: 50, fifth: 57, b7: 60, tritone: 56, tones: [54, 57, 60, 62] },
  }, // 3: Db -> D7 break

  // Bars 4..11: Aggressive Delinquent-Boss A-Section (Gm | Gm | Bb->C | Db->D7 | Gm | F | Eb->D7 | Gm)
  { root: 43, fifth: 50, b7: 53, tritone: 49, tones: [55, 58, 62, 67] }, // 4: Gm
  { root: 43, fifth: 50, b7: 53, tritone: 49, tones: [55, 58, 62, 67] }, // 5: Gm
  {
    root: 46, fifth: 53, b7: 56, tritone: 52, tones: [58, 62, 65, 70],
    split: { root: 48, fifth: 55, b7: 58, tritone: 54, tones: [60, 64, 67, 72] },
  }, // 6: Bb -> C stomp!
  {
    root: 49, fifth: 56, b7: 59, tritone: 55, tones: [61, 65, 68, 73],
    split: { root: 50, fifth: 57, b7: 60, tritone: 56, tones: [62, 66, 69, 72] },
  }, // 7: Db -> D7 chromatic threat!
  { root: 43, fifth: 50, b7: 53, tritone: 49, tones: [55, 58, 62, 67] }, // 8: Gm
  { root: 41, fifth: 48, b7: 51, tritone: 47, tones: [53, 57, 60, 65] }, // 9: F
  {
    root: 39, fifth: 46, b7: 49, tritone: 45, tones: [51, 55, 58, 63],
    split: { root: 50, fifth: 57, b7: 60, tritone: 56, tones: [54, 57, 60, 62] },
  }, // 10: Eb -> D7
  { root: 43, fifth: 50, b7: 53, tritone: 49, tones: [55, 58, 62, 67] }, // 11: Gm (3-hit evil stop!)

  // Bars 12..19: High-Aggression Boss Assault B-Section (Cm | Gm | Eb->F | Gm->D7 | Cm | Gm | Ab | D7)
  { root: 48, fifth: 55, b7: 58, tritone: 54, tones: [60, 63, 67, 72], anticipateNext: true }, // 12: Cm
  { root: 43, fifth: 50, b7: 53, tritone: 49, tones: [55, 58, 62, 67], anticipateNext: true }, // 13: Gm
  {
    root: 39, fifth: 46, b7: 49, tritone: 45, tones: [51, 55, 58, 63],
    split: { root: 41, fifth: 48, b7: 51, tritone: 47, tones: [53, 57, 60, 65] },
    anticipateNext: true,
  }, // 14: Eb -> F
  {
    root: 43, fifth: 50, b7: 53, tritone: 49, tones: [55, 58, 62, 67],
    split: { root: 50, fifth: 57, b7: 60, tritone: 56, tones: [54, 57, 60, 62] },
  }, // 15: Gm -> D7
  { root: 48, fifth: 55, b7: 58, tritone: 54, tones: [60, 63, 67, 72], anticipateNext: true }, // 16: Cm
  { root: 43, fifth: 50, b7: 53, tritone: 49, tones: [55, 58, 62, 67], anticipateNext: true }, // 17: Gm
  { root: 44, fifth: 51, b7: 54, tritone: 50, tones: [56, 60, 63, 68], anticipateNext: true }, // 18: Ab (evil bII climax!)
  { root: 50, fifth: 57, b7: 60, tritone: 56, tones: [54, 57, 60, 66] }, // 19: D7 razor alarm!

  // Bars 20..23: Chromatic Thrash-Punk Breakdown & Alarm Loop (Gm->Ab | Gm->F | Eb->D7 | D7 chromatic descent!)
  {
    root: 43, fifth: 50, b7: 53, tritone: 49, tones: [55, 58, 62, 67],
    split: { root: 44, fifth: 51, b7: 54, tritone: 50, tones: [56, 60, 63, 68] },
  }, // 20: Gm -> Ab
  {
    root: 43, fifth: 50, b7: 53, tritone: 49, tones: [55, 58, 62, 67],
    split: { root: 41, fifth: 48, b7: 51, tritone: 47, tones: [53, 57, 60, 65] },
  }, // 21: Gm -> F
  {
    root: 39, fifth: 46, b7: 49, tritone: 45, tones: [51, 55, 58, 63],
    split: { root: 50, fifth: 57, b7: 60, tritone: 56, tones: [54, 57, 60, 66] },
  }, // 22: Eb -> D7
  { root: 50, fifth: 57, b7: 60, tritone: 56, tones: [54, 57, 60, 66] }, // 23: D7 chromatic descent -> loop!
];

// [step, leadMidi, durSteps, harmMidi(0=none), vib(0/1)]
const NEK_EVENTS = [
  // Bars 0..3: Savage unison blues-chromatic street-thug intro!
  // Bar 0 (Gm: G-G! Bb-C-Db-D-Db-C-Bb-G!)
  [0, 79, 1, 0, 0], [1, 79, 1, 0, 0], [2, 82, 2, 0, 0], [4, 84, 2, 0, 0], [6, 85, 2, 0, 0],
  [8, 86, 2, 0, 0], [10, 85, 1, 0, 0], [11, 84, 1, 0, 0], [12, 82, 2, 0, 0], [14, 79, 2, 0, 0],
  // Bar 1 (Ab: menacing Phrygian bII answer!)
  [16, 80, 1, 0, 0], [17, 80, 1, 0, 0], [18, 84, 2, 0, 0], [20, 87, 2, 0, 0], [22, 86, 2, 0, 0],
  [24, 84, 2, 0, 0], [26, 82, 2, 0, 0], [28, 80, 2, 0, 0], [30, 79, 2, 0, 0],
  // Bar 2 (Gm: full band slams in with brutal power-5th harmony!)
  [32, 79, 1, 74, 0], [33, 79, 1, 74, 0], [34, 82, 2, 77, 0], [36, 84, 2, 79, 0], [38, 85, 2, 80, 0],
  [40, 86, 4, 81, 1], [44, 84, 2, 79, 0], [46, 82, 2, 77, 0],
  // Bar 3 (Db -> D7: tritone-to-dominant slam + machine-gun drum fill!)
  [48, 85, 2, 80, 0], [50, 85, 2, 80, 0], [52, 86, 4, 81, 0],
  [56, 78, 2, 72, 0], [58, 81, 2, 75, 0],

  // Bars 4..11: Mean, Snarling Delinquent-Boss A-Section!
  // Bar 4 (Gm)
  [64, 79, 2, 74, 0], [66, 79, 1, 0, 0], [67, 82, 1, 0, 0], [68, 86, 2, 79, 0], [70, 85, 2, 79, 0],
  [72, 84, 2, 79, 0], [74, 82, 2, 77, 0], [76, 79, 4, 74, 0],
  // Bar 5 (Gm — snarling blues climb to F6!)
  [80, 77, 2, 72, 0], [82, 79, 2, 74, 0], [84, 82, 2, 77, 0], [86, 84, 2, 79, 0],
  [88, 85, 2, 79, 0], [90, 86, 2, 81, 0], [92, 89, 4, 84, 1],
  // Bar 6 (Bb -> C — heavy street-punk power stomp!)
  [96, 86, 2, 82, 0], [98, 86, 1, 0, 0], [99, 84, 1, 0, 0], [100, 82, 2, 77, 0], [102, 86, 2, 82, 0],
  [104, 88, 2, 84, 0], [106, 88, 1, 0, 0], [107, 86, 1, 0, 0], [108, 84, 2, 79, 0], [110, 88, 2, 84, 0],
  // Bar 7 (Db -> D7 — menacing chromatic escalation!)
  [112, 89, 2, 85, 0], [114, 85, 2, 80, 0], [116, 89, 4, 85, 0],
  [120, 90, 2, 86, 0], [122, 86, 2, 81, 0], [124, 84, 2, 78, 0], [126, 81, 2, 75, 0],
  // Bar 8 (Gm — motif slams back!)
  [128, 79, 2, 74, 0], [130, 79, 1, 0, 0], [131, 82, 1, 0, 0], [132, 86, 2, 79, 0], [134, 85, 2, 79, 0],
  [136, 84, 2, 79, 0], [138, 82, 2, 77, 0], [140, 86, 4, 81, 1],
  // Bar 9 (F — aggressive punch!)
  [144, 84, 2, 77, 0], [146, 84, 1, 0, 0], [147, 82, 1, 0, 0], [148, 81, 2, 77, 0], [150, 84, 2, 77, 0],
  [152, 86, 2, 81, 0], [154, 84, 2, 77, 0], [156, 81, 4, 77, 0],
  // Bar 10 (Eb -> D7 — dark dramatic drop!)
  [160, 82, 2, 79, 0], [162, 79, 2, 75, 0], [164, 87, 4, 82, 1],
  [168, 86, 2, 81, 0], [170, 84, 2, 78, 0], [172, 81, 2, 78, 0], [174, 78, 2, 74, 0],
  // Bar 11 (Gm — 3-hit brutal boss KI-ME!)
  [176, 79, 2, 74, 0], [180, 82, 2, 77, 0], [184, 86, 4, 79, 0],

  // Bars 12..19: Relentless Boss-Assault B-Section!
  // Bar 12 (Cm -> anticipates Gm at 206)
  [192, 87, 4, 84, 1], [196, 86, 2, 79, 0], [198, 84, 2, 79, 0],
  [200, 82, 2, 79, 0], [202, 84, 2, 79, 0], [204, 87, 2, 84, 0], [206, 86, 4, 82, 1],
  // Bar 13 (Gm -> anticipates Eb at 222)
  [210, 85, 2, 79, 0], [212, 84, 2, 79, 0], [214, 82, 2, 77, 0],
  [216, 79, 2, 74, 0], [218, 82, 2, 77, 0], [220, 86, 2, 81, 0], [222, 87, 4, 82, 1],
  // Bar 14 (Eb -> F -> anticipates Gm at 238)
  [226, 86, 2, 82, 0], [228, 82, 4, 79, 0],
  [232, 84, 2, 81, 0], [234, 86, 2, 81, 0], [236, 89, 2, 84, 0], [238, 91, 4, 86, 1],
  // Bar 15 (Gm -> D7)
  [242, 89, 2, 84, 0], [244, 86, 4, 82, 0],
  [248, 84, 2, 78, 0], [250, 82, 2, 79, 0], [252, 81, 2, 78, 0], [254, 82, 2, 79, 0],
  // Bar 16 (Cm -> anticipates Gm at 270)
  [256, 84, 2, 79, 0], [258, 87, 2, 84, 0], [260, 91, 4, 87, 1],
  [264, 89, 2, 84, 0], [266, 87, 2, 84, 0], [268, 86, 2, 79, 0], [270, 86, 4, 82, 1],
  // Bar 17 (Gm -> anticipates evil Ab at 286!)
  [274, 85, 2, 79, 0], [276, 84, 2, 79, 0], [278, 82, 2, 77, 0],
  [280, 86, 2, 82, 0], [282, 89, 2, 84, 0], [284, 91, 2, 86, 0], [286, 92, 4, 87, 1],
  // Bar 18 (Ab evil bII drop -> F#6 razor alarm at 302!)
  [290, 91, 2, 87, 0], [292, 89, 2, 84, 0], [294, 87, 4, 84, 0],
  [298, 84, 2, 80, 0], [300, 87, 2, 84, 0], [302, 90, 6, 86, 1],
  // Bar 19 (D7 harmonic-minor shred!)
  [308, 87, 2, 84, 0], [310, 86, 2, 81, 0], [312, 84, 2, 78, 0], [314, 82, 2, 79, 0], [316, 81, 4, 78, 1],

  // Bars 20..23: Chromatic Thrash-Punk Breakdown & Villain Descent Loop!
  [320, 79, 1, 0, 0], [321, 82, 1, 0, 0], [322, 84, 1, 0, 0], [323, 85, 1, 0, 0], [324, 86, 2, 79, 0], [326, 79, 2, 74, 0],
  [328, 80, 1, 0, 0], [329, 84, 1, 0, 0], [330, 87, 1, 0, 0], [331, 89, 1, 0, 0], [332, 87, 2, 80, 0], [334, 84, 2, 80, 0],
  [336, 79, 1, 0, 0], [337, 82, 1, 0, 0], [338, 86, 1, 0, 0], [339, 89, 1, 0, 0], [340, 91, 2, 86, 0], [342, 86, 2, 82, 0],
  [344, 89, 2, 84, 0], [346, 87, 1, 0, 0], [347, 86, 1, 0, 0], [348, 84, 2, 81, 0], [350, 81, 2, 77, 0],
  [352, 82, 2, 79, 0], [354, 79, 2, 75, 0], [356, 87, 2, 82, 0], [358, 86, 2, 82, 0],
  [360, 84, 2, 78, 0], [362, 81, 2, 78, 0], [364, 90, 4, 86, 1],
  // Bar 23: Nasty chromatic descent D -> Db -> C -> B -> Bb -> A + drum roll!
  [368, 86, 2, 81, 0], [370, 85, 2, 80, 0], [372, 84, 2, 79, 0],
  [374, 83, 2, 78, 0], [376, 82, 2, 77, 0], [378, 81, 2, 76, 0],
];

const NEK_EVENT_MAP = new Map();
for (const [step, midi, dur, harm, vib] of NEK_EVENTS) {
  NEK_EVENT_MAP.set(step, { midi, dur, harm, vib });
}

// =====================================================
// Track 4: "Overdrive Chip" (Ruthless 24-Bar Cyber-Villain 8-Bit Thrash)
// Key: D Minor / Phrygian bII (Eb) / Tritone (Ab) | Default BPM: 166 | 24 Bars
// =====================================================
const CYB_HARMONY = [
  // Bars 0..3: Menacing Cyber-Laser Intro (Dm | Eb bII! | Dm | Ab -> A7 tritone slam!)
  { root: 38, fifth: 45, b7: 48, tritone: 44, tones: [50, 53, 57, 62] }, // 0: Dm
  { root: 39, fifth: 46, b7: 49, tritone: 45, tones: [51, 55, 58, 63] }, // 1: Eb (evil bII!)
  { root: 38, fifth: 45, b7: 48, tritone: 44, tones: [50, 53, 57, 62] }, // 2: Dm
  {
    root: 44, fifth: 51, b7: 54, tritone: 50, tones: [56, 60, 63, 68],
    split: { root: 45, fifth: 52, b7: 55, tritone: 51, tones: [57, 61, 64, 67] },
  }, // 3: Ab -> A7 break

  // Bars 4..11: Ruthless Angular Cyber A-Section (Dm | Dm | F->G | Ab->A7 | Dm | C | Bb->A7 | Dm KI-ME!)
  { root: 38, fifth: 45, b7: 48, tritone: 44, tones: [50, 53, 57, 62] }, // 4: Dm
  { root: 38, fifth: 45, b7: 48, tritone: 44, tones: [50, 53, 57, 62] }, // 5: Dm
  {
    root: 41, fifth: 48, b7: 51, tritone: 47, tones: [53, 57, 60, 65],
    split: { root: 43, fifth: 50, b7: 53, tritone: 49, tones: [55, 59, 62, 67] },
  }, // 6: F -> G
  {
    root: 44, fifth: 51, b7: 54, tritone: 50, tones: [56, 60, 63, 68],
    split: { root: 45, fifth: 52, b7: 55, tritone: 51, tones: [57, 61, 64, 67] },
  }, // 7: Ab -> A7 chromatic escalation!
  { root: 38, fifth: 45, b7: 48, tritone: 44, tones: [50, 53, 57, 62] }, // 8: Dm
  { root: 36, fifth: 43, b7: 46, tritone: 42, tones: [48, 52, 55, 60] }, // 9: C
  {
    root: 34, fifth: 41, b7: 44, tritone: 40, tones: [46, 50, 53, 58],
    split: { root: 45, fifth: 52, b7: 55, tritone: 51, tones: [57, 61, 64, 67] },
  }, // 10: Bb -> A7
  { root: 38, fifth: 45, b7: 48, tritone: 44, tones: [50, 53, 57, 62] }, // 11: Dm (3-hit stop!)

  // Bars 12..19: High-Voltage Cyber Boss Chorus (Gm | Dm | Bb->C | Dm->A7 | Gm | Dm | Eb evil! | A7 alarm!)
  { root: 43, fifth: 50, b7: 53, tritone: 49, tones: [55, 58, 62, 67], anticipateNext: true }, // 12: Gm
  { root: 38, fifth: 45, b7: 48, tritone: 44, tones: [50, 53, 57, 62], anticipateNext: true }, // 13: Dm
  {
    root: 34, fifth: 41, b7: 44, tritone: 40, tones: [46, 50, 53, 58],
    split: { root: 36, fifth: 43, b7: 46, tritone: 42, tones: [48, 52, 55, 60] },
    anticipateNext: true,
  }, // 14: Bb -> C
  {
    root: 38, fifth: 45, b7: 48, tritone: 44, tones: [50, 53, 57, 62],
    split: { root: 45, fifth: 52, b7: 55, tritone: 51, tones: [57, 61, 64, 67] },
  }, // 15: Dm -> A7
  { root: 43, fifth: 50, b7: 53, tritone: 49, tones: [55, 58, 62, 67], anticipateNext: true }, // 16: Gm
  { root: 38, fifth: 45, b7: 48, tritone: 44, tones: [50, 53, 57, 62], anticipateNext: true }, // 17: Dm
  { root: 39, fifth: 46, b7: 49, tritone: 45, tones: [51, 55, 58, 63], anticipateNext: true }, // 18: Eb (evil bII!)
  { root: 45, fifth: 52, b7: 55, tritone: 51, tones: [57, 61, 64, 67] }, // 19: A7 alarm!

  // Bars 20..23: Blazing Cyber Shred Breakdown (Dm->Eb | Dm->C | Bb->A7 | A7 chromatic descent!)
  {
    root: 38, fifth: 45, b7: 48, tritone: 44, tones: [50, 53, 57, 62],
    split: { root: 39, fifth: 46, b7: 49, tritone: 45, tones: [51, 55, 58, 63] },
  }, // 20: Dm -> Eb
  {
    root: 38, fifth: 45, b7: 48, tritone: 44, tones: [50, 53, 57, 62],
    split: { root: 36, fifth: 43, b7: 46, tritone: 42, tones: [48, 52, 55, 60] },
  }, // 21: Dm -> C
  {
    root: 34, fifth: 41, b7: 44, tritone: 40, tones: [46, 50, 53, 58],
    split: { root: 45, fifth: 52, b7: 55, tritone: 51, tones: [57, 61, 64, 67] },
  }, // 22: Bb -> A7
  { root: 45, fifth: 52, b7: 55, tritone: 51, tones: [57, 61, 64, 67] }, // 23: A7 chromatic descent -> loop!
];

// [step, leadMidi, durSteps, harmMidi(0=none), vib(0/1)]
const CYB_LEAD_EVENTS = [
  // Bars 0..3: Piercing octave-leaping cyber-villain laser intro!
  // Bar 0 (Dm: D5 -> D6! C6-Bb5-A5-Ab5-A5!)
  [0, 74, 2, 0, 0], [2, 86, 2, 0, 0], [4, 84, 1, 0, 0], [5, 82, 1, 0, 0], [6, 81, 2, 0, 0],
  [8, 80, 2, 0, 0], [10, 81, 2, 0, 0], [12, 77, 2, 0, 0], [14, 74, 2, 0, 0],
  // Bar 1 (Eb: Phrygian bII cyber menace!)
  [16, 75, 2, 0, 0], [18, 87, 2, 0, 0], [20, 86, 1, 0, 0], [21, 82, 1, 0, 0], [22, 79, 2, 0, 0],
  [24, 82, 2, 0, 0], [26, 79, 2, 0, 0], [28, 75, 2, 0, 0], [30, 74, 2, 0, 0],
  // Bar 2 (Dm: full band slams in with cutting 5th harmony!)
  [32, 74, 2, 69, 0], [34, 86, 2, 81, 0], [36, 84, 1, 0, 0], [37, 82, 1, 0, 0], [38, 81, 2, 74, 0],
  [40, 80, 2, 74, 0], [42, 81, 2, 76, 0], [44, 86, 4, 81, 1],
  // Bar 3 (Ab -> A7 tritone slam + machine-gun fill!)
  [48, 80, 2, 75, 0], [50, 80, 2, 75, 0], [52, 81, 4, 76, 0],
  [56, 85, 2, 79, 0], [58, 88, 2, 81, 0],

  // Bars 4..11: Ruthless Angular Cyber A-Section!
  // Bar 4 (Dm)
  [64, 74, 1, 69, 0], [65, 74, 1, 0, 0], [66, 77, 2, 74, 0], [68, 81, 2, 74, 0], [70, 80, 2, 74, 0],
  [72, 79, 2, 74, 0], [74, 77, 2, 72, 0], [76, 76, 2, 70, 0], [78, 74, 2, 69, 0],
  // Bar 5 (Dm — stabbing high octave jump!)
  [80, 86, 2, 81, 0], [82, 86, 1, 0, 0], [83, 84, 1, 0, 0], [84, 81, 2, 74, 0], [86, 80, 2, 74, 0],
  [88, 81, 2, 76, 0], [90, 84, 2, 79, 0], [92, 86, 4, 81, 1],
  // Bar 6 (F -> G aggressive march!)
  [96, 81, 2, 77, 0], [98, 81, 1, 0, 0], [99, 79, 1, 0, 0], [100, 77, 2, 72, 0], [102, 81, 2, 77, 0],
  [104, 83, 2, 79, 0], [106, 83, 1, 0, 0], [107, 81, 1, 0, 0], [108, 79, 2, 74, 0], [110, 83, 2, 79, 0],
  // Bar 7 (Ab -> A7 chromatic villain threat!)
  [112, 84, 2, 80, 0], [114, 80, 2, 75, 0], [116, 84, 4, 80, 0],
  [120, 85, 2, 81, 0], [122, 81, 2, 76, 0], [124, 79, 2, 73, 0], [126, 76, 2, 70, 0],
  // Bar 8 (Dm — motif slams back!)
  [128, 74, 1, 69, 0], [129, 74, 1, 0, 0], [130, 77, 2, 74, 0], [132, 81, 2, 74, 0], [134, 80, 2, 74, 0],
  [136, 79, 2, 74, 0], [138, 81, 2, 76, 0], [140, 86, 4, 81, 1],
  // Bar 9 (C — relentless punch!)
  [144, 84, 2, 79, 0], [146, 84, 1, 0, 0], [147, 82, 1, 0, 0], [148, 79, 2, 72, 0], [150, 84, 2, 79, 0],
  [152, 86, 2, 79, 0], [154, 84, 2, 79, 0], [156, 79, 4, 72, 0],
  // Bar 10 (Bb -> A7 dark drop!)
  [160, 82, 2, 77, 0], [162, 77, 2, 70, 0], [164, 86, 4, 82, 1],
  [168, 85, 2, 81, 0], [170, 81, 2, 76, 0], [172, 79, 2, 73, 0], [174, 76, 2, 73, 0],
  // Bar 11 (Dm — 3-hit brutal cyber KI-ME!)
  [176, 74, 2, 69, 0], [180, 77, 2, 74, 0], [184, 81, 4, 74, 0],

  // Bars 12..19: High-Voltage Cyber Boss Chorus!
  // Bar 12 (Gm -> anticipates Dm at 206)
  [192, 82, 2, 79, 0], [194, 86, 2, 82, 0], [196, 89, 4, 86, 1],
  [200, 88, 2, 82, 0], [202, 86, 2, 82, 0], [204, 82, 2, 79, 0], [206, 81, 4, 77, 1],
  // Bar 13 (Dm -> anticipates Bb at 222)
  [210, 80, 2, 74, 0], [212, 81, 2, 74, 0], [214, 86, 4, 81, 1],
  [218, 84, 2, 79, 0], [220, 81, 2, 77, 0], [222, 82, 4, 77, 1],
  // Bar 14 (Bb -> C -> anticipates Dm at 238)
  [226, 81, 2, 77, 0], [228, 77, 4, 74, 0],
  [232, 79, 2, 76, 0], [234, 81, 2, 76, 0], [236, 84, 2, 79, 0], [238, 86, 4, 81, 1],
  // Bar 15 (Dm -> A7)
  [242, 84, 2, 79, 0], [244, 81, 4, 77, 0],
  [248, 79, 2, 73, 0], [250, 77, 2, 74, 0], [252, 76, 2, 73, 0], [254, 77, 2, 74, 0],
  // Bar 16 (Gm -> anticipates Dm at 270)
  [256, 79, 2, 74, 0], [258, 82, 2, 79, 0], [260, 86, 4, 82, 1],
  [264, 89, 2, 86, 0], [266, 86, 2, 82, 0], [268, 82, 2, 79, 0], [270, 86, 4, 81, 1],
  // Bar 17 (Dm -> anticipates evil Eb at 286!)
  [274, 85, 2, 81, 0], [276, 84, 2, 79, 0], [278, 81, 2, 77, 0],
  [280, 86, 2, 81, 0], [282, 88, 2, 81, 0], [284, 89, 2, 86, 0], [286, 91, 4, 87, 1],
  // Bar 18 (Eb evil bII drop -> C#6 razor alarm at 302!)
  [290, 89, 2, 86, 0], [292, 87, 2, 82, 0], [294, 86, 4, 82, 0],
  [298, 82, 2, 79, 0], [300, 86, 2, 82, 0], [302, 85, 6, 81, 1],
  // Bar 19 (A7 harmonic-minor shred!)
  [308, 88, 2, 85, 0], [310, 86, 2, 81, 0], [312, 85, 2, 81, 0], [314, 82, 2, 79, 0], [316, 81, 4, 76, 1],

  // Bars 20..23: Blazing Cyber Shred Breakdown & Chromatic Descent!
  [320, 74, 1, 0, 0], [321, 77, 1, 0, 0], [322, 79, 1, 0, 0], [323, 80, 1, 0, 0], [324, 81, 2, 74, 0], [326, 74, 2, 69, 0],
  [328, 75, 1, 0, 0], [329, 79, 1, 0, 0], [330, 82, 1, 0, 0], [331, 86, 1, 0, 0], [332, 87, 2, 82, 0], [334, 82, 2, 79, 0],
  [336, 74, 1, 0, 0], [337, 77, 1, 0, 0], [338, 81, 1, 0, 0], [339, 86, 1, 0, 0], [340, 89, 2, 86, 0], [342, 86, 2, 81, 0],
  [344, 88, 2, 84, 0], [346, 86, 1, 0, 0], [347, 84, 1, 0, 0], [348, 81, 2, 76, 0], [350, 79, 2, 72, 0],
  [352, 82, 2, 77, 0], [354, 77, 2, 70, 0], [356, 86, 2, 82, 0], [358, 84, 2, 79, 0],
  [360, 81, 2, 76, 0], [362, 85, 2, 81, 0], [364, 88, 4, 85, 1],
  // Bar 23: Menacing chromatic descent A -> Ab -> G -> F# -> F -> E + drum roll!
  [368, 81, 2, 76, 0], [370, 80, 2, 75, 0], [372, 79, 2, 74, 0],
  [374, 78, 2, 73, 0], [376, 77, 2, 72, 0], [378, 76, 2, 71, 0],
];

const CYB_LEAD_MAP = new Map();
for (const [step, midi, dur, harm, vib] of CYB_LEAD_EVENTS) {
  CYB_LEAD_MAP.set(step, { midi, dur, harm, vib });
}

// =====================================================
// Track 5: "Abyss Overlord" (Brutal 186 BPM Final-Boss Thrash / Industrial 8-Bit Metal)
// Key: C# Minor / Phrygian bII (D) / Locrian Tritone (G) / Harmonic Minor (B#/C) | 24 Bars
//   - Bars 0..3:   Chainsaw 16th-note C#/D/G tritone thrash gallop intro + 4-hit doom alarm
//   - Bars 4..11:  Merciless double-kick A-section with dissonant minor-2nd & tritone stabs
//   - Bars 12..19: Apocalyptic Final-Boss Chorus with screaming hybrid guitar+pulse & dim7 siren
//   - Bars 20..21: Crushing HALF-TIME djent/thrash breakdown!
//   - Bars 22..23: 16th-note DOUBLE-KICK BLAST-BEAT shred finale -> chromatic plunge back to Bar 0!
// =====================================================
const ABY_HARMONY = [
  // Bars 0..3: Demonic Gallop Intro (C#m | D bII! | C#m -> G tritone! | G#7 doom alarm!)
  { root: 37, fifth: 44, b7: 47, tritone: 43, tones: [49, 52, 56, 61] }, // 0: C#m
  { root: 38, fifth: 45, b7: 48, tritone: 44, tones: [50, 54, 57, 62] }, // 1: D (evil bII!)
  {
    root: 37, fifth: 44, b7: 47, tritone: 43, tones: [49, 52, 56, 61],
    split: { root: 43, fifth: 50, b7: 53, tritone: 49, tones: [55, 58, 61, 67] },
  }, // 2: C#m -> G dim/tritone!
  { root: 44, fifth: 51, b7: 54, tritone: 50, tones: [56, 60, 63, 66] }, // 3: G#7 doom break

  // Bars 4..11: Merciless Thrash A-Section (C#m | D | C#m | G->G#7 | C#m | B | A->G#7 | C#m KI-ME!)
  { root: 37, fifth: 44, b7: 47, tritone: 43, tones: [49, 52, 56, 61] }, // 4: C#m
  { root: 38, fifth: 45, b7: 48, tritone: 44, tones: [50, 54, 57, 62] }, // 5: D (Phrygian menace!)
  { root: 37, fifth: 44, b7: 47, tritone: 43, tones: [49, 52, 56, 61] }, // 6: C#m
  {
    root: 43, fifth: 50, b7: 53, tritone: 49, tones: [55, 58, 61, 67],
    split: { root: 44, fifth: 51, b7: 54, tritone: 50, tones: [56, 60, 63, 66] },
  }, // 7: G -> G#7 tritone slam!
  { root: 37, fifth: 44, b7: 47, tritone: 43, tones: [49, 52, 56, 61] }, // 8: C#m
  { root: 35, fifth: 42, b7: 45, tritone: 41, tones: [47, 51, 54, 59] }, // 9: B
  {
    root: 45, fifth: 52, b7: 55, tritone: 51, tones: [57, 61, 64, 69],
    split: { root: 44, fifth: 51, b7: 54, tritone: 50, tones: [56, 60, 63, 66] },
  }, // 10: A -> G#7
  { root: 37, fifth: 44, b7: 47, tritone: 43, tones: [49, 52, 56, 61] }, // 11: C#m (3-hit apocalyptic KI-ME!)

  // Bars 12..19: Apocalyptic Final-Boss Chorus (F#m | C#m | A->B | C#m->G#7 | F#m | C#m | D evil! | G#7 scream!)
  { root: 42, fifth: 49, b7: 52, tritone: 48, tones: [54, 57, 61, 66], anticipateNext: true }, // 12: F#m
  { root: 37, fifth: 44, b7: 47, tritone: 43, tones: [49, 52, 56, 61], anticipateNext: true }, // 13: C#m
  {
    root: 45, fifth: 52, b7: 55, tritone: 51, tones: [57, 61, 64, 69],
    split: { root: 47, fifth: 54, b7: 57, tritone: 53, tones: [59, 63, 66, 71] },
    anticipateNext: true,
  }, // 14: A -> B
  {
    root: 37, fifth: 44, b7: 47, tritone: 43, tones: [49, 52, 56, 61],
    split: { root: 44, fifth: 51, b7: 54, tritone: 50, tones: [56, 60, 63, 66] },
  }, // 15: C#m -> G#7
  { root: 42, fifth: 49, b7: 52, tritone: 48, tones: [54, 57, 61, 66], anticipateNext: true }, // 16: F#m
  { root: 37, fifth: 44, b7: 47, tritone: 43, tones: [49, 52, 56, 61], anticipateNext: true }, // 17: C#m
  { root: 38, fifth: 45, b7: 48, tritone: 44, tones: [50, 54, 57, 62], anticipateNext: true }, // 18: D (EVIL bII!)
  { root: 44, fifth: 51, b7: 54, tritone: 50, tones: [56, 60, 63, 66] }, // 19: G#7 alarm!

  // Bars 20..21: CRUSHING HALF-TIME BREAKDOWN (C#m->D | G->G#7)
  {
    root: 37, fifth: 44, b7: 47, tritone: 43, tones: [49, 52, 55, 58],
    split: { root: 38, fifth: 45, b7: 48, tritone: 44, tones: [50, 54, 57, 62] },
  }, // 20: C#m(dim) -> D
  {
    root: 43, fifth: 50, b7: 53, tritone: 49, tones: [55, 58, 61, 67],
    split: { root: 44, fifth: 51, b7: 54, tritone: 50, tones: [56, 60, 63, 66] },
  }, // 21: G -> G#7
  // Bars 22..23: 16th DOUBLE-KICK BLAST-BEAT FINALE (A->G#7 | G#7 chromatic plunge!)
  {
    root: 45, fifth: 52, b7: 55, tritone: 51, tones: [57, 61, 64, 69],
    split: { root: 44, fifth: 51, b7: 54, tritone: 50, tones: [56, 60, 63, 66] },
  }, // 22: A -> G#7
  { root: 44, fifth: 51, b7: 54, tritone: 50, tones: [56, 60, 63, 66] }, // 23: G#7 chromatic plunge!
];

// [step, leadMidi, durSteps, harmMidi(0=none), vib(0/1)]
const ABY_EVENTS = [
  // Bars 0..3: Chainsaw 16th-note demonic thrash intro!
  // Bar 0 (C#m: C#-C#-C#-D! C#-C#-G-F#!)
  [0, 73, 1, 68, 0], [1, 73, 1, 0, 0], [2, 73, 1, 0, 0], [3, 74, 1, 68, 0],
  [4, 73, 1, 68, 0], [5, 73, 1, 0, 0], [6, 79, 2, 73, 0],
  [8, 78, 1, 0, 0], [9, 76, 1, 0, 0], [10, 74, 2, 68, 0], [12, 79, 2, 73, 0], [14, 74, 2, 68, 0],
  // Bar 1 (D: Phrygian bII evil crunch!)
  [16, 74, 1, 69, 0], [17, 74, 1, 0, 0], [18, 74, 1, 0, 0], [19, 76, 1, 0, 0],
  [20, 78, 2, 74, 0], [22, 81, 2, 74, 0],
  [24, 80, 2, 74, 0], [26, 79, 2, 73, 0], [28, 78, 2, 74, 0], [30, 74, 2, 69, 0],
  // Bar 2 (C#m -> G tritone descent!)
  [32, 73, 1, 68, 0], [33, 73, 1, 0, 0], [34, 76, 2, 73, 0], [36, 79, 2, 73, 0], [38, 80, 2, 73, 0],
  [40, 79, 2, 73, 0], [42, 79, 1, 0, 0], [43, 78, 1, 0, 0], [44, 76, 2, 70, 0], [46, 79, 2, 73, 0],
  // Bar 3 (G#7: 4-hit doom alarm!)
  [48, 80, 2, 75, 0], [50, 80, 2, 75, 0], [52, 84, 4, 78, 0], [56, 80, 2, 75, 0], [58, 84, 2, 78, 0],

  // Bars 4..11: Merciless Demonic Thrash A-Section!
  // Bar 4 (C#m)
  [64, 73, 2, 68, 0], [66, 74, 2, 68, 0], [68, 79, 2, 73, 0], [70, 78, 2, 73, 0],
  [72, 76, 2, 73, 0], [74, 74, 2, 68, 0], [76, 73, 4, 68, 0],
  // Bar 5 (D — Phrygian threat!)
  [80, 74, 2, 69, 0], [82, 78, 2, 74, 0], [84, 81, 2, 74, 0], [86, 80, 2, 74, 0],
  [88, 78, 2, 74, 0], [90, 76, 2, 70, 0], [92, 74, 4, 69, 0],
  // Bar 6 (C#m — screaming high leap!)
  [96, 85, 2, 80, 0], [98, 85, 1, 0, 0], [99, 86, 1, 0, 0], [100, 85, 2, 80, 0], [102, 83, 2, 76, 0],
  [104, 81, 2, 76, 0], [106, 80, 2, 73, 0], [108, 79, 4, 73, 1],
  // Bar 7 (G -> G#7 — brutal tritone-dominant slam!)
  [112, 79, 2, 73, 0], [114, 82, 2, 76, 0], [116, 85, 4, 79, 0],
  [120, 84, 2, 78, 0], [122, 80, 2, 75, 0], [124, 78, 2, 72, 0], [126, 75, 2, 69, 0],
  // Bar 8 (C#m)
  [128, 73, 2, 68, 0], [130, 74, 2, 68, 0], [132, 79, 2, 73, 0], [134, 80, 2, 73, 0],
  [136, 85, 2, 80, 0], [138, 86, 2, 80, 0], [140, 85, 4, 80, 1],
  // Bar 9 (B — heavy descending assault!)
  [144, 83, 2, 78, 0], [146, 83, 1, 0, 0], [147, 81, 1, 0, 0], [148, 78, 2, 71, 0], [150, 83, 2, 78, 0],
  [152, 85, 2, 78, 0], [154, 83, 2, 78, 0], [156, 78, 4, 71, 0],
  // Bar 10 (A -> G#7 — ominous drop!)
  [160, 81, 2, 76, 0], [162, 76, 2, 69, 0], [164, 85, 4, 81, 1],
  [168, 84, 2, 80, 0], [170, 80, 2, 75, 0], [172, 78, 2, 72, 0], [174, 75, 2, 72, 0],
  // Bar 11 (C#m — 3-hit apocalyptic stop!)
  [176, 73, 2, 68, 0], [180, 79, 2, 73, 0], [184, 85, 4, 79, 0],

  // Bars 12..19: Apocalyptic Final-Boss Chorus (186 BPM Double-Kick Fury!)
  // Bar 12 (F#m -> anticipates C#m at 206)
  [192, 85, 2, 81, 0], [194, 86, 2, 81, 0], [196, 90, 4, 85, 1],
  [200, 88, 2, 81, 0], [202, 86, 2, 81, 0], [204, 85, 2, 81, 0], [206, 85, 4, 80, 1],
  // Bar 13 (C#m -> anticipates A at 222)
  [210, 86, 2, 80, 0], [212, 85, 2, 80, 0], [214, 83, 2, 76, 0],
  [216, 80, 2, 73, 0], [218, 83, 2, 76, 0], [220, 85, 2, 80, 0], [222, 88, 4, 81, 1],
  // Bar 14 (A -> B -> anticipates C#m at 238)
  [226, 85, 2, 81, 0], [228, 81, 4, 76, 0],
  [232, 83, 2, 78, 0], [234, 85, 2, 78, 0], [236, 87, 2, 83, 0], [238, 88, 4, 85, 1],
  // Bar 15 (C#m -> G#7)
  [242, 86, 2, 80, 0], [244, 85, 4, 80, 0],
  [248, 84, 2, 78, 0], [250, 80, 2, 75, 0], [252, 78, 2, 72, 0], [254, 80, 2, 75, 0],
  // Bar 16 (F#m -> anticipates C#m at 270)
  [256, 81, 2, 78, 0], [258, 85, 2, 81, 0], [260, 90, 4, 85, 1],
  [264, 91, 2, 85, 0], [266, 90, 2, 85, 0], [268, 88, 2, 81, 0], [270, 85, 4, 80, 1],
  // Bar 17 (C#m -> anticipates EVIL D at 286!)
  [274, 86, 2, 80, 0], [276, 85, 2, 80, 0], [278, 83, 2, 76, 0],
  [280, 85, 2, 80, 0], [282, 88, 2, 80, 0], [284, 91, 2, 85, 0], [286, 90, 4, 86, 1],
  // Bar 18 (D evil bII scream -> B#/C6 harmonic-minor alarm at 302!)
  [290, 88, 2, 86, 0], [292, 86, 2, 81, 0], [294, 85, 4, 81, 0],
  [298, 81, 2, 74, 0], [300, 86, 2, 81, 0], [302, 84, 6, 80, 1],
  // Bar 19 (G#7 demonic shred!)
  [308, 87, 2, 84, 0], [310, 85, 2, 80, 0], [312, 84, 2, 80, 0], [314, 81, 2, 78, 0], [316, 80, 4, 75, 1],

  // Bars 20..21: CRUSHING HALF-TIME BREAKDOWN (syncopated doom slams: 0, 3, 6, 8, 11, 14!)
  [320, 61, 3, 67, 0], [323, 61, 3, 68, 0], [326, 62, 2, 68, 0],
  [328, 62, 3, 69, 0], [331, 62, 3, 68, 0], [334, 61, 2, 67, 0],
  [336, 67, 3, 73, 0], [339, 67, 3, 73, 0], [342, 68, 2, 74, 0],
  [344, 68, 3, 75, 0], [347, 72, 3, 78, 0], [350, 74, 2, 80, 0],

  // Bars 22..23: 16th-Note BLAST-BEAT SHRED FINALE -> Chromatic Plunge!
  [352, 81, 1, 0, 0], [353, 85, 1, 0, 0], [354, 88, 1, 0, 0], [355, 90, 1, 0, 0], [356, 88, 2, 81, 0], [358, 85, 2, 81, 0],
  [360, 80, 1, 0, 0], [361, 84, 1, 0, 0], [362, 87, 1, 0, 0], [363, 90, 1, 0, 0], [364, 92, 4, 87, 1],
  // Bar 23: Brutal chromatic plunge G# -> G -> F# -> F -> E -> D# -> D!
  [368, 80, 2, 75, 0], [370, 79, 2, 74, 0], [372, 78, 2, 73, 0],
  [374, 77, 2, 72, 0], [376, 76, 2, 71, 0], [378, 75, 2, 70, 0],
];

const ABY_EVENT_MAP = new Map();
for (const [step, midi, dur, harm, vib] of ABY_EVENTS) {
  ABY_EVENT_MAP.set(step, { midi, dur, harm, vib });
}

// Chainsaw thrash-metal 16th gallop guitar pattern
const ABY_GUITAR_GALLOP = [2, 1, 1, 2, 1, 1, 2, 0, 2, 1, 1, 2, 1, 1, 2, 0];
const ABY_GUITAR_BREAKDOWN = [2, 0, 0, 2, 0, 0, 2, 0, 2, 0, 0, 2, 0, 0, 2, 0];

const CHIP_ARP_ORDER = [0, 1, 2, 3, 2, 1, 0, 2, 1, 2, 3, 2, 1, 3, 2, 1];

function createPulseWave(ctx, duty = 0.25, harmonics = 32) {
  if (!ctx || typeof ctx.createPeriodicWave !== 'function') return null;
  const real = new Float32Array(harmonics + 1);
  const imag = new Float32Array(harmonics + 1);
  for (let n = 1; n <= harmonics; n++) {
    real[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
    imag[n] = 0;
  }
  return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
}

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
    this.bgmTrack = 'nekketsuBoss'; // 'nekketsuBoss' | 'cyberChip' | 'blueBullet' | 'symphonicArena'
    this.bgmVolume = 0.55;
    this.bgmBpm = 172;
    this.bgmDucking = false;
    this.bgmMasterGain = null;
    this.bgmReverbSend = null;
    this.bgmDelaySend = null;
    this.guitarBus = null;
    this.leadGuitarBus = null;
    this.pulse25Wave = null;
    this.pulse12Wave = null;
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

      // Authentic Famicom / NES 2A03 duty-cycle pulse waveforms (25% & 12.5%)
      this.pulse25Wave = createPulseWave(this.ctx, 0.25, 32);
      this.pulse12Wave = createPulseWave(this.ctx, 0.125, 32);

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
    if (
      trackId === 'abyssOverlord' ||
      trackId === 'nekketsuBoss' ||
      trackId === 'cyberChip' ||
      trackId === 'blueBullet' ||
      trackId === 'symphonicArena'
    ) {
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
    this.bgmBpm = Math.max(90, Math.min(220, Math.round(Number(bpm) || 170)));
  }

  getTrackTotalSteps() {
    if (this.bgmTrack === 'abyssOverlord') return ABY_TOTAL_STEPS;
    if (this.bgmTrack === 'nekketsuBoss') return NEK_TOTAL_STEPS;
    if (this.bgmTrack === 'cyberChip') return CYB_TOTAL_STEPS;
    if (this.bgmTrack === 'symphonicArena') return SYM_TOTAL_STEPS;
    return BB_TOTAL_STEPS;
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
      const totalSteps = this.getTrackTotalSteps();
      if (this.bgmCurrentStep >= totalSteps) {
        this.bgmCurrentStep = 0;
      }
      while (this.bgmNextStepTime < this.ctx.currentTime + scheduleAheadSec) {
        const stepSec = this.getStepSec();
        this.scheduleBgmStep(this.bgmCurrentStep, this.bgmNextStepTime, stepSec);
        this.bgmNextStepTime += stepSec;
        this.bgmCurrentStep = (this.bgmCurrentStep + 1) % totalSteps;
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
    if (this.bgmTrack === 'abyssOverlord') {
      this.scheduleAbyssOverlordStep(step, time, stepSec);
    } else if (this.bgmTrack === 'nekketsuBoss') {
      this.scheduleNekketsuStep(step, time, stepSec);
    } else if (this.bgmTrack === 'cyberChip') {
      this.scheduleCyberChipStep(step, time, stepSec);
    } else if (this.bgmTrack === 'symphonicArena') {
      this.scheduleSymphonicStep(step, time, stepSec);
    } else {
      this.scheduleBlueBulletStep(step, time, stepSec);
    }
  }

  // =====================================================
  // Track 5 Scheduler: Abyss Overlord (24-Bar 186 BPM Final-Boss Thrash Metal)
  // =====================================================
  scheduleAbyssOverlordStep(step, time, stepSec) {
    const ctx = this.ctx;
    if (!ctx || !this.bgmMasterGain) return;

    const bar = Math.floor(step / 16);
    const beatStep = step % 16;
    const baseHarmony = ABY_HARMONY[bar];
    const nextHarmony = ABY_HARMONY[(bar + 1) % ABY_HARMONY.length];
    const prevHarmony = ABY_HARMONY[(bar - 1 + ABY_HARMONY.length) % ABY_HARMONY.length];

    const isAnticipateHit = Boolean(baseHarmony.anticipateNext) && beatStep === 14;
    const wasAnticipatedOnDownbeat = Boolean(prevHarmony.anticipateNext) && beatStep === 0;
    const harmony = isAnticipateHit
      ? nextHarmony
      : baseHarmony.split && beatStep >= 8
        ? baseHarmony.split
        : baseHarmony;

    const isHalfTimeBreakdown = bar === 20 || bar === 21;
    const isBlastFinale = bar === 22 || bar === 23;
    const isChorus = bar >= 12 && bar < 20;
    const isApocStop = bar === 11;
    const isBreakBar = bar === 3 || bar === 11 || bar === 23;

    // 1. Chainsaw Drop-C# Rhythm Guitar (16th-note gallops + crushing breakdown chugs!)
    if (isApocStop) {
      if (beatStep === 0 || beatStep === 4 || beatStep === 8) {
        this.playPowerGuitar(time, harmony.root + 12, harmony.fifth + 12, stepSec * 2.2, true);
      }
    } else if (isHalfTimeBreakdown) {
      if (ABY_GUITAR_BREAKDOWN[beatStep] > 0) {
        this.playPowerGuitar(time, harmony.root + 12, harmony.fifth + 12, stepSec * 2.1, true);
      }
    } else if (isAnticipateHit) {
      this.playPowerGuitar(time, harmony.root + 12, harmony.fifth + 12, stepSec * 3.2, true);
    } else if (!wasAnticipatedOnDownbeat && !(isBreakBar && beatStep >= 12)) {
      const gHit = ABY_GUITAR_GALLOP[beatStep];
      if (gHit > 0) {
        const open = gHit === 2;
        this.playPowerGuitar(time, harmony.root + 12, harmony.fifth + 12, open ? stepSec * 1.45 : stepSec * 0.52, open);
      }
    }

    // 2. Growling Bass + NES Triangle Sub-Punch locked to gallops & breakdown!
    if (isApocStop) {
      if (beatStep === 0 || beatStep === 4 || beatStep === 8) {
        this.playBass(time, midiToFreq(harmony.root), stepSec * 2.2, true);
        this.playNesTriangle(time, midiToFreq(harmony.root + 12), stepSec * 2.0, 0.34);
      }
    } else if (isHalfTimeBreakdown) {
      if (ABY_GUITAR_BREAKDOWN[beatStep] > 0) {
        this.playBass(time, midiToFreq(harmony.root), stepSec * 2.2, true);
        this.playNesTriangle(time, midiToFreq(harmony.root + 12), stepSec * 2.0, 0.36);
      }
    } else if (isAnticipateHit) {
      this.playBass(time, midiToFreq(harmony.root), stepSec * 3.0, true);
    } else if (!wasAnticipatedOnDownbeat && beatStep % 2 === 0 && !(isBreakBar && beatStep >= 12)) {
      let bMidi = harmony.root;
      if (beatStep === 6) bMidi = harmony.tritone;
      else if (beatStep === 10) bMidi = harmony.root + 12;
      else if (beatStep === 14) bMidi = harmony.fifth;
      this.playBass(time, midiToFreq(bMidi), stepSec * 1.5, beatStep === 0 || beatStep === 8);
    }

    // 3. Screaming Hybrid Lead (25% NES Pulse + Overdriven Rock Guitar + 12.5% Dissonant Harmony!)
    const ev = ABY_EVENT_MAP.get(step);
    if (ev) {
      this.playNesPulse(
        time,
        midiToFreq(ev.midi),
        stepSec * ev.dur * 0.88,
        '25',
        isHalfTimeBreakdown ? 0.24 : 0.23,
        Boolean(ev.vib)
      );
      this.playRockLeadGuitar(
        time,
        midiToFreq(ev.midi),
        stepSec * ev.dur * 0.9,
        0,
        Boolean(ev.vib),
        isChorus || isBlastFinale
      );
      if (ev.harm > 0) {
        this.playNesPulse(time, midiToFreq(ev.harm), stepSec * ev.dur * 0.82, '12', 0.15, false);
      }
    }

    // 4. Eerie Diminished-7th Siren Arpeggio under Chorus & Blast-Beat Finale!
    if ((isChorus || (isBlastFinale && bar === 22)) && (!ev || ev.harm === 0)) {
      const arpMidi = harmony.tones[CHIP_ARP_ORDER[beatStep]] + 12;
      this.playNesPulse(time, midiToFreq(arpMidi), stepSec * 0.72, '12', 0.1, false);
    }

    // 5. Brutal 186 BPM Double-Kick Thrash / Breakdown / Blast-Beat Drums!
    if (
      (beatStep === 0 && (bar === 0 || bar === 2 || bar === 4 || bar === 8 || bar === 12 || bar === 16 || bar === 20 || bar === 22)) ||
      (isApocStop && (beatStep === 0 || beatStep === 4 || beatStep === 8)) ||
      (isHalfTimeBreakdown && (beatStep === 0 || beatStep === 6 || beatStep === 8 || beatStep === 14)) ||
      (isAnticipateHit && (bar === 12 || bar === 14 || bar === 16 || bar === 18))
    ) {
      this.playCrash(time, isHalfTimeBreakdown ? 0.3 : 0.24);
    }

    let kick = false;
    if (isApocStop) {
      kick = beatStep === 0 || beatStep === 4 || beatStep === 8;
    } else if (isHalfTimeBreakdown) {
      // Crushing syncopated breakdown kicks matching guitar slams!
      kick = ABY_GUITAR_BREAKDOWN[beatStep] > 0;
    } else if (isBlastFinale) {
      // Full 16th-note double-kick blast-beat assault!
      kick = beatStep % 2 === 0 || beatStep === 1 || beatStep === 9;
    } else if (isChorus) {
      // Relentless double-bass thrash gallop!
      kick = (!wasAnticipatedOnDownbeat && beatStep === 0) || beatStep === 2 || beatStep === 3 || beatStep === 6 || beatStep === 8 || beatStep === 10 || beatStep === 11 || isAnticipateHit;
    } else {
      kick = beatStep === 0 || beatStep === 2 || beatStep === 6 || beatStep === 8 || beatStep === 10 || beatStep === 14;
    }
    if (kick && !(isBreakBar && beatStep >= 12)) {
      this.playKick(time, beatStep === 0 || beatStep === 8 || isHalfTimeBreakdown ? 0.76 : 0.56);
    }

    // Snare: half-time doom slap on beat 3 (step 8) during breakdown, blast hits on finale, ferocious 2 & 4 elsewhere!
    if (isHalfTimeBreakdown) {
      if (beatStep === 8) this.playSnare(time, 0.5);
    } else if (isBlastFinale && bar === 22) {
      if (beatStep === 2 || beatStep === 4 || beatStep === 6 || beatStep === 10 || beatStep === 12 || beatStep === 14) {
        this.playSnare(time, beatStep === 4 || beatStep === 12 ? 0.46 : 0.34);
      }
    } else if (!isApocStop && (beatStep === 4 || (beatStep === 12 && !isBreakBar))) {
      this.playSnare(time, 0.45);
    }

    // Savage 16th-note machine-gun fills!
    if (bar === 3 && beatStep >= 12) {
      if (beatStep === 12 || beatStep === 13) this.playSnare(time, 0.42);
      if (beatStep === 14) this.playTom(time, 185);
      if (beatStep === 15) this.playSnare(time, 0.48);
    } else if (isApocStop && beatStep >= 12) {
      if (beatStep === 12) this.playSnare(time, 0.46);
      if (beatStep === 13) this.playTom(time, 220);
      if (beatStep === 14) this.playTom(time, 160);
      if (beatStep === 15) {
        this.playSnare(time, 0.5);
        this.playTom(time, 115);
      }
    } else if (bar === 23 && beatStep >= 12) {
      if (beatStep === 12) this.playTom(time, 235);
      if (beatStep === 13) this.playTom(time, 180);
      if (beatStep === 14) this.playTom(time, 125);
      if (beatStep === 15) this.playSnare(time, 0.52);
    }

    if (!isBreakBar || beatStep < 12) {
      if (!isApocStop && !isHalfTimeBreakdown && beatStep % 2 === 0) {
        const open = isChorus || isBlastFinale;
        this.playHat(time, open ? 0.13 : 0.09, open ? 0.095 : 0.032);
      }
    }
  }

  // =====================================================
  // Track 3 Scheduler: Nekketsu FC Mid-Boss Homage (24-Bar 2A03 Rock)
  // =====================================================
  scheduleNekketsuStep(step, time, stepSec) {
    const ctx = this.ctx;
    if (!ctx || !this.bgmMasterGain) return;

    const bar = Math.floor(step / 16);
    const beatStep = step % 16;
    const baseHarmony = NEK_HARMONY[bar];
    const nextHarmony = NEK_HARMONY[(bar + 1) % NEK_HARMONY.length];
    const prevHarmony = NEK_HARMONY[(bar - 1 + NEK_HARMONY.length) % NEK_HARMONY.length];

    const isAnticipateHit = Boolean(baseHarmony.anticipateNext) && beatStep === 14;
    const wasAnticipatedOnDownbeat = Boolean(prevHarmony.anticipateNext) && beatStep === 0;
    const harmony = isAnticipateHit
      ? nextHarmony
      : baseHarmony.split && beatStep >= 8
        ? baseHarmony.split
        : baseHarmony;

    const isIntroSparse = bar < 2;
    const isIntro = bar < 4;
    const isASection = bar >= 4 && bar < 12;
    const isBSection = bar >= 12 && bar < 20;
    const isSoloBridge = bar >= 20;
    const isBreakBar = bar === 3 || bar === 11 || bar === 23;

    // 1. NES Pulse 1 (25% Duty): Snarling, aggressive street-thug mid-boss lead!
    const ev = NEK_EVENT_MAP.get(step);
    if (ev) {
      this.playNesPulse(
        time,
        midiToFreq(ev.midi),
        stepSec * ev.dur * 0.86,
        '25',
        isBSection || isSoloBridge ? 0.26 : 0.24,
        Boolean(ev.vib)
      );
      // 2a. NES Pulse 2 (12.5% Thin Cutting Duty): Nasty power-5th & minor-3rd snarl harmony!
      if (ev.harm > 0) {
        this.playNesPulse(
          time,
          midiToFreq(ev.harm),
          stepSec * ev.dur * 0.82,
          '12',
          0.16,
          false
        );
      }
    }

    // 2b. NES Pulse 2 (12.5% Duty): Rapid thrash arpeggios in Bridge Solo (bars 20..22)
    //     or aggressive chugging off-beat stabs!
    if (isSoloBridge && bar < 23 && (!ev || ev.harm === 0)) {
      const arpNote = harmony.tones[CHIP_ARP_ORDER[beatStep]];
      this.playNesPulse(time, midiToFreq(arpNote), stepSec * 0.8, '12', 0.125, false);
    } else if (!isIntroSparse && (!ev || ev.harm === 0) && !(isBreakBar && beatStep >= 12)) {
      if (isAnticipateHit || (!wasAnticipatedOnDownbeat && (beatStep === 2 || beatStep === 6 || beatStep === 10 || beatStep === 14))) {
        const stabMidi = harmony.tones[beatStep % 4 === 2 ? 0 : 2];
        this.playNesPulse(time, midiToFreq(stabMidi), stepSec * 0.6, '12', 0.095, false);
      }
    }

    // 3. NES Triangle Channel: Menacing chromatic-tritone punk-metal bassline!
    if (bar === 11) {
      // Brutal 3-hit boss KI-ME stop (steps 0, 4, 8)!
      if (beatStep === 0 || beatStep === 4 || beatStep === 8) {
        this.playNesTriangle(time, midiToFreq(harmony.root + 12), stepSec * 2.2, 0.38);
      }
    } else if (isAnticipateHit) {
      this.playNesTriangle(time, midiToFreq(harmony.root + 12), stepSec * 3.1, 0.37);
    } else if (!wasAnticipatedOnDownbeat && beatStep % 2 === 0 && !(isBreakBar && beatStep >= 12)) {
      let bMidi = harmony.root + 12;
      if (beatStep === 2 || beatStep === 10) {
        bMidi = harmony.root + 24; // Aggressive octave slam!
      } else if (beatStep === 6) {
        bMidi = (isASection && bar % 2 === 0 ? harmony.tritone : harmony.fifth) + 12; // Evil tritone bass bite!
      } else if (beatStep === 12) {
        bMidi = harmony.b7 + 12;
      } else if (beatStep === 14) {
        bMidi = harmony.fifth + 12;
      }
      const durMult = beatStep % 4 === 2 ? 1.4 : 1.72;
      this.playNesTriangle(time, midiToFreq(bMidi), stepSec * durMult, 0.36);
    }

    // 4. Aggressive 172 BPM Famicom Thrash-Punk Percussion!
    if (
      (beatStep === 0 && (bar === 2 || bar === 4 || bar === 8 || bar === 12 || bar === 16 || bar === 20)) ||
      (bar === 11 && (beatStep === 0 || beatStep === 4 || beatStep === 8)) ||
      (isAnticipateHit && (bar === 12 || bar === 14 || bar === 16 || bar === 18))
    ) {
      this.playNesHat(time, 0.18, 0.15);
    }

    let kick = false;
    if (bar === 11) {
      kick = beatStep === 0 || beatStep === 4 || beatStep === 8;
    } else if (isIntroSparse) {
      kick = beatStep === 0 || beatStep === 2 || beatStep === 8 || beatStep === 10;
    } else if (isASection) {
      // Relentless street-punk 2-beat assault!
      kick = beatStep === 0 || beatStep === 2 || beatStep === 6 || beatStep === 10;
    } else {
      kick =
        (!wasAnticipatedOnDownbeat && beatStep === 0) ||
        beatStep === 2 ||
        beatStep === 8 ||
        beatStep === 10 ||
        isAnticipateHit;
    }
    if (kick && !(isBreakBar && beatStep >= 12)) {
      this.playNesKick(time, beatStep === 0 || beatStep === 8 || isAnticipateHit ? 0.6 : 0.48);
    }

    if (bar !== 11 && (beatStep === 4 || (beatStep === 12 && !isBreakBar))) {
      this.playNesSnare(time, isIntroSparse ? 0.3 : 0.4);
    }

    // Savage 16th-note Famicom machine-gun fills!
    if (bar === 3 && beatStep >= 12) {
      if (beatStep === 12 || beatStep === 13) this.playNesSnare(time, 0.38);
      if (beatStep === 14) this.playNesTom(time, 230);
      if (beatStep === 15) this.playNesSnare(time, 0.46);
    } else if (bar === 11 && beatStep >= 12) {
      if (beatStep === 12) this.playNesSnare(time, 0.42);
      if (beatStep === 13) this.playNesTom(time, 300);
      if (beatStep === 14) this.playNesTom(time, 210);
      if (beatStep === 15) this.playNesSnare(time, 0.46);
    } else if (bar === 23 && beatStep >= 12) {
      if (beatStep === 12) this.playNesTom(time, 320);
      if (beatStep === 13) this.playNesTom(time, 240);
      if (beatStep === 14) this.playNesTom(time, 165);
      if (beatStep === 15) this.playNesSnare(time, 0.48);
    }

    if (!isBreakBar || beatStep < 12) {
      if (beatStep % 2 === 0 && bar !== 11) {
        const open = (isBSection || isSoloBridge) && (beatStep === 2 || beatStep === 6 || beatStep === 10 || beatStep === 14);
        this.playNesHat(time, open ? 0.12 : 0.085, open ? 0.068 : 0.025);
      }
    }
  }

  // =====================================================
  // Track 4 Scheduler: Overdrive Chip (24-Bar Cyber-Villain 8-Bit Thrash)
  // =====================================================
  scheduleCyberChipStep(step, time, stepSec) {
    const ctx = this.ctx;
    if (!ctx || !this.bgmMasterGain) return;

    const bar = Math.floor(step / 16);
    const beatStep = step % 16;
    const baseHarmony = CYB_HARMONY[bar];
    const nextHarmony = CYB_HARMONY[(bar + 1) % CYB_HARMONY.length];
    const prevHarmony = CYB_HARMONY[(bar - 1 + CYB_HARMONY.length) % CYB_HARMONY.length];

    const isAnticipateHit = Boolean(baseHarmony.anticipateNext) && beatStep === 14;
    const wasAnticipatedOnDownbeat = Boolean(prevHarmony.anticipateNext) && beatStep === 0;
    const harmony = isAnticipateHit
      ? nextHarmony
      : baseHarmony.split && beatStep >= 8
        ? baseHarmony.split
        : baseHarmony;

    const isIntroSparse = bar < 2;
    const isASection = bar >= 4 && bar < 12;
    const isChorus = bar >= 12 && bar < 20;
    const isBreakdown = bar >= 20;
    const isBreakBar = bar === 3 || bar === 11 || bar === 23;

    // 1. 25% Pulse Piercing Cyber-Villain Lead + 12.5% Power-5th Snarl Harmony
    const lead = CYB_LEAD_MAP.get(step);
    if (lead) {
      this.playNesPulse(
        time,
        midiToFreq(lead.midi),
        stepSec * lead.dur * 0.87,
        '25',
        isChorus || isBreakdown ? 0.26 : 0.24,
        Boolean(lead.vib)
      );
      if (lead.harm > 0) {
        this.playNesPulse(
          time,
          midiToFreq(lead.harm),
          stepSec * lead.dur * 0.82,
          '12',
          0.155,
          false
        );
      }
    }

    // 2. 12.5% Pulse Rapid 16th-Note Dark Cyber Arpeggio Engine
    if (bar !== 11 && !(isBreakBar && beatStep >= 12) && (!lead || lead.harm === 0)) {
      const arpMidi = harmony.tones[CHIP_ARP_ORDER[beatStep]] + (isChorus || isBreakdown ? 12 : 0);
      this.playNesPulse(time, midiToFreq(arpMidi), stepSec * 0.76, '12', isChorus ? 0.115 : 0.09, false);
    }

    // 3. Aggressive Octave + Tritone Triangle Bass
    if (bar === 11) {
      if (beatStep === 0 || beatStep === 4 || beatStep === 8) {
        this.playNesTriangle(time, midiToFreq(harmony.root + 12), stepSec * 2.2, 0.38);
      }
    } else if (isAnticipateHit) {
      this.playNesTriangle(time, midiToFreq(harmony.root + 12), stepSec * 3.1, 0.37);
    } else if (!wasAnticipatedOnDownbeat && beatStep % 2 === 0 && !(isBreakBar && beatStep >= 12)) {
      let bMidi = harmony.root + 12;
      if (beatStep === 2 || beatStep === 10) bMidi = harmony.root + 24;
      else if (beatStep === 6) bMidi = (isASection && bar % 2 === 0 ? harmony.tritone : harmony.fifth) + 12;
      else if (beatStep === 12) bMidi = harmony.b7 + 12;
      else if (beatStep === 14) bMidi = harmony.fifth + 12;
      this.playNesTriangle(time, midiToFreq(bMidi), stepSec * 1.65, 0.36);
    }

    // 4. Relentless 166 BPM Thrash-Arcade Drums
    if (
      (beatStep === 0 && (bar === 2 || bar === 4 || bar === 8 || bar === 12 || bar === 16 || bar === 20)) ||
      (bar === 11 && (beatStep === 0 || beatStep === 4 || beatStep === 8)) ||
      (isAnticipateHit && (bar === 12 || bar === 14 || bar === 16 || bar === 18))
    ) {
      this.playNesHat(time, 0.18, 0.15);
    }
    let kick = false;
    if (bar === 11) {
      kick = beatStep === 0 || beatStep === 4 || beatStep === 8;
    } else if (isIntroSparse) {
      kick = beatStep === 0 || beatStep === 2 || beatStep === 8 || beatStep === 10;
    } else if (isASection) {
      kick = beatStep === 0 || beatStep === 2 || beatStep === 6 || beatStep === 10;
    } else {
      kick =
        (!wasAnticipatedOnDownbeat && beatStep === 0) ||
        beatStep === 2 ||
        beatStep === 8 ||
        beatStep === 10 ||
        isAnticipateHit;
    }
    if (kick && !(isBreakBar && beatStep >= 12)) {
      this.playNesKick(time, beatStep === 0 || beatStep === 8 || isAnticipateHit ? 0.6 : 0.48);
    }
    if (bar !== 11 && (beatStep === 4 || (beatStep === 12 && !isBreakBar))) {
      this.playNesSnare(time, isIntroSparse ? 0.3 : 0.4);
    }
    if (bar === 3 && beatStep >= 12) {
      if (beatStep === 12 || beatStep === 13) this.playNesSnare(time, 0.38);
      if (beatStep === 14) this.playNesTom(time, 235);
      if (beatStep === 15) this.playNesSnare(time, 0.46);
    } else if (bar === 11 && beatStep >= 12) {
      if (beatStep === 12) this.playNesSnare(time, 0.42);
      if (beatStep === 13) this.playNesTom(time, 300);
      if (beatStep === 14) this.playNesTom(time, 210);
      if (beatStep === 15) this.playNesSnare(time, 0.46);
    } else if (bar === 23 && beatStep >= 12) {
      if (beatStep === 12) this.playNesTom(time, 320);
      if (beatStep === 13) this.playNesTom(time, 240);
      if (beatStep === 14) this.playNesTom(time, 165);
      if (beatStep === 15) this.playNesSnare(time, 0.48);
    }
    if (!isBreakBar || beatStep < 12) {
      if (beatStep % 2 === 0 && bar !== 11) {
        const open = (isChorus || isBreakdown) && (beatStep === 2 || beatStep === 6 || beatStep === 10 || beatStep === 14);
        this.playNesHat(time, open ? 0.115 : 0.085, open ? 0.065 : 0.025);
      }
    }
  }

  // =====================================================
  // Track 1 Scheduler: Crimson Velocity (24-Bar Dark 90s Hard Rock)
  // =====================================================
  scheduleBlueBulletStep(step, time, stepSec) {
    const ctx = this.ctx;
    if (!ctx || !this.bgmMasterGain) return;

    const bar = Math.floor(step / 16);
    const beatStep = step % 16;
    const baseHarmony = BB_HARMONY[bar];
    const nextHarmony = BB_HARMONY[(bar + 1) % BB_HARMONY.length];
    const prevHarmony = BB_HARMONY[(bar - 1 + BB_HARMONY.length) % BB_HARMONY.length];

    const isAnticipateHit = Boolean(baseHarmony.anticipateNext) && beatStep === 14;
    const wasAnticipatedOnDownbeat = Boolean(prevHarmony.anticipateNext) && beatStep === 0;
    const harmony = isAnticipateHit
      ? nextHarmony
      : baseHarmony.split && beatStep >= 8
        ? baseHarmony.split
        : baseHarmony;

    const isIntroSparse = bar < 2;
    const isVerse = bar >= 4 && bar < 8;
    const isPreChorus = bar >= 8 && bar < 12;
    const isChorus = bar >= 12 && bar < 20;
    const isSolo = bar >= 20;
    const isPreChorusLaunch = bar === 11;
    const isBreakBar = bar === 3 || bar === 11 || bar === 23;

    // 1. Razor-Sharp Exotic Phrygian-Tritone Intro Riff
    const sitar = BB_SITAR_MAP.get(step);
    if (sitar) {
      this.playSitarPluck(time, midiToFreq(sitar.midi), stepSec * sitar.dur * 1.05, sitar.slide);
    }

    // 2. Crunchy Half-Step-Down Heavy Rhythm Guitar
    if (isPreChorusLaunch) {
      if (beatStep === 0 || beatStep === 4 || beatStep === 8) {
        this.playPowerGuitar(time, harmony.root + 12, harmony.fifth + 12, stepSec * 2.4, true);
      }
    } else if (isAnticipateHit) {
      this.playPowerGuitar(time, harmony.root + 12, harmony.fifth + 12, stepSec * 3.5, true);
    } else if (!wasAnticipatedOnDownbeat) {
      const gPattern = isIntroSparse
        ? BB_GUITAR_INTRO_SPARSE
        : isVerse
          ? BB_GUITAR_VERSE
          : isPreChorus
            ? BB_GUITAR_PRECHORUS
            : BB_GUITAR_CHORUS;
      const gHit = gPattern[beatStep];
      if (gHit > 0 && !(isBreakBar && beatStep >= 12)) {
        const open = gHit === 2;
        const dur = open ? stepSec * 1.8 : stepSec * 0.58;
        this.playPowerGuitar(time, harmony.root + 12, harmony.fifth + 12, dur, open);
      }
    }

    // 3. Mean Picked Rock Bass with Tritone & Octave Bite!
    if (isPreChorusLaunch) {
      if (beatStep === 0 || beatStep === 4 || beatStep === 8) {
        this.playBass(time, midiToFreq(harmony.root), stepSec * 2.4, true);
      }
    } else if (isAnticipateHit) {
      this.playBass(time, midiToFreq(harmony.root), stepSec * 3.3, true);
    } else if (!wasAnticipatedOnDownbeat && beatStep % 2 === 0 && !(isBreakBar && beatStep >= 12)) {
      let bassMidi = harmony.root;
      if (beatStep === 2 || beatStep === 10) bassMidi = harmony.root + 12;
      else if (beatStep === 6) bassMidi = isVerse && bar % 2 === 0 ? harmony.tritone : harmony.fifth;
      else if (beatStep === 12) bassMidi = harmony.b7;
      else if (beatStep === 14) bassMidi = harmony.fifth;
      const accent = beatStep === 0 || beatStep === 8 || beatStep === 14;
      this.playBass(time, midiToFreq(bassMidi), stepSec * 1.7, accent);
    }

    // 4. Aggressive Overdriven Hard-Rock Lead Guitar + Cutting 12.5% Snarl Harmony!
    const lead = BB_LEAD_MAP.get(step);
    if (lead) {
      this.playRockLeadGuitar(
        time,
        midiToFreq(lead.midi),
        stepSec * lead.dur * 0.9,
        lead.bend,
        Boolean(lead.vib),
        isChorus || isSolo
      );
      if (lead.harm > 0) {
        this.playNesPulse(time, midiToFreq(lead.harm), stepSec * lead.dur * 0.84, '12', 0.11, false);
      }
    }

    // 5. Aggressive 144 BPM Hard-Rock Thrash Drums
    if (
      (beatStep === 0 && (bar === 2 || bar === 4 || bar === 8 || bar === 12 || bar === 16 || bar === 20)) ||
      (isPreChorusLaunch && (beatStep === 0 || beatStep === 4 || beatStep === 8)) ||
      (isAnticipateHit && (bar === 12 || bar === 14 || bar === 16 || bar === 18))
    ) {
      this.playCrash(time, bar === 12 || bar === 16 ? 0.3 : 0.22);
    }

    let kick = false;
    if (isPreChorusLaunch) {
      kick = beatStep === 0 || beatStep === 4 || beatStep === 8;
    } else if (isIntroSparse) {
      kick = beatStep === 0 || beatStep === 2 || beatStep === 8 || beatStep === 10;
    } else if (isVerse) {
      kick = beatStep === 0 || beatStep === 2 || beatStep === 6 || beatStep === 10;
    } else {
      kick =
        (!wasAnticipatedOnDownbeat && beatStep === 0) ||
        beatStep === 2 ||
        beatStep === 8 ||
        beatStep === 10 ||
        isAnticipateHit;
    }
    if (kick && !(isBreakBar && beatStep >= 12)) {
      this.playKick(time, beatStep === 0 || beatStep === 8 || isAnticipateHit ? 0.74 : 0.58);
    }

    if (!isPreChorusLaunch) {
      if (beatStep === 4 || (beatStep === 12 && !isBreakBar)) {
        this.playSnare(time, isIntroSparse ? 0.32 : 0.44);
      }
    }

    // Savage 16th-Note Rock Machine-Gun Fills
    if (bar === 3 && beatStep >= 12) {
      if (beatStep === 12 || beatStep === 13) this.playSnare(time, 0.4);
      if (beatStep === 14) this.playTom(time, 185);
      if (beatStep === 15) this.playSnare(time, 0.46);
    } else if (isPreChorusLaunch && beatStep >= 12) {
      if (beatStep === 12) this.playSnare(time, 0.44);
      if (beatStep === 13) this.playTom(time, 210);
      if (beatStep === 14) this.playTom(time, 155);
      if (beatStep === 15) {
        this.playSnare(time, 0.48);
        this.playTom(time, 118);
      }
    } else if (bar === 15 && (beatStep === 14 || beatStep === 15)) {
      this.playSnare(time, beatStep === 15 ? 0.46 : 0.36);
    } else if (bar === 23 && beatStep >= 12) {
      if (beatStep === 12) this.playTom(time, 220);
      if (beatStep === 13) this.playTom(time, 170);
      if (beatStep === 14) this.playTom(time, 125);
      if (beatStep === 15) this.playSnare(time, 0.48);
    }

    if (!isBreakBar || beatStep < 12) {
      if (beatStep % 2 === 0 && !isPreChorusLaunch) {
        const openHat = isChorus || isSolo || (isPreChorus && (beatStep === 6 || beatStep === 14));
        this.playHat(time, openHat ? 0.13 : 0.09, openHat ? 0.11 : 0.036);
      }
    }
  }

  // =====================================================
  // Track 2 Scheduler: Colosseum Anthem (24-Bar Dark Neoclassical Boss Rock)
  // =====================================================
  scheduleSymphonicStep(step, time, stepSec) {
    const ctx = this.ctx;
    if (!ctx || !this.bgmMasterGain) return;

    const bar = Math.floor(step / 16);
    const beatStep = step % 16;
    const baseHarmony = SYM_HARMONY[bar];
    const nextHarmony = SYM_HARMONY[(bar + 1) % SYM_HARMONY.length];
    const prevHarmony = SYM_HARMONY[(bar - 1 + SYM_HARMONY.length) % SYM_HARMONY.length];

    const isAnticipateHit = Boolean(baseHarmony.anticipateNext) && beatStep === 14;
    const wasAnticipatedOnDownbeat = Boolean(prevHarmony.anticipateNext) && beatStep === 0;
    const harmony = isAnticipateHit
      ? nextHarmony
      : baseHarmony.split && beatStep >= 8
        ? baseHarmony.split
        : baseHarmony;

    const isIntroSparse = bar < 2;
    const isASection = bar >= 4 && bar < 12;
    const isChorus = bar >= 12 && bar < 20;
    const isBreakdown = bar >= 20;
    const isGothicStop = bar === 11;
    const isBreakBar = bar === 3 || bar === 11 || bar === 23;

    // 1. Heavy Gothic Power Guitar
    if (isGothicStop) {
      if (beatStep === 0 || beatStep === 4 || beatStep === 8) {
        this.playPowerGuitar(time, harmony.root + 12, harmony.fifth + 12, stepSec * 2.3, true);
      }
    } else if (isAnticipateHit) {
      this.playPowerGuitar(time, harmony.root + 12, harmony.fifth + 12, stepSec * 3.4, true);
    } else if (!wasAnticipatedOnDownbeat) {
      const gPat = isIntroSparse ? BB_GUITAR_INTRO_SPARSE : isChorus || isBreakdown ? BB_GUITAR_CHORUS : BB_GUITAR_VERSE;
      if (gPat[beatStep] > 0 && !(isBreakBar && beatStep >= 12)) {
        const dur = gPat[beatStep] === 2 ? stepSec * 1.8 : stepSec * 0.6;
        this.playPowerGuitar(time, harmony.root + 12, harmony.fifth + 12, dur, gPat[beatStep] === 2);
      }
    }

    // 2. Relentless Driving Bass with Tritone Bite
    if (isGothicStop) {
      if (beatStep === 0 || beatStep === 4 || beatStep === 8) {
        this.playBass(time, midiToFreq(harmony.root), stepSec * 2.3, true);
      }
    } else if (isAnticipateHit) {
      this.playBass(time, midiToFreq(harmony.root), stepSec * 3.2, true);
    } else if (!wasAnticipatedOnDownbeat && beatStep % 2 === 0 && !(isBreakBar && beatStep >= 12)) {
      let bMidi = harmony.root;
      if (beatStep === 2 || beatStep === 10) bMidi = harmony.root + 12;
      else if (beatStep === 6) bMidi = isASection && bar % 2 === 0 ? harmony.tritone : harmony.fifth;
      else if (beatStep === 14) bMidi = harmony.fifth;
      this.playBass(time, midiToFreq(bMidi), stepSec * 1.7, beatStep === 0 || beatStep === 8);
    }

    // 3. Sharp 16th-Note Gothic Harpsichord / Staccato Strings Ostinato
    if (!isGothicStop && !(isBreakBar && beatStep >= 12)) {
      const sTone = harmony.tones[STRING_OSTINATO[beatStep]];
      if (beatStep % 2 === 0 || isChorus || isBreakdown) {
        this.playStaccatoString(time, midiToFreq(sTone + (isChorus || isBreakdown ? 12 : 0)), stepSec * 0.95, isChorus ? 0.13 : 0.1);
      }
    }

    // 4. Piercing Neoclassical Boss Lead + Cutting 12.5% Gothic Harmony!
    const lead = SYM_LEAD_MAP.get(step);
    if (lead) {
      this.playHeroicLead(
        time,
        midiToFreq(lead.midi),
        stepSec * lead.dur * 0.9,
        isChorus || isBreakdown,
        Boolean(lead.accent)
      );
      if (lead.harm > 0) {
        this.playNesPulse(time, midiToFreq(lead.harm), stepSec * lead.dur * 0.84, '12', 0.125, false);
      }
    }

    // 5. Furious 156 BPM Power-Metal Drums!
    if (
      (beatStep === 0 && (bar === 2 || bar === 4 || bar === 8 || bar === 12 || bar === 16 || bar === 20)) ||
      (isGothicStop && (beatStep === 0 || beatStep === 4 || beatStep === 8)) ||
      (isAnticipateHit && (bar === 12 || bar === 14 || bar === 16 || bar === 18))
    ) {
      this.playCrash(time, bar === 12 || bar === 16 ? 0.29 : 0.21);
    }
    let kickHit = false;
    if (isGothicStop) {
      kickHit = beatStep === 0 || beatStep === 4 || beatStep === 8;
    } else if (isIntroSparse) {
      kickHit = beatStep === 0 || beatStep === 2 || beatStep === 8 || beatStep === 10;
    } else if (isASection) {
      kickHit = beatStep === 0 || beatStep === 2 || beatStep === 6 || beatStep === 10;
    } else {
      kickHit =
        (!wasAnticipatedOnDownbeat && beatStep === 0) ||
        beatStep === 2 ||
        beatStep === 8 ||
        beatStep === 10 ||
        isAnticipateHit;
    }
    if (kickHit && !(isBreakBar && beatStep >= 12)) {
      this.playKick(time, beatStep === 0 || beatStep === 8 || isAnticipateHit ? 0.72 : 0.56);
    }
    if (!isGothicStop && (beatStep === 4 || (beatStep === 12 && !isBreakBar))) {
      this.playSnare(time, isIntroSparse ? 0.32 : 0.42);
    }
    if (bar === 3 && beatStep >= 12) {
      if (beatStep === 12 || beatStep === 13) this.playSnare(time, 0.38);
      if (beatStep === 14) this.playTom(time, 195);
      if (beatStep === 15) this.playSnare(time, 0.45);
    } else if (isGothicStop && beatStep >= 12) {
      if (beatStep === 12) this.playSnare(time, 0.44);
      if (beatStep === 13) this.playTom(time, 215);
      if (beatStep === 14) this.playTom(time, 160);
      if (beatStep === 15) this.playSnare(time, 0.48);
    } else if (bar === 23 && beatStep >= 12) {
      if (beatStep === 12) this.playTom(time, 225);
      if (beatStep === 13) this.playTom(time, 175);
      if (beatStep === 14) this.playTom(time, 130);
      if (beatStep === 15) this.playSnare(time, 0.48);
    }
    if (!isBreakBar || beatStep < 12) {
      if (beatStep % 2 === 0 && !isGothicStop) {
        this.playHat(time, isChorus || isBreakdown ? 0.12 : 0.088, isChorus || isBreakdown ? 0.095 : 0.036);
      }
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
    const punch = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    // Picked rock bass: fundamental sawtooth + tight upper-harmonic triangle so it cuts through phone speakers
    osc.type = 'sawtooth';
    punch.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    punch.frequency.setValueAtTime(freq * 2.0, time);

    filter.type = 'lowpass';
    filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(accent ? 1280 : 820, time);
    filter.frequency.exponentialRampToValueAtTime(240, time + duration);

    const peak = accent ? 0.42 : 0.29;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    punch.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmMasterGain);

    osc.start(time);
    punch.start(time);
    osc.stop(time + duration + 0.02);
    punch.stop(time + duration + 0.02);
  }

  playKick(time, peak = 0.68) {
    const ctx = this.ctx;
    // Deep punchy chest body
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(175, time);
    osc.frequency.exponentialRampToValueAtTime(46, time + 0.085);

    gain.gain.setValueAtTime(peak, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.125);

    osc.connect(gain);
    gain.connect(this.bgmMasterGain);
    osc.start(time);
    osc.stop(time + 0.135);

    // Crisp rock beater click transient (makes the kick clearly audible on iPhone/smartphone speakers!)
    const click = ctx.createOscillator();
    const clickGain = ctx.createGain();
    click.type = 'triangle';
    click.frequency.setValueAtTime(1250, time);
    click.frequency.exponentialRampToValueAtTime(140, time + 0.022);
    clickGain.gain.setValueAtTime(peak * 0.46, time);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.026);
    click.connect(clickGain);
    clickGain.connect(this.bgmMasterGain);
    click.start(time);
    click.stop(time + 0.03);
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

  playSnare(time, peak = 0.38) {
    const ctx = this.ctx;
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(245, time);
    body.frequency.exponentialRampToValueAtTime(120, time + 0.055);
    bodyGain.gain.setValueAtTime(peak * 0.88, time);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.075);
    body.connect(bodyGain);
    bodyGain.connect(this.bgmMasterGain);
    body.start(time);
    body.stop(time + 0.085);

    if (!this.noiseBuffer) return;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1450, time);
    filter.Q.value = 0.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(peak * 0.95, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmMasterGain);
    if (this.bgmReverbSend) gain.connect(this.bgmReverbSend);
    noise.start(time);
    noise.stop(time + 0.13);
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
  // Authentic 1989 Famicom / NES 2A03 Chiptune Synths
  // =====================================================
  playNesPulse(time, freq, duration, duty = '25', peak = 0.22, vibrato = false) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    if (duty === '25' && this.pulse25Wave && typeof osc.setPeriodicWave === 'function') {
      osc.setPeriodicWave(this.pulse25Wave);
    } else if (duty === '12' && this.pulse12Wave && typeof osc.setPeriodicWave === 'function') {
      osc.setPeriodicWave(this.pulse12Wave);
    } else {
      osc.type = 'square';
    }

    osc.frequency.setValueAtTime(freq, time);

    if (vibrato && duration >= 0.16) {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(7.2, time);
      lfoGain.gain.setValueAtTime(0, time);
      lfoGain.gain.linearRampToValueAtTime(freq * 0.011, time + Math.min(0.09, duration * 0.4));
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start(time);
      lfo.stop(time + duration + 0.03);
    }

    // Gentle high roll-off like a real Famicom AV output (keeps 25% pulse punchy without harsh digital aliasing)
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(5800, time);

    // Classic crisp NES hardware envelope: instant attack -> slight punchy decay -> clean gate cut
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.003);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * 0.64), time + Math.min(0.09, duration));
    gain.gain.setValueAtTime(Math.max(0.0001, peak * 0.6), time + Math.max(0.01, duration - 0.012));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.014);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmMasterGain);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  playNesTriangle(time, freq, duration, peak = 0.34) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    // Real 2A03 Triangle channel: flat constant-level gate with crisp start/stop!
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.003);
    gain.gain.setValueAtTime(peak, time + Math.max(0.01, duration - 0.008));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.008);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmMasterGain);
    osc.start(time);
    osc.stop(time + duration + 0.015);
  }

  playNesKick(time, peak = 0.54) {
    const ctx = this.ctx;
    // Classic Kazuo Sawa Famicom triangle pitch-drop kick + short noise click!
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(235, time);
    osc.frequency.exponentialRampToValueAtTime(52, time + 0.055);
    gain.gain.setValueAtTime(peak, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.075);
    osc.connect(gain);
    gain.connect(this.bgmMasterGain);
    osc.start(time);
    osc.stop(time + 0.085);

    if (this.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1400, time);
      bp.Q.value = 1.2;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(peak * 0.28, time);
      ng.gain.exponentialRampToValueAtTime(0.0001, time + 0.018);
      n.connect(bp);
      bp.connect(ng);
      ng.connect(this.bgmMasterGain);
      n.start(time);
      n.stop(time + 0.022);
    }
  }

  playNesTom(time, startFreq = 260) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 0.42, time + 0.075);
    gain.gain.setValueAtTime(0.42, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);
    osc.connect(gain);
    gain.connect(this.bgmMasterGain);
    osc.start(time);
    osc.stop(time + 0.1);
  }

  playNesSnare(time, peak = 0.36) {
    const ctx = this.ctx;
    // Crisp 8-bit triangle pitch snap + crunchy mid-high noise!
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(310, time);
    osc.frequency.exponentialRampToValueAtTime(125, time + 0.042);
    og.gain.setValueAtTime(peak * 0.68, time);
    og.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);
    osc.connect(og);
    og.connect(this.bgmMasterGain);
    osc.start(time);
    osc.stop(time + 0.06);

    if (!this.noiseBuffer) return;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, time);
    filter.Q.value = 0.7;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(peak, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.088);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmMasterGain);
    noise.start(time);
    noise.stop(time + 0.095);
  }

  playNesHat(time, peak = 0.09, dur = 0.028) {
    const ctx = this.ctx;
    if (!this.noiseBuffer) return;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6400, time);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(peak, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmMasterGain);
    noise.start(time);
    noise.stop(time + dur + 0.01);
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
