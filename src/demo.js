import { FIXED_DT } from './config.js?v=0.6.4';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function hypot(dx, dy) {
  return Math.sqrt(dx * dx + dy * dy);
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

function segmentIntersectsRect(x1, y1, x2, y2, rect, pad = 0) {
  const minX = rect.x - pad;
  const maxX = rect.x + rect.w + pad;
  const minY = rect.y - pad;
  const maxY = rect.y + rect.h + pad;
  const dx = x2 - x1;
  const dy = y2 - y1;
  let tMin = 0;
  let tMax = 1;

  if (Math.abs(dx) < 1e-8) {
    if (x1 < minX || x1 > maxX) return false;
  } else {
    let t1 = (minX - x1) / dx;
    let t2 = (maxX - x1) / dx;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }

  if (Math.abs(dy) < 1e-8) {
    if (y1 < minY || y1 > maxY) return false;
  } else {
    let t1 = (minY - y1) / dy;
    let t2 = (maxY - y1) / dy;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }
  return true;
}

function hasObstacleBetween(x1, y1, x2, y2, map, pad = 0.2) {
  for (const rect of map.obstacles) {
    if (segmentIntersectsRect(x1, y1, x2, y2, rect, pad)) return true;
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
          nx = px;
          ny = py;
        }
      }
    }

    // Account for solid body collision with Daisy when she is grounded
    if (solidDaisy) {
      const bdx = nx - solidDaisy.x;
      const bdy = ny - solidDaisy.y;
      const minD = radius + solidDaisy.r;
      const bDistSq = bdx * bdx + bdy * bdy;
      if (bDistSq < minD * minD && bDistSq > 1e-8) {
        const bDist = Math.sqrt(bDistSq);
        const push = minD - bDist;
        nx += (bdx / bDist) * push;
        ny += (bdy / bDist) * push;
      }
    }

    px = clamp(nx, radius, map.width - radius);
    py = clamp(ny, radius, map.height - radius);
  }
  return { x: px, y: py };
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
  const count = moveMode === 'free' ? 16 : 8;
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
    this.pillarDir = 1;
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

  pickBestDirection(targetVecX, targetVecY, dirs, p, cfg, map, evalSteps = 10) {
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
        evalSteps
      );
      const travel = hypot(end.x - p.x, end.y - p.y);
      const expected = cfg.playerDashSpeed * (evalSteps * FIXED_DT) * 0.68;
      const blockedPenalty = travel < expected ? (expected - travel) * 3.8 : 0;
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
      // If we just launched a pillar corner-cut sprint and it cleanly puts the pillar between us & Daisy, finish the sprint!
      if (
        this.pillarSprintTimer > 0 &&
        this.pillarSprintDir &&
        d.state !== 'ACTIVE' &&
        !cfg.wsCanLeapOverWalls
      ) {
        const proj = simulatePlayerStep(
          p.x,
          p.y,
          p.vx,
          p.vy,
          this.pillarSprintDir.x,
          this.pillarSprintDir.y,
          cfg.playerDashSpeed,
          cfg.playerRadius,
          map,
          16
        );
        if (hasObstacleBetween(d.x, d.y, proj.x, proj.y, map, 0.2)) {
          this.pillarSprintTimer -= FIXED_DT;
          this.statusText = '柱の角抜け完全回避!';
          const input = {
            moveX: this.pillarSprintDir.x,
            moveY: this.pillarSprintDir.y,
            dash: true,
            attack: false,
          };
          this.lastInput = input;
          return input;
        }
      }

      const input = this.computeDodgeInput(p, d, cfg, map, dirs);
      this.lastInput = input;
      return input;
    }

    this.lockedEscapeDir = null;
    const input =
      map.obstacles.length > 0
        ? this.computePillarKiteInput(p, d, cfg, map, dirs)
        : this.computeOpenBaitInput(p, d, cfg, map, dirs);
    this.lastInput = input;
    return input;
  }

  computeDodgeInput(p, d, cfg, map, dirs) {
    const maxRadius =
      cfg.wsBaseRadius + Math.max(0, cfg.wsHitCount - 1) * cfg.wsExpandPerHit + cfg.playerRadius;

    const landX = d.state === 'ACTIVE' ? d.landX : d.targetX;
    const landY = d.state === 'ACTIVE' ? d.landY : d.targetY;
    const hitCx = landX + Math.cos(d.facing) * cfg.wsForwardOffset;
    const hitCy = landY + Math.sin(d.facing) * cfg.wsForwardOffset;

    const lagFrames = cfg.lagAffectsVisualCue ? Math.round((cfg.networkLagMs / 1000) * 60) : 0;
    const totalCastToLand = Math.max(1, Math.round(cfg.wsStartupFrames + cfg.wsLeapFrames));
    const framesToLand =
      d.state === 'ACTIVE'
        ? 0
        : Math.max(2, totalCastToLand - d.castTotalFrame - lagFrames);
    const pulseSpan = Math.max(4, (cfg.wsHitCount - 1) * cfg.wsHitIntervalFrames + 2);

    const evalFirst = clamp(framesToLand + 1, 2, 24);
    const evalFinal = clamp(framesToLand + pulseSpan, 6, 36);

    const behindX = -Math.cos(d.facing);
    const behindY = -Math.sin(d.facing);
    const solidDaisy = d.state === 'LEAP' ? null : { x: d.x, y: d.y, r: cfg.daisyRadius };

    let bestDir = this.lockedEscapeDir || dirs[0];
    let bestScore = -Infinity;
    let bestTag = '範囲外へダッシュ回避!';

    for (const dir of dirs) {
      const posFirst = simulatePlayerStep(
        p.x,
        p.y,
        p.vx,
        p.vy,
        dir.x,
        dir.y,
        cfg.playerDashSpeed,
        cfg.playerRadius,
        map,
        evalFirst,
        solidDaisy
      );
      const posFinal = simulatePlayerStep(
        p.x,
        p.y,
        p.vx,
        p.vy,
        dir.x,
        dir.y,
        cfg.playerDashSpeed,
        cfg.playerRadius,
        map,
        evalFinal,
        solidDaisy
      );

      const m1 = hypot(posFirst.x - hitCx, posFirst.y - hitCy) - maxRadius;
      const m2 = hypot(posFinal.x - hitCx, posFinal.y - hitCy) - maxRadius;

      const behindDot = dir.x * behindX + dir.y * behindY;
      const clearBoth = m1 > 0.05 && m2 > 0.05 ? 6.5 : 0;
      const clearFirst = m1 > 0.02 ? 4.0 : 0;
      const blockedByPillar =
        map.obstacles.length > 0 &&
        !cfg.wsCanLeapOverWalls &&
        hasObstacleBetween(d.x, d.y, posFirst.x, posFirst.y, map, 0.25);

      const travel = hypot(posFirst.x - p.x, posFirst.y - p.y);
      const expected = cfg.playerDashSpeed * (evalFirst * FIXED_DT) * 0.65;
      const stuckPenalty = travel < expected ? (expected - travel) * 3.5 : 0;

      let score =
        Math.min(m1, m2) * 5.2 +
        m1 * 3.2 +
        m2 * 1.4 +
        clearBoth +
        clearFirst +
        behindDot * 1.35 -
        stuckPenalty;

      if (this.lockedEscapeDir) {
        const same = dir.x * this.lockedEscapeDir.x + dir.y * this.lockedEscapeDir.y;
        score += same * 0.45;
      }

      if (score > bestScore) {
        bestScore = score;
        bestDir = dir;
        if (blockedByPillar && m1 > -0.1) bestTag = '柱の角抜け回避!';
        else if (behindDot > 0.3) bestTag = 'すれ違い裏回り回避!';
        else bestTag = '範囲外へダッシュ回避!';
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

  // Authentic Arena 4-pillar technique:
  // Stay at the corner edge to bait Daisy's WS at ~2.2-2.7t, then immediately dash along the pillar's
  // far side so Daisy's leap clips the pillar corner -> clean 0-hit PERFECT DODGE!
  computePillarKiteInput(p, d, cfg, map, dirs) {
    let bestObsIdx = this.pillarLockId;
    if (bestObsIdx < 0 || bestObsIdx >= map.obstacles.length) bestObsIdx = 0;

    let bestObsDist = Infinity;
    for (let i = 0; i < map.obstacles.length; i++) {
      const o = map.obstacles[i];
      const ox = o.x + o.w / 2;
      const oy = o.y + o.h / 2;
      const dist = hypot(p.x - ox, p.y - oy) + (i === this.pillarLockId ? -1.8 : 0);
      if (dist < bestObsDist) {
        bestObsDist = dist;
        bestObsIdx = i;
      }
    }
    this.pillarLockId = bestObsIdx;

    const obs = map.obstacles[bestObsIdx];
    const ox = obs.x + obs.w / 2;
    const oy = obs.y + obs.h / 2;
    const halfW = obs.w * 0.5 + cfg.playerRadius + 0.32;
    const halfH = obs.h * 0.5 + cfg.playerRadius + 0.32;

    // 4 tight corner waypoints in clockwise order around the pillar
    const corners = [
      { x: ox - halfW, y: oy - halfH }, // 0: TL
      { x: ox + halfW, y: oy - halfH }, // 1: TR
      { x: ox + halfW, y: oy + halfH }, // 2: BR
      { x: ox - halfW, y: oy + halfH }, // 3: BL
    ];

    const angP = Math.atan2(p.y - oy, p.x - ox);
    const angD = Math.atan2(d.y - oy, d.x - ox);
    let diff = angP - angD;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    // Orbit direction away from Daisy around the pillar
    const stepSign = diff >= 0 ? 1 : -1;
    const distToDaisy = hypot(d.x - p.x, d.y - p.y);
    const hasLOS = !hasObstacleBetween(d.x, d.y, p.x, p.y, map, 0.35);

    // Find which corner is closest to player
    let curCorner = 0;
    let minCDist = Infinity;
    for (let i = 0; i < 4; i++) {
      const cd = hypot(corners[i].x - p.x, corners[i].y - p.y);
      if (cd < minCDist) {
        minCDist = cd;
        curCorner = i;
      }
    }

    // Next corner around the pillar away from Daisy
    const nextIdx = (curCorner + (stepSign > 0 ? 1 : 3)) % 4;
    const nextCorner = corners[nextIdx];

    if (d.wsCooldown <= 0.35) {
      // Continue committed corner-cut sprint cleanly past the pillar flank
      if (this.pillarSprintTimer > 0 && this.pillarSprintDir) {
        this.pillarSprintTimer -= FIXED_DT;
        this.statusText = '柱の角抜けダッシュ!';
        return {
          moveX: this.pillarSprintDir.x,
          moveY: this.pillarSprintDir.y,
          dash: true,
          attack: false,
        };
      }

      // Pick the corner where Daisy has LOS at ~2.2-2.8t AND stepping along the pillar edge immediately puts the pillar between us!
      let baitIdx = curCorner;
      let bestBaitScore = -Infinity;
      for (let i = 0; i < 4; i++) {
        const c = corners[i];
        const dc = hypot(c.x - d.x, c.y - d.y);
        const pc = hypot(c.x - p.x, c.y - p.y);
        const cLos = !hasObstacleBetween(d.x, d.y, c.x, c.y, map, 0.32);
        const nextC = corners[(i + (stepSign > 0 ? 1 : 3)) % 4];
        const nextBlocked = hasObstacleBetween(d.x, d.y, nextC.x, nextC.y, map, 0.25);
        const score =
          (cLos ? 2.5 : -1.0) +
          (nextBlocked ? 3.5 : -1.5) -
          Math.abs(dc - 2.45) * 1.6 -
          pc * 0.55;
        if (score > bestBaitScore) {
          bestBaitScore = score;
          baitIdx = i;
        }
      }

      const baitCorner = corners[baitIdx];
      const escapeCorner = corners[(baitIdx + (stepSign > 0 ? 1 : 3)) % 4];
      const distToBait = hypot(baitCorner.x - p.x, baitCorner.y - p.y);

      if (!hasLOS || distToDaisy > cfg.aiCastMaxRange + 0.05 || distToBait > 0.75) {
        if (distToBait > 0.25) {
          const bestDir = this.pickBestDirection(baitCorner.x - p.x, baitCorner.y - p.y, dirs, p, cfg, map, 8);
          this.statusText = '柱の角へ移動（WS誘発待機）';
          return { moveX: bestDir.x, moveY: bestDir.y, dash: true, attack: false };
        }
        // Gentle micro-step along the pillar edge instead of standing completely frozen
        const microDir = this.pickBestDirection(escapeCorner.x - baitCorner.x, escapeCorner.y - baitCorner.y, dirs, p, cfg, map, 6);
        this.statusText = '柱の角でWS誘発待ち';
        return { moveX: microDir.x, moveY: microDir.y, dash: false, attack: false };
      }

      // Daisy is in LOS & cast range! Commit a straight full-speed dash along the pillar's side
      // straight past the far corner so Daisy's leap gets blocked by the pillar!
      const edgeX = escapeCorner.x - baitCorner.x;
      const edgeY = escapeCorner.y - baitCorner.y;
      const bestDir = this.pickBestDirection(edgeX, edgeY, dirs, p, cfg, map, 14);
      this.pillarSprintDir = bestDir;
      this.pillarSprintTimer = 0.65;
      this.statusText = '柱の角抜けダッシュ!';
      return { moveX: bestDir.x, moveY: bestDir.y, dash: true, attack: false };
    }

    this.pillarSprintTimer = 0;
    this.pillarSprintDir = null;

    // Cooldown phase: dash around to the next safe corner
    const bestDir = this.pickBestDirection(nextCorner.x - p.x, nextCorner.y - p.y, dirs, p, cfg, map, 10);
    this.statusText = 'CD中：柱周りで距離調整';
    return { moveX: bestDir.x, moveY: bestDir.y, dash: true, attack: false };
  }

  // Open Arena technique: maintain bait range and keep momentum ready to cut behind Daisy
  computeOpenBaitInput(p, d, cfg, map, dirs) {
    const dx = d.x - p.x;
    const dy = d.y - p.y;
    const dist = Math.max(0.01, hypot(dx, dy));
    const nx = dx / dist;
    const ny = dy / dist;
    const cx = map.width / 2;
    const cy = map.height / 2;

    const leftX = -ny;
    const leftY = nx;
    if (isPointNearObstacle(p.x + leftX * this.orbitDir * 2.0, p.y + leftY * this.orbitDir * 2.0, cfg.playerRadius + 0.8, map)) {
      this.orbitDir *= -1;
    }

    const wsReadySoon = d.wsCooldown <= 0.5;
    const idealDist = wsReadySoon ? Math.max(2.1, cfg.aiCastMaxRange - 0.35) : Math.max(3.2, cfg.aiCastMaxRange + 0.5);
    const radial = dist > idealDist + 0.3 ? 0.55 : dist < idealDist - 0.3 ? -0.55 : 0;

    const goalX = nx * radial + -ny * this.orbitDir * 0.85 + (cx - p.x) * 0.1;
    const goalY = ny * radial + nx * this.orbitDir * 0.85 + (cy - p.y) * 0.1;
    const bestDir = this.pickBestDirection(goalX, goalY, dirs, p, cfg, map, 10);

    this.statusText = wsReadySoon ? 'WS警戒：横ダッシュ＆裏回り準備' : '間合い調整';
    return { moveX: bestDir.x, moveY: bestDir.y, dash: true, attack: false };
  }
}
