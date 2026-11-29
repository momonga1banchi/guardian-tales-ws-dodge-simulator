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
    this.fixedPad = true;
    this.layoutEditMode = false;

    // Unified active control tracking:
    // Keys are prefixed ('t:<touchId>' for Touch Events, 'p:<pointerId>' for Mouse/Pen Pointer Events)
    // Using native Touch Events on touchscreens avoids iOS Safari's notorious setPointerCapture / pointerup drop bug.
    this.joyActiveId = null;
    this.joyOriginX = 0; // local (unscaled) px inside joyZone
    this.joyOriginY = 0;
    this.joyX = 0;
    this.joyY = 0;
    this.joyMaxRadius = 46;
    this.joyDeadzone = 7;

    this.dashActiveIds = new Set();
    this.attackActiveIds = new Set();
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
    this.bindGlobalSafetyRelease();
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

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') {
        this.keys.clear();
        this.directionKeyOrder = [];
        this.resetTouch();
      }
    });
  }

  // Global self-healing listeners so stuck touches/pointers are structurally impossible
  bindGlobalSafetyRelease() {
    // Reconcile against actual OS touch list on every touchmove/touchend/touchcancel
    const reconcileTouches = (e) => {
      if (this.layoutEditMode) return;
      const liveIds = new Set();
      for (let i = 0; i < e.touches.length; i++) {
        liveIds.add(`t:${e.touches[i].identifier}`);
      }

      // Update active joystick touch if it's still down, or release immediately if gone
      if (this.joyActiveId && this.joyActiveId.startsWith('t:')) {
        if (!liveIds.has(this.joyActiveId)) {
          this.releaseJoy(this.joyActiveId);
        } else if (e.type === 'touchmove') {
          for (let i = 0; i < e.touches.length; i++) {
            const t = e.touches[i];
            if (`t:${t.identifier}` === this.joyActiveId) {
              this.moveJoyFromClientPoint(t.clientX, t.clientY);
              break;
            }
          }
        }
      }

      // Release any dash / attack touches that are no longer on screen
      for (const id of [...this.dashActiveIds]) {
        if (id.startsWith('t:') && !liveIds.has(id)) {
          this.releaseDash(id);
        }
      }
      for (const id of [...this.attackActiveIds]) {
        if (id.startsWith('t:') && !liveIds.has(id)) {
          this.releaseAttack(id);
        }
      }

      // If zero fingers remain on screen, guarantee clean state
      if (e.touches.length === 0) {
        if (this.joyActiveId && this.joyActiveId.startsWith('t:')) {
          this.releaseJoy(this.joyActiveId);
        }
        if (this.dashActiveIds.size > 0) {
          for (const id of [...this.dashActiveIds]) {
            if (id.startsWith('t:')) this.releaseDash(id);
          }
        }
        if (this.attackActiveIds.size > 0) {
          for (const id of [...this.attackActiveIds]) {
            if (id.startsWith('t:')) this.releaseAttack(id);
          }
        }
      }
    };

    window.addEventListener('touchmove', reconcileTouches, { passive: true });
    window.addEventListener('touchend', reconcileTouches, { passive: true });
    window.addEventListener('touchcancel', reconcileTouches, { passive: true });

    // Global mouse/pen pointer tracking & cleanup
    window.addEventListener('pointermove', (e) => {
      if (this.layoutEditMode || e.pointerType === 'touch') return;
      const pid = `p:${e.pointerId}`;
      if (this.joyActiveId === pid) {
        if (e.buttons === 0) {
          this.releaseJoy(pid);
          return;
        }
        this.moveJoyFromClientPoint(e.clientX, e.clientY);
      }
    });

    const onGlobalPointerEnd = (e) => {
      if (e.pointerType === 'touch') return;
      const pid = `p:${e.pointerId}`;
      this.releaseJoy(pid);
      this.releaseDash(pid);
      this.releaseAttack(pid);
    };

    window.addEventListener('pointerup', onGlobalPointerEnd);
    window.addEventListener('pointercancel', onGlobalPointerEnd);
  }

  isTypingInInput(el) {
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  }

  clientToLocalJoy(clientX, clientY) {
    const rect = this.joyZoneEl.getBoundingClientRect();
    const baseW = this.joyZoneEl.offsetWidth || rect.width || 138;
    const baseH = this.joyZoneEl.offsetHeight || rect.height || 138;
    const scaleX = rect.width > 0 ? rect.width / baseW : 1;
    const scaleY = rect.height > 0 ? rect.height / baseH : 1;
    return {
      x: (clientX - rect.left) / scaleX,
      y: (clientY - rect.top) / scaleY,
      baseW,
      baseH,
    };
  }

  startJoy(id, clientX, clientY) {
    // Always allow a fresh press on the joystick pad to take over (prevents permanent lockouts)
    this.joyActiveId = id;
    const pt = this.clientToLocalJoy(clientX, clientY);

    if (this.fixedPad) {
      this.joyOriginX = pt.baseW / 2;
      this.joyOriginY = pt.baseH / 2;
      this.applyJoyDelta(pt.x - this.joyOriginX, pt.y - this.joyOriginY);
    } else {
      this.joyOriginX = pt.x;
      this.joyOriginY = pt.y;
      this.joyX = 0;
      this.joyY = 0;
      this.updateJoystickVisual(0, 0, true);
    }
  }

  moveJoyFromClientPoint(clientX, clientY) {
    if (!this.joyZoneEl) return;
    const pt = this.clientToLocalJoy(clientX, clientY);
    this.applyJoyDelta(pt.x - this.joyOriginX, pt.y - this.joyOriginY);
  }

  releaseJoy(id) {
    if (this.joyActiveId !== id) return;
    this.joyActiveId = null;
    this.joyX = 0;
    this.joyY = 0;
    this.updateJoystickVisual(0, 0, false);
  }

  pressDash(id) {
    if (this.dashToggleMode) {
      this.touchDashToggle = !this.touchDashToggle;
      if (this.dashBtnEl) this.dashBtnEl.classList.toggle('active', this.touchDashToggle);
    } else {
      this.dashActiveIds.add(id);
      this.touchDash = this.dashActiveIds.size > 0;
      if (this.dashBtnEl) this.dashBtnEl.classList.toggle('active', this.touchDash);
    }
  }

  releaseDash(id) {
    if (!this.dashActiveIds.has(id)) return;
    this.dashActiveIds.delete(id);
    if (!this.dashToggleMode) {
      this.touchDash = this.dashActiveIds.size > 0;
      if (this.dashBtnEl) this.dashBtnEl.classList.toggle('active', this.touchDash);
    }
  }

  pressAttack(id) {
    this.attackActiveIds.add(id);
    this.touchAttack = this.attackActiveIds.size > 0;
    if (this.attackBtnEl) this.attackBtnEl.classList.toggle('active', this.touchAttack);
  }

  releaseAttack(id) {
    if (!this.attackActiveIds.has(id)) return;
    this.attackActiveIds.delete(id);
    this.touchAttack = this.attackActiveIds.size > 0;
    if (this.attackBtnEl) this.attackBtnEl.classList.toggle('active', this.touchAttack);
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
      // Native Touch Events for rock-solid iOS/Android multi-touch
      joyZone.addEventListener(
        'touchstart',
        (e) => {
          if (this.layoutEditMode) return;
          e.preventDefault();
          const t = e.changedTouches[0];
          if (!t) return;
          this.startJoy(`t:${t.identifier}`, t.clientX, t.clientY);
        },
        { passive: false }
      );

      joyZone.addEventListener(
        'touchmove',
        (e) => {
          if (this.layoutEditMode) return;
          e.preventDefault();
        },
        { passive: false }
      );

      // Mouse / Pen Pointer Events (ignore touch here to prevent double-handling)
      joyZone.addEventListener('pointerdown', (e) => {
        if (this.layoutEditMode || e.pointerType === 'touch') return;
        e.preventDefault();
        try {
          joyZone.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture errors
        }
        this.startJoy(`p:${e.pointerId}`, e.clientX, e.clientY);
      });

      joyZone.addEventListener('lostpointercapture', (e) => {
        if (e.pointerType === 'touch') return;
        this.releaseJoy(`p:${e.pointerId}`);
      });
    }

    if (dashBtn) {
      dashBtn.addEventListener(
        'touchstart',
        (e) => {
          if (this.layoutEditMode) return;
          e.preventDefault();
          for (let i = 0; i < e.changedTouches.length; i++) {
            this.pressDash(`t:${e.changedTouches[i].identifier}`);
          }
        },
        { passive: false }
      );

      dashBtn.addEventListener('pointerdown', (e) => {
        if (this.layoutEditMode || e.pointerType === 'touch') return;
        e.preventDefault();
        this.pressDash(`p:${e.pointerId}`);
      });
    }

    if (attackBtn) {
      attackBtn.addEventListener(
        'touchstart',
        (e) => {
          if (this.layoutEditMode) return;
          e.preventDefault();
          for (let i = 0; i < e.changedTouches.length; i++) {
            this.pressAttack(`t:${e.changedTouches[i].identifier}`);
          }
        },
        { passive: false }
      );

      attackBtn.addEventListener('pointerdown', (e) => {
        if (this.layoutEditMode || e.pointerType === 'touch') return;
        e.preventDefault();
        this.pressAttack(`p:${e.pointerId}`);
      });
    }

    if (forceWsBtn) {
      forceWsBtn.addEventListener(
        'touchstart',
        (e) => {
          if (this.layoutEditMode) return;
          e.preventDefault();
          if (this.callbacks.onForceCast) this.callbacks.onForceCast();
        },
        { passive: false }
      );

      forceWsBtn.addEventListener('pointerdown', (e) => {
        if (this.layoutEditMode || e.pointerType === 'touch') return;
        e.preventDefault();
        if (this.callbacks.onForceCast) this.callbacks.onForceCast();
      });
    }
  }

  setDashToggleMode(enabled) {
    this.dashToggleMode = Boolean(enabled);
    this.dashActiveIds.clear();
    this.touchDash = false;
    this.touchDashToggle = false;
    if (this.dashBtnEl) this.dashBtnEl.classList.remove('active');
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
    this.joyActiveId = null;
    this.joyX = 0;
    this.joyY = 0;
    this.dashActiveIds.clear();
    this.attackActiveIds.clear();
    this.touchDash = false;
    this.touchAttack = false;
    this.updateJoystickVisual(0, 0, false);
    if (this.dashBtnEl && !this.touchDashToggle) this.dashBtnEl.classList.remove('active');
    if (this.attackBtnEl) this.attackBtnEl.classList.remove('active');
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
