const DIRECTION_KEY_MAP = {
  KeyW: { x: 0, y: -1 },
  ArrowUp: { x: 0, y: -1 },
  KeyS: { x: 0, y: 1 },
  ArrowDown: { x: 0, y: 1 },
  KeyA: { x: -1, y: 0 },
  ArrowLeft: { x: -1, y: 0 },
  KeyD: { x: 1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
};

function snapVector(x, y, mode) {
  const len = Math.hypot(x, y);
  if (len < 1e-4) return { x: 0, y: 0 };

  if (mode === 'free') {
    return { x, y };
  }

  const step = mode === '4way' ? Math.PI / 2 : Math.PI / 4;
  const angle = Math.atan2(y, x);
  const snapped = Math.round(angle / step) * step;
  return {
    x: Math.cos(snapped),
    y: Math.sin(snapped),
  };
}

export class InputManager {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.keys = new Set();
    this.directionKeyOrder = [];
    this.moveDirectionMode = '8way'; // 'free' | '8way' | '4way'
    this.fixedPad = true; // Fixed pad on map (matches Guardian Tales default)
    this.layoutEditMode = false;

    // Virtual joystick state (touch/pointer)
    this.joyPointerId = null;
    this.joyOriginX = 0;
    this.joyOriginY = 0;
    this.joyX = 0;
    this.joyY = 0;
    this.joyMaxRadius = 46;
    this.joyDeadzone = 7;

    // Touch action buttons
    this.touchDash = false;
    this.touchDashToggle = false;
    this.touchAttack = false;
    this.dashToggleMode = false;

    this.joyZoneEl = null;
    this.joyBaseEl = null;
    this.joyKnobEl = null;
    this.dashBtnEl = null;
    this.attackBtnEl = null;

    this.bindKeyboard();
  }

  setMoveDirectionMode(mode) {
    if (mode === 'free' || mode === '8way' || mode === '4way') {
      this.moveDirectionMode = mode;
      this.syncJoystickModeClass();
    }
  }

  setFixedPad(fixed) {
    this.fixedPad = Boolean(fixed);
    this.resetTouch();
  }

  setLayoutEditMode(enabled) {
    this.layoutEditMode = Boolean(enabled);
    if (this.layoutEditMode) {
      this.resetTouch();
    }
  }

  syncJoystickModeClass() {
    if (!this.joyBaseEl) return;
    this.joyBaseEl.classList.remove('mode-free', 'mode-8way', 'mode-4way');
    this.joyBaseEl.classList.add(`mode-${this.moveDirectionMode}`);
  }

  bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (this.isTypingInInput(e.target) || this.layoutEditMode) return;
      const code = e.code;

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }

      if (!this.keys.has(code)) {
        this.keys.add(code);
        if (DIRECTION_KEY_MAP[code]) {
          this.directionKeyOrder = this.directionKeyOrder.filter((k) => k !== code);
          this.directionKeyOrder.push(code);
        }
        if (code === 'KeyF' && this.callbacks.onForceCast) this.callbacks.onForceCast();
        if (code === 'KeyR' && this.callbacks.onReset) this.callbacks.onReset();
        if (code === 'KeyP' && this.callbacks.onTogglePause) this.callbacks.onTogglePause();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (DIRECTION_KEY_MAP[e.code]) {
        this.directionKeyOrder = this.directionKeyOrder.filter((k) => k !== e.code);
      }
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.directionKeyOrder = [];
      this.resetTouch();
    });
  }

  isTypingInInput(el) {
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  }

  applyJoyDelta(dx, dy) {
    const dist = Math.hypot(dx, dy);
    if (dist <= this.joyDeadzone) {
      this.joyX = 0;
      this.joyY = 0;
      this.updateJoystickVisual(dx * 0.45, dy * 0.45, true);
      return;
    }

    const clamped = Math.min(dist, this.joyMaxRadius);
    const angle = Math.atan2(dy, dx);
    const rawX = (Math.cos(angle) * clamped) / this.joyMaxRadius;
    const rawY = (Math.sin(angle) * clamped) / this.joyMaxRadius;
    const snapped = snapVector(rawX, rawY, this.moveDirectionMode);

    this.joyX = snapped.x;
    this.joyY = snapped.y;

    if (this.moveDirectionMode === 'free') {
      this.updateJoystickVisual(rawX * this.joyMaxRadius, rawY * this.joyMaxRadius, true);
    } else {
      const visualRadius = Math.max(clamped, this.joyMaxRadius * 0.72);
      this.updateJoystickVisual(snapped.x * visualRadius, snapped.y * visualRadius, true);
    }
  }

  bindTouchControls({ joyZone, joyBase, joyKnob, dashBtn, attackBtn, forceWsBtn }) {
    this.joyZoneEl = joyZone;
    this.joyBaseEl = joyBase;
    this.joyKnobEl = joyKnob;
    this.dashBtnEl = dashBtn;
    this.attackBtnEl = attackBtn;
    this.syncJoystickModeClass();

    if (joyZone) {
      joyZone.addEventListener('pointerdown', (e) => {
        if (this.layoutEditMode || this.joyPointerId !== null) return;
        e.preventDefault();
        joyZone.setPointerCapture(e.pointerId);
        this.joyPointerId = e.pointerId;
        const rect = joyZone.getBoundingClientRect();

        if (this.fixedPad) {
          this.joyOriginX = rect.width / 2;
          this.joyOriginY = rect.height / 2;
          const cx = e.clientX - rect.left;
          const cy = e.clientY - rect.top;
          this.applyJoyDelta(cx - this.joyOriginX, cy - this.joyOriginY);
        } else {
          this.joyOriginX = e.clientX - rect.left;
          this.joyOriginY = e.clientY - rect.top;
          this.joyX = 0;
          this.joyY = 0;
          this.updateJoystickVisual(0, 0, true);
        }
      });

      joyZone.addEventListener('pointermove', (e) => {
        if (this.layoutEditMode || e.pointerId !== this.joyPointerId) return;
        e.preventDefault();
        const rect = joyZone.getBoundingClientRect();
        const cx = e.clientX - rect.left;
        const cy = e.clientY - rect.top;
        this.applyJoyDelta(cx - this.joyOriginX, cy - this.joyOriginY);
      });

      const endJoy = (e) => {
        if (e.pointerId !== this.joyPointerId) return;
        this.joyPointerId = null;
        this.joyX = 0;
        this.joyY = 0;
        this.updateJoystickVisual(0, 0, false);
      };

      joyZone.addEventListener('pointerup', endJoy);
      joyZone.addEventListener('pointercancel', endJoy);
    }

    if (dashBtn) {
      dashBtn.addEventListener('pointerdown', (e) => {
        if (this.layoutEditMode) return;
        e.preventDefault();
        dashBtn.setPointerCapture(e.pointerId);
        if (this.dashToggleMode) {
          this.touchDashToggle = !this.touchDashToggle;
          dashBtn.classList.toggle('active', this.touchDashToggle);
        } else {
          this.touchDash = true;
          dashBtn.classList.add('active');
        }
      });
      const endDash = () => {
        if (!this.dashToggleMode) {
          this.touchDash = false;
          dashBtn.classList.remove('active');
        }
      };
      dashBtn.addEventListener('pointerup', endDash);
      dashBtn.addEventListener('pointercancel', endDash);
    }

    if (attackBtn) {
      attackBtn.addEventListener('pointerdown', (e) => {
        if (this.layoutEditMode) return;
        e.preventDefault();
        attackBtn.setPointerCapture(e.pointerId);
        this.touchAttack = true;
        attackBtn.classList.add('active');
      });
      const endAtk = () => {
        this.touchAttack = false;
        attackBtn.classList.remove('active');
      };
      attackBtn.addEventListener('pointerup', endAtk);
      attackBtn.addEventListener('pointercancel', endAtk);
    }

    if (forceWsBtn) {
      forceWsBtn.addEventListener('pointerdown', (e) => {
        if (this.layoutEditMode) return;
        e.preventDefault();
        if (this.callbacks.onForceCast) this.callbacks.onForceCast();
      });
    }
  }

  setDashToggleMode(enabled) {
    this.dashToggleMode = Boolean(enabled);
    this.touchDash = false;
    this.touchDashToggle = false;
  }

  updateJoystickVisual(offsetX, offsetY, active) {
    if (!this.joyBaseEl || !this.joyKnobEl) return;
    if (active) {
      this.joyBaseEl.classList.add('active');
      if (this.fixedPad) {
        this.joyBaseEl.style.left = '50%';
        this.joyBaseEl.style.top = '50%';
      } else {
        this.joyBaseEl.style.left = `${this.joyOriginX}px`;
        this.joyBaseEl.style.top = `${this.joyOriginY}px`;
      }
      this.joyKnobEl.style.transform = `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px))`;
    } else {
      this.joyBaseEl.classList.remove('active');
      this.joyBaseEl.style.left = '50%';
      this.joyBaseEl.style.top = '50%';
      this.joyKnobEl.style.transform = 'translate(-50%, -50%)';
    }
  }

  renderExternalInputVisual(extInput) {
    if (!extInput) {
      this.updateJoystickVisual(0, 0, false);
      if (this.dashBtnEl) this.dashBtnEl.classList.remove('active');
      if (this.attackBtnEl) this.attackBtnEl.classList.remove('active');
      return;
    }
    const mag = Math.hypot(extInput.moveX || 0, extInput.moveY || 0);
    if (mag > 0.05) {
      const r = this.joyMaxRadius * 0.78;
      this.updateJoystickVisual((extInput.moveX / mag) * r, (extInput.moveY / mag) * r, true);
    } else {
      this.updateJoystickVisual(0, 0, false);
    }
    if (this.dashBtnEl) this.dashBtnEl.classList.toggle('active', Boolean(extInput.dash));
    if (this.attackBtnEl) this.attackBtnEl.classList.toggle('active', Boolean(extInput.attack));
  }

  resetTouch() {
    this.joyPointerId = null;
    this.joyX = 0;
    this.joyY = 0;
    this.touchDash = false;
    this.touchAttack = false;
    this.updateJoystickVisual(0, 0, false);
  }

  getKeyboardMoveVector() {
    if (this.moveDirectionMode === '4way') {
      for (let i = this.directionKeyOrder.length - 1; i >= 0; i--) {
        const code = this.directionKeyOrder[i];
        if (this.keys.has(code) && DIRECTION_KEY_MAP[code]) {
          return DIRECTION_KEY_MAP[code];
        }
      }
      return { x: 0, y: 0 };
    }

    let kx = 0;
    let ky = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) ky -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) ky += 1;

    if (kx === 0 && ky === 0) return { x: 0, y: 0 };
    const len = Math.hypot(kx, ky);
    return { x: kx / len, y: ky / len };
  }

  getState() {
    if (this.layoutEditMode) {
      return { moveX: 0, moveY: 0, dash: false, attack: false };
    }

    const kb = this.getKeyboardMoveVector();
    let moveX = kb.x;
    let moveY = kb.y;

    if (moveX === 0 && moveY === 0) {
      moveX = this.joyX;
      moveY = this.joyY;
    }

    const kbDash =
      this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('Space');
    const kbAttack = this.keys.has('KeyJ') || this.keys.has('KeyK');

    return {
      moveX,
      moveY,
      dash: kbDash || this.touchDash || this.touchDashToggle,
      attack: kbAttack || this.touchAttack,
    };
  }
}
