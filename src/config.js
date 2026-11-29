export const APP_VERSION = 'v0.3.0';
export const FIXED_FPS = 60;
export const FIXED_DT = 1 / FIXED_FPS;

export const ARENA_MAPS = {
  fourPillars: {
    id: 'fourPillars',
    name: '4本柱アリーナ（定番）',
    width: 14,
    height: 11,
    playerSpawn: { x: 3.2, y: 5.5 },
    daisySpawn: { x: 10.8, y: 5.5 },
    obstacles: [
      { x: 4.0, y: 2.5, w: 1.5, h: 1.5 },
      { x: 8.5, y: 2.5, w: 1.5, h: 1.5 },
      { x: 4.0, y: 7.0, w: 1.5, h: 1.5 },
      { x: 8.5, y: 7.0, w: 1.5, h: 1.5 },
    ],
  },
  openArena: {
    id: 'openArena',
    name: 'オープンアリーナ（障害物なし）',
    width: 14,
    height: 11,
    playerSpawn: { x: 3.5, y: 5.5 },
    daisySpawn: { x: 10.5, y: 5.5 },
    obstacles: [],
  },
  centerWall: {
    id: 'centerWall',
    name: '中央壁アリーナ（回り込み練習）',
    width: 14,
    height: 11,
    playerSpawn: { x: 2.8, y: 5.5 },
    daisySpawn: { x: 11.2, y: 5.5 },
    obstacles: [
      { x: 6.25, y: 3.25, w: 1.5, h: 4.5 },
    ],
  },
  tightBox: {
    id: 'tightBox',
    name: '狭小エリア（角追い詰め対策）',
    width: 10,
    height: 9,
    playerSpawn: { x: 2.5, y: 4.5 },
    daisySpawn: { x: 7.5, y: 4.5 },
    obstacles: [
      { x: 4.3, y: 1.6, w: 1.4, h: 1.4 },
      { x: 4.3, y: 6.0, w: 1.4, h: 1.4 },
    ],
  },
};

export const DEFAULT_CONFIG = {
  // Arena & General
  mapId: 'fourPillars',
  timeScale: 1.0,
  moveDirectionMode: '8way', // 'free' | '8way' | '4way'

  // Player movement (tiles / sec & tile radius)
  playerWalkSpeed: 3.6,
  playerDashSpeed: 5.1,
  playerAttackSpeedMultiplier: 0.58,
  playerRadius: 0.42,
  playerAccel: 42,

  // Daisy movement & AI
  daisyMoveSpeed: 3.7,
  daisyRadius: 0.48,
  wsCooldownSec: 5.2, // Base 7.5s with typical Arena WSRS (~40-45%)
  aiCastMinRange: 0.7,
  aiCastMaxRange: 3.7,
  aiFeintIntensity: 0.45, // 0..1
  aiCastDelayJitterFrames: 24, // Randomize timing so you read animation, not just rhythm
  aiAutoCast: true,

  // Daisy WS: Leap Attack (Icicle Baron)
  wsStartupFrames: 12, // Brief crouch / cast cue before jump starts
  wsLeapFrames: 19, // Airborne travel duration
  wsLeapMaxDist: 3.2, // Max horizontal travel per leap (tiles)
  wsLeapMinDist: 0.6, // Minimum hop distance
  wsHomingFrames: 7, // Frames during startup/early leap where target still tracks
  wsHomingStrength: 0.55, // 0 = pure lock at cast, 1 = full tracking during homingFrames
  wsCanLeapOverWalls: false,

  // Hitbox & Multi-hit (Ice pillars & shockwave)
  wsHitCount: 3, // Multi-hit pulses
  wsHitIntervalFrames: 5, // Frames between multi-hit ticks
  wsBaseRadius: 1.5, // Initial landing AoE radius (tiles)
  wsExpandPerHit: 0.35, // Radius expansion per subsequent hit (tiles)
  wsForwardOffset: 0.35, // Slight forward bias (makes dodging behind Daisy effective!)
  wsAilmentPerHit: 38, // % Airborne gauge per hit (3 hits = 114% -> Chained!)
  wsRecoveryFrames: 20, // Post-landing recovery

  // Status ailment
  ailmentDecayDelaySec: 3.0,
  ailmentDecayPerSec: 18,
  ailmentStunDurationSec: 1.4,

  // Arena Network Lag simulation
  networkLagMs: 80, // Opponent sees your past position & cast cue arrives delayed
  lagAffectsTargetPos: true, // Opponent locks onto where you were networkLagMs ago
  lagAffectsVisualCue: true, // Cast animation cue appears delayed

  // Practice & Visual Overlays
  showHitboxes: true,
  showRangeRing: true,
  showLandingMarker: true,
  showLagGhost: true,
  showTrails: true,
  soundEnabled: true,
};

export const PRESETS = {
  standardArena: {
    label: '標準アリーナ（実戦想定）',
    description: '一般的なスキルチャージ・軽い遅延(80ms)・3段判定',
    patch: {
      wsCooldownSec: 5.2,
      wsStartupFrames: 12,
      wsLeapFrames: 19,
      wsLeapMaxDist: 3.2,
      aiCastMaxRange: 3.7,
      wsHomingFrames: 7,
      wsHomingStrength: 0.55,
      wsHitCount: 3,
      wsHitIntervalFrames: 5,
      wsBaseRadius: 1.5,
      wsExpandPerHit: 0.35,
      wsForwardOffset: 0.35,
      wsAilmentPerHit: 38,
      networkLagMs: 80,
      aiFeintIntensity: 0.45,
      showHitboxes: true,
      showLandingMarker: true,
    },
  },
  rapidDrill: {
    label: '反復回避ドリル（短CD・ラグなし）',
    description: '2.2秒ごとに連続で撃ってくるため短時間で回数練習できる',
    patch: {
      wsCooldownSec: 2.2,
      wsStartupFrames: 12,
      wsLeapFrames: 19,
      wsLeapMaxDist: 3.2,
      aiCastMaxRange: 3.7,
      wsHomingFrames: 6,
      wsHomingStrength: 0.5,
      wsHitCount: 3,
      wsBaseRadius: 1.5,
      wsExpandPerHit: 0.35,
      wsForwardOffset: 0.35,
      networkLagMs: 0,
      aiFeintIntensity: 0.2,
      aiCastDelayJitterFrames: 14,
      showHitboxes: true,
      showLandingMarker: true,
    },
  },
  heavyLagArena: {
    label: '高遅延アリーナ（160ms・予測回避）',
    description: '見てからだと間に合いにくい通信ラグ環境。裏回り予測の練習に',
    patch: {
      wsCooldownSec: 5.0,
      wsStartupFrames: 11,
      wsLeapFrames: 18,
      wsLeapMaxDist: 3.3,
      aiCastMaxRange: 3.8,
      wsHomingFrames: 8,
      wsHomingStrength: 0.65,
      wsHitCount: 4,
      wsHitIntervalFrames: 4,
      wsBaseRadius: 1.6,
      wsExpandPerHit: 0.35,
      wsAilmentPerHit: 35,
      networkLagMs: 160,
      aiFeintIntensity: 0.6,
      showHitboxes: true,
      showLandingMarker: false,
      showLagGhost: true,
    },
  },
  blindMatch: {
    label: '実戦モード（補助表示OFF）',
    description: 'ヒットボックスや着地予測を消し、モーションとエフェクトだけで回避',
    patch: {
      wsCooldownSec: 5.2,
      networkLagMs: 90,
      aiFeintIntensity: 0.55,
      showHitboxes: false,
      showRangeRing: false,
      showLandingMarker: false,
      showLagGhost: false,
      showTrails: false,
    },
  },
};

export const STORAGE_KEY = 'gt-daisy-ws-dodge-sim-v2';
