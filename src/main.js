import { APP_VERSION, ARENA_MAPS, DEFAULT_CONFIG, PRESETS, STORAGE_KEY } from './config.js';
import { DodgeSimulationEngine } from './engine.js';
import { ArenaRenderer } from './renderer.js';
import { InputManager } from './input.js';
import { SoundFX } from './audio.js';

const SLIDER_GROUPS = {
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

function loadSavedConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CONFIG };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_CONFIG, ...parsed };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

function saveConfig(cfg) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage quota errors
  }
}

function formatSliderValue(val, step, unit) {
  const decimals = step < 0.1 ? 2 : step < 1 ? 1 : 0;
  return `${Number(val).toFixed(decimals)}${unit}`;
}

const config = loadSavedConfig();
const sfx = new SoundFX();
sfx.setEnabled(config.soundEnabled);

const canvas = document.getElementById('arena-canvas');
const renderer = new ArenaRenderer(canvas);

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
    updateHud(true);
  },
  onTogglePause: () => togglePause(),
});

// Touch controls setup
const touchOverlay = document.getElementById('touch-overlay');
input.bindTouchControls({
  joyZone: document.getElementById('joy-zone'),
  joyBase: document.getElementById('joy-base'),
  joyKnob: document.getElementById('joy-knob'),
  dashBtn: document.getElementById('touch-dash'),
  attackBtn: document.getElementById('touch-atk'),
  forceWsBtn: document.getElementById('touch-force-ws'),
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
const historyStrip = document.getElementById('history-strip');
const btnPause = document.getElementById('btn-pause');
const btnFullscreen = document.getElementById('btn-fullscreen');
const rotateOverlay = document.getElementById('rotate-overlay');
const btnRotateLandscape = document.getElementById('btn-rotate-landscape');
const btnDismissRotate = document.getElementById('btn-dismiss-rotate');
const selectSpeed = document.getElementById('select-speed');
const selectMoveMode = document.getElementById('select-move-mode');
const selectMoveModeTop = document.getElementById('select-move-mode-top');
const selectPreset = document.getElementById('select-preset');
const presetDesc = document.getElementById('preset-desc');
const selectMap = document.getElementById('select-map');
const settingsDrawer = document.getElementById('settings-drawer');
const jsonBox = document.getElementById('json-box');
const appVersionEl = document.getElementById('app-version');
if (appVersionEl) {
  appVersionEl.textContent = APP_VERSION;
}

let portraitDismissed = false;

function togglePause() {
  engine.paused = !engine.paused;
  btnPause.textContent = engine.paused ? '▶' : '⏸';
  btnPause.classList.toggle('active', engine.paused);
}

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
    // Fallback gracefully on iOS Safari where fullscreen/orientation lock may be restricted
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

    valSpan.textContent = formatSliderValue(engine.config[def.key], def.step, def.unit);

    range.addEventListener('input', () => {
      const num = Number(range.value);
      engine.updateConfig({ [def.key]: num });
      valSpan.textContent = formatSliderValue(num, def.step, def.unit);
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
  input.setMoveDirectionMode(engine.config.moveDirectionMode || '8way');
  sfx.setEnabled(engine.config.soundEnabled);

  for (const [key, entry] of sliderElements.entries()) {
    const val = engine.config[key];
    entry.range.value = String(val);
    entry.valSpan.textContent = formatSliderValue(val, entry.def.step, entry.def.unit);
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
    if (key === 'soundEnabled') sfx.setEnabled(chk.checked);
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
  renderer.resize(engine.getMap());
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

document.getElementById('btn-force-ws').addEventListener('click', () => {
  sfx.unlock();
  engine.forceCastWS();
});

btnPause.addEventListener('click', () => togglePause());

document.getElementById('btn-step').addEventListener('click', () => {
  if (!engine.paused) togglePause();
  engine.stepOneFrame(input.getState());
  renderer.render(engine);
  updateHud();
});

document.getElementById('btn-reset').addEventListener('click', () => {
  engine.reset(true);
  updateHud(true);
});

document.getElementById('btn-toggle-touch').addEventListener('click', () => {
  touchOverlay.classList.toggle('visible');
});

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

document.getElementById('btn-toggle-drawer').addEventListener('click', () => {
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
    engine.updateConfig({ ...DEFAULT_CONFIG, ...parsed });
    syncControlsFromConfig();
    renderer.resize(engine.getMap());
    saveConfig(engine.config);
  } catch {
    alert('JSONの形式が正しくありません。');
  }
});

document.getElementById('btn-reset-defaults').addEventListener('click', () => {
  engine.updateConfig({ ...DEFAULT_CONFIG });
  engine.reset(true);
  syncControlsFromConfig();
  renderer.resize(engine.getMap());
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

  engine.advance(dt, input.getState());
  renderer.render(engine);

  hudTick++;
  if (hudTick % 6 === 0) {
    updateHud();
  }

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
