export class InputManager {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.keys = new Set();

    // Virtual joystick state (touch/pointer)
    this.joyPointerId = null;
    this.joyOriginX = 0;
    this.joyOriginY = 0;
    this.joyX = 0; // -1..1
    this.joyY = 0; // -1..1
    this.joyMaxRadius = 46;

    // Touch action buttons
    this.touchDash = false;
    this.touchDashToggle = false;
    this.touchAttack = false;
    this.dashToggleMode = false;

    this.joyZoneEl = null;
    this.joyBaseEl = null;
    this.joyKnobEl = null;

    this.bindKeyboard();
  }

  bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (this.isTypingInInput(e.target)) return;
      const code = e.code;

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }

      if (!this.keys.has(code)) {
        this.keys.add(code);
        if (code === 'KeyF' && this.callbacks.onForceCast) this.callbacks.onForceCast();
        if (code === 'KeyR' && this.callbacks.onReset) this.callbacks.onReset();
        if (code === 'KeyP' && this.callbacks.onTogglePause) this.callbacks.onTogglePause();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.resetTouch();
    });
  }

  isTypingInInput(el) {
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  }

  bindTouchControls({ joyZone, joyBase, joyKnob, dashBtn, attackBtn, forceWsBtn }) {
    this.joyZoneEl = joyZone;
    this.joyBaseEl = joyBase;
    this.joyKnobEl = joyKnob;

    if (joyZone) {
      joyZone.addEventListener('pointerdown', (e) => {
        if (this.joyPointerId !== null) return;
        e.preventDefault();
        joyZone.setPointerCapture(e.pointerId);
        this.joyPointerId = e.pointerId;
        const rect = joyZone.getBoundingClientRect();
        this.joyOriginX = e.clientX - rect.left;
        this.joyOriginY = e.clientY - rect.top;
        this.joyX = 0;
        this.joyY = 0;
        this.updateJoystickVisual(0, 0, true);
      });

      joyZone.addEventListener('pointermove', (e) => {
        if (e.pointerId !== this.joyPointerId) return;
        e.preventDefault();
        const rect = joyZone.getBoundingClientRect();
        const cx = e.clientX - rect.left;
        const cy = e.clientY - rect.top;
        const dx = cx - this.joyOriginX;
        const dy = cy - this.joyOriginY;
        const dist = Math.hypot(dx, dy);
        const clamped = Math.min(dist, this.joyMaxRadius);
        const angle = Math.atan2(dy, dx);
        const nx = dist > 4 ? (Math.cos(angle) * clamped) / this.joyMaxRadius : 0;
        const ny = dist > 4 ? (Math.sin(angle) * clamped) / this.joyMaxRadius : 0;
        this.joyX = nx;
        this.joyY = ny;
        this.updateJoystickVisual(nx * this.joyMaxRadius, ny * this.joyMaxRadius, true);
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
      this.joyBaseEl.style.left = `${this.joyOriginX}px`;
      this.joyBaseEl.style.top = `${this.joyOriginY}px`;
      this.joyKnobEl.style.transform = `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px))`;
    } else {
      this.joyBaseEl.classList.remove('active');
      this.joyBaseEl.style.left = '50%';
      this.joyBaseEl.style.top = '50%';
      this.joyKnobEl.style.transform = 'translate(-50%, -50%)';
    }
  }

  resetTouch() {
    this.joyPointerId = null;
    this.joyX = 0;
    this.joyY = 0;
    this.touchDash = false;
    this.touchAttack = false;
    this.updateJoystickVisual(0, 0, false);
  }

  getState() {
    let kx = 0;
    let ky = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) ky -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) ky += 1;

    let moveX = kx;
    let moveY = ky;
    if (kx !== 0 || ky !== 0) {
      const len = Math.hypot(kx, ky);
      moveX /= len;
      moveY /= len;
    } else {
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
