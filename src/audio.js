function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Tiny valid 1-sample silent WAV data URI used to switch iOS Safari into active playback audio session
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

const BB_TOTAL_STEPS = 384; // 24 bars * 16th notes (Intro -> A -> B -> 8-bar Chorus -> Solo)
const SYM_TOTAL_STEPS = 256; // 16 bars * 16th notes
const NEK_TOTAL_STEPS = 384; // 24 bars * 16th notes (FC Nekketsu Mid-Boss Homage)
const CYB_TOTAL_STEPS = 256; // 16 bars * 16th notes (Cyber 8-bit Speed Battle)

// =====================================================
// Track 1: "Blue Bullet Homage" (90s Japanese Hard Rock)
// Key: Eb Minor (D#m - half-step down rock guitar tuning!) | Default BPM: 138
// 100% original composition with real J-Rock songwriting craft:
//   - Bars 0-3:   Syncopated exotic Phrygian intro riff -> full-band explosion + break
//   - Bars 4-7:   Tight palm-muted Verse (Aメロ) with clear rests & call-and-response
//   - Bars 8-11:  Rising staircase Pre-Chorus (Bメロ) -> 3-hit band KI-ME & drum launch!
//   - Bars 12-19: Soaring 8-bar Chorus (サビ) with "& of 4" upbeat chord anticipations ("食い")
//   - Bars 20-23: Blistering 16th-note pentatonic & harmonic-minor Guitar Solo -> loop!
// =====================================================
const BB_HARMONY = [
  // Bars 0..3: Intro
  { root: 39, fifth: 46, tones: [51, 54, 58, 63] }, // 0: Ebm
  { root: 39, fifth: 46, tones: [51, 54, 58, 63] }, // 1: Ebm
  { root: 39, fifth: 46, tones: [51, 54, 58, 63] }, // 2: Ebm (full band slam)
  { root: 35, fifth: 42, tones: [47, 51, 54, 59], split: { root: 37, fifth: 44, tones: [49, 53, 56, 61] } }, // 3: B -> Db

  // Bars 4..7: Verse (Aメロ: Ebm -> Db -> B -> Bb7)
  { root: 39, fifth: 46, tones: [51, 54, 58, 63] }, // 4: Ebm
  { root: 37, fifth: 44, tones: [49, 53, 56, 61] }, // 5: Db
  { root: 35, fifth: 42, tones: [47, 51, 54, 59] }, // 6: B
  { root: 34, fifth: 41, tones: [46, 50, 53, 56] }, // 7: Bb7

  // Bars 8..11: Pre-Chorus (Bメロ: B -> Db -> Ebm -> Bb7 launch!)
  { root: 35, fifth: 42, tones: [47, 51, 54, 59] }, // 8: B
  { root: 37, fifth: 44, tones: [49, 53, 56, 61] }, // 9: Db
  { root: 39, fifth: 46, tones: [51, 54, 58, 63] }, // 10: Ebm
  { root: 34, fifth: 41, tones: [46, 50, 53, 56] }, // 11: Bb7 (KI-ME + fill)

  // Bars 12..15: Chorus Part 1 (サビ前半: B -> Db -> Ebm -> Gb / Db/F)
  { root: 35, fifth: 42, tones: [47, 51, 54, 59], anticipateNext: true }, // 12: B
  { root: 37, fifth: 44, tones: [49, 53, 56, 61], anticipateNext: true }, // 13: Db
  { root: 39, fifth: 46, tones: [51, 54, 58, 63], anticipateNext: true }, // 14: Ebm
  { root: 42, fifth: 49, tones: [54, 58, 61, 66], split: { root: 41, fifth: 49, tones: [53, 56, 61, 65] } }, // 15: Gb -> Db/F

  // Bars 16..19: Chorus Part 2 (サビ後半: B -> Db -> Bb7 -> Ebm / Bb7)
  { root: 35, fifth: 42, tones: [47, 51, 54, 59], anticipateNext: true }, // 16: B
  { root: 37, fifth: 44, tones: [49, 53, 56, 61], anticipateNext: true }, // 17: Db
  { root: 34, fifth: 41, tones: [46, 50, 53, 56], anticipateNext: true }, // 18: Bb7
  { root: 39, fifth: 46, tones: [51, 54, 58, 63], split: { root: 34, fifth: 41, tones: [46, 50, 53, 58] } }, // 19: Ebm -> Bb7

  // Bars 20..23: Blazing Guitar Solo (G#m -> Ebm -> B/Db -> Bb7)
  { root: 44, fifth: 51, tones: [56, 59, 63, 68] }, // 20: G#m
  { root: 39, fifth: 46, tones: [51, 54, 58, 63] }, // 21: Ebm
  { root: 35, fifth: 42, tones: [47, 51, 54, 59], split: { root: 37, fifth: 44, tones: [49, 53, 56, 61] } }, // 22: B -> Db
  { root: 34, fifth: 41, tones: [46, 50, 53, 58] }, // 23: Bb7 turnaround
];

// Razor-sharp syncopated exotic Phrygian intro riff (bars 0..2 + bar 3 climax):
// [step, midiNote, durSteps, slideFromSemitones]
const BB_SITAR_EVENTS = [
  // Bar 0 (Motif A: punchy syncopated 16th bounce + Phrygian b2 E5 sting!)
  [0, 75, 2, 0], [3, 75, 1, 0], [4, 78, 2, -1], [6, 76, 2, 0],
  [8, 75, 2, 0], [10, 73, 2, 0], [12, 70, 2, 0], [14, 73, 2, 0],
  // Bar 1 (Motif A': climbs to high Bb5 peak & pulls back with exotic E5!)
  [16, 75, 2, 0], [19, 75, 1, 0], [20, 78, 2, -1], [22, 80, 2, 0],
  [24, 82, 3, -1], [27, 80, 1, 0], [28, 78, 2, 0], [30, 76, 2, 0],
  // Bar 2 (Full band slams in — doubles Motif A!)
  [32, 75, 2, 0], [35, 75, 1, 0], [36, 78, 2, -1], [38, 76, 2, 0],
  [40, 75, 2, 0], [42, 73, 2, 0], [44, 70, 2, 0], [46, 73, 2, 0],
  // Bar 3 (B -> Db soaring intro payoff before Verse!)
  [48, 83, 2, 0], [50, 82, 2, 0], [52, 78, 2, 0], [54, 83, 2, 0],
  [56, 85, 3, -1], [59, 82, 1, 0], [60, 80, 2, 0],
];

// Hard-rock lead melody (crisp phrasing, real rests, selective climax bends ONLY):
// [step, midiNote, durSteps, bendSemitones, vibrato(0/1)]
const BB_LEAD_EVENTS = [
  // Bar 2..3: Heavy octave guitar reinforces the intro slam
  [32, 63, 2, 0, 0], [35, 63, 1, 0, 0], [36, 66, 2, 0, 0], [38, 64, 2, 0, 0],
  [40, 63, 2, 0, 0], [42, 61, 2, 0, 0], [44, 58, 2, 0, 0], [46, 61, 2, 0, 0],
  [48, 71, 2, 0, 0], [50, 70, 2, 0, 0], [52, 66, 2, 0, 0], [54, 71, 2, 0, 0],
  [56, 73, 3, 0, 0], [59, 70, 1, 0, 0], [60, 68, 2, 0, 0],

  // Bars 4..7: Verse (Aメロ — cool, rhythmic, breathing rests!)
  // Bar 4 (Ebm)
  [64, 70, 2, 0, 0], [66, 70, 2, 0, 0], [68, 73, 2, 0, 0], [70, 75, 4, 0, 1],
  [76, 73, 2, 0, 0], [78, 70, 2, 0, 0],
  // Bar 5 (Db)
  [80, 68, 4, 0, 1], [84, 66, 2, 0, 0], [86, 65, 2, 0, 0], [88, 68, 4, 0, 1],
  [94, 70, 2, 0, 0],
  // Bar 6 (B — rhythmic echo a step higher!)
  [96, 71, 2, 0, 0], [98, 71, 2, 0, 0], [100, 73, 2, 0, 0], [102, 75, 4, 0, 1],
  [108, 78, 2, 0, 0], [110, 77, 2, 0, 0],
  // Bar 7 (Bb7 — dramatic harmonic-minor D5 tension!)
  [112, 77, 4, 0, 0], [116, 75, 2, 0, 0], [118, 74, 6, 0, 1],

  // Bars 8..11: Pre-Chorus (Bメロ — rising staircase into launch!)
  // Bar 8 (B)
  [128, 78, 2, 0, 0], [130, 78, 2, 0, 0], [132, 77, 2, 0, 0], [134, 75, 4, 0, 1],
  [140, 75, 2, 0, 0], [142, 77, 2, 0, 0],
  // Bar 9 (Db — sequential step-up!)
  [144, 80, 2, 0, 0], [146, 80, 2, 0, 0], [148, 78, 2, 0, 0], [150, 77, 4, 0, 1],
  [156, 77, 2, 0, 0], [158, 78, 2, 0, 0],
  // Bar 10 (Ebm — peaks on Bb5!)
  [160, 82, 4, 0, 1], [164, 80, 2, 0, 0], [166, 78, 2, 0, 0],
  [168, 80, 4, 0, 1], [172, 78, 2, 0, 0], [174, 77, 2, 0, 0],
  // Bar 11 (Bb7 — 3-hit band KI-ME launch + 16th pickup!)
  [176, 77, 2, 0, 0], [178, 78, 2, 0, 0], [180, 80, 4, 0, 1], [184, 82, 4, 1, 1],
  [190, 78, 1, 0, 0], [191, 80, 1, 0, 0],

  // Bars 12..19: EXPLOSIVE 8-BAR CHORUS (サビ — soaring hook + "& of 4" anticipations!)
  // Bar 12 (B -> anticipates Db at 206)
  [192, 82, 4, 0, 1], [196, 80, 2, 0, 0], [198, 78, 2, 0, 0],
  [200, 75, 2, 0, 0], [202, 78, 2, 0, 0], [204, 82, 2, 0, 0], [206, 80, 4, 0, 1],
  // Bar 13 (Db -> anticipates Ebm at 222)
  [210, 78, 2, 0, 0], [212, 77, 2, 0, 0], [214, 73, 2, 0, 0],
  [216, 77, 2, 0, 0], [218, 80, 2, 0, 0], [220, 82, 2, 0, 0], [222, 82, 4, 0, 1],
  // Bar 14 (Ebm — HIGH Eb6 CLIMAX -> anticipates Gb at 238)
  [226, 85, 2, 0, 0], [228, 87, 4, 1, 1],
  [232, 85, 2, 0, 0], [234, 82, 2, 0, 0], [236, 80, 2, 0, 0], [238, 82, 4, 0, 1],
  // Bar 15 (Gb -> Db/F smooth step-down turnaround)
  [242, 80, 2, 0, 0], [244, 78, 4, 0, 1], [248, 77, 4, 0, 1],
  [252, 75, 2, 0, 0], [254, 77, 2, 0, 0],

  // Bar 16 (B — Chorus Part 2 lifts higher -> anticipates Db at 270)
  [256, 78, 4, 0, 1], [260, 80, 2, 0, 0], [262, 82, 2, 0, 0],
  [264, 83, 4, 0, 1], [268, 82, 2, 0, 0], [270, 80, 4, 0, 1],
  // Bar 17 (Db -> anticipates Bb7 at 286)
  [274, 82, 2, 0, 0], [276, 85, 4, 0, 1],
  [280, 83, 2, 0, 0], [282, 82, 2, 0, 0], [284, 80, 2, 0, 0], [286, 82, 4, 0, 1],
  // Bar 18 (Bb7 — Harmonic Minor D6 -> Eb6 goosebumps peak!)
  [290, 80, 2, 0, 0], [292, 82, 2, 0, 0], [294, 86, 4, 1, 1],
  [298, 87, 2, 0, 0], [300, 86, 2, 0, 0], [302, 87, 6, 0, 1],
  // Bar 19 (Ebm -> Bb7 landing into Guitar Solo)
  [308, 85, 2, 0, 0], [310, 82, 2, 0, 0], [312, 80, 2, 0, 0], [314, 78, 2, 0, 0],
  [316, 77, 4, 0, 1],

  // Bars 20..23: BLAZING GUITAR SOLO (clean 16th-note runs + expressive climax bends!)
  // Bar 20 (G#m)
  [320, 87, 3, 2, 1], [323, 85, 1, 0, 0], [324, 83, 2, 0, 0], [326, 82, 2, 0, 0],
  [328, 80, 2, 0, 0], [330, 83, 2, 0, 0], [332, 87, 4, 0, 1],
  // Bar 21 (Ebm)
  [336, 90, 3, 2, 1], [339, 87, 1, 0, 0], [340, 85, 2, 0, 0], [342, 82, 2, 0, 0],
  [344, 87, 2, 0, 0], [346, 85, 1, 0, 0], [347, 82, 1, 0, 0], [348, 80, 2, 0, 0], [350, 78, 2, 0, 0],
  // Bar 22 (B -> Db fast heroic 16th ascent!)
  [352, 78, 1, 0, 0], [353, 80, 1, 0, 0], [354, 82, 1, 0, 0], [355, 83, 1, 0, 0],
  [356, 82, 2, 0, 0], [358, 78, 2, 0, 0],
  [360, 80, 1, 0, 0], [361, 82, 1, 0, 0], [362, 85, 1, 0, 0], [363, 87, 1, 0, 0],
  [364, 89, 4, 0, 1],
  // Bar 23 (Bb7 harmonic-minor shred turnaround back to Bar 0!)
  [368, 89, 2, 0, 0], [370, 87, 1, 0, 0], [371, 86, 1, 0, 0], [372, 82, 2, 0, 0], [374, 80, 2, 0, 0],
  [376, 77, 2, 0, 0], [378, 80, 1, 0, 0], [379, 82, 1, 0, 0], [380, 86, 4, 1, 1],
];

const BB_SITAR_MAP = new Map();
for (const [step, midi, dur, slide] of BB_SITAR_EVENTS) {
  BB_SITAR_MAP.set(step, { midi, dur, slide });
}
const BB_LEAD_MAP = new Map();
for (const [step, midi, dur, bend, vib] of BB_LEAD_EVENTS) {
  BB_LEAD_MAP.set(step, { midi, dur, bend, vib });
}

// Tight rock rhythm guitar patterns locked cleanly to 8-beat kick & snare (0=rest, 1=palm-mute, 2=open power chord)
const BB_GUITAR_INTRO_SPARSE = [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0];
const BB_GUITAR_VERSE = [2, 0, 1, 0, 1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 1, 0];
const BB_GUITAR_PRECHORUS = [2, 0, 1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 0, 2, 0];
const BB_GUITAR_CHORUS = [2, 0, 1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 0, 2, 0];

// =====================================================
// Track 2: "Symphonic Arena" (Heroic JRPG Boss-Battle Rock)
// Key: E Minor | Default BPM: 148 | 16 Bars
// =====================================================
const SYM_HARMONY = [
  // Bars 0..7: Driving Battle A-Section (Em -> C -> D -> Bm | Em -> C -> Am -> B7)
  { root: 40, fifth: 47, tones: [52, 55, 59, 64] }, // 0: Em
  { root: 36, fifth: 43, tones: [48, 52, 55, 60] }, // 1: C
  { root: 38, fifth: 45, tones: [50, 54, 57, 62] }, // 2: D
  { root: 35, fifth: 42, tones: [47, 50, 54, 59] }, // 3: Bm
  { root: 40, fifth: 47, tones: [52, 55, 59, 64] }, // 4: Em
  { root: 36, fifth: 43, tones: [48, 52, 55, 60] }, // 5: C
  { root: 33, fifth: 40, tones: [45, 48, 52, 57] }, // 6: Am
  { root: 35, fifth: 42, tones: [47, 51, 54, 57] }, // 7: B7

  // Bars 8..15: Soaring Arena Chorus (C -> D -> Em -> G | Am -> B7 -> Em -> B7)
  { root: 36, fifth: 43, tones: [48, 52, 55, 60], anticipateNext: true }, // 8: C
  { root: 38, fifth: 45, tones: [50, 54, 57, 62], anticipateNext: true }, // 9: D
  { root: 40, fifth: 47, tones: [52, 55, 59, 64], anticipateNext: true }, // 10: Em
  { root: 43, fifth: 50, tones: [55, 59, 62, 67] }, // 11: G
  { root: 33, fifth: 40, tones: [45, 48, 52, 57], anticipateNext: true }, // 12: Am
  { root: 35, fifth: 42, tones: [47, 51, 54, 57], anticipateNext: true }, // 13: B7
  { root: 40, fifth: 47, tones: [52, 55, 59, 64] }, // 14: Em
  { root: 35, fifth: 42, tones: [47, 51, 54, 59] }, // 15: B7 turnaround
];

// Crisp, heroic JRPG Arena Boss melody with clear motifs, rests, and dramatic leaps!
// [step, midiNote, durSteps, accent(0/1)]
const SYM_LEAD_PHRASES = [
  // Bars 0..3 (Motif A: punchy heroic leap E5 -> B5!)
  [0, 64, 2, 1], [2, 67, 2, 0], [4, 71, 4, 1], [8, 72, 2, 0], [10, 71, 2, 0], [12, 67, 2, 0], [14, 71, 2, 0],
  [16, 72, 4, 1], [20, 71, 2, 0], [22, 67, 2, 0], [24, 64, 4, 1], [30, 67, 2, 0],
  [32, 66, 2, 1], [34, 69, 2, 0], [36, 74, 4, 1], [40, 72, 2, 0], [42, 71, 2, 0], [44, 69, 4, 0],
  [48, 71, 6, 1], [54, 69, 2, 0], [56, 66, 4, 1], [60, 67, 2, 0], [62, 69, 2, 0],

  // Bars 4..7 (Motif A' lifts into B7 climax!)
  [64, 71, 2, 1], [66, 74, 2, 0], [68, 76, 4, 1], [72, 74, 2, 0], [74, 71, 2, 0], [76, 67, 2, 0], [78, 71, 2, 0],
  [80, 72, 4, 1], [84, 74, 2, 0], [86, 76, 2, 0], [88, 79, 4, 1], [94, 76, 2, 0],
  [96, 76, 2, 1], [98, 74, 2, 0], [100, 72, 2, 0], [102, 71, 2, 0], [104, 69, 4, 1], [108, 72, 2, 0], [110, 74, 2, 0],
  [112, 75, 4, 1], [116, 78, 4, 1], [120, 79, 2, 1], [122, 78, 2, 0], [124, 75, 4, 1],

  // Bars 8..11 (Chorus Part 1: soaring arena anthem with "& of 4" anticipations!)
  [128, 79, 4, 1], [132, 76, 2, 0], [134, 79, 2, 0], [136, 81, 2, 1], [138, 79, 2, 0], [140, 76, 2, 0], [142, 78, 4, 1],
  [146, 76, 2, 0], [148, 74, 4, 1], [152, 78, 2, 0], [154, 79, 2, 0], [156, 81, 2, 0], [158, 83, 4, 1],
  [162, 81, 2, 0], [164, 79, 4, 1], [168, 76, 2, 0], [170, 79, 2, 0], [172, 83, 2, 0], [174, 86, 4, 1],
  [178, 84, 2, 0], [180, 83, 4, 1], [184, 79, 4, 1], [188, 76, 2, 0], [190, 79, 2, 0],

  // Bars 12..15 (Chorus Part 2: E6 heroic peak + B7 turnaround!)
  [192, 81, 4, 1], [196, 83, 2, 0], [198, 84, 2, 1], [200, 83, 2, 0], [202, 81, 2, 0], [204, 79, 2, 0], [206, 78, 4, 1],
  [210, 75, 2, 0], [212, 78, 4, 1], [216, 81, 2, 0], [218, 83, 2, 0], [220, 87, 2, 1], [222, 88, 6, 1],
  [228, 86, 2, 0], [230, 83, 2, 0], [232, 79, 4, 1], [236, 76, 4, 0],
  [240, 78, 2, 1], [242, 81, 2, 0], [244, 83, 4, 1], [248, 81, 2, 0], [250, 78, 2, 0], [252, 75, 4, 1],
];

const SYM_LEAD_MAP = new Map();
for (const [step, midi, dur, accent] of SYM_LEAD_PHRASES) {
  SYM_LEAD_MAP.set(step, { midi, dur, accent });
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
// Track 4: "Cyber 8-bit Speed Battle" (Retro Arcade / Mega Man X Chiptune)
// Key: D Minor | Default BPM: 162 | 16 Bars
// =====================================================
const CYB_HARMONY = [
  // Bars 0..7: Relentless Cyber Boss A-Section (Dm | Bb | C | Am | Dm | Bb | Gm | A7)
  { root: 38, fifth: 45, tones: [50, 53, 57, 62] }, // 0: Dm
  { root: 34, fifth: 41, tones: [46, 50, 53, 58] }, // 1: Bb
  { root: 36, fifth: 43, tones: [48, 52, 55, 60] }, // 2: C
  { root: 33, fifth: 40, tones: [45, 48, 52, 57] }, // 3: Am
  { root: 38, fifth: 45, tones: [50, 53, 57, 62] }, // 4: Dm
  { root: 34, fifth: 41, tones: [46, 50, 53, 58] }, // 5: Bb
  { root: 43, fifth: 50, tones: [55, 58, 62, 67] }, // 6: Gm
  { root: 45, fifth: 52, tones: [57, 61, 64, 67] }, // 7: A7

  // Bars 8..15: Soaring Arcade Boss Chorus (Bb | C | Dm | F | Gm | A7 | Dm | A7)
  { root: 34, fifth: 41, tones: [46, 50, 53, 58], anticipateNext: true }, // 8: Bb
  { root: 36, fifth: 43, tones: [48, 52, 55, 60], anticipateNext: true }, // 9: C
  { root: 38, fifth: 45, tones: [50, 53, 57, 62], anticipateNext: true }, // 10: Dm
  { root: 41, fifth: 48, tones: [53, 57, 60, 65] }, // 11: F
  { root: 43, fifth: 50, tones: [55, 58, 62, 67], anticipateNext: true }, // 12: Gm
  { root: 45, fifth: 52, tones: [57, 61, 64, 67], anticipateNext: true }, // 13: A7
  { root: 38, fifth: 45, tones: [50, 53, 57, 62] }, // 14: Dm
  { root: 45, fifth: 52, tones: [57, 61, 64, 69] }, // 15: A7 turnaround
];

// [step, midi, dur, vib]
const CYB_LEAD_EVENTS = [
  // Bars 0..3: Razor-sharp chiptune laser lead!
  [0, 74, 2, 0], [2, 77, 2, 0], [4, 81, 4, 1], [8, 79, 2, 0], [10, 77, 2, 0], [12, 76, 2, 0], [14, 74, 2, 0],
  [16, 77, 4, 1], [20, 74, 2, 0], [22, 70, 2, 0], [24, 74, 4, 1], [30, 76, 2, 0],
  [32, 79, 2, 0], [34, 77, 2, 0], [36, 76, 4, 1], [40, 72, 2, 0], [42, 76, 2, 0], [44, 79, 4, 0],
  [48, 81, 4, 1], [52, 79, 2, 0], [54, 76, 2, 0], [56, 72, 4, 1], [62, 74, 2, 0],

  // Bars 4..7: Climbs into A7 harmonic-minor launch!
  [64, 74, 2, 0], [66, 77, 2, 0], [68, 81, 2, 0], [70, 86, 4, 1], [74, 84, 2, 0], [76, 81, 2, 0], [78, 79, 2, 0],
  [80, 77, 4, 1], [84, 79, 2, 0], [86, 81, 2, 0], [88, 82, 4, 1], [94, 81, 2, 0],
  [96, 79, 2, 0], [98, 82, 2, 0], [100, 86, 4, 1], [104, 84, 2, 0], [106, 82, 2, 0], [108, 81, 2, 0], [110, 79, 2, 0],
  [112, 81, 4, 1], [116, 85, 4, 1], [120, 88, 4, 1],

  // Bars 8..11: High-voltage Arcade Chorus!
  [128, 86, 4, 1], [132, 84, 2, 0], [134, 82, 2, 0], [136, 81, 2, 0], [138, 82, 2, 0], [140, 86, 2, 0], [142, 84, 4, 1],
  [146, 82, 2, 0], [148, 81, 4, 1], [152, 79, 2, 0], [154, 81, 2, 0], [156, 84, 2, 0], [158, 86, 4, 1],
  [162, 84, 2, 0], [164, 81, 4, 1], [168, 86, 2, 0], [170, 88, 2, 0], [172, 89, 2, 0], [174, 88, 4, 1],
  [178, 86, 2, 0], [180, 84, 4, 1], [184, 81, 4, 1], [188, 79, 2, 0], [190, 81, 2, 0],

  // Bars 12..15: Final-Boss Peak & Shred Loop!
  [192, 82, 4, 1], [196, 84, 2, 0], [198, 86, 2, 0], [200, 89, 4, 1], [204, 88, 2, 0], [206, 85, 4, 1],
  [210, 81, 2, 0], [212, 85, 4, 1], [216, 88, 2, 0], [218, 89, 2, 0], [220, 91, 2, 0], [222, 93, 6, 1],
  [228, 89, 2, 0], [230, 86, 2, 0], [232, 81, 4, 1], [236, 77, 4, 0],
  [240, 81, 2, 0], [242, 85, 2, 0], [244, 88, 4, 1], [248, 85, 2, 0], [250, 81, 2, 0], [252, 79, 2, 0], [254, 76, 2, 0],
];

const CYB_LEAD_MAP = new Map();
for (const [step, midi, dur, vib] of CYB_LEAD_EVENTS) {
  CYB_LEAD_MAP.set(step, { midi, dur, vib });
}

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
    if (this.bgmTrack === 'nekketsuBoss') {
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
  // Track 4 Scheduler: Cyber 8-bit Speed Battle (16-Bar Chiptune)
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
    const harmony = isAnticipateHit ? nextHarmony : baseHarmony;

    const isChorus = bar >= 8;
    const isBreakBar = bar === 7 || bar === 15;

    // 1. 25% Pulse Heroic Speed Lead
    const lead = CYB_LEAD_MAP.get(step);
    if (lead) {
      this.playNesPulse(
        time,
        midiToFreq(lead.midi),
        stepSec * lead.dur * 0.9,
        '25',
        isChorus ? 0.25 : 0.22,
        Boolean(lead.vib)
      );
    }

    // 2. 12.5% Pulse Rapid 16th-Note Cyber Arpeggio Engine
    if (!(isBreakBar && beatStep >= 12)) {
      const arpMidi = harmony.tones[CHIP_ARP_ORDER[beatStep]] + (isChorus ? 12 : 0);
      this.playNesPulse(time, midiToFreq(arpMidi), stepSec * 0.78, '12', isChorus ? 0.11 : 0.085, false);
    }

    // 3. Driving Octave Triangle Bass
    if (isAnticipateHit) {
      this.playNesTriangle(time, midiToFreq(harmony.root + 12), stepSec * 3.0, 0.36);
    } else if (!wasAnticipatedOnDownbeat && beatStep % 2 === 0 && !(isBreakBar && beatStep >= 12)) {
      const oct = beatStep % 4 === 2 ? 24 : 12;
      this.playNesTriangle(time, midiToFreq(harmony.root + oct), stepSec * 1.65, 0.34);
    }

    // 4. Tight 162 BPM Double-Time Chiptune Drums
    if (
      (beatStep === 0 && (bar === 0 || bar === 4 || bar === 8 || bar === 12)) ||
      (isAnticipateHit && (bar === 8 || bar === 10 || bar === 12))
    ) {
      this.playNesHat(time, 0.16, 0.14);
    }
    const kick = isChorus
      ? (!wasAnticipatedOnDownbeat && beatStep === 0) || beatStep === 2 || beatStep === 8 || beatStep === 10 || isAnticipateHit
      : beatStep === 0 || beatStep === 6 || beatStep === 8 || beatStep === 10;
    if (kick && !(isBreakBar && beatStep >= 12)) {
      this.playNesKick(time, beatStep === 0 || beatStep === 8 || isAnticipateHit ? 0.56 : 0.44);
    }
    if (beatStep === 4 || (beatStep === 12 && !isBreakBar)) {
      this.playNesSnare(time, 0.36);
    }
    if (isBreakBar && beatStep >= 12) {
      if (beatStep === 12) this.playNesTom(time, 290);
      if (beatStep === 13) this.playNesTom(time, 220);
      if (beatStep === 14) this.playNesSnare(time, 0.36);
      if (beatStep === 15) this.playNesSnare(time, 0.42);
    }
    if (!isBreakBar || beatStep < 12) {
      if (beatStep % 2 === 0) {
        this.playNesHat(time, isChorus ? 0.1 : 0.075, isChorus ? 0.055 : 0.025);
      }
    }
  }

  // =====================================================
  // Track 1 Scheduler: Blue Bullet Homage (24-Bar 90s J-Rock)
  // =====================================================
  scheduleBlueBulletStep(step, time, stepSec) {
    const ctx = this.ctx;
    if (!ctx || !this.bgmMasterGain) return;

    const bar = Math.floor(step / 16);
    const beatStep = step % 16;
    const baseHarmony = BB_HARMONY[bar];
    const nextHarmony = BB_HARMONY[(bar + 1) % BB_HARMONY.length];
    const prevHarmony = BB_HARMONY[(bar - 1 + BB_HARMONY.length) % BB_HARMONY.length];

    // Resolve active chord: split-bar chord on beat 3 (step 8+) OR "& of 4" anticipation (step 14+)!
    const isAnticipateHit = Boolean(baseHarmony.anticipateNext) && beatStep === 14;
    const wasAnticipatedOnDownbeat = Boolean(prevHarmony.anticipateNext) && beatStep === 0;
    const harmony = isAnticipateHit
      ? nextHarmony
      : baseHarmony.split && beatStep >= 8
        ? baseHarmony.split
        : baseHarmony;

    const isIntro = bar < 4;
    const isIntroSparse = bar < 2;
    const isVerse = bar >= 4 && bar < 8;
    const isPreChorus = bar >= 8 && bar < 12;
    const isChorus = bar >= 12 && bar < 20;
    const isSolo = bar >= 20;
    const isPreChorusLaunch = bar === 11;
    const isBreakBar = bar === 3 || bar === 7 || bar === 11 || bar === 23;

    // 1. Signature Exotic Sitar-like Intro Riff
    const sitar = BB_SITAR_MAP.get(step);
    if (sitar) {
      this.playSitarPluck(time, midiToFreq(sitar.midi), stepSec * sitar.dur * 1.12, sitar.slide);
    }

    // 2. Tight Half-Step-Down Rock Rhythm Guitar (locked to groove & anticipations!)
    if (isPreChorusLaunch) {
      // Iconic 3-hit pre-chorus band KI-ME (steps 0, 4, 8) + total stop for drum fill!
      if (beatStep === 0 || beatStep === 4 || beatStep === 8) {
        this.playPowerGuitar(time, harmony.root + 12, harmony.fifth + 12, stepSec * 2.6, true);
      }
    } else if (isAnticipateHit) {
      // Full band anticipates NEXT chord on "& of 4" and lets it ring across Beat 1!
      this.playPowerGuitar(time, harmony.root + 12, harmony.fifth + 12, stepSec * 3.6, true);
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
        const open = gHit === 2 && !isIntroSparse;
        const dur = open ? stepSec * 1.85 : stepSec * 0.62;
        this.playPowerGuitar(time, harmony.root + 12, harmony.fifth + 12, dur, open);
      }
      // Crisp hit on bar 3 beat 4 stop
      if (bar === 3 && beatStep === 12) {
        this.playPowerGuitar(time, harmony.root + 12, harmony.fifth + 12, stepSec * 1.4, true);
      }
    }

    // 3. Tight Picked 8th-Note Rock Bass (locks with kick + chord anticipations!)
    if (isPreChorusLaunch) {
      if (beatStep === 0 || beatStep === 4 || beatStep === 8) {
        this.playBass(time, midiToFreq(harmony.root), stepSec * 2.6, true);
      }
    } else if (isAnticipateHit) {
      this.playBass(time, midiToFreq(harmony.root), stepSec * 3.4, true);
    } else if (!wasAnticipatedOnDownbeat && beatStep % 2 === 0 && !(isBreakBar && beatStep >= 12)) {
      if (!isIntroSparse || beatStep % 4 === 0 || beatStep === 14) {
        let bassMidi = harmony.root;
        if (beatStep === 14 && (isVerse || isPreChorus)) bassMidi = harmony.fifth;
        else if (beatStep === 6 && (isChorus || isSolo)) bassMidi = harmony.root + 12;
        const accent = beatStep === 0 || beatStep === 8 || beatStep === 14;
        this.playBass(time, midiToFreq(bassMidi), stepSec * 1.75, accent);
      }
    }

    // 4. Singing Overdriven Hard-Rock Lead Guitar (crisp, catchy phrasing!)
    const lead = BB_LEAD_MAP.get(step);
    if (lead) {
      this.playRockLeadGuitar(
        time,
        midiToFreq(lead.midi),
        stepSec * lead.dur * 0.94,
        lead.bend,
        Boolean(lead.vib),
        isChorus || isSolo
      );
    }

    // 5. Subtle warm rock organ/string layer under Chorus & Solo
    if ((isChorus || isSolo) && (isAnticipateHit || (beatStep === 0 && !wasAnticipatedOnDownbeat))) {
      this.playStaccatoString(time, midiToFreq(harmony.tones[2] + 12), stepSec * 7.5, 0.075);
    }

    // 6. Tight, Driving 90s Hard-Rock Drums (ZERO awkward stumbling!)
    // Crash Cymbals on major section hits & chorus anticipations
    if (
      (beatStep === 0 && (bar === 2 || bar === 4 || bar === 8 || bar === 12 || bar === 16 || bar === 20)) ||
      (isPreChorusLaunch && (beatStep === 0 || beatStep === 4 || beatStep === 8)) ||
      (isAnticipateHit && (bar === 12 || bar === 14 || bar === 16 || bar === 18))
    ) {
      this.playCrash(time, bar === 12 || bar === 16 ? 0.3 : 0.21);
    }

    // Kick Drum — clean driving pocket per section:
    //   Intro sparse: 0, 8 (builds on bar 1)
    //   Verse:        0, 6, 10 (spacious rock pocket so snare slaps hard!)
    //   Pre-Chorus:   0, 6, 8, 10 (urgent build!) -> Bar 11 KI-ME: 0, 4, 8
    //   Chorus/Solo:  0, 2, 8, 10 (iconic B'z driving "DUM-DUM TAK! DUM-DUM TAK!"!) + 14 on anticipations!
    let kick = false;
    if (isPreChorusLaunch) {
      kick = beatStep === 0 || beatStep === 4 || beatStep === 8;
    } else if (isIntroSparse) {
      kick = beatStep === 0 || beatStep === 8 || (bar === 1 && beatStep === 6);
    } else if (isVerse) {
      kick = beatStep === 0 || beatStep === 6 || beatStep === 10 || (bar === 6 && beatStep === 8);
    } else if (isPreChorus) {
      kick = beatStep === 0 || beatStep === 6 || beatStep === 8 || beatStep === 10;
    } else {
      // Intro Full Band, Chorus, Guitar Solo: classic driving rock 2-beat push!
      kick =
        (!wasAnticipatedOnDownbeat && beatStep === 0) ||
        beatStep === 2 ||
        beatStep === 8 ||
        beatStep === 10 ||
        isAnticipateHit;
    }
    if (kick && !(isBreakBar && beatStep >= 12)) {
      this.playKick(time, beatStep === 0 || beatStep === 8 || isAnticipateHit ? 0.72 : 0.56);
    }

    // Crisp Backbeat Snare on beats 2 & 4 (steps 4 & 12) + subtle pocket ghost notes
    if (!isPreChorusLaunch) {
      if (beatStep === 4 || (beatStep === 12 && !isBreakBar)) {
        this.playSnare(time, isIntroSparse ? 0.25 : 0.42);
      } else if (isVerse && (bar === 4 || bar === 6) && beatStep === 15) {
        this.playSnare(time, 0.13); // Subtle drummer ghost note for real groove!
      }
    }

    // Punchy Section Transition Fills
    if (bar === 1 && beatStep >= 12) {
      // Intro sparse -> Full band slam pickup!
      if (beatStep === 12 || beatStep === 14) this.playSnare(time, 0.32);
      if (beatStep === 15) this.playTom(time, 175);
    } else if (bar === 3 && beatStep >= 13) {
      if (beatStep === 13) this.playTom(time, 195);
      if (beatStep === 14) this.playTom(time, 150);
      if (beatStep === 15) this.playSnare(time, 0.42);
    } else if (bar === 7 && beatStep >= 12) {
      if (beatStep === 12) this.playSnare(time, 0.36);
      if (beatStep === 13) this.playTom(time, 185);
      if (beatStep === 14) this.playTom(time, 140);
      if (beatStep === 15) this.playSnare(time, 0.44);
    } else if (isPreChorusLaunch && beatStep >= 12) {
      // Big Pre-Chorus -> Chorus launch fill!
      if (beatStep === 12) this.playSnare(time, 0.44);
      if (beatStep === 13) this.playTom(time, 210);
      if (beatStep === 14) this.playTom(time, 155);
      if (beatStep === 15) {
        this.playSnare(time, 0.46);
        this.playTom(time, 118);
      }
    } else if (bar === 15 && (beatStep === 14 || beatStep === 15)) {
      // Crisp 2-hit snare pickup into Chorus Part 2!
      this.playSnare(time, beatStep === 15 ? 0.44 : 0.34);
    } else if (bar === 23 && beatStep >= 10) {
      // Blistering descending tom turnaround back to Bar 0!
      if (beatStep === 10 || beatStep === 11) this.playTom(time, 215);
      if (beatStep === 12 || beatStep === 13) this.playTom(time, 165);
      if (beatStep === 14) this.playTom(time, 120);
      if (beatStep === 15) this.playSnare(time, 0.46);
    }

    // Crisp Driving 8th-Note Hi-Hats (tight closed in verse, roaring open sizzle in chorus/solo!)
    if (!isBreakBar || beatStep < 12) {
      if (beatStep % 2 === 0 && !isPreChorusLaunch) {
        const openHat = (isChorus || isSolo) || (isPreChorus && (beatStep === 6 || beatStep === 14));
        const downbeatHat = beatStep % 4 === 0;
        this.playHat(
          time,
          openHat ? (downbeatHat ? 0.13 : 0.105) : downbeatHat ? 0.095 : 0.065,
          openHat ? 0.11 : 0.036
        );
      }
    }
  }

  // =====================================================
  // Track 2 Scheduler: Symphonic Arena (16-Bar JRPG Boss Rock)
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
    const harmony = isAnticipateHit ? nextHarmony : baseHarmony;

    const isChorus = bar >= 8;
    const isBreakBar = bar === 7 || bar === 15;

    // 1. Rhythm Guitar
    if (isAnticipateHit) {
      this.playPowerGuitar(time, harmony.root + 12, harmony.fifth + 12, stepSec * 3.4, true);
    } else if (!wasAnticipatedOnDownbeat) {
      const gPat = isChorus ? BB_GUITAR_CHORUS : BB_GUITAR_VERSE;
      if (gPat[beatStep] > 0 && !(isBreakBar && beatStep >= 12)) {
        const dur = gPat[beatStep] === 2 ? stepSec * 1.9 : stepSec * 0.65;
        this.playPowerGuitar(time, harmony.root + 12, harmony.fifth + 12, dur, gPat[beatStep] === 2);
      }
    }

    // 2. Driving Bass
    if (isAnticipateHit) {
      this.playBass(time, midiToFreq(harmony.root), stepSec * 3.2, true);
    } else if (!wasAnticipatedOnDownbeat && beatStep % 2 === 0 && !(isBreakBar && beatStep >= 12)) {
      const oct = beatStep === 6 || (beatStep === 14 && !isChorus) ? 12 : 0;
      this.playBass(time, midiToFreq(harmony.root + oct), stepSec * 1.75, beatStep === 0 || beatStep === 8);
    }

    // 3. Staccato Symphonic Strings Ostinato
    if (beatStep % 2 === 0 && !(isBreakBar && beatStep >= 12)) {
      const sTone = harmony.tones[STRING_OSTINATO[beatStep]];
      this.playStaccatoString(time, midiToFreq(sTone + (isChorus ? 12 : 0)), stepSec * 1.15, isChorus ? 0.13 : 0.095);
    }

    // 4. Heroic Arena Lead Melody
    const lead = SYM_LEAD_MAP.get(step);
    if (lead) {
      this.playHeroicLead(time, midiToFreq(lead.midi), stepSec * lead.dur * 0.94, isChorus, Boolean(lead.accent));
    }

    // 5. Tight JRPG Boss-Battle Rock Drums (clean 2-beat drive in chorus!)
    if (
      (beatStep === 0 && (bar === 0 || bar === 4 || bar === 8 || bar === 12)) ||
      (isAnticipateHit && (bar === 8 || bar === 10 || bar === 12))
    ) {
      this.playCrash(time, bar === 8 ? 0.27 : 0.19);
    }
    const kickHit = isChorus
      ? (!wasAnticipatedOnDownbeat && beatStep === 0) || beatStep === 2 || beatStep === 8 || beatStep === 10 || isAnticipateHit
      : beatStep === 0 || beatStep === 6 || beatStep === 8 || beatStep === 10;
    if (kickHit && !(isBreakBar && beatStep >= 12)) {
      this.playKick(time, beatStep === 0 || beatStep === 8 || isAnticipateHit ? 0.7 : 0.54);
    }
    if (beatStep === 4 || (beatStep === 12 && !isBreakBar)) {
      this.playSnare(time, 0.4);
    }
    if (isBreakBar && beatStep >= 12) {
      if (beatStep === 12) this.playTom(time, 200);
      if (beatStep === 13) this.playTom(time, 160);
      if (beatStep === 14) this.playSnare(time, 0.36);
      if (beatStep === 15) this.playSnare(time, 0.44);
    }
    if (!isBreakBar || beatStep < 12) {
      if (beatStep % 2 === 0) {
        this.playHat(time, isChorus ? 0.11 : 0.085, isChorus ? 0.095 : 0.036);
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
