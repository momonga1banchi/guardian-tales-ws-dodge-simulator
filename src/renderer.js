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

    // Character sprite animation state
    this.animTick = 0;
    this.lastEngineFrame = -1;
    this.playerWalkPhase = 0;
    this.daisyWalkPhase = 0;
    this.playerFaceSign = 1;
    this.daisyFaceSign = -1;
    this.playerSpeedNorm = 0;
    this.daisySpeedNorm = 0;
    this.prevPlayerX = null;
    this.prevPlayerY = null;
    this.prevDaisyX = null;
    this.prevDaisyY = null;
    this.tauntTimer = 0;
    this.lastPerfectDodges = 0;
    this.dustParticles = [];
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

    this.updateCharacterAnimations(engine, visualDaisy);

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

    // Run/stomp dust particles behind feet
    this.drawDustParticles(ctx);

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

  updateCharacterAnimations(engine, visualDaisy) {
    const p = engine.player;
    const d = visualDaisy;
    const frameAdvanced = engine.frameCount !== this.lastEngineFrame;

    if (this.prevPlayerX === null) {
      this.prevPlayerX = p.x;
      this.prevPlayerY = p.y;
      this.prevDaisyX = d.x;
      this.prevDaisyY = d.y;
      this.lastPerfectDodges = engine.stats.perfectDodges;
    }

    // Track horizontal facing with clean hysteresis (prevents flickering on pure vertical runs)
    const pCos = Math.cos(p.facing);
    if (pCos > 0.15) this.playerFaceSign = 1;
    else if (pCos < -0.15) this.playerFaceSign = -1;

    const dCos = Math.cos(d.facing);
    if (dCos > 0.15) this.daisyFaceSign = 1;
    else if (dCos < -0.15) this.daisyFaceSign = -1;

    if (!frameAdvanced) return;
    const deltaFrames = clamp(engine.frameCount - this.lastEngineFrame, 1, 6);
    this.lastEngineFrame = engine.frameCount;
    this.animTick += deltaFrames;

    // Celebrate Perfect Dodge with extra-smug taunt face!
    if (engine.stats.perfectDodges > this.lastPerfectDodges) {
      this.tauntTimer = 85;
    }
    this.lastPerfectDodges = engine.stats.perfectDodges;
    if (this.tauntTimer > 0) this.tauntTimer = Math.max(0, this.tauntTimer - deltaFrames);

    // Player movement speed & walk cycle
    const pMove = Math.hypot(p.x - this.prevPlayerX, p.y - this.prevPlayerY);
    const pVel = Math.hypot(p.vx, p.vy);
    const pNorm = clamp(Math.max(pVel / 5.0, (pMove / deltaFrames) * 14), 0, 1.35);
    this.playerSpeedNorm += (pNorm - this.playerSpeedNorm) * 0.35;
    if (p.stunTimer > 0) {
      this.playerWalkPhase += 0.42 * deltaFrames;
    } else if (this.playerSpeedNorm > 0.08) {
      this.playerWalkPhase += (0.24 + this.playerSpeedNorm * 0.22) * deltaFrames;
      // Comical sneaker dust puffs while dashing!
      if (p.isDashing && this.animTick % 5 === 0) {
        this.dustParticles.push({
          x: p.x - Math.cos(p.facing) * 0.22 + (Math.random() - 0.5) * 0.16,
          y: p.y - Math.sin(p.facing) * 0.22 + (Math.random() - 0.5) * 0.12,
          r: 0.13 + Math.random() * 0.07,
          age: 0,
          maxAge: 16,
          color: 'rgba(235, 255, 245, 0.72)',
        });
      }
    }

    // Daisy (Blue Oni) movement speed & heavy stomping walk cycle
    const dMove = Math.hypot(d.x - this.prevDaisyX, d.y - this.prevDaisyY);
    const dNorm = d.state === 'IDLE' ? clamp((dMove / deltaFrames) * 16, 0, 1.25) : 0;
    this.daisySpeedNorm += (dNorm - this.daisySpeedNorm) * 0.32;
    if (d.state === 'IDLE' && this.daisySpeedNorm > 0.08) {
      this.daisyWalkPhase += (0.2 + this.daisySpeedNorm * 0.17) * deltaFrames;
      if (this.animTick % 8 === 0) {
        this.dustParticles.push({
          x: d.x + (Math.random() - 0.5) * 0.24,
          y: d.y + 0.1,
          r: 0.16 + Math.random() * 0.08,
          age: 0,
          maxAge: 18,
          color: 'rgba(180, 225, 255, 0.55)',
        });
      }
    }

    // Update dust particles
    for (let i = this.dustParticles.length - 1; i >= 0; i--) {
      const pt = this.dustParticles[i];
      pt.age += deltaFrames;
      if (pt.age >= pt.maxAge) {
        this.dustParticles.splice(i, 1);
      }
    }

    this.prevPlayerX = p.x;
    this.prevPlayerY = p.y;
    this.prevDaisyX = d.x;
    this.prevDaisyY = d.y;
  }

  drawDustParticles(ctx) {
    if (this.dustParticles.length === 0) return;
    const ts = this.tileSize;
    ctx.save();
    for (const pt of this.dustParticles) {
      const t = pt.age / pt.maxAge;
      const sx = this.toScreenX(pt.x);
      const sy = this.toScreenY(pt.y) - t * 6;
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(sx, sy, pt.r * ts * (0.75 + t * 0.65), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // =====================================================
  // PLAYER: Smug, Cocky, Taunting Afro Middle-Aged Guy!
  // =====================================================
  drawPlayer(ctx, engine, cfg) {
    const p = engine.player;
    const ts = this.tileSize;
    const sx = this.toScreenX(p.x);
    const sy = this.toScreenY(p.y);
    const liftY = p.airborneZ * ts * 0.65;
    const rPx = cfg.playerRadius * ts;
    const u = Math.max(15, rPx);

    const isStunned = p.stunTimer > 0;
    const isHit = p.hitFlashTimer > 0;
    const isPanic = isStunned || isHit;
    const isTaunting = !isPanic && (this.tauntTimer > 0 || (p.isDashing && engine.daisy.state !== 'IDLE'));
    const speed = this.playerSpeedNorm;
    const phase = this.playerWalkPhase;
    const face = this.playerFaceSign;

    ctx.save();

    // 1. Ground shadow
    const shScale = Math.max(0.55, 1 - p.airborneZ * 0.25);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 3, rPx * 1.02 * shScale, rPx * 0.56 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Exact ground hurtbox ring (always matches true collision circle!)
    if (cfg.showHitboxes) {
      ctx.strokeStyle = 'rgba(10, 20, 16, 0.85)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(sx, sy, rPx, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = isHit ? '#ff5d73' : '#4ef0a3';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    // Dash speed ring around feet
    if (p.isDashing && !isStunned) {
      ctx.strokeStyle = 'rgba(78, 240, 163, 0.68)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(sx, sy + 1, rPx * 1.2, rPx * 0.68, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3. Animated Sprite Body
    const idleBob = Math.sin(this.animTick * 0.14) * u * 0.04;
    const runBounce = isStunned ? 0 : Math.abs(Math.sin(phase)) * u * (p.isDashing ? 0.22 : 0.13) * Math.min(1, speed + 0.15);
    const bodyBaseY = sy - liftY - runBounce + idleBob;
    const lean = isStunned
      ? Math.sin(phase * 1.6) * 0.45
      : face * speed * (p.isDashing ? 0.14 : 0.08);

    ctx.save();
    ctx.translate(sx, bodyBaseY);
    ctx.rotate(lean);
    ctx.scale(face, 1);

    const legSwing = Math.sin(phase) * u * 0.36 * (isStunned ? 1.1 : Math.min(1.1, speed));
    const armSwing = Math.sin(phase) * u * 0.34 * Math.min(1.1, speed);

    // --- Back Leg & Sneaker ---
    ctx.strokeStyle = '#121822';
    ctx.lineWidth = Math.max(2, u * 0.1);
    ctx.fillStyle = '#25426b';
    ctx.beginPath();
    ctx.ellipse(-u * 0.16 - legSwing * 0.7, -u * 0.06, u * 0.17, u * 0.24, -legSwing * 0.02, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Sneaker
    ctx.fillStyle = '#e03131';
    ctx.beginPath();
    ctx.ellipse(-u * 0.12 - legSwing * 0.85, u * 0.08, u * 0.22, u * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // --- Front Leg & Sneaker ---
    ctx.fillStyle = '#335c94';
    ctx.beginPath();
    ctx.ellipse(u * 0.18 + legSwing * 0.7, -u * 0.05, u * 0.17, u * 0.24, legSwing * 0.02, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff4d4d';
    ctx.beginPath();
    ctx.ellipse(u * 0.24 + legSwing * 0.85, u * 0.09, u * 0.23, u * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // White sneaker sole accent
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(u * 0.06 + legSwing * 0.85, u * 0.11, u * 0.34, u * 0.05);

    // --- Back Arm (pumping or flailing in panic!) ---
    ctx.fillStyle = isHit ? '#ff6b81' : '#159870';
    ctx.beginPath();
    if (isPanic) {
      ctx.ellipse(-u * 0.56, -u * 0.92 + Math.cos(phase) * u * 0.15, u * 0.16, u * 0.28, -0.7, 0, Math.PI * 2);
    } else {
      ctx.ellipse(-u * 0.44 - armSwing * 0.45, -u * 0.52, u * 0.15, u * 0.27, 0.35 + armSwing * 0.03, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();

    // --- Middle-Aged Dad-Bod Retro Tracksuit Torso ---
    const suitMain = isHit ? '#ff526d' : p.isAttacking ? '#f59f00' : '#1ec28e';
    ctx.fillStyle = suitMain;
    ctx.beginPath();
    ctx.ellipse(0, -u * 0.54, u * 0.54, u * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Retro white racing stripes on tracksuit
    ctx.strokeStyle = '#fff9db';
    ctx.lineWidth = Math.max(1.8, u * 0.09);
    ctx.beginPath();
    ctx.moveTo(-u * 0.36, -u * 0.78);
    ctx.lineTo(-u * 0.36, -u * 0.26);
    ctx.moveTo(u * 0.36, -u * 0.78);
    ctx.lineTo(u * 0.36, -u * 0.26);
    ctx.stroke();

    // Open tracksuit V-neck chest + bouncing Gold Chain Medallion!
    ctx.fillStyle = '#f2b585';
    ctx.strokeStyle = '#121822';
    ctx.lineWidth = Math.max(1.4, u * 0.07);
    ctx.beginPath();
    ctx.moveTo(-u * 0.14, -u * 0.92);
    ctx.lineTo(u * 0.18, -u * 0.92);
    ctx.lineTo(u * 0.04, -u * 0.56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold chain & flashy medallion
    const chainBounce = Math.sin(phase * 2) * u * 0.05;
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = Math.max(1.5, u * 0.07);
    ctx.beginPath();
    ctx.arc(u * 0.03, -u * 0.72 + chainBounce, u * 0.13, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.arc(u * 0.03, -u * 0.57 + chainBounce, u * 0.08, 0, Math.PI * 2);
    ctx.fill();

    // --- Front Arm (Taunting Beckoning Wave / Cheeky Attack Punch / Panic Flail!) ---
    ctx.strokeStyle = '#121822';
    ctx.lineWidth = Math.max(2, u * 0.095);
    ctx.fillStyle = suitMain;
    const wave = Math.sin(this.animTick * 0.36) * u * 0.12;
    if (isPanic) {
      ctx.beginPath();
      ctx.ellipse(u * 0.54, -u * 0.95 - Math.cos(phase) * u * 0.15, u * 0.16, u * 0.28, 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f2b585';
      ctx.beginPath();
      ctx.arc(u * 0.66, -u * 1.18 - Math.cos(phase) * u * 0.15, u * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (p.isAttacking) {
      // Cheeky extended slap/poke arm!
      ctx.beginPath();
      ctx.ellipse(u * 0.66, -u * 0.62, u * 0.32, u * 0.14, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f2b585';
      ctx.beginPath();
      ctx.arc(u * 0.96, -u * 0.64, u * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // Cocky "come at me / beckoning taunt" raised hand!
      const tauntRaise = isTaunting ? -u * 0.24 : 0;
      ctx.beginPath();
      ctx.ellipse(u * 0.46 + armSwing * 0.3, -u * 0.62 + tauntRaise, u * 0.16, u * 0.26, -0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Waving hand doing cheeky "おいでおいで" gesture!
      ctx.fillStyle = '#f2b585';
      ctx.beginPath();
      ctx.arc(u * 0.62 + armSwing * 0.3 + wave * 0.4, -u * 0.8 + tauntRaise + wave * 0.6, u * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // --- HUGE BOUNCY CLOUD AFRO (巨大アフロ!!) ---
    const afroJiggleX = clamp(-p.vx * face * 0.6, -u * 0.16, u * 0.16);
    const afroJiggleY = Math.sin(phase * 2) * u * 0.05 * Math.min(1, speed);
    const afroCx = -u * 0.04 + afroJiggleX;
    const afroCy = -u * 1.56 + afroJiggleY;
    const afroR = u * 0.78;

    // Bright Yellow Afro Pick Comb sticking out jauntily!
    ctx.save();
    ctx.translate(afroCx - afroR * 0.72, afroCy - afroR * 0.52);
    ctx.rotate(-0.65);
    ctx.fillStyle = '#ffd43b';
    ctx.strokeStyle = '#141414';
    ctx.lineWidth = Math.max(1.5, u * 0.07);
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-u * 0.18, -u * 0.28, u * 0.36, u * 0.28, 3) : ctx.rect(-u * 0.18, -u * 0.28, u * 0.36, u * 0.28);
    ctx.fill();
    ctx.stroke();
    // Comb teeth
    ctx.fillRect(-u * 0.14, 0, u * 0.06, u * 0.18);
    ctx.fillRect(-u * 0.03, 0, u * 0.06, u * 0.18);
    ctx.fillRect(u * 0.08, 0, u * 0.06, u * 0.18);
    ctx.restore();

    // Fluffy scalloped Afro cloud (7 overlapping puffs with crisp cartoon outline)
    const puffs = [
      { ox: 0, oy: 0, r: afroR * 0.92 },
      { ox: -afroR * 0.56, oy: -afroR * 0.18, r: afroR * 0.52 },
      { ox: afroR * 0.54, oy: -afroR * 0.2, r: afroR * 0.52 },
      { ox: -afroR * 0.36, oy: -afroR * 0.56, r: afroR * 0.52 },
      { ox: afroR * 0.34, oy: -afroR * 0.58, r: afroR * 0.5 },
      { ox: 0, oy: -afroR * 0.68, r: afroR * 0.52 },
      { ox: -afroR * 0.54, oy: afroR * 0.24, r: afroR * 0.44 },
      { ox: afroR * 0.48, oy: afroR * 0.22, r: afroR * 0.42 },
    ];
    // Dark outline pass
    ctx.fillStyle = '#090b10';
    for (const pf of puffs) {
      ctx.beginPath();
      ctx.arc(afroCx + pf.ox, afroCy + pf.oy, pf.r + Math.max(2, u * 0.09), 0, Math.PI * 2);
      ctx.fill();
    }
    // Rich dark charcoal Afro fill pass
    ctx.fillStyle = '#212330';
    for (const pf of puffs) {
      ctx.beginPath();
      ctx.arc(afroCx + pf.ox, afroCy + pf.oy, pf.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Glossy Afro curl highlight
    ctx.strokeStyle = 'rgba(130, 145, 195, 0.45)';
    ctx.lineWidth = Math.max(2, u * 0.1);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(afroCx - afroR * 0.15, afroCy - afroR * 0.28, afroR * 0.52, Math.PI * 1.12, Math.PI * 1.65);
    ctx.stroke();

    // --- MIDDLE-AGED SMUG / TAUNTING OSSAN FACE (生意気なおっさん顔!!) ---
    const headX = u * 0.08;
    const headY = -u * 1.24 + afroJiggleY * 0.5;
    const headR = u * 0.48;

    // Face skin
    ctx.fillStyle = isHit ? '#ff99a8' : '#f4ba8a';
    ctx.strokeStyle = '#121822';
    ctx.lineWidth = Math.max(2, u * 0.09);
    ctx.beginPath();
    ctx.ellipse(headX, headY, headR * 1.04, headR * 0.94, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Classic Middle-Aged Blue-Gray 5-o'clock Stubble Beard (青ヒゲ!!)
    ctx.fillStyle = 'rgba(72, 92, 118, 0.36)';
    ctx.beginPath();
    ctx.arc(headX + u * 0.04, headY + u * 0.06, headR * 0.92, 0.18, Math.PI - 0.18);
    ctx.closePath();
    ctx.fill();
    // Stubble dots
    ctx.fillStyle = 'rgba(35, 45, 62, 0.65)';
    for (const [dx, dy] of [[-0.14, 0.28], [0.02, 0.34], [0.18, 0.3], [0.28, 0.18], [-0.22, 0.18]]) {
      ctx.beginPath();
      ctx.arc(headX + u * dx, headY + u * dy, Math.max(1, u * 0.032), 0, Math.PI * 2);
      ctx.fill();
    }

    if (isPanic) {
      // HILARIOUS PANIC / HIT FACE! (😱)
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#121822';
      ctx.lineWidth = Math.max(1.5, u * 0.07);
      // Wide shocked eyes
      ctx.beginPath();
      ctx.arc(headX - u * 0.12, headY - u * 0.06, u * 0.14, 0, Math.PI * 2);
      ctx.arc(headX + u * 0.22, headY - u * 0.06, u * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tiny panicked pupils
      ctx.fillStyle = '#121822';
      ctx.beginPath();
      ctx.arc(headX - u * 0.12, headY - u * 0.06, u * 0.045, 0, Math.PI * 2);
      ctx.arc(headX + u * 0.22, headY - u * 0.06, u * 0.045, 0, Math.PI * 2);
      ctx.fill();
      // Screaming open mouth
      ctx.fillStyle = '#7a1224';
      ctx.beginPath();
      ctx.ellipse(headX + u * 0.06, headY + u * 0.22, u * 0.18, u * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Flying cyan sweat drop
      ctx.fillStyle = '#66e0ff';
      ctx.beginPath();
      ctx.ellipse(headX - u * 0.44, headY - u * 0.22, u * 0.07, u * 0.13, -0.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // ULTRA-SMUG, COCKY TAUNTING OSSAN FACE! (😏 / 😝)
      // Half-lidded sly eyes (white lower crescent + heavy smug eyelids!)
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#121822';
      ctx.lineWidth = Math.max(1.4, u * 0.065);
      // Left eye
      ctx.beginPath();
      ctx.ellipse(headX - u * 0.11, headY - u * 0.04, u * 0.13, u * 0.09, 0, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Right eye
      ctx.beginPath();
      ctx.ellipse(headX + u * 0.23, headY - u * 0.05, u * 0.13, u * 0.09, 0, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Side-eye smug pupils looking slyly!
      ctx.fillStyle = '#121822';
      ctx.beginPath();
      ctx.arc(headX - u * 0.06, headY - u * 0.02, u * 0.05, 0, Math.PI * 2);
      ctx.arc(headX + u * 0.28, headY - u * 0.03, u * 0.05, 0, Math.PI * 2);
      ctx.fill();

      // Cocky asymmetrical thick middle-aged eyebrows (left lowered, right arched high!)
      ctx.strokeStyle = '#1a1c24';
      ctx.lineWidth = Math.max(2.2, u * 0.105);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(headX - u * 0.25, headY - u * 0.17);
      ctx.lineTo(headX + u * 0.02, headY - u * 0.11);
      ctx.moveTo(headX + u * 0.11, headY - u * 0.22);
      ctx.quadraticCurveTo(headX + u * 0.24, headY - u * 0.3, headX + u * 0.37, headY - u * 0.17);
      ctx.stroke();

      // Cheeky thin ossan mustache!
      ctx.fillStyle = '#222430';
      ctx.beginPath();
      ctx.ellipse(headX + u * 0.06, headY + u * 0.11, u * 0.18, u * 0.045, -0.06, 0, Math.PI * 2);
      ctx.fill();

      // Lopsided super-cocky SMIRK (ニヤリ) with gleaming white teeth!
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#121822';
      ctx.lineWidth = Math.max(1.4, u * 0.065);
      ctx.beginPath();
      ctx.moveTo(headX - u * 0.1, headY + u * 0.2);
      ctx.quadraticCurveTo(headX + u * 0.12, headY + u * 0.24, headX + u * 0.32, headY + u * 0.13);
      ctx.quadraticCurveTo(headX + u * 0.18, headY + u * 0.33, headX - u * 0.1, headY + u * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cheeky pink taunting tongue sticking out when dodging/celebrating!
      if (isTaunting) {
        ctx.fillStyle = '#ff6b8b';
        ctx.beginPath();
        ctx.ellipse(headX + u * 0.2, headY + u * 0.28, u * 0.09, u * 0.11, 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.restore(); // end player sprite transform

    // Tiny golden twinkle sparkle near his smug grin during taunt!
    if (isTaunting && this.animTick % 14 < 8) {
      const spX = sx + face * u * 0.62;
      const spY = bodyBaseY - u * 1.12;
      ctx.strokeStyle = '#fff3bf';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(spX - 5, spY);
      ctx.lineTo(spX + 5, spY);
      ctx.moveTo(spX, spY - 5);
      ctx.lineTo(spX, spY + 5);
      ctx.stroke();
    }

    // Nameplate
    ctx.font = '800 10.5px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0b101b';
    ctx.fillText('アフロおっさん', sx + 1, sy + rPx + 14);
    ctx.fillStyle = '#eafff5';
    ctx.fillText('アフロおっさん', sx, sy + rPx + 13);

    // Overhead ailment bar (clears the tall Afro cleanly!)
    if (p.ailment > 0 || p.stunTimer > 0) {
      const barW = Math.max(44, ts * 1.05);
      const barH = 6;
      const bx = sx - barW / 2;
      const by = bodyBaseY - u * 2.55;

      ctx.fillStyle = 'rgba(10, 14, 22, 0.9)';
      ctx.fillRect(bx - 1.5, by - 1.5, barW + 3, barH + 3);

      const ratio = Math.min(1, p.ailment / 100);
      ctx.fillStyle = p.stunTimer > 0 ? '#ff4d6d' : '#ffb347';
      ctx.fillRect(bx, by, barW * ratio, barH);
    }

    ctx.restore();
  }

  // =====================================================
  // DAISY: Ripped, Super-Muscular Blue Oni (ムキムキマッチョ青鬼)!
  // =====================================================
  drawDaisy(ctx, visualDaisy, trueDaisy, cfg) {
    const d = visualDaisy;
    const ts = this.tileSize;
    const sx = this.toScreenX(d.x);
    const sy = this.toScreenY(d.y);
    const rPx = cfg.daisyRadius * ts;
    const liftY = d.z * ts * 0.55;
    const airScale = 1 + d.z * 0.14;
    const u = Math.max(18, rPx * airScale);

    const face = this.daisyFaceSign;
    const phase = this.daisyWalkPhase;
    const speed = this.daisySpeedNorm;
    const isStartup = d.state === 'STARTUP';
    const isLeap = d.state === 'LEAP';
    const isActive = d.state === 'ACTIVE';
    const isRecovery = d.state === 'RECOVERY';
    const isEnraged = isStartup || isLeap || isActive;

    ctx.save();

    // 1. Ground shadow
    const shadowScale = Math.max(0.55, 1 - d.z * 0.22);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 4, rPx * 1.18 * shadowScale, rPx * 0.62 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Startup wind-up shockwave ring
    if (isStartup) {
      const p = Math.min(1, d.stateFrame / Math.max(1, cfg.wsStartupFrames));
      ctx.strokeStyle = `rgba(0, 225, 255, ${0.5 + p * 0.5})`;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.arc(sx, sy, rPx * (2.05 - p * 0.72), 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3. Icicle Baron +25% DEF barrier aura
    if (d.defBuffTimer > 0) {
      ctx.fillStyle = 'rgba(110, 205, 255, 0.14)';
      ctx.strokeStyle = 'rgba(165, 232, 255, 0.78)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(sx, sy - liftY - u * 0.8, u * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 4. Ripped Muscular Blue Oni Animated Sprite!
    const stompBounce =
      d.state === 'IDLE' ? Math.abs(Math.sin(phase)) * u * 0.15 * Math.min(1, speed + 0.1) : 0;
    const crouchY = isStartup ? u * 0.18 : isActive ? u * 0.12 : 0;
    const squashX = isStartup ? 1.12 : isActive ? 1.14 : isLeap ? 0.94 : 1.0;
    const squashY = isStartup ? 0.88 : isActive ? 0.87 : isLeap ? 1.08 : 1.0;
    const bodyBaseY = sy - liftY - stompBounce + crouchY;
    const sway =
      d.state === 'IDLE'
        ? Math.sin(phase) * 0.08 * Math.min(1, speed + 0.15)
        : isLeap
          ? face * 0.18
          : isActive
            ? face * 0.12
            : 0;

    const skinMain = isEnraged ? '#2ea8ff' : '#1f70e0';
    const skinDark = isEnraged ? '#1668c4' : '#12469e';
    const skinLight = isEnraged ? '#9be7ff' : '#65b4ff';
    const outline = '#09152b';

    ctx.save();
    ctx.translate(sx, bodyBaseY);
    ctx.rotate(sway);
    ctx.scale(face * squashX, squashY);

    const legSwing = d.state === 'IDLE' ? Math.sin(phase) * u * 0.34 * Math.min(1.1, speed) : isLeap ? u * 0.25 : 0;
    const armSwing = d.state === 'IDLE' ? Math.sin(phase) * u * 0.28 * Math.min(1.1, speed) : 0;

    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(2.2, u * 0.095);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // --- Massive Stomping Muscular Blue Legs ---
    // Back leg
    ctx.fillStyle = skinDark;
    ctx.beginPath();
    ctx.ellipse(-u * 0.28 - legSwing * 0.65, -u * 0.1, u * 0.25, u * 0.34, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // White ankle wrap
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(-u * 0.44 - legSwing * 0.65, u * 0.04, u * 0.32, u * 0.11);
    ctx.strokeRect(-u * 0.44 - legSwing * 0.65, u * 0.04, u * 0.32, u * 0.11);

    // Front leg
    ctx.fillStyle = skinMain;
    ctx.beginPath();
    ctx.ellipse(u * 0.28 + legSwing * 0.65, -u * 0.08, u * 0.26, u * 0.34, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(u * 0.12 + legSwing * 0.65, u * 0.06, u * 0.33, u * 0.11);
    ctx.strokeRect(u * 0.12 + legSwing * 0.65, u * 0.06, u * 0.33, u * 0.11);

    // --- Classic Tiger-Stripe Loincloth / Shorts (トラ柄パンツ!!) ---
    ctx.fillStyle = '#f5be2c';
    ctx.beginPath();
    ctx.ellipse(0, -u * 0.36, u * 0.62, u * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Jagged Black Tiger Stripes!
    ctx.fillStyle = '#141414';
    for (const sxOff of [-0.36, -0.1, 0.16, 0.38]) {
      ctx.beginPath();
      ctx.moveTo(u * sxOff, -u * 0.54);
      ctx.lineTo(u * (sxOff + 0.11), -u * 0.36);
      ctx.lineTo(u * (sxOff - 0.03), -u * 0.18);
      ctx.lineTo(u * (sxOff - 0.08), -u * 0.36);
      ctx.closePath();
      ctx.fill();
    }
    // Rope waist belt
    ctx.strokeStyle = '#fff3bf';
    ctx.lineWidth = Math.max(2.4, u * 0.11);
    ctx.beginPath();
    ctx.moveTo(-u * 0.58, -u * 0.56);
    ctx.quadraticCurveTo(0, -u * 0.48, u * 0.58, -u * 0.56);
    ctx.stroke();
    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(2.2, u * 0.095);

    // --- Back Massive Flexed Arm ---
    ctx.fillStyle = skinDark;
    const backArmY = isStartup || isLeap ? -u * 1.48 : isActive ? -u * 0.7 : -u * 0.96 - armSwing * 0.4;
    const backArmX = isStartup || isLeap ? -u * 0.64 : -u * 0.84;
    ctx.beginPath();
    ctx.ellipse(backArmX, backArmY, u * 0.28, u * 0.34, isStartup || isLeap ? 0.5 : -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Back fist
    ctx.beginPath();
    ctx.arc(backArmX - u * 0.12, backArmY + (isStartup || isLeap ? -u * 0.26 : u * 0.24), u * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // --- MASSIVE V-TAPERED RIPPED MUSCULAR BLUE TORSO (ムキムキ大胸筋＆腹筋!!) ---
    ctx.fillStyle = skinMain;
    ctx.beginPath();
    ctx.moveTo(-u * 0.84, -u * 1.22);
    ctx.quadraticCurveTo(0, -u * 1.46, u * 0.84, -u * 1.22);
    ctx.lineTo(u * 0.56, -u * 0.52);
    ctx.quadraticCurveTo(0, -u * 0.44, -u * 0.56, -u * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Huge Boulder Shoulder Deltoids (肩メロン!!)
    ctx.fillStyle = skinMain;
    ctx.beginPath();
    ctx.arc(-u * 0.74, -u * 1.14, u * 0.34, 0, Math.PI * 2);
    ctx.arc(u * 0.74, -u * 1.14, u * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sculpted Bulging Pecs (大胸筋) + Bright Muscle Shine!
    ctx.fillStyle = skinLight;
    ctx.globalAlpha = 0.38;
    ctx.beginPath();
    ctx.ellipse(-u * 0.28, -u * 1.06, u * 0.24, u * 0.16, -0.15, 0, Math.PI * 2);
    ctx.ellipse(u * 0.28, -u * 1.06, u * 0.24, u * 0.16, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = skinDark;
    ctx.lineWidth = Math.max(1.8, u * 0.08);
    ctx.beginPath();
    // Pecs lower contour
    ctx.moveTo(-u * 0.56, -u * 0.94);
    ctx.quadraticCurveTo(-u * 0.28, -u * 0.82, 0, -u * 0.96);
    ctx.quadraticCurveTo(u * 0.28, -u * 0.82, u * 0.56, -u * 0.94);
    // Center sternum & 6-pack abs lines!
    ctx.moveTo(0, -u * 1.18);
    ctx.lineTo(0, -u * 0.56);
    ctx.moveTo(-u * 0.28, -u * 0.76);
    ctx.lineTo(u * 0.28, -u * 0.76);
    ctx.moveTo(-u * 0.24, -u * 0.64);
    ctx.lineTo(u * 0.24, -u * 0.64);
    ctx.stroke();

    // --- FIERCE BLUE ONI HEAD (青鬼ヘッド＆ツノ!!) ---
    const headY = -u * 1.56 + (isRecovery ? Math.sin(this.animTick * 0.25) * u * 0.05 : 0);
    const headR = u * 0.48;

    // Spiky Wild Ice-White Oni Hair behind horns
    ctx.fillStyle = '#e0f7ff';
    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(2, u * 0.085);
    ctx.beginPath();
    ctx.moveTo(-u * 0.56, headY - u * 0.08);
    ctx.lineTo(-u * 0.66, headY - u * 0.44);
    ctx.lineTo(-u * 0.34, headY - u * 0.36);
    ctx.lineTo(-u * 0.22, headY - u * 0.72);
    ctx.lineTo(0, headY - u * 0.46);
    ctx.lineTo(u * 0.22, headY - u * 0.74);
    ctx.lineTo(u * 0.36, headY - u * 0.38);
    ctx.lineTo(u * 0.64, headY - u * 0.42);
    ctx.lineTo(u * 0.54, headY - u * 0.06);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Oni Head Base
    ctx.fillStyle = skinMain;
    ctx.beginPath();
    ctx.ellipse(0, headY, headR * 1.08, headR * 0.94, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // TWO CURVED SHARP ONI HORNS (鬼の角!!)
    ctx.fillStyle = '#ffe066';
    // Left Horn
    ctx.beginPath();
    ctx.moveTo(-u * 0.32, headY - u * 0.3);
    ctx.quadraticCurveTo(-u * 0.56, headY - u * 0.76, -u * 0.24, headY - u * 0.92);
    ctx.quadraticCurveTo(-u * 0.26, headY - u * 0.62, -u * 0.08, headY - u * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Right Horn
    ctx.beginPath();
    ctx.moveTo(u * 0.14, headY - u * 0.34);
    ctx.quadraticCurveTo(u * 0.34, headY - u * 0.62, u * 0.38, headY - u * 0.94);
    ctx.quadraticCurveTo(u * 0.6, headY - u * 0.72, u * 0.38, headY - u * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fierce Glowing Eyes & Angry Furrowed Brows
    ctx.fillStyle = isEnraged ? '#ff4d6d' : '#ffe066';
    ctx.beginPath();
    ctx.ellipse(-u * 0.16, headY - u * 0.05, u * 0.13, u * 0.09, 0.22, 0, Math.PI * 2);
    ctx.ellipse(u * 0.2, headY - u * 0.05, u * 0.13, u * 0.09, -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Slit pupils
    ctx.fillStyle = '#0a0d16';
    ctx.beginPath();
    ctx.arc(-u * 0.13, headY - u * 0.05, u * 0.045, 0, Math.PI * 2);
    ctx.arc(u * 0.23, headY - u * 0.05, u * 0.045, 0, Math.PI * 2);
    ctx.fill();
    // Heavy furious brows
    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(2.6, u * 0.12);
    ctx.beginPath();
    ctx.moveTo(-u * 0.34, headY - u * 0.2);
    ctx.lineTo(-u * 0.02, headY - u * 0.08);
    ctx.moveTo(u * 0.38, headY - u * 0.2);
    ctx.lineTo(u * 0.06, headY - u * 0.08);
    ctx.stroke();

    // Snarling / Roaring Fanged Oni Mouth!
    ctx.fillStyle = '#5c0b1b';
    ctx.lineWidth = Math.max(1.8, u * 0.08);
    ctx.beginPath();
    if (isEnraged) {
      ctx.ellipse(u * 0.04, headY + u * 0.22, u * 0.26, u * 0.18, 0, 0, Math.PI * 2);
    } else {
      ctx.roundRect ? ctx.roundRect(-u * 0.2, headY + u * 0.13, u * 0.46, u * 0.16, 4) : ctx.rect(-u * 0.2, headY + u * 0.13, u * 0.46, u * 0.16);
    }
    ctx.fill();
    ctx.stroke();

    // Two Sharp Upward Oni Fangs!
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-u * 0.14, headY + u * 0.28);
    ctx.lineTo(-u * 0.08, headY + u * 0.08);
    ctx.lineTo(-u * 0.01, headY + u * 0.28);
    ctx.moveTo(u * 0.09, headY + u * 0.28);
    ctx.lineTo(u * 0.16, headY + u * 0.08);
    ctx.lineTo(u * 0.23, headY + u * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pulsing Red Anger Vein (怒りマーク💢) on forehead during STARTUP / LEAP!
    if (isStartup || isLeap) {
      ctx.strokeStyle = '#ff3b5c';
      ctx.lineWidth = Math.max(2, u * 0.085);
      const vx = -u * 0.32;
      const vy = headY - u * 0.16;
      ctx.beginPath();
      ctx.moveTo(vx - 4, vy - 5);
      ctx.quadraticCurveTo(vx - 1, vy - 1, vx - 5, vy + 2);
      ctx.moveTo(vx + 4, vy - 5);
      ctx.quadraticCurveTo(vx + 1, vy - 1, vx + 5, vy + 2);
      ctx.stroke();
    }

    // --- Front Massive Arm + GIANT SPIKED ICE-IRON KANABO (氷の金棒!!) ---
    let handX = u * 0.82;
    let handY = -u * 0.88 + armSwing * 0.4;
    let clubAng = -0.55 + armSwing * 0.015;
    if (isStartup) {
      // Wind-up: hoists the giant Ice Kanabo HIGH overhead!
      handX = u * 0.56;
      handY = -u * 1.66;
      clubAng = -2.15;
    } else if (isLeap) {
      // Airborne dive: cocked overhead ready to crush!
      handX = u * 0.62;
      handY = -u * 1.54;
      clubAng = -1.65;
    } else if (isActive) {
      // SMASHES the giant Ice Kanabo straight down into the arena floor!
      handX = u * 0.92;
      handY = -u * 0.42;
      clubAng = 0.58;
    }

    // Front huge bicep/forearm
    ctx.fillStyle = skinMain;
    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(2.2, u * 0.095);
    ctx.beginPath();
    ctx.ellipse((u * 0.72 + handX) * 0.5, (-u * 1.08 + handY) * 0.5, u * 0.28, u * 0.34, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Giant Spiked Ice-Iron Kanabo Club!
    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(clubAng);
    const clubLen = u * 1.85;
    // Wooden/iron grip + thick club barrel
    ctx.fillStyle = isEnraged ? '#4fd8ff' : '#2d4b73';
    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(2, u * 0.09);
    ctx.beginPath();
    ctx.moveTo(-u * 0.08, -u * 0.14);
    ctx.lineTo(clubLen * 0.92, -u * 0.3);
    ctx.quadraticCurveTo(clubLen * 1.05, 0, clubLen * 0.92, u * 0.3);
    ctx.lineTo(-u * 0.08, u * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gleaming ice-iron studs/spikes along the Kanabo!
    ctx.fillStyle = '#e0faff';
    for (const frac of [0.38, 0.62, 0.84]) {
      const cx = clubLen * frac;
      ctx.beginPath();
      ctx.moveTo(cx - u * 0.08, -u * 0.22);
      ctx.lineTo(cx, -u * 0.44);
      ctx.lineTo(cx + u * 0.08, -u * 0.24);
      ctx.moveTo(cx - u * 0.08, u * 0.22);
      ctx.lineTo(cx, u * 0.44);
      ctx.lineTo(cx + u * 0.08, u * 0.24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Front clutching fist
    ctx.fillStyle = skinLight;
    ctx.beginPath();
    ctx.arc(handX, handY, u * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore(); // end Blue Oni sprite transform

    // Startup "!" warning badge above horns
    if (isStartup) {
      ctx.font = '900 20px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#081320';
      ctx.fillText('!', sx + 1.5, bodyBaseY - u * 2.52);
      ctx.fillStyle = '#7de6ff';
      ctx.fillText('!', sx, bodyBaseY - u * 2.54);
    }

    // Nameplate
    ctx.font = '800 10.5px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#081220';
    ctx.fillText('青鬼デイジー', sx + 1, sy + rPx + 14);
    ctx.fillStyle = '#d6f5ff';
    ctx.fillText('青鬼デイジー', sx, sy + rPx + 13);

    // Overhead WS cooldown bar (clears horns & hair cleanly!)
    const barW = Math.max(46, ts * 1.15);
    const barH = 5.5;
    const bx = sx - barW / 2;
    const by = bodyBaseY - u * 2.68;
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
        ctx.arc(tx, ty, rPx * 0.9, 0, Math.PI * 2);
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
      const by = py - ts * 1.48 - ph;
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
