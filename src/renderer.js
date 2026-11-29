export class ArenaRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = window.devicePixelRatio || 1;
    this.tileSize = 48;
    this.offsetX = 0;
    this.offsetY = 0;
  }

  resize(map) {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const cssW = Math.max(280, Math.floor(rect.width));
    const cssH = Math.max(240, Math.floor(rect.height));

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(cssW * this.dpr);
    this.canvas.height = Math.floor(cssH * this.dpr);
    this.canvas.style.width = `${cssW}px`;
    this.canvas.style.height = `${cssH}px`;

    const isCompactLandscape = cssH <= 540 && cssW > cssH;
    const isNarrowPortrait = cssW <= 640 && cssH > cssW;
    const topPad = isCompactLandscape ? 54 : isNarrowPortrait ? 96 : 74;
    const bottomPad = isCompactLandscape ? 16 : 26;
    const sidePad = isCompactLandscape ? 16 : 20;

    const availW = Math.max(120, cssW - sidePad * 2);
    const availH = Math.max(120, cssH - topPad - bottomPad);
    this.tileSize = Math.floor(Math.min(availW / map.width, availH / map.height));
    this.offsetX = Math.floor((cssW - map.width * this.tileSize) / 2);
    this.offsetY = Math.floor(topPad + (availH - map.height * this.tileSize) / 2);
    this.hudBottomY = topPad;
  }

  toScreenX(tileX) {
    return this.offsetX + tileX * this.tileSize;
  }

  toScreenY(tileY) {
    return this.offsetY + tileY * this.tileSize;
  }

  render(engine) {
    const map = engine.getMap();
    const cfg = engine.config;
    const ctx = this.ctx;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const viewW = this.canvas.width / this.dpr;
    const viewH = this.canvas.height / this.dpr;

    // Outer background
    ctx.fillStyle = '#0d1320';
    ctx.fillRect(0, 0, viewW, viewH);

    // Arena floor & grid
    this.drawFloor(ctx, map);

    // Obstacles (pillars / walls)
    this.drawObstacles(ctx, map);

    // Trails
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

    // Lag ghost (where Daisy's client currently sees the player)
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

    // Floating feedback texts
    this.drawFloatingTexts(ctx, engine);

    // Pause / Slow-mo subtle watermark
    if (engine.paused) {
      this.drawStatusBadge(ctx, viewW, 'PAUSED (P で再開 / +1f でコマ送り)', '#ffd166');
    } else if (cfg.timeScale < 0.99) {
      this.drawStatusBadge(ctx, viewW, `SLOW MOTION ${cfg.timeScale.toFixed(2)}x`, '#63d2ff');
    }

    ctx.restore();
  }

  drawFloor(ctx, map) {
    const ts = this.tileSize;
    const x0 = this.offsetX;
    const y0 = this.offsetY;
    const w = map.width * ts;
    const h = map.height * ts;

    // Arena border shadow
    ctx.fillStyle = '#080c15';
    ctx.fillRect(x0 - 6, y0 - 6, w + 12, h + 12);

    // Checkerboard stone tiles
    for (let ty = 0; ty < map.height; ty++) {
      for (let tx = 0; tx < map.width; tx++) {
        const even = (tx + ty) % 2 === 0;
        ctx.fillStyle = even ? '#1c2436' : '#182030';
        ctx.fillRect(x0 + tx * ts, y0 + ty * ts, ts, ts);
      }
    }

    // Subtle tile lines
    ctx.strokeStyle = 'rgba(130, 165, 220, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let tx = 0; tx <= map.width; tx++) {
      const sx = x0 + tx * ts + 0.5;
      ctx.moveTo(sx, y0);
      ctx.lineTo(sx, y0 + h);
    }
    for (let ty = 0; ty <= map.height; ty++) {
      const sy = y0 + ty * ts + 0.5;
      ctx.moveTo(x0, sy);
      ctx.lineTo(x0 + w, sy);
    }
    ctx.stroke();

    // Center Arena circle emblem
    ctx.save();
    ctx.strokeStyle = 'rgba(130, 165, 220, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x0 + w / 2, y0 + h / 2, ts * 1.8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Arena outer wall frame
    ctx.strokeStyle = '#3b4e70';
    ctx.lineWidth = 3;
    ctx.strokeRect(x0 - 1.5, y0 - 1.5, w + 3, h + 3);
  }

  drawObstacles(ctx, map) {
    const ts = this.tileSize;
    for (const obs of map.obstacles) {
      const sx = this.toScreenX(obs.x);
      const sy = this.toScreenY(obs.y);
      const sw = obs.w * ts;
      const sh = obs.h * ts;

      // Ground drop shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.fillRect(sx + 4, sy + 6, sw, sh);

      // Pillar side face
      ctx.fillStyle = '#2d3a52';
      ctx.fillRect(sx, sy, sw, sh);

      // Raised pillar cap (2.5D top-down look)
      const capLift = Math.max(4, ts * 0.14);
      ctx.fillStyle = '#415374';
      ctx.fillRect(sx, sy - capLift, sw, sh - capLift * 0.35);

      ctx.strokeStyle = '#6279a3';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sx + 0.75, sy - capLift + 0.75, sw - 1.5, sh - capLift * 0.35 - 1.5);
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
        const alpha = (i / pTrail.length) * 0.45;
        ctx.strokeStyle = curr.dash
          ? `rgba(78, 240, 163, ${alpha})`
          : `rgba(140, 200, 255, ${alpha * 0.7})`;
        ctx.lineWidth = curr.dash ? 4 : 2;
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
        const alpha = (i / dTrail.length) * 0.35;
        ctx.strokeStyle = `rgba(100, 215, 255, ${alpha})`;
        ctx.lineWidth = 3;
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
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle =
      visualDaisy.wsCooldown <= 0
        ? 'rgba(99, 210, 255, 0.38)'
        : 'rgba(130, 155, 195, 0.16)';
    ctx.lineWidth = 1.5;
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

    // Leap trajectory arrow
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = 'rgba(120, 225, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.toScreenX(visualDaisy.x), this.toScreenY(visualDaisy.y));
    ctx.lineTo(landSx, landSy);
    ctx.stroke();

    // Max expansion AoE preview
    ctx.setLineDash([4, 4]);
    ctx.fillStyle = 'rgba(255, 93, 115, 0.08)';
    ctx.strokeStyle = 'rgba(255, 93, 115, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(hitSx, hitSy, maxRadius * ts, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // First-hit AoE preview
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(99, 210, 255, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(hitSx, hitSy, cfg.wsBaseRadius * ts, 0, Math.PI * 2);
    ctx.stroke();

    // Landing point crosshair
    ctx.strokeStyle = '#7de6ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(landSx - 6, landSy);
    ctx.lineTo(landSx + 6, landSy);
    ctx.moveTo(landSx, landSy - 6);
    ctx.lineTo(landSx, landSy + 6);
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
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(gx, gy);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 209, 102, 0.14)';
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.75)';
    ctx.beginPath();
    ctx.arc(gx, gy, engine.config.playerRadius * ts, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = '600 10px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 209, 102, 0.9)';
    ctx.textAlign = 'center';
    ctx.fillText(`LAG ${engine.config.networkLagMs}ms`, gx, gy - engine.config.playerRadius * ts - 5);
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

      // Ice shockwave ring
      const fillCol = pulse.didHit
        ? `rgba(255, 93, 115, ${alpha * 0.34})`
        : `rgba(88, 208, 255, ${alpha * 0.24})`;
      ctx.fillStyle = fillCol;
      ctx.beginPath();
      ctx.arc(sx, sy, rPx, 0, Math.PI * 2);
      ctx.fill();

      // Exact hitbox circle outline
      if (cfg.showHitboxes) {
        ctx.strokeStyle = pulse.didHit
          ? `rgba(255, 93, 115, ${alpha * 0.95})`
          : `rgba(120, 232, 255, ${alpha * 0.9})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(sx, sy, rPx, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Stylized erupting ice pillars around the perimeter
      const pillarCount = 8 + pulse.hitIndex * 3;
      const pop = Math.sin(Math.min(1, t * 2.4) * Math.PI * 0.5);
      for (let i = 0; i < pillarCount; i++) {
        const ang = (i / pillarCount) * Math.PI * 2 + pulse.facing + pulse.hitIndex * 0.45;
        const dist = rPx * (0.72 + (i % 2) * 0.22);
        const ix = sx + Math.cos(ang) * dist;
        const iy = sy + Math.sin(ang) * dist;
        const h = ts * (0.42 + (i % 3) * 0.12) * pop * alpha;
        const w = ts * 0.14;

        ctx.fillStyle = `rgba(190, 245, 255, ${alpha * 0.85})`;
        ctx.beginPath();
        ctx.moveTo(ix, iy - h);
        ctx.lineTo(ix - w, iy + 2);
        ctx.lineTo(ix + w, iy + 2);
        ctx.closePath();
        ctx.fill();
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
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2, rPx * 0.95, rPx * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();

    // Exact hurtbox outline
    if (cfg.showHitboxes) {
      ctx.strokeStyle = p.hitFlashTimer > 0 ? '#ff5d73' : 'rgba(78, 240, 163, 0.85)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(sx, sy, rPx, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Dash aura
    if (p.isDashing && p.stunTimer <= 0) {
      ctx.strokeStyle = 'rgba(78, 240, 163, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy - liftY, rPx * 1.18, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Body
    const bodyColor =
      p.hitFlashTimer > 0
        ? '#ff5d73'
        : p.stunTimer > 0
          ? '#ff8599'
          : p.isAttacking
            ? '#f5a623'
            : '#3cd896';

    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.arc(sx, sy - liftY, rPx * 0.86, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#eafff5';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Facing pointer
    const fx = sx + Math.cos(p.facing) * rPx * 0.95;
    const fy = sy - liftY + Math.sin(p.facing) * rPx * 0.95;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(fx, fy, Math.max(3, rPx * 0.22), 0, Math.PI * 2);
    ctx.fill();

    // Label
    ctx.font = '700 10px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = '#d9fff0';
    ctx.textAlign = 'center';
    ctx.fillText('YOU', sx, sy - liftY + rPx + 13);

    // Ailment gauge above player
    if (p.ailment > 0 || p.stunTimer > 0) {
      const barW = Math.max(38, ts * 1.1);
      const barH = 6;
      const bx = sx - barW / 2;
      const by = sy - liftY - rPx - 14;

      ctx.fillStyle = 'rgba(10, 14, 22, 0.85)';
      ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);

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
    const airScale = 1 + d.z * 0.12;

    ctx.save();

    // Ground shadow shrinks slightly while airborne
    const shadowScale = Math.max(0.55, 1 - d.z * 0.22);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2, rPx * shadowScale, rPx * 0.58 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Startup wind-up cue (crouching ice charge ring)
    if (d.state === 'STARTUP') {
      const p = Math.min(1, d.stateFrame / Math.max(1, cfg.wsStartupFrames));
      ctx.strokeStyle = `rgba(120, 235, 255, ${0.4 + p * 0.6})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy, rPx * (1.85 - p * 0.65), 0, Math.PI * 2);
      ctx.stroke();

      // Exclamation telegraph
      ctx.font = '900 16px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = '#7de6ff';
      ctx.textAlign = 'center';
      ctx.fillText('!', sx, sy - rPx - 18);
    }

    // Icicle Baron +25% DEF buff aura
    if (d.defBuffTimer > 0) {
      ctx.strokeStyle = 'rgba(105, 195, 255, 0.65)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(sx, sy - liftY, rPx * 1.25 * airScale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Body (Water-element tank blue/ice palette)
    const crouchY = d.state === 'STARTUP' ? 3 : 0;
    const bodyY = sy - liftY + crouchY;
    const bodyR = rPx * 0.9 * airScale;

    ctx.fillStyle = d.state === 'LEAP' || d.state === 'ACTIVE' ? '#49c6ff' : '#2a7de1';
    ctx.beginPath();
    ctx.arc(sx, bodyY, bodyR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#d4f5ff';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Stylized Icicle Baron blade/shield direction indicator
    const dirX = Math.cos(d.facing);
    const dirY = Math.sin(d.facing);
    ctx.strokeStyle = '#bdf2ff';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx + dirX * bodyR * 0.4, bodyY + dirY * bodyR * 0.4);
    ctx.lineTo(sx + dirX * bodyR * 1.45, bodyY + dirY * bodyR * 1.45);
    ctx.stroke();

    // Name & state label
    ctx.font = '700 10px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = '#c2ecff';
    ctx.textAlign = 'center';
    ctx.fillText('DAISY', sx, sy + rPx + 14);

    // WS Cooldown bar above Daisy
    const barW = Math.max(42, ts * 1.15);
    const barH = 5;
    const bx = sx - barW / 2;
    const by = bodyY - bodyR - 14;
    const cdRatio =
      d.state !== 'IDLE'
        ? 1
        : 1 - Math.min(1, d.wsCooldown / Math.max(0.1, cfg.wsCooldownSec));

    ctx.fillStyle = 'rgba(10, 14, 22, 0.85)';
    ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
    ctx.fillStyle = cdRatio >= 0.999 ? '#7de6ff' : '#4776b8';
    ctx.fillRect(bx, by, barW * cdRatio, barH);

    // If visual lag differs noticeably from true Daisy position, show subtle debug dot when hitboxes enabled
    if (cfg.showHitboxes && cfg.lagAffectsVisualCue && cfg.networkLagMs > 0) {
      const tx = this.toScreenX(trueDaisy.x);
      const ty = this.toScreenY(trueDaisy.y);
      if (Math.hypot(tx - sx, ty - sy) > 3) {
        ctx.strokeStyle = 'rgba(255, 93, 115, 0.5)';
        ctx.setLineDash([2, 3]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(tx, ty, rPx * 0.85, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    ctx.restore();
  }

  drawFloatingTexts(ctx, engine) {
    ctx.save();
    ctx.textAlign = 'center';
    for (const ft of engine.floatingTexts) {
      const alpha = Math.max(0, 1 - ft.age / ft.duration);
      const sx = this.toScreenX(ft.x);
      const sy = this.toScreenY(ft.y);
      const fontSize = Math.round(13 * ft.scale);
      ctx.font = `800 ${fontSize}px ui-sans-serif, system-ui, sans-serif`;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#070b14';
      ctx.fillText(ft.text, sx + 1, sy + 1);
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
    const y = (this.hudBottomY || 68) + 4;
    ctx.fillStyle = 'rgba(10, 16, 28, 0.85)';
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
