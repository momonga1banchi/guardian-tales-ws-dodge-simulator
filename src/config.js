export const APP_VERSION = 'v0.11.0';
export const FIXED_FPS = 60;
export const FIXED_DT = 1 / FIXED_FPS;

export const BGM_TRACKS = {
  abyssOverlord: {
    id: 'abyssOverlord',
    label: 'Abyss Overlord（漆黒スラッシュ・186 BPM）',
    shortLabel: '漆黒激戦',
    defaultBpm: 186,
  },
  nekketsuBoss: {
    id: 'nekketsuBoss',
    label: 'Street Brawl 8-Bit（悪役中ボス系・172 BPM）',
    shortLabel: '8bit乱闘',
    defaultBpm: 172,
  },
  cyberChip: {
    id: 'cyberChip',
    label: 'Overdrive Chip（悪役サイバー8bit・166 BPM）',
    shortLabel: '8bit高速',
    defaultBpm: 166,
  },
  blueBullet: {
    id: 'blueBullet',
    label: 'Crimson Velocity（ダーク90sロック・144 BPM）',
    shortLabel: '90sロック',
    defaultBpm: 144,
  },
  symphonicArena: {
    id: 'symphonicArena',
    label: 'Colosseum Anthem（ダークゴシック・156 BPM）',
    shortLabel: 'アリーナ',
    defaultBpm: 156,
  },
};

export const ARENA_MAPS = {
  fourPillars: {
    id: 'fourPillars',
    name: '4本柱アリーナ（実機準拠・広大）',
    width: 22,
    height: 16,
    carpet: { x: 5, y: 3.5, w: 12, h: 9 },
    playerSpawn: { x: 4.5, y: 8.0 },
    daisySpawn: { x: 14.5, y: 8.0 },
    obstacles: [
      { x: 6.5, y: 4.75, w: 1.4, h: 1.4 },
      { x: 14.1, y: 4.75, w: 1.4, h: 1.4 },
      { x: 6.5, y: 9.85, w: 1.4, h: 1.4 },
      { x: 14.1, y: 9.85, w: 1.4, h: 1.4 },
    ],
  },
  openArena: {
    id: 'openArena',
    name: 'オープンアリーナ（障害物なし）',
    width: 22,
    height: 16,
    carpet: { x: 4.5, y: 3.0, w: 13, h: 10 },
    playerSpawn: { x: 6.0, y: 8.0 },
    daisySpawn: { x: 14.0, y: 8.0 },
    obstacles: [],
  },
  centerWall: {
    id: 'centerWall',
    name: '中央壁アリーナ（回り込み練習）',
    width: 22,
    height: 16,
    carpet: { x: 5, y: 3.5, w: 12, h: 9 },
    playerSpawn: { x: 5.5, y: 8.0 },
    daisySpawn: { x: 16.5, y: 8.0 },
    obstacles: [
      { x: 10.2, y: 5.2, w: 1.6, h: 5.6 },
    ],
  },
  tightBox: {
    id: 'tightBox',
    name: '狭小エリア（角追い詰め対策）',
    width: 15,
    height: 11,
    carpet: { x: 3, y: 2, w: 9, h: 7 },
    playerSpawn: { x: 3.5, y: 5.5 },
    daisySpawn: { x: 11.5, y: 5.5 },
    obstacles: [
      { x: 6.8, y: 2.3, w: 1.4, h: 1.4 },
      { x: 6.8, y: 7.3, w: 1.4, h: 1.4 },
    ],
  },
};

export const DEFAULT_TOUCH_LAYOUT = {
  joy: { xPct: 17, yPct: 69.6 },
  atk: { xPct: 76, yPct: 78 },
  dash: { xPct: 90, yPct: 78 },
  ws: { xPct: 86, yPct: 50 },
};

export const DEFAULT_CONFIG = {
  // Arena & Camera
  mapId: 'fourPillars',
  timeScale: 1,
  moveDirectionMode: '8way', // 'free' | '8way' | '4way'
  cameraMode: 'follow', // 'follow' (GT authentic full-bleed) | 'overview'
  cameraZoom: 0.95,

  // Touch Pad Customization (Fixed overlay on map)
  touchFixedPad: true, // Fixed position like real GT (false = floating)
  touchOpacity: 0.62,
  touchScale: 1.35,
  touchLayout: {
    joy: { ...DEFAULT_TOUCH_LAYOUT.joy },
    dash: { ...DEFAULT_TOUCH_LAYOUT.dash },
    atk: { ...DEFAULT_TOUCH_LAYOUT.atk },
    ws: { ...DEFAULT_TOUCH_LAYOUT.ws },
  },

  // Player movement (tiles / sec & tile radius)
  playerWalkSpeed: 3.6,
  playerDashSpeed: 5.1,
  playerAttackSpeedMultiplier: 0.58,
  playerRadius: 0.42,
  playerAccel: 42,

  // Daisy movement & AI
  daisyMoveSpeed: 3.7,
  daisyRadius: 0.48,
  wsCooldownSec: 3,
  aiCastMinRange: 0.7,
  aiCastMaxRange: 2.9,
  aiFeintIntensity: 1,
  aiCastDelayJitterFrames: 48,
  aiAutoCast: true,

  // Daisy WS: Leap Attack (Icicle Baron)
  wsStartupFrames: 11,
  wsLeapFrames: 13,
  wsLeapMaxDist: 3.2,
  wsLeapMinDist: 0.6,
  wsHomingFrames: 7,
  wsHomingStrength: 1,
  wsCanLeapOverWalls: false,

  // Hitbox & Multi-hit (Ice pillars & shockwave)
  wsHitCount: 2,
  wsHitIntervalFrames: 12,
  wsBaseRadius: 2.55,
  wsExpandPerHit: 0,
  wsForwardOffset: 0.7,
  wsAilmentPerHit: 17,
  wsRecoveryFrames: 20,

  // Status ailment
  ailmentDecayDelaySec: 3,
  ailmentDecayPerSec: 18,
  ailmentStunDurationSec: 1.4,

  // Arena Network Lag simulation
  networkLagMs: 80,
  lagAffectsTargetPos: true,
  lagAffectsVisualCue: true,

  // Practice & Visual Overlays
  showHitboxes: true,
  showRangeRing: true,
  showLandingMarker: true,
  showLagGhost: true,
  showTrails: true,
  soundEnabled: true,
  bgmEnabled: true,
  bgmTrack: 'nekketsuBoss', // 'nekketsuBoss' | 'cyberChip' | 'blueBullet' | 'symphonicArena'
  bgmVolume: 0.55,
  bgmBpm: 172,
};

export const PRESETS = {
  standardArena: {
    label: '標準アリーナ（実戦チューニング）',
    description: '実機ベース調整（2段・半径2.55t・前方0.7t・射程2.9t・遅延80ms）',
    patch: {
      wsCooldownSec: 3,
      wsStartupFrames: 11,
      wsLeapFrames: 13,
      wsLeapMaxDist: 3.2,
      aiCastMaxRange: 2.9,
      wsHomingFrames: 7,
      wsHomingStrength: 1,
      wsHitCount: 2,
      wsHitIntervalFrames: 12,
      wsBaseRadius: 2.55,
      wsExpandPerHit: 0,
      wsForwardOffset: 0.7,
      wsAilmentPerHit: 17,
      networkLagMs: 80,
      aiFeintIntensity: 1,
      aiCastDelayJitterFrames: 48,
      showHitboxes: true,
      showRangeRing: true,
      showLandingMarker: true,
      showLagGhost: true,
    },
  },
  rapidDrill: {
    label: '反復回避ドリル（短CD・ラグなし）',
    description: '2.0秒ごとに連続で撃ってくるため短時間で回数練習できる',
    patch: {
      wsCooldownSec: 2.0,
      wsStartupFrames: 11,
      wsLeapFrames: 13,
      wsLeapMaxDist: 3.2,
      aiCastMaxRange: 2.9,
      wsHomingFrames: 7,
      wsHomingStrength: 1,
      wsHitCount: 2,
      wsHitIntervalFrames: 12,
      wsBaseRadius: 2.55,
      wsExpandPerHit: 0,
      wsForwardOffset: 0.7,
      wsAilmentPerHit: 17,
      networkLagMs: 0,
      aiFeintIntensity: 0.5,
      aiCastDelayJitterFrames: 16,
      showHitboxes: true,
      showRangeRing: true,
      showLandingMarker: true,
    },
  },
  heavyLagArena: {
    label: '高遅延アリーナ（160ms・予測回避）',
    description: '見てからだと間に合いにくい通信ラグ環境。裏回り予測の練習に',
    patch: {
      wsCooldownSec: 3.0,
      wsStartupFrames: 11,
      wsLeapFrames: 13,
      wsLeapMaxDist: 3.2,
      aiCastMaxRange: 2.9,
      wsHomingFrames: 7,
      wsHomingStrength: 1,
      wsHitCount: 2,
      wsHitIntervalFrames: 12,
      wsBaseRadius: 2.55,
      wsExpandPerHit: 0,
      wsForwardOffset: 0.7,
      wsAilmentPerHit: 17,
      networkLagMs: 160,
      aiFeintIntensity: 1,
      aiCastDelayJitterFrames: 48,
      showHitboxes: true,
      showRangeRing: false,
      showLandingMarker: false,
      showLagGhost: true,
    },
  },
  blindMatch: {
    label: '実戦モード（補助表示OFF）',
    description: 'ヒットボックスや着地予測を消し、モーションとエフェクトだけで回避',
    patch: {
      wsCooldownSec: 3,
      networkLagMs: 80,
      aiFeintIntensity: 1,
      aiCastDelayJitterFrames: 48,
      showHitboxes: false,
      showRangeRing: false,
      showLandingMarker: false,
      showLagGhost: false,
      showTrails: false,
    },
  },
};

export const STORAGE_KEY = 'gt-daisy-ws-dodge-sim-v6';
