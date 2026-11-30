function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export class ArenaRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = window.devicePixelRatio || 1;
    this.viewW = 800;
    this.viewH = 450;
    this.tileSize = 56;
    this.offsetX = 0;
    this.offsetY = 0;
    this.hudBottomY = 66;

    // Smooth camera world position (in tiles)
    this.camX = null;
    this.camY = null;
    this.lastMapId = null;
  }

  resize(map) {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    this.viewW = Math.max(280, Math.floor(rect.width));
    this.viewH = Math.max(220, Math.floor(rect.height));

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.viewW * this.dpr);
    this.canvas.height = Math.floor(this.viewH * this.dpr);
    this.canvas.style.width = `${this.viewW}px`;
    this.canvas.style.height = `${this.viewH}px`;

    const isCompactLandscape = this.viewH <= 540 && this.viewW > this.viewH;
    const isNarrowPortrait = this.viewW <= 640 && this.viewH > this.viewW;
    this.hudBottomY = isCompactLandscape ? 50 : isNarrowPortrait ? 92 : 70;

    if (map) {
      this.lastMapId = map.id;
    }
  }

  snapCameraToPlayer(engine) {
    this.camX = engine.player.x;
    this.camY = engine.player.y;
  }

  updateCamera(engine) {
    const map = engine.getMap();
    const cfg = engine.config;
    const viewW = this.viewW;
    const viewH = this.viewH;

    if (this.lastMapId !== map.id || this.camX === null || this.camY === null) {
      this.lastMapId = map.id;
      this.camX = engine.player.x;
      this.camY = engine.player.y;
    }

    if (cfg.cameraMode === 'overview') {
      const topPad = this.hudBottomY + 4;
      const bottomPad = 14;
      const sidePad = 14;
      const availW = Math.max(120, viewW - sidePad * 2);
      const availH = Math.max(120, viewH - topPad - bottomPad);
      this.tileSize = Math.max(18, Math.floor(Math.min(availW / map.width, availH / map.height)));
      this.offsetX = Math.floor((viewW - map.width * this.tileSize) / 2);
      this.offsetY = Math.floor(topPad + (availH - map.height * this.tileSize) / 2);
      return;
    }

    // Authentic Guardian Tales camera scale: ~9.8 tiles tall, >=16.5 tiles wide (matches real Arena screenshots)
    const zoom = clamp(cfg.cameraZoom || 1.0, 0.6, 1.45);
    const baseTile = Math.min(viewH / 9.8, viewW / 16.5);
    this.tileSize = Math.max(20, baseTile * zoom);

    // Smooth follow toward player (slightly biased towards Daisy when close so both stay framed)
    const p = engine.player;
    const d = engine.getVisualDaisy();
    const dx = d.x - p.x;
    const dy = d.y - p.y;
    const dist = Math.hypot(dx, dy);
    const lookBias = dist < 7 ? 0.14 : 0.06;
    const desiredCamX = p.x + dx * lookBias;
    const desiredCamY = p.y + dy * lookBias;

    if (Math.hypot(desiredCamX - this.camX, desiredCamY - this.camY) > 6) {
      this.camX = desiredCamX;
      this.camY = desiredCamY;
    } else {
      this.camX += (desiredCamX - this.camX) * 0.14;
      this.camY += (desiredCamY - this.camY) * 0.14;
    }

    const halfVisibleW = viewW / (2 * this.tileSize);
    const halfVisibleH = viewH / (2 * this.tileSize);
    const borderMargin = 1.15; // Show warm arena wooden border at edges

    if (map.width + borderMargin * 2 <= halfVisibleW * 2) {
      this.camX = map.width / 2;
    } else {
      this.camX = clamp(
        this.camX,
        halfVisibleW - borderMargin,
        map.width + borderMargin - halfVisibleW
      );
    }

    if (map.height + borderMargin * 2 <= halfVisibleH * 2) {
      this.camY = map.height / 2;
    } else {
      this.camY = clamp(
        this.camY,
        halfVisibleH - borderMargin,
        map.height + borderMargin - halfVisibleH
      );
    }

    this.offsetX = viewW / 2 - this.camX * this.tileSize;
    this.offsetY = viewH / 2 - this.camY * this.tileSize;
  }

  toScreenX(tileX) {
    return this.offsetX + tileX * this.tileSize;
  }

  toScreenY(tileY) {
    return this.offsetY + tileY * this.tileSize;
  }

  render(engine, demoGuide = null) {
    const map = engine.getMap();
    const cfg = engine.config;
    const ctx = this.ctx;

    this.updateCamera(engine);

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const viewW = this.viewW;
    const viewH = this.viewH;

    // Outer stadium dark stone backdrop
    ctx.fillStyle = '#252126';
    ctx.fillRect(0, 0, viewW, viewH);

    // Arena floor, wooden rim, stone tiles, and central crimson carpet
    this.drawFloor(ctx, map);

    // Obstacles (stone pillars / walls)
    this.drawObstacles(ctx, map);

    // Movement trails
    if (cfg.showTrails) {
      this.drawTrails(ctx, engine);
    }

    const visualDaisy = engine.getVisualDaisy();
    const trueDaisy = engine.daisy;

    // Range ring around Daisy
    if (cfg.showRangeRing) {
      this.drawRangeRings(ctx, visualDaisy, cfg);
    }

    // Landing prediction & forward hitbox preview
    if (
      cfg.showLandingMarker &&
      (visualDaisy.state === 'STARTUP' || visualDaisy.state === 'LEAP')
    ) {
      this.drawLandingPreview(ctx, visualDaisy, cfg);
    }

    // Lag ghost (where Daisy's client sees the player)
    if (cfg.showLagGhost && cfg.networkLagMs > 0 && cfg.lagAffectsTargetPos) {
      this.drawLagGhost(ctx, engine);
    }

    // Active multi-hit ice pillar pulses
    this.drawPulses(ctx, engine, cfg);

    // Entities sorted by Y for crisp 2.5D depth
    const drawList = [
      { y: engine.player.y, fn: () => this.drawPlayer(ctx, engine, cfg) },
      { y: visualDaisy.y, fn: () => this.drawDaisy(ctx, visualDaisy, trueDaisy, cfg) },
    ];
    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) item.fn();

    // Demo Mode visual teaching arrows (Attack Axis vs Recommended Human Dodge Direction)
    if (demoGuide) {
      this.drawDemoGuide(ctx, engine, visualDaisy, demoGuide);
    }

    // Floating feedback texts
    this.drawFloatingTexts(ctx, engine);

    // Off-screen Daisy direction arrow (crucial in follow-camera mode on large maps)
    this.drawOffscreenIndicator(ctx, visualDaisy, viewW, viewH);

    // Pause / Slow-mo watermark
    if (engine.paused) {
      this.drawStatusBadge(ctx, viewW, 'PAUSED (P で再開 / +1f でコマ送り)', '#ffd166');
    } else if (cfg.timeScale < 0.99) {
      this.drawStatusBadge(ctx, viewW, `SLOW MOTION ${cfg.timeScale.toFixed(2)}x`, '#58d0ff');
    }

    ctx.restore();
  }

  drawFloor(ctx, map) {
    const ts = this.tileSize;
    const x0 = this.offsetX;
    const y0 = this.offsetY;
    const w = map.width * ts;
    const h = map.height * ts;

    // Outer stadium audience ledge / dark wall frame
    const rim = ts * 0.65;
    ctx.fillStyle = '#3b3338';
    ctx.fillRect(x0 - rim * 2.2, y0 - rim * 2.2, w + rim * 4.4, h + rim * 4.4);

    // Warm wooden arena parapet border (inspired by Guardian Tales Arena)
    ctx.fillStyle = '#8b5e34';
    ctx.fillRect(x0 - rim, y0 - rim, w + rim * 2, h + rim * 2);

    ctx.strokeStyle = '#5a3a1e';
    ctx.lineWidth = 3;
    ctx.strokeRect(x0 - rim, y0 - rim, w + rim * 2, h + rim * 2);

    // Subtle wooden plank lines along left/right/top/bottom rails
    ctx.strokeStyle = 'rgba(55, 32, 14, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let ty = 0; ty <= map.height; ty++) {
      const sy = y0 + ty * ts;
      ctx.moveTo(x0 - rim, sy);
      ctx.lineTo(x0, sy);
      ctx.moveTo(x0 + w, sy);
      ctx.lineTo(x0 + w + rim, sy);
    }
    for (let tx = 0; tx <= map.width; tx++) {
      const sx = x0 + tx * ts;
      ctx.moveTo(sx, y0 - rim);
      ctx.lineTo(sx, y0);
      ctx.moveTo(sx, y0 + h);
      ctx.lineTo(sx, y0 + h + rim);
    }
    ctx.stroke();

    // Base Arena cream stone tiles (only iterate visible tiles for performance)
    const minTx = Math.max(0, Math.floor(-this.offsetX / ts) - 1);
    const maxTx = Math.min(map.width - 1, Math.ceil((this.viewW - this.offsetX) / ts) + 1);
    const minTy = Math.max(0, Math.floor(-this.offsetY / ts) - 1);
    const maxTy = Math.min(map.height - 1, Math.ceil((this.viewH - this.offsetY) / ts) + 1);

    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const even = (tx + ty) % 2 === 0;
        ctx.fillStyle = even ? '#d8ceb7' : '#cfc4ab';
        ctx.fillRect(x0 + tx * ts, y0 + ty * ts, ts + 0.5, ts + 0.5);
      }
    }

    // Tile grout grid lines
    ctx.strokeStyle = 'rgba(130, 114, 88, 0.38)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (let tx = minTx; tx <= maxTx + 1; tx++) {
      const sx = Math.round(x0 + tx * ts) + 0.5;
      ctx.moveTo(sx, y0 + minTy * ts);
      ctx.lineTo(sx, y0 + (maxTy + 1) * ts);
    }
    for (let ty = minTy; ty <= maxTy + 1; ty++) {
      const sy = Math.round(y0 + ty * ts) + 0.5;
      ctx.moveTo(x0 + minTx * ts, sy);
      ctx.lineTo(x0 + (maxTx + 1) * ts, sy);
    }
    ctx.stroke();

    // Central crimson Arena carpet with golden ornamental frame (matching GT screenshot)
    if (map.carpet) {
      const cx = this.toScreenX(map.carpet.x);
      const cy = this.toScreenY(map.carpet.y);
      const cw = map.carpet.w * ts;
      const ch = map.carpet.h * ts;

      ctx.fillStyle = '#8b2424';
      ctx.fillRect(cx, cy, cw, ch);

      // Subtle inner tile reference grid on carpet so distance stays measurable
      ctx.strokeStyle = 'rgba(255, 220, 160, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let gx = 1; gx < map.carpet.w; gx++) {
        const sx = cx + gx * ts;
        ctx.moveTo(sx, cy);
        ctx.lineTo(sx, cy + ch);
      }
      for (let gy = 1; gy < map.carpet.h; gy++) {
        const sy = cy + gy * ts;
        ctx.moveTo(cx, sy);
        ctx.lineTo(cx + cw, sy);
      }
      ctx.stroke();

      // Outer crimson border & gold double frame
      ctx.strokeStyle = '#5c1414';
      ctx.lineWidth = 3;
      ctx.strokeRect(cx, cy, cw, ch);

      const inset1 = Math.max(4, ts * 0.12);
      const inset2 = Math.max(8, ts * 0.24);
      ctx.strokeStyle = '#d49d35';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(cx + inset1, cy + inset1, cw - inset1 * 2, ch - inset1 * 2);
      ctx.lineWidth = 1.2;
      ctx.strokeRect(cx + inset2, cy + inset2, cw - inset2 * 2, ch - inset2 * 2);

      // Corner squares on gold trim
      const cornerSz = inset2 - inset1 + 5;
      ctx.strokeRect(cx + inset1, cy + inset1, cornerSz, cornerSz);
      ctx.strokeRect(cx + cw - inset1 - cornerSz, cy + inset1, cornerSz, cornerSz);
      ctx.strokeRect(cx + inset1, cy + ch - inset1 - cornerSz, cornerSz, cornerSz);
      ctx.strokeRect(cx + cw - inset1 - cornerSz, cy + ch - inset1 - cornerSz, cornerSz, cornerSz);
    }

    // Inner arena wall shadow line
    ctx.strokeStyle = '#5a3a1e';
    ctx.lineWidth = 3;
    ctx.strokeRect(x0, y0, w, h);
  }

  drawObstacles(ctx, map) {
    const ts = this.tileSize;
    for (const obs of map.obstacles) {
      const sx = this.toScreenX(obs.x);
      const sy = this.toScreenY(obs.y);
      const sw = obs.w * ts;
      const sh = obs.h * ts;

      // Ground drop shadow
      ctx.fillStyle = 'rgba(18, 12, 10, 0.36)';
      ctx.fillRect(sx + 5, sy + 7, sw, sh);

      // Stone pedestal base
      ctx.fillStyle = '#757572';
      ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeStyle = '#434340';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx, sy, sw, sh);

      // Raised carved stone monument / roof top (2.5D top-down look matching GT pillars)
      const capLift = Math.max(6, ts * 0.22);
      const pad = Math.max(3, ts * 0.08);
      ctx.fillStyle = '#979893';
      ctx.fillRect(sx + pad * 0.5, sy - capLift, sw - pad, sh - capLift * 0.2);

      ctx.strokeStyle = '#535450';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx + pad * 0.5, sy - capLift, sw - pad, sh - capLift * 0.2);

      // Top ridge highlight
      ctx.fillStyle = '#b4b6b0';
      ctx.fillRect(sx + pad * 1.6, sy - capLift + pad, sw - pad * 3.2, Math.max(5, sh * 0.28));
    }
  }

  drawTrails(ctx, engine) {
    const pTrail = engine.player.trail;
    if (pTrail.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < pTrail.length; i++) {
        const prev = pTrail[i - 1];
        const curr = pTrail[i];
        const alpha = (i / pTrail.length) * 0.55;
        ctx.strokeStyle = curr.dash
          ? `rgba(22, 196, 127, ${alpha})`
          : `rgba(52, 144, 220, ${alpha * 0.7})`;
        ctx.lineWidth = curr.dash ? 4.5 : 2.5;
        ctx.beginPath();
        ctx.moveTo(this.toScreenX(prev.x), this.toScreenY(prev.y));
        ctx.lineTo(this.toScreenX(curr.x), this.toScreenY(curr.y));
        ctx.stroke();
      }
      ctx.restore();
    }

    const dTrail = engine.daisy.trail;
    if (dTrail.length > 1) {
      ctx.save();
      for (let i = 1; i < dTrail.length; i++) {
        const prev = dTrail[i - 1];
        const curr = dTrail[i];
        const alpha = (i / dTrail.length) * 0.5;
        ctx.strokeStyle = `rgba(62, 195, 255, ${alpha})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(this.toScreenX(prev.x), this.toScreenY(prev.y) - prev.z * this.tileSize * 0.45);
        ctx.lineTo(this.toScreenX(curr.x), this.toScreenY(curr.y) - curr.z * this.tileSize * 0.45);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawRangeRings(ctx, visualDaisy, cfg) {
    const sx = this.toScreenX(visualDaisy.x);
    const sy = this.toScreenY(visualDaisy.y);
    const ts = this.tileSize;

    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle =
      visualDaisy.wsCooldown <= 0
        ? 'rgba(0, 180, 255, 0.52)'
        : 'rgba(40, 55, 85, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, cfg.aiCastMaxRange * ts, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawLandingPreview(ctx, visualDaisy, cfg) {
    const ts = this.tileSize;
    const landSx = this.toScreenX(visualDaisy.targetX);
    const landSy = this.toScreenY(visualDaisy.targetY);
    const hitCx = visualDaisy.targetX + Math.cos(visualDaisy.facing) * cfg.wsForwardOffset;
    const hitCy = visualDaisy.targetY + Math.sin(visualDaisy.facing) * cfg.wsForwardOffset;
    const hitSx = this.toScreenX(hitCx);
    const hitSy = this.toScreenY(hitCy);
    const maxRadius = cfg.wsBaseRadius + Math.max(0, cfg.wsHitCount - 1) * cfg.wsExpandPerHit;

    ctx.save();

    // Leap trajectory line
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = 'rgba(0, 220, 255, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(this.toScreenX(visualDaisy.x), this.toScreenY(visualDaisy.y));
    ctx.lineTo(landSx, landSy);
    ctx.stroke();

    // Max expansion AoE preview (high contrast on both stone & crimson carpet)
    ctx.setLineDash([5, 4]);
    ctx.fillStyle = 'rgba(255, 48, 86, 0.14)';
    ctx.strokeStyle = '#ffeb6b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(hitSx, hitSy, maxRadius * ts, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // First-hit AoE preview
    ctx.setLineDash([]);
    ctx.strokeStyle = '#5ce6ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hitSx, hitSy, cfg.wsBaseRadius * ts, 0, Math.PI * 2);
    ctx.stroke();

    // Landing crosshair
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(landSx - 7, landSy);
    ctx.lineTo(landSx + 7, landSy);
    ctx.moveTo(landSx, landSy - 7);
    ctx.lineTo(landSx, landSy + 7);
    ctx.stroke();

    ctx.restore();
  }

  drawLagGhost(ctx, engine) {
    const ghost = engine.getLaggedPlayerPosition();
    const p = engine.player;
    const ts = this.tileSize;
    const gx = this.toScreenX(ghost.x);
    const gy = this.toScreenY(ghost.y);
    const px = this.toScreenX(p.x);
    const py = this.toScreenY(p.y);

    if (Math.hypot(gx - px, gy - py) < 2) return;

    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = 'rgba(255, 224, 102, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(gx, gy);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 224, 102, 0.22)';
    ctx.strokeStyle = '#241b00';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(gx, gy, engine.config.playerRadius * ts, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.font = '800 10px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#141414';
    ctx.fillText(`LAG ${engine.config.networkLagMs}ms`, gx + 1, gy - engine.config.playerRadius * ts - 5);
    ctx.fillStyle = '#ffe066';
    ctx.fillText(`LAG ${engine.config.networkLagMs}ms`, gx, gy - engine.config.playerRadius * ts - 6);
    ctx.restore();
  }

  drawPulses(ctx, engine, cfg) {
    const ts = this.tileSize;
    for (const pulse of engine.activePulses) {
      const t = pulse.age / pulse.duration;
      const alpha = Math.max(0, 1 - t);
      const sx = this.toScreenX(pulse.x);
      const sy = this.toScreenY(pulse.y);
      const rPx = pulse.radius * ts;

      ctx.save();

      // Ice shockwave fill
      const fillCol = pulse.didHit
        ? `rgba(255, 58, 92, ${alpha * 0.4})`
        : `rgba(80, 214, 255, ${alpha * 0.32})`;
      ctx.fillStyle = fillCol;
      ctx.beginPath();
      ctx.arc(sx, sy, rPx, 0, Math.PI * 2);
      ctx.fill();

      // High-contrast hitbox ring
      if (cfg.showHitboxes) {
        ctx.strokeStyle = `rgba(12, 22, 36, ${alpha * 0.8})`;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(sx, sy, rPx, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = pulse.didHit
          ? `rgba(255, 92, 118, ${alpha})`
          : `rgba(145, 240, 255, ${alpha})`;
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }

      // Stylized erupting ice pillars
      const pillarCount = 9 + pulse.hitIndex * 3;
      const pop = Math.sin(Math.min(1, t * 2.4) * Math.PI * 0.5);
      for (let i = 0; i < pillarCount; i++) {
        const ang = (i / pillarCount) * Math.PI * 2 + pulse.facing + pulse.hitIndex * 0.45;
        const dist = rPx * (0.72 + (i % 2) * 0.22);
        const ix = sx + Math.cos(ang) * dist;
        const iy = sy + Math.sin(ang) * dist;
        const h = ts * (0.46 + (i % 3) * 0.14) * pop * alpha;
        const w = ts * 0.15;

        ctx.fillStyle = `rgba(210, 248, 255, ${alpha * 0.92})`;
        ctx.strokeStyle = `rgba(28, 120, 180, ${alpha * 0.8})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(ix, iy - h);
        ctx.lineTo(ix - w, iy + 2);
        ctx.lineTo(ix + w, iy + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  drawPlayer(ctx, engine, cfg) {
    const p = engine.player;
    const ts = this.tileSize;
    const sx = this.toScreenX(p.x);
    const sy = this.toScreenY(p.y);
    const liftY = p.airborneZ * ts * 0.65;
    const rPx = cfg.playerRadius * ts;

    ctx.save();

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 3, rPx * 0.96, rPx * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();

    // Exact hurtbox outline
    if (cfg.showHitboxes) {
      ctx.strokeStyle = '#0e1a14';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(sx, sy, rPx, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = p.hitFlashTimer > 0 ? '#ff5d73' : '#4ef0a3';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    // Dash wind ring
    if (p.isDashing && p.stunTimer <= 0) {
      ctx.strokeStyle = 'rgba(78, 240, 163, 0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy - liftY, rPx * 1.16, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Character body
    const bodyColor =
      p.hitFlashTimer > 0
        ? '#ff4d6d'
        : p.stunTimer > 0
          ? '#ff8599'
          : p.isAttacking
            ? '#f59f00'
            : '#20c997';

    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.arc(sx, sy - liftY, rPx * 0.86, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#0f211a';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = '#eafff5';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Facing pointer
    const fx = sx + Math.cos(p.facing) * rPx * 0.92;
    const fy = sy - liftY + Math.sin(p.facing) * rPx * 0.92;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#11221b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(fx, fy, Math.max(3.5, rPx * 0.22), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Nameplate
    ctx.font = '800 11px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0b101b';
    ctx.fillText('YOU', sx + 1, sy - liftY + rPx + 15);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('YOU', sx, sy - liftY + rPx + 14);

    // Overhead ailment bar
    if (p.ailment > 0 || p.stunTimer > 0) {
      const barW = Math.max(42, ts * 1.05);
      const barH = 6;
      const bx = sx - barW / 2;
      const by = sy - liftY - rPx - 16;

      ctx.fillStyle = 'rgba(10, 14, 22, 0.9)';
      ctx.fillRect(bx - 1.5, by - 1.5, barW + 3, barH + 3);

      const ratio = Math.min(1, p.ailment / 100);
      ctx.fillStyle = p.stunTimer > 0 ? '#ff4d6d' : '#ffb347';
      ctx.fillRect(bx, by, barW * ratio, barH);
    }

    ctx.restore();
  }

  drawDaisy(ctx, visualDaisy, trueDaisy, cfg) {
    const d = visualDaisy;
    const ts = this.tileSize;
    const sx = this.toScreenX(d.x);
    const sy = this.toScreenY(d.y);
    const rPx = cfg.daisyRadius * ts;
    const liftY = d.z * ts * 0.55;
    const airScale = 1 + d.z * 0.14;

    ctx.save();

    // Ground shadow
    const shadowScale = Math.max(0.55, 1 - d.z * 0.22);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 3, rPx * shadowScale, rPx * 0.58 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Startup wind-up cue
    if (d.state === 'STARTUP') {
      const p = Math.min(1, d.stateFrame / Math.max(1, cfg.wsStartupFrames));
      ctx.strokeStyle = `rgba(0, 225, 255, ${0.5 + p * 0.5})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(sx, sy, rPx * (1.9 - p * 0.65), 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = '900 18px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#081320';
      ctx.fillText('!', sx + 1, sy - rPx - 19);
      ctx.fillStyle = '#7de6ff';
      ctx.fillText('!', sx, sy - rPx - 20);
    }

    // Icicle Baron +25% DEF barrier bubble (echoing the blue shield aura in GT)
    if (d.defBuffTimer > 0) {
      ctx.fillStyle = 'rgba(110, 205, 255, 0.18)';
      ctx.strokeStyle = 'rgba(165, 232, 255, 0.85)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(sx, sy - liftY, rPx * 1.28 * airScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Body
    const crouchY = d.state === 'STARTUP' ? 3 : 0;
    const bodyY = sy - liftY + crouchY;
    const bodyR = rPx * 0.9 * airScale;

    ctx.fillStyle = d.state === 'LEAP' || d.state === 'ACTIVE' ? '#38c7ff' : '#2575e6';
    ctx.beginPath();
    ctx.arc(sx, bodyY, bodyR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#0b1c36';
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.strokeStyle = '#dcf7ff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Icicle Baron blade/shield directional indicator
    const dirX = Math.cos(d.facing);
    const dirY = Math.sin(d.facing);
    ctx.strokeStyle = '#0c2138';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx + dirX * bodyR * 0.4, bodyY + dirY * bodyR * 0.4);
    ctx.lineTo(sx + dirX * bodyR * 1.48, bodyY + dirY * bodyR * 1.48);
    ctx.stroke();

    ctx.strokeStyle = '#c4f4ff';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Nameplate
    ctx.font = '800 11px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#081220';
    ctx.fillText('DAISY', sx + 1, sy + rPx + 15);
    ctx.fillStyle = '#d6f5ff';
    ctx.fillText('DAISY', sx, sy + rPx + 14);

    // Overhead WS cooldown bar
    const barW = Math.max(44, ts * 1.1);
    const barH = 5.5;
    const bx = sx - barW / 2;
    const by = bodyY - bodyR - 15;
    const cdRatio =
      d.state !== 'IDLE'
        ? 1
        : 1 - Math.min(1, d.wsCooldown / Math.max(0.1, cfg.wsCooldownSec));

    ctx.fillStyle = 'rgba(10, 14, 22, 0.9)';
    ctx.fillRect(bx - 1.5, by - 1.5, barW + 3, barH + 3);
    ctx.fillStyle = cdRatio >= 0.999 ? '#7de6ff' : '#4a85d6';
    ctx.fillRect(bx, by, barW * cdRatio, barH);

    // True Daisy lag-offset debug ring when visual cue is delayed
    if (cfg.showHitboxes && cfg.lagAffectsVisualCue && cfg.networkLagMs > 0) {
      const tx = this.toScreenX(trueDaisy.x);
      const ty = this.toScreenY(trueDaisy.y);
      if (Math.hypot(tx - sx, ty - sy) > 3) {
        ctx.strokeStyle = 'rgba(255, 77, 109, 0.7)';
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(tx, ty, rPx * 0.85, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    ctx.restore();
  }

  drawOffscreenIndicator(ctx, visualDaisy, viewW, viewH) {
    const sx = this.toScreenX(visualDaisy.x);
    const sy = this.toScreenY(visualDaisy.y);
    const margin = 28;
    const minY = this.hudBottomY + 12;

    if (sx >= margin && sx <= viewW - margin && sy >= minY && sy <= viewH - margin) {
      return;
    }

    const cx = viewW / 2;
    const cy = (viewH + minY) / 2;
    const ang = Math.atan2(sy - cy, sx - cx);
    const ix = clamp(sx, margin, viewW - margin);
    const iy = clamp(sy, minY + 14, viewH - margin);

    ctx.save();
    ctx.translate(ix, iy);

    // Badge pill
    ctx.fillStyle = visualDaisy.wsCooldown <= 0 ? 'rgba(255, 77, 109, 0.92)' : 'rgba(24, 52, 92, 0.9)';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Direction triangle
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(3, -5);
    ctx.lineTo(3, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.font = '800 9px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText('DSY', -3, 3);
    ctx.restore();
  }

  drawArrowVector(ctx, x1, y1, x2, y2, color, lineWidth = 3.5, headLen = 12, dashed = false) {
    const ang = Math.atan2(y2 - y1, x2 - x1);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (dashed) ctx.setLineDash([7, 5]);

    // Dark outline for high contrast over both stone floor & red carpet
    ctx.strokeStyle = 'rgba(6, 10, 18, 0.82)';
    ctx.lineWidth = lineWidth + 3;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(6, 10, 18, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(ang - 0.48), y2 - headLen * Math.sin(ang - 0.48));
    ctx.lineTo(x2 - headLen * Math.cos(ang + 0.48), y2 - headLen * Math.sin(ang + 0.48));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawDemoGuide(ctx, engine, visualDaisy, guide) {
    const ts = this.tileSize;
    const px = this.toScreenX(engine.player.x);
    const py = this.toScreenY(engine.player.y);
    const dx = this.toScreenX(visualDaisy.x);
    const dy = this.toScreenY(visualDaisy.y);

    if (!guide.dodgeDir) return;

    if (guide.isThreat) {
      // 1. Enemy WS Attack Direction Axis (crimson-orange arrow from Daisy)
      const atkLen = ts * 2.3;
      const ax2 = dx + Math.cos(guide.attackAngle) * atkLen;
      const ay2 = dy + Math.sin(guide.attackAngle) * atkLen;
      this.drawArrowVector(ctx, dx, dy, ax2, ay2, '#ff6b81', 3.4, 12, true);

      // Small "攻撃方向" tag near arrow tip
      ctx.save();
      ctx.font = '800 10.5px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(10, 12, 20, 0.9)';
      ctx.strokeText('攻撃方向', ax2, ay2 - 8);
      ctx.fillStyle = '#ff9aa8';
      ctx.fillText('攻撃方向', ax2, ay2 - 8);
      ctx.restore();

      // 2. Recommended Steady Human Dodge Direction (bright emerald arrow from Player)
      const dodgeLen = ts * 2.15;
      const gx2 = px + guide.dodgeDir.x * dodgeLen;
      const gy2 = py + guide.dodgeDir.y * dodgeLen;
      const arrowColor = guide.phase === 'REACT' ? '#ffd166' : '#3bf29c';
      this.drawArrowVector(ctx, px, py, gx2, gy2, arrowColor, 4.4, 14, false);

      // 3. Crisp floating teaching pill above Player
      const label = guide.relationLabel || `${guide.arrowGlyph} 回避`;
      ctx.save();
      ctx.font = '800 11.5px ui-sans-serif, system-ui, sans-serif';
      const tw = ctx.measureText(label).width;
      const pw = tw + 16;
      const ph = 22;
      const bx = px - pw / 2;
      const by = py - ts * 1.15 - ph;
      ctx.fillStyle = 'rgba(8, 18, 28, 0.9)';
      ctx.strokeStyle = arrowColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(bx, by, pw, ph, 11);
      } else {
        ctx.rect(bx, by, pw, ph);
      }
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = arrowColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, px, by + ph / 2 + 0.5);
      ctx.restore();
    } else {
      // Subtle calm movement guide arrow during neutral spacing
      const moveLen = ts * 1.35;
      const gx2 = px + guide.dodgeDir.x * moveLen;
      const gy2 = py + guide.dodgeDir.y * moveLen;
      this.drawArrowVector(ctx, px, py, gx2, gy2, 'rgba(92, 230, 180, 0.65)', 2.4, 9, true);
    }
  }

  drawFloatingTexts(ctx, engine) {
    ctx.save();
    ctx.textAlign = 'center';
    for (const ft of engine.floatingTexts) {
      const alpha = Math.max(0, 1 - ft.age / ft.duration);
      const sx = this.toScreenX(ft.x);
      const sy = this.toScreenY(ft.y);
      const fontSize = Math.round(13.5 * ft.scale);
      ctx.font = `900 ${fontSize}px ui-sans-serif, system-ui, sans-serif`;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(8, 12, 20, 0.9)';
      ctx.strokeText(ft.text, sx, sy);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, sx, sy);
    }
    ctx.restore();
  }

  drawStatusBadge(ctx, viewW, text, color) {
    ctx.save();
    ctx.font = '700 12px ui-sans-serif, system-ui, sans-serif';
    const w = ctx.measureText(text).width + 22;
    const x = (viewW - w) / 2;
    const y = (this.hudBottomY || 66) + 6;
    ctx.fillStyle = 'rgba(10, 16, 28, 0.88)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, 26, 6);
    } else {
      ctx.rect(x, y, w, 26);
    }
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, viewW / 2, y + 13);
    ctx.restore();
  }
}
