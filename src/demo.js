import { FIXED_DT } from './config.js?v=0.8.0';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function hypot(dx, dy) {
  return Math.sqrt(dx * dx + dy * dy);
}

function segmentExpandedRectHitT(x1, y1, x2, y2, rect, pad) {
  const minX = rect.x - pad;
  const maxX = rect.x + rect.w + pad;
  const minY = rect.y - pad;
  const maxY = rect.y + rect.h + pad;
  const dx = x2 - x1;
  const dy = y2 - y1;
  let tMin = 0;
  let tMax = 1;

  if (Math.abs(dx) < 1e-8) {
    if (x1 < minX || x1 > maxX) return null;
  } else {
    let t1 = (minX - x1) / dx;
    let t2 = (maxX - x1) / dx;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  if (Math.abs(dy) < 1e-8) {
    if (y1 < minY || y1 > maxY) return null;
  } else {
    let t1 = (minY - y1) / dy;
    let t2 = (maxY - y1) / dy;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }
  return tMin;
}

function hasObstacleBetween(x1, y1, x2, y2, map, pad = 0.25) {
  for (const rect of map.obstacles) {
    if (segmentExpandedRectHitT(x1, y1, x2, y2, rect, pad) !== null) return true;
  }
  return false;
}

function clipSegmentToObstacles(x1, y1, x2, y2, pad, map) {
  let bestT = 1;
  for (const rect of map.obstacles) {
    const t = segmentExpandedRectHitT(x1, y1, x2, y2, rect, pad);
    if (t !== null && t < bestT) bestT = t;
  }
  if (bestT < 1) {
    const safeT = Math.max(0, bestT - 0.02);
    return { x: x1 + (x2 - x1) * safeT, y: y1 + (y2 - y1) * safeT, clipped: true };
  }
  return { x: x2, y: y2, clipped: false };
}

function isPointNearObstacle(x, y, pad, map) {
  if (x < pad || x > map.width - pad || y < pad || y > map.height - pad) {
    return true;
  }
  for (const rect of map.obstacles) {
    if (
      x > rect.x - pad &&
      x < rect.x + rect.w + pad &&
      y > rect.y - pad &&
      y < rect.y + rect.h + pad
    ) {
      return true;
    }
  }
  return false;
}

function simulatePlayerStep(x, y, vx, vy, dirX, dirY, speed, radius, map, steps, solidDaisy = null) {
  let px = x;
  let py = y;
  let pvx = vx;
  let pvy = vy;
  const blend = 1 - Math.exp(-42 * FIXED_DT);

  for (let i = 0; i < steps; i++) {
    const prevX = px;
    const prevY = py;
    const tvx = dirX * speed;
    const tvy = dirY * speed;
    pvx += (tvx - pvx) * blend;
    pvy += (tvy - pvy) * blend;
    let nx = clamp(px + pvx * FIXED_DT, radius, map.width - radius);
    let ny = clamp(py + pvy * FIXED_DT, radius, map.height - radius);

    for (const rect of map.obstacles) {
      const nearX = clamp(nx, rect.x, rect.x + rect.w);
      const nearY = clamp(ny, rect.y, rect.y + rect.h);
      const dx = nx - nearX;
      const dy = ny - nearY;
      const dSq = dx * dx + dy * dy;
      if (dSq < radius * radius) {
        if (dSq > 1e-8) {
          const d = Math.sqrt(dSq);
          const push = radius - d;
          nx += (dx / d) * push;
          ny += (dy / d) * push;
        } else {
          nx = prevX;
          ny = prevY;
        }
      }
    }

    // Mirror engine's solid non-pushing collision + front-contact snag with grounded Daisy
    if (solidDaisy) {
      const minD = radius + solidDaisy.r;
      const bdx = nx - solidDaisy.x;
      const bdy = ny - solidDaisy.y;
      const bDist = hypot(bdx, bdy);
      if (bDist < minD) {
        const pdx = prevX - solidDaisy.x;
        const pdy = prevY - solidDaisy.y;
        const pDist = hypot(pdx, pdy);
        if (pDist < minD - 1e-3) {
          if (bDist < pDist) {
            nx = prevX;
            ny = prevY;
          }
        } else if (bDist > 1e-6 && pDist > 1e-6) {
          const mdx = nx - prevX;
          const mdy = ny - prevY;
          const mLen = hypot(mdx, mdy);
          const approachCos = mLen > 1e-6 ? (mdx / mLen) * (pdx / pDist) + (mdy / mLen) * (pdy / pDist) : 0;
          if (approachCos < -0.82) {
            nx = prevX;
            ny = prevY;
          } else {
            nx = solidDaisy.x + (bdx / bDist) * minD;
            ny = solidDaisy.y + (bdy / bDist) * minD;
          }
        }
      }
    }

    px = clamp(nx, radius, map.width - radius);
    py = clamp(ny, radius, map.height - radius);
  }
  return { x: px, y: py, vx: pvx, vy: pvy };
}

function getCandidateDirections(moveMode) {
  if (moveMode === '4way') {
    return [
      { x: 1, y: 0 },
      { x: -1, y: 0 },
      { x: 0, y: 1 },
      { x: 0, y: -1 },
    ];
  }
  const count = moveMode === 'free' ? 12 : 8;
  const dirs = [];
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2;
    dirs.push({ x: Math.cos(ang), y: Math.sin(ang) });
  }
  return dirs;
}

export class DemoPlayerController {
  constructor() {
    this.active = false;
    this.orbitDir = 1;
    this.pillarLockId = -1;
    this.pillarSprintDir = null;
    this.pillarSprintTimer = 0;
    this.lockedEscapeDir = null;
    this.statusText = '待機';
    this.lastInput = { moveX: 0, moveY: 0, dash: false, attack: false };
  }

  setActive(enabled) {
    this.active = Boolean(enabled);
    this.lockedEscapeDir = null;
    this.pillarLockId = -1;
    this.pillarSprintDir = null;
    this.pillarSprintTimer = 0;
    if (!this.active) {
      this.statusText = '待機';
      this.lastInput = { moveX: 0, moveY: 0, dash: false, attack: false };
    }
  }

  pickBestDirection(targetVecX, targetVecY, dirs, p, cfg, map, evalSteps = 10, solidDaisy = null) {
    const tLen = Math.max(1e-5, hypot(targetVecX, targetVecY));
    const tx = targetVecX / tLen;
    const ty = targetVecY / tLen;

    let best = dirs[0];
    let bestScore = -Infinity;

    for (const dir of dirs) {
      const align = dir.x * tx + dir.y * ty;
      const end = simulatePlayerStep(
        p.x,
        p.y,
        p.vx,
        p.vy,
        dir.x,
        dir.y,
        cfg.playerDashSpeed,
        cfg.playerRadius,
        map,
        evalSteps,
        solidDaisy
      );
      const travel = hypot(end.x - p.x, end.y - p.y);
      const expected = cfg.playerDashSpeed * (evalSteps * FIXED_DT) * 0.68;
      const blockedPenalty = travel < expected ? (expected - travel) * 4.2 : 0;
      const score = align * 2.5 - blockedPenalty;

      if (score > bestScore) {
        bestScore = score;
        best = dir;
      }
    }
    return best;
  }

  computeInput(engine) {
    if (!this.active) {
      return { moveX: 0, moveY: 0, dash: false, attack: false };
    }

    const p = engine.player;
    const d = engine.getVisualDaisy();
    const cfg = engine.config;
    const map = engine.getMap();
    const dirs = getCandidateDirections(cfg.moveDirectionMode || '8way');

    const isThreat = d.state === 'STARTUP' || d.state === 'LEAP' || d.state === 'ACTIVE';
    if (isThreat) {
      const input = this.computeTwoStepDodge(p, d, cfg, map, dirs);
      this.lastInput = input;
      return input;
    }

    this.lockedEscapeDir = null;
    const input = this.computeOpenSpaceBaitInput(p, d, cfg, map, dirs);
    this.lastInput = input;
    return input;
  }

  // Two-step curved trajectory planner: handles sidestepping around Daisy's solid body and rounding pillar corners!
  computeTwoStepDodge(p, d, cfg, map, dirs) {
    const maxRadius =
      cfg.wsBaseRadius + Math.max(0, cfg.wsHitCount - 1) * cfg.wsExpandPerHit + cfg.playerRadius;

    let estLandX = d.state === 'ACTIVE' ? d.landX : d.targetX;
    let estLandY = d.state === 'ACTIVE' ? d.landY : d.targetY;
    if (d.state !== 'ACTIVE' && !cfg.wsCanLeapOverWalls) {
      const clipped = clipSegmentToObstacles(d.x, d.y, estLandX, estLandY, cfg.daisyRadius, map);
      estLandX = clipped.x;
      estLandY = clipped.y;
    }

    const hitCx = estLandX + Math.cos(d.facing) * cfg.wsForwardOffset;
    const hitCy = estLandY + Math.sin(d.facing) * cfg.wsForwardOffset;

    const lagFrames = cfg.lagAffectsVisualCue ? Math.round((cfg.networkLagMs / 1000) * 60) : 0;
    const totalCastToLand = Math.max(1, Math.round(cfg.wsStartupFrames + cfg.wsLeapFrames));
    const framesToLand =
      d.state === 'ACTIVE' ? 0 : Math.max(2, totalCastToLand - d.castTotalFrame - lagFrames);
    const pulseInterval = Math.max(1, Math.round(cfg.wsHitIntervalFrames));
    const totalActiveFrames = Math.max(4, (cfg.wsHitCount - 1) * pulseInterval);

    // Remaining frames to hit #1 and final hit
    let evalFirst = clamp(framesToLand + 1, 2, 24);
    let evalFinal = clamp(framesToLand + totalActiveFrames + 1, 6, 38);
    if (d.state === 'ACTIVE') {
      // Focus strictly on escaping remaining pulses (e.g., hit #2) cleanly!
      const rem = Math.max(2, totalActiveFrames - d.stateFrame + 2);
      evalFirst = Math.min(rem, 6);
      evalFinal = rem;
    }

    const step1Frames = Math.min(6, evalFirst);
    const step2ToFirst = Math.max(0, evalFirst - step1Frames);
    const step2ToFinal = Math.max(2, evalFinal - step1Frames);

    const solidDaisyNow = d.state === 'LEAP' ? null : { x: d.x, y: d.y, r: cfg.daisyRadius };
    const solidDaisyLater = d.state === 'ACTIVE' ? { x: d.landX, y: d.landY, r: cfg.daisyRadius } : null;
    const behindX = -Math.cos(d.facing);
    const behindY = -Math.sin(d.facing);

    let bestDir = this.lockedEscapeDir || dirs[0];
    let bestScore = -Infinity;
    let bestTag = '範囲外へダッシュ回避!';

    for (const d1 of dirs) {
      // Phase 1: short initial move (can sidestep Daisy's solid body or clear a pillar edge)
      const mid = simulatePlayerStep(
        p.x,
        p.y,
        p.vx,
        p.vy,
        d1.x,
        d1.y,
        cfg.playerDashSpeed,
        cfg.playerRadius,
        map,
        step1Frames,
        solidDaisyNow
      );

      // Phase 2: pick best continuation direction from mid-point
      let bestContScore = -Infinity;
      let bestContTag = '範囲外へダッシュ回避!';

      for (const d2 of dirs) {
        const posFirst =
          step2ToFirst > 0
            ? simulatePlayerStep(
                mid.x,
                mid.y,
                mid.vx,
                mid.vy,
                d2.x,
                d2.y,
                cfg.playerDashSpeed,
                cfg.playerRadius,
                map,
                step2ToFirst,
                solidDaisyLater
              )
            : mid;

        const posFinal = simulatePlayerStep(
          mid.x,
          mid.y,
          mid.vx,
          mid.vy,
          d2.x,
          d2.y,
          cfg.playerDashSpeed,
          cfg.playerRadius,
          map,
          step2ToFinal,
          solidDaisyLater
        );

        const m1 = hypot(posFirst.x - hitCx, posFirst.y - hitCy) - maxRadius;
        const m2 = hypot(posFinal.x - hitCx, posFinal.y - hitCy) - maxRadius;

        const clearBoth = m1 > 0.05 && m2 > 0.05 ? 12.0 : 0;
        const clearFinal = m2 > 0.05 ? 8.5 : 0;
        const clearFirst = m1 > 0.05 ? 5.0 : 0;

        // Reward behind-Daisy cut during startup/leap; during ACTIVE prioritize pure fastest exit from hit #2!
        const netDx = posFinal.x - p.x;
        const netDy = posFinal.y - p.y;
        const netDist = Math.max(0.01, hypot(netDx, netDy));
        const behindAlign = (netDx / netDist) * behindX + (netDy / netDist) * behindY;
        const behindBonus = d.state === 'ACTIVE' ? 0 : behindAlign * 1.15;

        // Avoid ending trapped right in an outer corner
        const wallMargin = Math.min(
          posFinal.x,
          map.width - posFinal.x,
          posFinal.y,
          map.height - posFinal.y
        );
        const cornerPenalty = wallMargin < 1.1 ? (1.1 - wallMargin) * 1.4 : 0;

        // Prefer smooth direction continuity between step1 and step2 when equally safe
        const turnSmooth = (d1.x * d2.x + d1.y * d2.y) * 0.2;

        const score =
          d.state === 'ACTIVE'
            ? m2 * 9.0 + m1 * 1.5 + clearFinal + turnSmooth - cornerPenalty
            : Math.min(m1, m2) * 5.0 +
              m1 * 3.0 +
              m2 * 4.2 +
              clearBoth +
              clearFinal +
              clearFirst +
              behindBonus +
              turnSmooth -
              cornerPenalty;

        if (score > bestContScore) {
          bestContScore = score;
          if (m1 > 0 && m2 > 0) bestContTag = '完全回避!';
          else if (d.state === 'ACTIVE') bestContTag = '2段目を範囲外へ回避!';
          else if (behindAlign > 0.3) bestContTag = 'すれ違い裏回り回避!';
          else bestContTag = '範囲外へダッシュ回避!';
        }
      }

      // Mild hysteresis so the pad doesn't flicker frame-to-frame
      if (this.lockedEscapeDir) {
        bestContScore += (d1.x * this.lockedEscapeDir.x + d1.y * this.lockedEscapeDir.y) * 0.35;
      }

      if (bestContScore > bestScore) {
        bestScore = bestContScore;
        bestDir = d1;
        bestTag = bestContTag;
      }
    }

    this.lockedEscapeDir = bestDir;
    this.statusText = bestTag;

    return {
      moveX: bestDir.x,
      moveY: bestDir.y,
      dash: true,
      attack: false,
    };
  }

  // High-level Arena positioning: stay in open central space (away from pillars/corners that trap escape lanes),
  // keep full dash momentum perpendicular to Daisy, and maintain ~2.4-3.1t spacing to bait WS & cut cleanly behind!
  computeOpenSpaceBaitInput(p, d, cfg, map, dirs) {
    const solidDaisy = { x: d.x, y: d.y, r: cfg.daisyRadius };
    const dx = d.x - p.x;
    const dy = d.y - p.y;
    const dist = Math.max(0.01, hypot(dx, dy));
    const nx = dx / dist;
    const ny = dy / dist;
    const cx = map.width / 2;
    const cy = map.height / 2;

    const leftX = -ny;
    const leftY = nx;
    if (
      isPointNearObstacle(
        p.x + leftX * this.orbitDir * 2.5,
        p.y + leftY * this.orbitDir * 2.5,
        cfg.playerRadius + 1.15,
        map
      )
    ) {
      this.orbitDir *= -1;
    }

    const wsReadySoon = d.wsCooldown <= 0.45;
    const idealDist = wsReadySoon
      ? Math.max(2.35, cfg.aiCastMaxRange - 0.25)
      : Math.max(3.4, cfg.aiCastMaxRange + 0.7);

    let bestDir = dirs[0];
    let bestScore = -Infinity;

    for (const dir of dirs) {
      const end = simulatePlayerStep(
        p.x,
        p.y,
        p.vx,
        p.vy,
        dir.x,
        dir.y,
        cfg.playerDashSpeed,
        cfg.playerRadius,
        map,
        12,
        solidDaisy
      );

      const endDist = hypot(d.x - end.x, d.y - end.y);
      const distErr = Math.abs(endDist - idealDist);
      const tangentAlign = dir.x * (-ny * this.orbitDir) + dir.y * (nx * this.orbitDir);
      const travel = hypot(end.x - p.x, end.y - p.y);
      const expected = cfg.playerDashSpeed * (12 * FIXED_DT) * 0.7;
      const stuckPenalty = travel < expected ? (expected - travel) * 5.0 : 0;

      // Strong clearance from pillars & walls so escape lanes stay wide open when Daisy casts!
      let obstaclePenalty = 0;
      const wallMargin = Math.min(end.x, map.width - end.x, end.y, map.height - end.y);
      if (wallMargin < 1.8) obstaclePenalty += (1.8 - wallMargin) * 2.2;
      for (const obs of map.obstacles) {
        const nearX = clamp(end.x, obs.x, obs.x + obs.w);
        const nearY = clamp(end.y, obs.y, obs.y + obs.h);
        const oDist = hypot(end.x - nearX, end.y - nearY);
        if (oDist < 1.75) obstaclePenalty += (1.75 - oDist) * 2.8;
      }

      // Gently prefer open central area so we never get cornered
      const centerPull = -hypot(end.x - cx, end.y - cy) * 0.14;
      // Avoid body-block range (< 1.85t) unless escaping
      const bodyPenalty = endDist < 1.85 ? (1.85 - endDist) * 3.0 : 0;

      const score =
        -distErr * 1.9 +
        tangentAlign * 1.5 +
        centerPull -
        obstaclePenalty -
        stuckPenalty -
        bodyPenalty;

      if (score > bestScore) {
        bestScore = score;
        bestDir = dir;
      }
    }

    this.statusText = wsReadySoon
      ? 'WS警戒：広い空間で横ダッシュ＆裏回り準備'
      : 'CD中：中央寄りで距離調整';
    return { moveX: bestDir.x, moveY: bestDir.y, dash: true, attack: false };
  }
}
