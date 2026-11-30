import {
  APP_VERSION,
  ARENA_MAPS,
  BGM_TRACKS,
  DEFAULT_CONFIG,
  DEFAULT_TOUCH_LAYOUT,
  PRESETS,
  STORAGE_KEY,
} from './config.js?v=0.10.2';
import { DodgeSimulationEngine } from './engine.js?v=0.10.2';
import { ArenaRenderer } from './renderer.js?v=0.10.2';
import { InputManager } from './input.js?v=0.10.2';
import { SoundFX } from './audio.js?v=0.10.2';
import { DemoPlayerController } from './demo.js?v=0.10.2';

const SLIDER_GROUPS = {
  'sliders-camera-pad': [
    { key: 'cameraZoom', label: 'カメラズーム', min: 0.6, max: 1.4, step: 0.05, unit: 'x' },
    { key: 'touchOpacity', label: 'ボタン透過度', min: 0.15, max: 1.0, step: 0.05, unit: '' },
    { key: 'touchScale', label: 'ボタンサイズ', min: 0.7, max: 1.35, step: 0.05, unit: 'x' },
  ],
  'sliders-audio': [
    { key: 'bgmVolume', label: 'BGM音量', min: 0, max: 1.0, step: 0.05, unit: '' },
    { key: 'bgmBpm', label: 'BGMテンポ (BPM)', min: 100, max: 200, step: 1, unit: ' BPM' },
  ],
  'sliders-ws-leap': [
    { key: 'wsCooldownSec', label: 'WSクールタイム', min: 1.5, max: 9.0, step: 0.1, unit: 's' },
    { key: 'wsStartupFrames', label: '発動予兆（タメ）', min: 4, max: 30, step: 1, unit: 'f' },
    { key: 'wsLeapFrames', label: '跳躍時間（滞空）', min: 10, max: 40, step: 1, unit: 'f' },
    { key: 'wsLeapMaxDist', label: '最大跳躍距離', min: 2.0, max: 7.0, step: 0.1, unit: 't' },
    { key: 'wsHomingFrames', label: '追尾継続フレーム', min: 0, max: 24, step: 1, unit: 'f' },
    { key: 'wsHomingStrength', label: '追尾の強さ', min: 0, max: 1.0, step: 0.05, unit: '' },
    { key: 'wsRecoveryFrames', label: '着地後硬直', min: 6, max: 40, step: 1, unit: 'f' },
  ],
  'sliders-ws-hitbox': [
    { key: 'wsHitCount', label: '多段ヒット数', min: 1, max: 6, step: 1, unit: 'hit' },
    { key: 'wsHitIntervalFrames', label: 'ヒット間隔', min: 2, max: 12, step: 1, unit: 'f' },
    { key: 'wsBaseRadius', label: '初撃の判定半径', min: 0.8, max: 3.0, step: 0.05, unit: 't' },
    { key: 'wsExpandPerHit', label: 'ヒット毎の拡大半径', min: 0.0, max: 0.8, step: 0.05, unit: 't' },
    { key: 'wsForwardOffset', label: '前方判定オフセット', min: 0.0, max: 1.4, step: 0.05, unit: 't' },
    { key: 'wsAilmentPerHit', label: '1ヒット状態異常蓄積', min: 15, max: 100, step: 1, unit: '%' },
  ],
  'sliders-lag': [
    { key: 'networkLagMs', label: '通信遅延（Ping相当）', min: 0, max: 260, step: 10, unit: 'ms' },
    { key: 'aiFeintIntensity', label: '相手フェイント度', min: 0, max: 1.0, step: 0.05, unit: '' },
    { key: 'aiCastDelayJitterFrames', label: '発動タイミングばらつき', min: 0, max: 48, step: 2, unit: 'f' },
  ],
  'sliders-movement': [
    { key: 'playerWalkSpeed', label: '自キャラ通常移動', min: 2.0, max: 6.0, step: 0.1, unit: 't/s' },
    { key: 'playerDashSpeed', label: '自キャラダッシュ', min: 3.0, max: 7.5, step: 0.1, unit: 't/s' },
    { key: 'playerAttackSpeedMultiplier', label: '攻撃中移動倍率', min: 0.25, max: 1.0, step: 0.05, unit: 'x' },
    { key: 'playerRadius', label: '自キャラ判定半径', min: 0.25, max: 0.7, step: 0.02, unit: 't' },
    { key: 'daisyMoveSpeed', label: 'デイジー移動速度', min: 2.0, max: 6.0, step: 0.1, unit: 't/s' },
    { key: 'aiCastMaxRange', label: 'AI発動射程', min: 2.0, max: 7.0, step: 0.1, unit: 't' },
  ],
};

function cloneDefaultTouchLayout() {
  return {
    joy: { ...DEFAULT_TOUCH_LAYOUT.joy },
    dash: { ...DEFAULT_TOUCH_LAYOUT.dash },
    atk: { ...DEFAULT_TOUCH_LAYOUT.atk },
    ws: { ...DEFAULT_TOUCH_LAYOUT.ws },
  };
}

function mergeTouchLayout(raw) {
  const base = cloneDefaultTouchLayout();
  if (!raw || typeof raw !== 'object') return base;
  for (const key of Object.keys(base)) {
    if (raw[key] && Number.isFinite(raw[key].xPct) && Number.isFinite(raw[key].yPct)) {
      base[key] = {
        xPct: Math.max(5, Math.min(95, Number(raw[key].xPct))),
        yPct: Math.max(16, Math.min(93, Number(raw[key].yPct))),
      };
    }
  }
  return base;
}

function loadSavedConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_CONFIG, touchLayout: cloneDefaultTouchLayout() };
    }
    const parsed = JSON.parse(raw);
    const merged = {
      ...DEFAULT_CONFIG,
      ...parsed,
      touchLayout: mergeTouchLayout(parsed.touchLayout),
    };
    // One-time v0.10.0 migration: showcase the new FC Nekketsu Mid-Boss track, preserving user selection thereafter
    if (!parsed.bgmV10Migrated) {
      merged.bgmTrack = 'nekketsuBoss';
      merged.bgmBpm = 172;
      merged.bgmV10Migrated = true;
    } else if (!BGM_TRACKS[merged.bgmTrack]) {
      merged.bgmTrack = 'nekketsuBoss';
      merged.bgmBpm = 172;
    }
    return merged;
  } catch {
    return { ...DEFAULT_CONFIG, touchLayout: cloneDefaultTouchLayout() };
  }
}

function saveConfig(cfg) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage quota errors
  }
}

function formatSliderValue(key, val, step, unit) {
  if (key === 'touchOpacity' || key === 'bgmVolume') {
    return `${Math.round(Number(val) * 100)}%`;
  }
  const decimals = step < 0.1 ? 2 : step < 1 ? 1 : 0;
  return `${Number(val).toFixed(decimals)}${unit}`;
}

// =====================================================
// iOS Safari / Mobile Zoom & Long-Press Callout Guards
// =====================================================
function installMobileTouchGuards(stageWrapper, touchOverlayEl) {
  const isEditable = (el) => {
    if (!el || !el.tagName) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'OPTION';
  };

  // Prevent iOS Safari pinch-to-zoom gestures
  for (const evtName of ['gesturestart', 'gesturechange', 'gestureend']) {
    document.addEventListener(
      evtName,
      (e) => {
        e.preventDefault();
      },
      { passive: false }
    );
  }

  // Prevent long-press context menu / text selection outside JSON box
  document.addEventListener('contextmenu', (e) => {
    if (!isEditable(e.target)) {
      e.preventDefault();
    }
  });
  document.addEventListener('selectstart', (e) => {
    if (!isEditable(e.target)) {
      e.preventDefault();
    }
  });

  // Prevent double-tap zoom across the play stage
  let lastTouchEndTime = 0;
  document.addEventListener(
    'touchend',
    (e) => {
      if (isEditable(e.target) || e.target.closest?.('.panel-scroll')) return;
      const now = Date.now();
      if (now - lastTouchEndTime <= 320) {
        e.preventDefault();
      }
      lastTouchEndTime = now;
    },
    { passive: false }
  );

  // Prevent multi-touch pinch zoom & long-press callout on canvas and pad buttons
  if (stageWrapper) {
    stageWrapper.addEventListener(
      'touchstart',
      (e) => {
        if (
          isEditable(e.target) ||
          e.target.closest?.('.gt-hud') ||
          e.target.closest?.('.rotate-card') ||
          e.target.closest?.('.start-card') ||
          e.target.closest?.('.layout-edit-banner') ||
          e.target.closest?.('.demo-banner')
        ) {
          if (e.touches.length > 1) e.preventDefault();
          return;
        }
        e.preventDefault();
      },
      { passive: false }
    );
  }

  if (touchOverlayEl) {
    touchOverlayEl.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
      },
      { passive: false }
    );
  }
}

const config = loadSavedConfig();
const sfx = new SoundFX();
sfx.setEnabled(config.soundEnabled);
sfx.setBgmTrack(config.bgmTrack);
sfx.setBgmEnabled(config.bgmEnabled);
sfx.setBgmVolume(config.bgmVolume);
sfx.setBgmBpm(config.bgmBpm);
sfx.installAutoUnlock();

const canvas = document.getElementById('arena-canvas');
const canvasWrapper = canvas.parentElement;
const renderer = new ArenaRenderer(canvas);
const demo = new DemoPlayerController();

const engine = new DodgeSimulationEngine(config, (type, payload) => {
  if (type === 'ws_cast') sfx.playCastCue();
  else if (type === 'ws_leap') sfx.playLeap();
  else if (type === 'ws_pulse') sfx.playIcePulse(payload.hitIndex);
  else if (type === 'ws_hit') sfx.playHit();
  else if (type === 'ailment_triggered') sfx.playAilment();
  else if (type === 'perfect_dodge') sfx.playPerfectDodge();
});

const input = new InputManager({
  onForceCast: () => {
    sfx.unlock();
    engine.forceCastWS();
  },
  onReset: () => {
    engine.reset(true);
    renderer.snapCameraToPlayer(engine);
    updateHud(true);
  },
  onTogglePause: () => togglePause(),
});

// Touch controls setup
const touchOverlay = document.getElementById('touch-overlay');
const padElements = {
  joy: document.getElementById('joy-zone'),
  dash: document.getElementById('touch-dash'),
  atk: document.getElementById('touch-atk'),
  ws: document.getElementById('touch-force-ws'),
};

installMobileTouchGuards(canvasWrapper, touchOverlay);

input.bindTouchControls({
  joyZone: padElements.joy,
  joyBase: document.getElementById('joy-base'),
  joyKnob: document.getElementById('joy-knob'),
  dashBtn: padElements.dash,
  attackBtn: padElements.atk,
  forceWsBtn: padElements.ws,
});

const isTouchCapable =
  window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
if (isTouchCapable) {
  touchOverlay.classList.add('visible');
}

// HUD elements
const hudStreak = document.getElementById('hud-streak');
const hudRate = document.getElementById('hud-rate');
const hudMargin = document.getElementById('hud-margin');
const hudAilment = document.getElementById('hud-ailment');
const barPlayerAilment = document.getElementById('bar-player-ailment');
const barDaisyWs = document.getElementById('bar-daisy-ws');
const hudDaisyCd = document.getElementById('hud-daisy-cd');
const hudDaisyState = document.getElementById('hud-daisy-state');
const hudLagBadge = document.getElementById('hud-lag-badge');
const bottomLagReadout = document.getElementById('bottom-lag-readout');
const historyStrip = document.getElementById('history-strip');
const btnPause = document.getElementById('btn-pause');
const btnToggleBgm = document.getElementById('btn-toggle-bgm');
const btnDemo = document.getElementById('btn-demo');
const btnDemoFooter = document.getElementById('btn-demo-footer');
const btnDemoStop = document.getElementById('btn-demo-stop');
const demoBanner = document.getElementById('demo-banner');
const demoStatusText = document.getElementById('demo-status-text');
const btnFullscreen = document.getElementById('btn-fullscreen');
const rotateOverlay = document.getElementById('rotate-overlay');
const btnRotateLandscape = document.getElementById('btn-rotate-landscape');
const btnDismissRotate = document.getElementById('btn-dismiss-rotate');
const startOverlay = document.getElementById('start-overlay');
const btnStartMatch = document.getElementById('btn-start-match');
const btnStartMuted = document.getElementById('btn-start-muted');
const layoutEditBanner = document.getElementById('layout-edit-banner');
const selectSpeed = document.getElementById('select-speed');
const selectMoveMode = document.getElementById('select-move-mode');
const selectMoveModeTop = document.getElementById('select-move-mode-top');
const selectCameraMode = document.getElementById('select-camera-mode');
const selectBgmTrack = document.getElementById('select-bgm-track');
const selectBgmTrackTop = document.getElementById('select-bgm-track-top');
const selectBgmTrackStart = document.getElementById('select-bgm-track-start');
const selectPreset = document.getElementById('select-preset');
const presetDesc = document.getElementById('preset-desc');
const selectMap = document.getElementById('select-map');
const settingsDrawer = document.getElementById('settings-drawer');
const jsonBox = document.getElementById('json-box');
const appVersionEl = document.getElementById('app-version');
const btnCheckUpdate = document.getElementById('btn-check-update');
if (appVersionEl) {
  appVersionEl.textContent = APP_VERSION;
}

// =====================================================
// Auto / Manual Update Check (Fixes stale iOS Home Screen PWA cache)
// =====================================================
const UPDATE_GUARD_KEY = 'gt-daisy-ws-last-reloaded-ver';

function forceReloadWithCacheBust(targetVersion) {
  const url = new URL(window.location.href);
  url.searchParams.set('v', targetVersion || APP_VERSION);
  url.searchParams.set('_t', String(Date.now()));
  window.location.replace(url.toString());
}

async function checkForLatestVersion(manual = false) {
  try {
    const res = await fetch(`./version.json?_t=${Date.now()}`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (!res.ok) {
      if (manual) forceReloadWithCacheBust(APP_VERSION);
      return;
    }
    const data = await res.json();
    const remoteVer = typeof data?.version === 'string' ? data.version.trim() : '';

    if (remoteVer && remoteVer !== APP_VERSION) {
      const lastTried = sessionStorage.getItem(UPDATE_GUARD_KEY);
      if (manual || lastTried !== remoteVer) {
        sessionStorage.setItem(UPDATE_GUARD_KEY, remoteVer);
        forceReloadWithCacheBust(remoteVer);
      }
      return;
    }

    if (manual) {
      // Force fresh reload even if same version when user explicitly taps update
      forceReloadWithCacheBust(remoteVer || APP_VERSION);
    }
  } catch {
    if (manual) {
      forceReloadWithCacheBust(APP_VERSION);
    }
  }
}

if (appVersionEl) {
  appVersionEl.addEventListener('click', () => {
    checkForLatestVersion(true);
  });
}

if (btnCheckUpdate) {
  btnCheckUpdate.addEventListener('click', () => {
    checkForLatestVersion(true);
  });
}

// Clean up cache-busting query params from visible URL if present (keeps standalone URL tidy)
if (window.location.search.includes('_t=')) {
  try {
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete('_t');
    window.history.replaceState(null, '', cleanUrl.toString());
  } catch {
    // Ignore history API issues
  }
}

// Automatically check on startup and whenever returning to the Home Screen PWA
checkForLatestVersion(false);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    checkForLatestVersion(false);
  }
});
window.addEventListener('pageshow', (e) => {
  if (e.persisted) {
    checkForLatestVersion(false);
  }
});

let portraitDismissed = false;
let matchStarted = false;
let layoutEditMode = false;
let wasPausedBeforeEdit = false;
let padWasVisibleBeforeDemo = false;

// Keep simulation paused until user taps "試合開始" so audio unlocks & plays on frame 0 of the match!
engine.paused = true;

function beginMatch({ muteBgm = false, forceBgmOn = false } = {}) {
  if (matchStarted) return;
  matchStarted = true;
  if (startOverlay) {
    startOverlay.classList.remove('visible');
  }
  if (muteBgm) {
    engine.updateConfig({ bgmEnabled: false });
    sfx.setBgmEnabled(false, true);
    syncControlsFromConfig();
    saveConfig(engine.config);
  } else {
    if (forceBgmOn && !engine.config.bgmEnabled) {
      engine.updateConfig({ bgmEnabled: true });
      syncControlsFromConfig();
      saveConfig(engine.config);
    }
    sfx.unlockFromGesture();
    if (engine.config.bgmEnabled) {
      sfx.setBgmEnabled(true, true);
    }
    sfx.playMatchStart();
  }
  engine.paused = false;
  btnPause.textContent = '⏸';
  btnPause.classList.remove('active');
  sfx.setBgmDucking(false);
}

function setDemoMode(enabled) {
  const next = Boolean(enabled);
  if (next && !matchStarted) {
    beginMatch({ forceBgmOn: false });
  }
  if (next && layoutEditMode) {
    setLayoutEditMode(false);
  }

  if (next && !demo.active) {
    padWasVisibleBeforeDemo = touchOverlay.classList.contains('visible');
    touchOverlay.classList.add('visible');
    if (engine.paused) togglePause();
  } else if (!next && demo.active) {
    input.renderExternalInputVisual(null);
    if (!padWasVisibleBeforeDemo && !isTouchCapable) {
      touchOverlay.classList.remove('visible');
    }
  }

  demo.setActive(next);

  if (btnDemo) {
    btnDemo.classList.toggle('active', next);
    btnDemo.textContent = next ? '⏹ 終了' : '🎬 見本';
  }
  if (btnDemoFooter) {
    btnDemoFooter.classList.toggle('btn-primary', next);
    btnDemoFooter.textContent = next ? '⏹ デモ終了' : '🎬 お手本デモ';
  }
  if (demoBanner) {
    demoBanner.classList.toggle('visible', next);
  }
}

function togglePause() {
  if (!matchStarted) {
    beginMatch({ forceBgmOn: false });
    return;
  }
  engine.paused = !engine.paused;
  btnPause.textContent = engine.paused ? '▶' : '⏸';
  btnPause.classList.toggle('active', engine.paused);
  sfx.setBgmDucking(engine.paused);
}

function applyTouchCustomization() {
  touchOverlay.style.setProperty('--pad-opacity', String(engine.config.touchOpacity));
  touchOverlay.style.setProperty('--pad-scale', String(engine.config.touchScale));
  const layout = mergeTouchLayout(engine.config.touchLayout);
  engine.config.touchLayout = layout;

  for (const [key, el] of Object.entries(padElements)) {
    if (!el || !layout[key]) continue;
    el.style.left = `${layout[key].xPct}%`;
    el.style.top = `${layout[key].yPct}%`;
  }
}

function setLayoutEditMode(enabled) {
  layoutEditMode = Boolean(enabled);
  input.setLayoutEditMode(layoutEditMode);
  touchOverlay.classList.toggle('edit-mode', layoutEditMode);
  if (layoutEditBanner) {
    layoutEditBanner.classList.toggle('visible', layoutEditMode);
  }

  if (layoutEditMode) {
    touchOverlay.classList.add('visible');
    settingsDrawer.classList.remove('open');
    wasPausedBeforeEdit = engine.paused;
    if (!engine.paused) togglePause();
  } else {
    if (!wasPausedBeforeEdit && engine.paused) {
      togglePause();
    }
    saveConfig(engine.config);
  }
}

// Drag-to-reposition handlers for touch controls in Layout Edit Mode
function bindPadLayoutDragging() {
  for (const [key, el] of Object.entries(padElements)) {
    if (!el) continue;
    let dragPointerId = null;

    el.addEventListener('pointerdown', (e) => {
      if (!layoutEditMode) return;
      e.preventDefault();
      e.stopPropagation();
      dragPointerId = e.pointerId;
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failures on mobile Safari
      }
      el.classList.add('dragging');
    });

    el.addEventListener('pointermove', (e) => {
      if (!layoutEditMode || e.pointerId !== dragPointerId) return;
      e.preventDefault();
      const rect = touchOverlay.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const xPct = Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100));
      const yPct = Math.max(18, Math.min(92, ((e.clientY - rect.top) / rect.height) * 100));

      engine.config.touchLayout[key] = {
        xPct: Math.round(xPct * 10) / 10,
        yPct: Math.round(yPct * 10) / 10,
      };
      applyTouchCustomization();
    });

    const endDrag = (e) => {
      if (e.pointerId !== dragPointerId) return;
      dragPointerId = null;
      el.classList.remove('dragging');
      saveConfig(engine.config);
    };

    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
    el.addEventListener('lostpointercapture', endDrag);
  }
}

bindPadLayoutDragging();

async function enterLandscapeFullscreen() {
  const root = document.documentElement;
  try {
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      if (root.requestFullscreen) {
        await root.requestFullscreen();
      } else if (root.webkitRequestFullscreen) {
        root.webkitRequestFullscreen();
      }
      if (screen.orientation && typeof screen.orientation.lock === 'function') {
        await screen.orientation.lock('landscape').catch(() => {});
      }
    } else {
      if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    }
  } catch {
    // Graceful fallback on iOS Safari
  }
  scheduleResize();
  updateOrientationPrompt();
}

function updateOrientationPrompt() {
  if (!rotateOverlay) return;
  const isPortrait = window.innerHeight > window.innerWidth;
  const shouldShow = isTouchCapable && isPortrait && !portraitDismissed;
  rotateOverlay.classList.toggle('visible', shouldShow);
}

let resizeTimer = null;
function scheduleResize() {
  renderer.resize(engine.getMap());
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    renderer.resize(engine.getMap());
    updateOrientationPrompt();
  }, 140);
}

// Populate presets
for (const [id, preset] of Object.entries(PRESETS)) {
  const opt = document.createElement('option');
  opt.value = id;
  opt.textContent = preset.label;
  selectPreset.appendChild(opt);
}
presetDesc.textContent = PRESETS.standardArena.description;

// Populate maps
for (const map of Object.values(ARENA_MAPS)) {
  const opt = document.createElement('option');
  opt.value = map.id;
  opt.textContent = map.name;
  selectMap.appendChild(opt);
}

// Populate BGM track selectors (Settings drawer, Top HUD quick bar, and Match Start card)
for (const track of Object.values(BGM_TRACKS)) {
  if (selectBgmTrack) {
    const opt = document.createElement('option');
    opt.value = track.id;
    opt.textContent = track.label;
    selectBgmTrack.appendChild(opt);
  }
  if (selectBgmTrackStart) {
    const opt = document.createElement('option');
    opt.value = track.id;
    opt.textContent = track.label;
    selectBgmTrackStart.appendChild(opt);
  }
  if (selectBgmTrackTop) {
    const opt = document.createElement('option');
    opt.value = track.id;
    opt.textContent = track.shortLabel;
    selectBgmTrackTop.appendChild(opt);
  }
}

// Build sliders dynamically
const sliderElements = new Map();
for (const [containerId, defs] of Object.entries(SLIDER_GROUPS)) {
  const container = document.getElementById(containerId);
  if (!container) continue;

  for (const def of defs) {
    const row = document.createElement('div');
    row.className = 'slider-row';

    const head = document.createElement('div');
    head.className = 'slider-head';

    const label = document.createElement('label');
    label.textContent = def.label;
    label.htmlFor = `slider-${def.key}`;

    const valSpan = document.createElement('span');
    valSpan.className = 'slider-val';

    const range = document.createElement('input');
    range.type = 'range';
    range.id = `slider-${def.key}`;
    range.min = String(def.min);
    range.max = String(def.max);
    range.step = String(def.step);
    range.value = String(engine.config[def.key]);

    valSpan.textContent = formatSliderValue(def.key, engine.config[def.key], def.step, def.unit);

    range.addEventListener('input', () => {
      const num = Number(range.value);
      engine.updateConfig({ [def.key]: num });
      valSpan.textContent = formatSliderValue(def.key, num, def.step, def.unit);
      if (def.key === 'touchOpacity' || def.key === 'touchScale') {
        applyTouchCustomization();
      }
      if (def.key === 'bgmVolume') {
        sfx.setBgmVolume(num);
      }
      if (def.key === 'bgmBpm') {
        sfx.setBgmBpm(num);
      }
      saveConfig(engine.config);
    });

    head.appendChild(label);
    head.appendChild(valSpan);
    row.appendChild(head);
    row.appendChild(range);
    container.appendChild(row);

    sliderElements.set(def.key, { range, valSpan, def });
  }
}

function syncControlsFromConfig() {
  selectMap.value = engine.config.mapId;
  selectSpeed.value = String(engine.config.timeScale);
  selectMoveMode.value = engine.config.moveDirectionMode || '8way';
  selectMoveModeTop.value = engine.config.moveDirectionMode || '8way';
  if (selectCameraMode) {
    selectCameraMode.value = engine.config.cameraMode || 'follow';
  }
  const activeTrack = BGM_TRACKS[engine.config.bgmTrack] ? engine.config.bgmTrack : 'nekketsuBoss';
  if (selectBgmTrack) {
    selectBgmTrack.value = activeTrack;
  }
  if (selectBgmTrackTop) {
    selectBgmTrackTop.value = activeTrack;
  }
  if (selectBgmTrackStart) {
    selectBgmTrackStart.value = activeTrack;
  }
  input.setMoveDirectionMode(engine.config.moveDirectionMode || '8way');
  input.setFixedPad(engine.config.touchFixedPad !== false);
  sfx.setEnabled(engine.config.soundEnabled);
  sfx.setBgmTrack(activeTrack);
  sfx.setBgmEnabled(engine.config.bgmEnabled);
  sfx.setBgmVolume(engine.config.bgmVolume);
  sfx.setBgmBpm(engine.config.bgmBpm);
  if (btnToggleBgm) {
    btnToggleBgm.classList.toggle('active', Boolean(engine.config.bgmEnabled));
    btnToggleBgm.textContent = engine.config.bgmEnabled ? '♪' : '🔇';
  }
  applyTouchCustomization();

  for (const [key, entry] of sliderElements.entries()) {
    const val = engine.config[key];
    entry.range.value = String(val);
    entry.valSpan.textContent = formatSliderValue(key, val, entry.def.step, entry.def.unit);
  }

  document.querySelectorAll('input[type="checkbox"][data-key]').forEach((chk) => {
    const key = chk.dataset.key;
    chk.checked = Boolean(engine.config[key]);
  });
}

// Checkbox bindings
document.querySelectorAll('input[type="checkbox"][data-key]').forEach((chk) => {
  chk.addEventListener('change', () => {
    const key = chk.dataset.key;
    engine.updateConfig({ [key]: chk.checked });
    if (key === 'soundEnabled') {
      sfx.setEnabled(chk.checked);
      if (chk.checked) sfx.unlockFromGesture();
    }
    if (key === 'bgmEnabled') {
      sfx.setBgmEnabled(chk.checked, true);
      if (btnToggleBgm) {
        btnToggleBgm.classList.toggle('active', chk.checked);
        btnToggleBgm.textContent = chk.checked ? '♪' : '🔇';
      }
    }
    if (key === 'touchFixedPad') input.setFixedPad(chk.checked);
    saveConfig(engine.config);
  });
});

document.getElementById('chk-dash-toggle').addEventListener('change', (e) => {
  input.setDashToggleMode(e.target.checked);
});

selectPreset.addEventListener('change', () => {
  const preset = PRESETS[selectPreset.value];
  if (!preset) return;
  presetDesc.textContent = preset.description;
  engine.updateConfig(preset.patch);
  syncControlsFromConfig();
  saveConfig(engine.config);
});

selectMap.addEventListener('change', () => {
  engine.updateConfig({ mapId: selectMap.value });
  renderer.snapCameraToPlayer(engine);
  scheduleResize();
  saveConfig(engine.config);
});

selectSpeed.addEventListener('change', () => {
  engine.updateConfig({ timeScale: Number(selectSpeed.value) });
  saveConfig(engine.config);
});

function handleMoveModeChange(mode) {
  engine.updateConfig({ moveDirectionMode: mode });
  input.setMoveDirectionMode(mode);
  selectMoveMode.value = mode;
  selectMoveModeTop.value = mode;
  saveConfig(engine.config);
}

selectMoveMode.addEventListener('change', () => handleMoveModeChange(selectMoveMode.value));
selectMoveModeTop.addEventListener('change', () => handleMoveModeChange(selectMoveModeTop.value));

if (selectCameraMode) {
  selectCameraMode.addEventListener('change', () => {
    engine.updateConfig({ cameraMode: selectCameraMode.value });
    renderer.snapCameraToPlayer(engine);
    scheduleResize();
    saveConfig(engine.config);
  });
}

function handleBgmTrackChange(trackId, unlockAudio = true) {
  const meta = BGM_TRACKS[trackId] || BGM_TRACKS.nekketsuBoss;
  engine.updateConfig({ bgmTrack: meta.id, bgmBpm: meta.defaultBpm, bgmV10Migrated: true });
  sfx.setBgmTrack(meta.id);
  sfx.setBgmBpm(meta.defaultBpm);
  if (unlockAudio && matchStarted && engine.config.bgmEnabled) {
    sfx.unlockFromGesture();
  }
  syncControlsFromConfig();
  saveConfig(engine.config);
}

if (selectBgmTrack) {
  selectBgmTrack.addEventListener('change', () => handleBgmTrackChange(selectBgmTrack.value, true));
}
if (selectBgmTrackTop) {
  selectBgmTrackTop.addEventListener('change', () => handleBgmTrackChange(selectBgmTrackTop.value, true));
}
if (selectBgmTrackStart) {
  selectBgmTrackStart.addEventListener('change', () => handleBgmTrackChange(selectBgmTrackStart.value, false));
}

document.getElementById('btn-edit-layout').addEventListener('click', () => {
  setLayoutEditMode(true);
});

document.getElementById('btn-layout-done').addEventListener('click', () => {
  setLayoutEditMode(false);
});

function resetTouchLayout() {
  engine.config.touchLayout = cloneDefaultTouchLayout();
  applyTouchCustomization();
  saveConfig(engine.config);
}

document.getElementById('btn-reset-layout').addEventListener('click', resetTouchLayout);
document.getElementById('btn-layout-reset-inline').addEventListener('click', resetTouchLayout);

document.getElementById('btn-force-ws').addEventListener('click', () => {
  sfx.unlock();
  engine.forceCastWS();
});

btnPause.addEventListener('click', () => togglePause());

if (btnDemo) {
  btnDemo.addEventListener('click', () => {
    sfx.unlock();
    setDemoMode(!demo.active);
  });
}
if (btnDemoFooter) {
  btnDemoFooter.addEventListener('click', () => {
    sfx.unlock();
    setDemoMode(!demo.active);
  });
}
if (btnDemoStop) {
  btnDemoStop.addEventListener('click', () => setDemoMode(false));
}

document.getElementById('btn-step').addEventListener('click', () => {
  if (!engine.paused) togglePause();
  const stepInput = demo.active ? demo.computeInput(engine) : input.getState();
  if (demo.active) input.renderExternalInputVisual(stepInput);
  engine.stepOneFrame(stepInput);
  renderer.render(engine, demo.active ? demo.guide : null);
  updateHud();
});

document.getElementById('btn-reset').addEventListener('click', () => {
  engine.reset(true);
  renderer.snapCameraToPlayer(engine);
  updateHud(true);
});

document.getElementById('btn-toggle-touch').addEventListener('click', () => {
  touchOverlay.classList.toggle('visible');
});

if (btnToggleBgm) {
  btnToggleBgm.addEventListener('click', () => {
    const next = !engine.config.bgmEnabled;
    engine.updateConfig({ bgmEnabled: next });
    sfx.setBgmEnabled(next, true);
    syncControlsFromConfig();
    saveConfig(engine.config);
  });
}

// Tap Tempo button so user can match exact original track BPM in 3-4 taps
const btnTapTempo = document.getElementById('btn-tap-tempo');
if (btnTapTempo) {
  let tapTimes = [];
  btnTapTempo.addEventListener('click', () => {
    const now = performance.now();
    if (tapTimes.length > 0 && now - tapTimes[tapTimes.length - 1] > 1800) {
      tapTimes = [];
    }
    tapTimes.push(now);
    if (tapTimes.length > 6) tapTimes.shift();

    if (tapTimes.length >= 2) {
      let sum = 0;
      for (let i = 1; i < tapTimes.length; i++) {
        sum += tapTimes[i] - tapTimes[i - 1];
      }
      const avgMs = sum / (tapTimes.length - 1);
      const bpm = Math.max(100, Math.min(200, Math.round(60000 / avgMs)));
      engine.updateConfig({ bgmBpm: bpm });
      sfx.setBgmBpm(bpm);
      syncControlsFromConfig();
      saveConfig(engine.config);
      btnTapTempo.textContent = `🥁 タップ計測中: ${bpm} BPM`;
    } else {
      btnTapTempo.textContent = '🥁 リズムに合わせて連続タップ…';
    }
  });
}

if (btnFullscreen) {
  btnFullscreen.addEventListener('click', () => {
    enterLandscapeFullscreen();
  });
}

if (btnRotateLandscape) {
  btnRotateLandscape.addEventListener('click', async () => {
    portraitDismissed = true;
    updateOrientationPrompt();
    await enterLandscapeFullscreen();
  });
}

if (btnDismissRotate) {
  btnDismissRotate.addEventListener('click', () => {
    portraitDismissed = true;
    updateOrientationPrompt();
    scheduleResize();
  });
}

if (btnStartMatch) {
  btnStartMatch.addEventListener('click', () => beginMatch({ muteBgm: false, forceBgmOn: true }));
}

if (btnStartMuted) {
  btnStartMuted.addEventListener('click', () => beginMatch({ muteBgm: true }));
}

// Allow PC users to start immediately with Enter or Space on the start overlay
window.addEventListener('keydown', (e) => {
  if (!matchStarted && (e.code === 'Enter' || e.code === 'Space')) {
    e.preventDefault();
    beginMatch({ muteBgm: false, forceBgmOn: true });
  }
});

document.getElementById('btn-toggle-drawer').addEventListener('click', () => {
  if (layoutEditMode) setLayoutEditMode(false);
  settingsDrawer.classList.toggle('open');
});

document.getElementById('btn-close-drawer').addEventListener('click', () => {
  settingsDrawer.classList.remove('open');
});

document.getElementById('btn-export-json').addEventListener('click', async () => {
  const txt = JSON.stringify(engine.config, null, 2);
  jsonBox.value = txt;
  try {
    await navigator.clipboard.writeText(txt);
  } catch {
    // Fallback: user can copy directly from textarea
  }
});

document.getElementById('btn-import-json').addEventListener('click', () => {
  try {
    const parsed = JSON.parse(jsonBox.value);
    engine.updateConfig({
      ...DEFAULT_CONFIG,
      ...parsed,
      touchLayout: mergeTouchLayout(parsed.touchLayout),
    });
    syncControlsFromConfig();
    renderer.snapCameraToPlayer(engine);
    scheduleResize();
    saveConfig(engine.config);
  } catch {
    alert('JSONの形式が正しくありません。');
  }
});

document.getElementById('btn-reset-defaults').addEventListener('click', () => {
  engine.updateConfig({
    ...DEFAULT_CONFIG,
    touchLayout: cloneDefaultTouchLayout(),
  });
  engine.reset(true);
  syncControlsFromConfig();
  renderer.snapCameraToPlayer(engine);
  scheduleResize();
  saveConfig(engine.config);
});

let lastRenderedAttempts = -1;

function updateHud(forceHistory = false) {
  const s = engine.stats;
  hudStreak.textContent = `${s.currentStreak} (Best ${s.bestStreak})`;
  const rate = s.totalAttempts > 0 ? Math.round((s.perfectDodges / s.totalAttempts) * 100) : 0;
  hudRate.textContent = `${rate}% (${s.perfectDodges}/${s.totalAttempts})`;

  if (s.lastMargin === null) {
    hudMargin.textContent = '--';
    hudMargin.className = '';
  } else if (s.lastMargin > 0) {
    hudMargin.textContent = `+${s.lastMargin.toFixed(2)}t`;
    hudMargin.className = 'accent-green';
  } else {
    hudMargin.textContent = `${s.lastMargin.toFixed(2)}t`;
    hudMargin.className = 'accent-red';
  }

  const ailmentPct = Math.round(engine.player.ailment);
  hudAilment.textContent = engine.player.stunTimer > 0 ? '浮き!' : `浮き ${ailmentPct}%`;
  hudAilment.className =
    engine.player.stunTimer > 0 || ailmentPct >= 70
      ? 'gt-unit-stat accent-red'
      : 'gt-unit-stat accent-amber';
  if (barPlayerAilment) {
    barPlayerAilment.style.width = `${Math.min(100, ailmentPct)}%`;
  }

  // Daisy WS Charge Bar & State
  const d = engine.daisy;
  const cdRatio =
    d.state !== 'IDLE'
      ? 1
      : 1 - Math.min(1, d.wsCooldown / Math.max(0.1, engine.config.wsCooldownSec));
  if (barDaisyWs) {
    barDaisyWs.style.width = `${Math.round(cdRatio * 100)}%`;
    barDaisyWs.classList.toggle('ready', cdRatio >= 0.999);
  }
  if (hudDaisyCd) {
    if (d.state !== 'IDLE') {
      hudDaisyCd.textContent = 'WS発動中!';
    } else if (d.wsCooldown <= 0) {
      hudDaisyCd.textContent = 'WS READY';
    } else {
      hudDaisyCd.textContent = `CD ${d.wsCooldown.toFixed(1)}s`;
    }
  }
  if (hudDaisyState) {
    const stateLabels = {
      IDLE: '追跡中',
      STARTUP: '予兆!',
      LEAP: '跳躍中!',
      ACTIVE: '氷柱展開!',
      RECOVERY: '硬直',
    };
    const baseLabel = stateLabels[d.state] || d.state;
    hudDaisyState.textContent = d.defBuffTimer > 0 ? `${baseLabel} · DEF+25%` : baseLabel;
  }
  if (hudLagBadge) {
    hudLagBadge.textContent =
      engine.config.networkLagMs > 0 ? `LAG ${engine.config.networkLagMs}ms` : 'LAG OFF';
  }
  if (bottomLagReadout) {
    bottomLagReadout.textContent = `ネットワーク遅延時間: ${engine.config.networkLagMs}ms`;
  }
  if (demo.active && demoStatusText) {
    demoStatusText.textContent = `DEMO: ${demo.statusText}`;
  }

  if (forceHistory || s.totalAttempts !== lastRenderedAttempts) {
    lastRenderedAttempts = s.totalAttempts;
    historyStrip.innerHTML = '';
    for (const item of s.history.slice(0, 6)) {
      const pill = document.createElement('span');
      pill.className = `hist-pill ${item.result}`;
      const label =
        item.result === 'PERFECT'
          ? '回避'
          : item.result === 'GRAZE'
            ? `かすり(${item.hits})`
            : `被弾(${item.hits})`;
      pill.textContent = `#${item.id} ${label}`;
      historyStrip.appendChild(pill);
    }
  }
}

syncControlsFromConfig();
renderer.snapCameraToPlayer(engine);
scheduleResize();
updateOrientationPrompt();
updateHud(true);

window.addEventListener('resize', () => {
  scheduleResize();
  updateOrientationPrompt();
});
window.addEventListener('orientationchange', () => {
  scheduleResize();
  updateOrientationPrompt();
});
document.addEventListener('fullscreenchange', () => scheduleResize());
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', () => scheduleResize());
}

// Main loop
let lastTime = performance.now();
let hudTick = 0;

function loop(now) {
  const dt = (now - lastTime) / 1000;
  lastTime = now;

  const activeInput = demo.active ? demo.computeInput(engine) : input.getState();
  if (demo.active) {
    input.renderExternalInputVisual(activeInput);
  }
  engine.advance(dt, activeInput);
  renderer.render(engine, demo.active ? demo.guide : null);

  hudTick++;
  if (hudTick % 6 === 0) {
    updateHud();
  }

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
