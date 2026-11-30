import { FIXED_DT } from './config.js?v=0.10.2';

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

function directionToGlyph(dx, dy) {
  if (hypot(dx, dy) < 0.1) return '・';
  const ang = Math.atan2(dy, dx);
  const oct = Math.round(ang / (Math.PI / 4));
  const map = {
    0: '→',
    1: '↘',
    2: '↓',
    3: '↙',
    4: '←',
    '-4': '←',
    '-3': '↖',
    '-2': '↑',
    '-1': '↗',
  };
  return map[oct] || '→';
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
          const approachCos =
            mLen > 1e-6 ? (mdx / mLen) * (pdx / pDist) + (mdy / mLen) * (pdy / pDist) : 0;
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
  // Always stick to clean 8-way directions in demo mode so even 'free' mode is visually easy for a human to mimic
  const dirs = [];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    dirs.push({ x: Math.cos(ang), y: Math.sin(ang) });
  }
  return dirs;
}

export class DemoPlayerController {
  constructor() {
    this.active = false;
    this.orbitDir = 1;
    this.orbitFlipCooldown = 0;

    // Neutral human-steady direction hold (prevents frame-by-frame twitching!)
    this.neutralDir = null;
    this.neutralHoldFrames = 0;

    // WS dodge single-direction commitment state (human-imitable!)
    this.inThreat = false;
    this.threatFrames = 0;
    this.dodgeCommitted = false;
    this.lockedEscapeDir = null;
    this.dodgeAdjustCount = 0;
    this.lockedRelationLabel = '';
    this.lockedBannerText = '';

    this.statusText = '待機';
    this.guide = null;
    this.lastInput = { moveX: 0, moveY: 0, dash: false, attack: false };
  }

  setActive(enabled) {
    this.active = Boolean(enabled);
    this.resetDodgeState();
    this.neutralDir = null;
    this.neutralHoldFrames = 0;
    this.orbitFlipCooldown = 0;
    if (!this.active) {
      this.statusText = '待機';
      this.guide = null;
      this.lastInput = { moveX: 0, moveY: 0, dash: false, attack: false };
    }
  }

  resetDodgeState() {
    this.inThreat = false;
    this.threatFrames = 0;
    this.dodgeCommitted = false;
    this.lockedEscapeDir = null;
    this.dodgeAdjustCount = 0;
    this.lockedRelationLabel = '';
    this.lockedBannerText = '';
  }

  classifyDodgeRelation(dir, attackAngle) {
    const ax = Math.cos(attackAngle);
    const ay = Math.sin(attackAngle);
    const dot = dir.x * ax + dir.y * ay;
    const glyph = directionToGlyph(dir.x, dir.y);
    if (dot < -0.35) {
      return {
        glyph,
        short: `${glyph} 攻撃の裏へすれ違い`,
        banner: `予兆反応 → ${glyph}（攻撃方向の裏）へ一直線ダッシュ!`,
      };
    }
    if (dot <= 0.35) {
      return {
        glyph,
        short: `${glyph} 攻撃軸の横へ`,
        banner: `予兆反応 → ${glyph}（攻撃軸と直角）へ一直線ダッシュ!`,
      };
    }
    return {
      glyph,
      short: `${glyph} 攻撃の逆へ離脱`,
      banner: `予兆反応 → ${glyph}（攻撃方向の外側）へ一直線ダッシュ!`,
    };
  }

  computeInput(engine) {
    if (!this.active) {
      this.guide = null;
      return { moveX: 0, moveY: 0, dash: false, attack: false };
    }

    const p = engine.player;
    const d = engine.getVisualDaisy();
    const cfg = engine.config;
    const map = engine.getMap();
    const dirs = getCandidateDirections(cfg.moveDirectionMode || '8way');

    const isThreat = d.state === 'STARTUP' || d.state === 'LEAP' || d.state === 'ACTIVE';
    if (isThreat) {
      if (!this.inThreat) {
        this.inThreat = true;
        this.threatFrames = 0;
        this.dodgeCommitted = false;
        this.lockedEscapeDir = null;
        this.dodgeAdjustCount = 0;
      }
      this.threatFrames++;
      const input = this.computeHumanSteadyDodge(p, d, cfg, map, dirs);
      this.lastInput = input;
      return input;
    }

    if (this.inThreat) {
      // Smooth handoff back to neutral: keep running our exit direction for ~14 frames so pad doesn't snap instantly
      const carryDir = this.lockedEscapeDir;
      this.resetDodgeState();
      if (carryDir) {
        this.neutralDir = carryDir;
        this.neutralHoldFrames = 14;
      }
    }

    const input = this.computeSteadyNeutralInput(p, d, cfg, map, dirs);
    this.lastInput = input;
    return input;
  }

  // Evaluate a SINGLE steady 8-way direction held straight through Hit #1 and Hit #2
  evaluateSingleDirectionEscape(
    dir,
    p,
    d,
    cfg,
    map,
    hitCx,
    hitCy,
    maxRadius,
    evalFirst,
    evalFinal,
    remainingStartupFrames
  ) {
    const solidDaisyNow =
      d.state === 'LEAP' || remainingStartupFrames <= 0
        ? null
        : { x: d.x, y: d.y, r: cfg.daisyRadius };
    const solidDaisyLater =
      d.state === 'ACTIVE' ? { x: d.landX, y: d.landY, r: cfg.daisyRadius } : null;

    // Simulate straight constant-direction dash to Hit #1 and Hit #2
    const phase1Steps = d.state === 'STARTUP' ? Math.min(evalFirst, remainingStartupFrames) : 0;
    const mid =
      phase1Steps > 0
        ? simulatePlayerStep(
            p.x,
            p.y,
            p.vx,
            p.vy,
            dir.x,
            dir.y,
            cfg.playerDashSpeed,
            cfg.playerRadius,
            map,
            phase1Steps,
            solidDaisyNow
          )
        : { x: p.x, y: p.y, vx: p.vx, vy: p.vy };

    const remFirst = Math.max(0, evalFirst - phase1Steps);
    const posFirst =
      remFirst > 0
        ? simulatePlayerStep(
            mid.x,
            mid.y,
            mid.vx,
            mid.vy,
            dir.x,
            dir.y,
            cfg.playerDashSpeed,
            cfg.playerRadius,
            map,
            remFirst,
            solidDaisyLater
          )
        : mid;

    const remFinal = Math.max(0, evalFinal - evalFirst);
    const posFinal =
      remFinal > 0
        ? simulatePlayerStep(
            posFirst.x,
            posFirst.y,
            posFirst.vx,
            posFirst.vy,
            dir.x,
            dir.y,
            cfg.playerDashSpeed,
            cfg.playerRadius,
            map,
            remFinal,
            solidDaisyLater
          )
        : posFirst;

    const m1 = hypot(posFirst.x - hitCx, posFirst.y - hitCy) - maxRadius;
    const m2 = hypot(posFinal.x - hitCx, posFinal.y - hitCy) - maxRadius;

    // Prefer escaping BOTH hits cleanly; if 1st hit is unavoidable at point-blank, strongly prioritize escaping 2nd hit!
    const clearBoth = m1 > 0.05 && m2 > 0.05 ? 18.0 : 0;
    const clearFinal = m2 > 0.08 ? 14.0 : m2 > 0.0 ? 8.0 : 0;
    const clearFirst = m1 > 0.05 ? 5.0 : 0;

    // Gentle tie-breaker for cutting diagonally behind Daisy's forward-shifted (+0.7t) hitbox
    const behindX = -Math.cos(d.facing);
    const behindY = -Math.sin(d.facing);
    const behindAlign = dir.x * behindX + dir.y * behindY;
    const behindBonus = d.state === 'ACTIVE' ? 0 : behindAlign * 0.85;

    // Penalize dashing straight into an outer corner or snagging on a pillar/Daisy
    const totalTravel = hypot(posFinal.x - p.x, posFinal.y - p.y);
    const expectedTravel = cfg.playerDashSpeed * (evalFinal * FIXED_DT) * 0.65;
    const snagPenalty = totalTravel < expectedTravel ? (expectedTravel - totalTravel) * 5.2 : 0;

    const wallMargin = Math.min(
      posFinal.x,
      map.width - posFinal.x,
      posFinal.y,
      map.height - posFinal.y
    );
    const cornerPenalty = wallMargin < 1.2 ? (1.2 - wallMargin) * 1.5 : 0;

    const score =
      d.state === 'ACTIVE'
        ? m2 * 10.5 + m1 * 1.5 + clearFinal - snagPenalty - cornerPenalty
        : Math.min(m1, m2) * 4.5 +
          m1 * 2.5 +
          m2 * 6.5 +
          clearBoth +
          clearFinal +
          clearFirst +
          behindBonus -
          snagPenalty -
          cornerPenalty;

    return { score, m1, m2, posFinal, totalTravel, expectedTravel };
  }

  // Human-imitable steady dodge: react cleanly to WS cue, pick ONE clear 8-way direction, and HOLD IT STEADY!
  computeHumanSteadyDodge(p, d, cfg, map, dirs) {
    const maxRadius =
      cfg.wsBaseRadius + Math.max(0, cfg.wsHitCount - 1) * cfg.wsExpandPerHit + cfg.playerRadius;

    let estLandX = d.state === 'ACTIVE' ? d.landX : d.targetX;
    let estLandY = d.state === 'ACTIVE' ? d.landY : d.targetY;
    if (d.state === 'STARTUP' && cfg.wsHomingStrength > 0) {
      // Account for Daisy's remaining startup homing (visual target is lagged by networkLagMs!)
      const homingBlend = clamp(cfg.wsHomingStrength * 0.48, 0, 0.58);
      estLandX += (p.x - estLandX) * homingBlend;
      estLandY += (p.y - estLandY) * homingBlend;
      const leapDx = estLandX - d.x;
      const leapDy = estLandY - d.y;
      const leapDist = hypot(leapDx, leapDy);
      if (leapDist > cfg.wsLeapMaxDist && leapDist > 1e-5) {
        estLandX = d.x + (leapDx / leapDist) * cfg.wsLeapMaxDist;
        estLandY = d.y + (leapDy / leapDist) * cfg.wsLeapMaxDist;
      }
    }
    if (d.state !== 'ACTIVE' && !cfg.wsCanLeapOverWalls) {
      const clipped = clipSegmentToObstacles(d.x, d.y, estLandX, estLandY, cfg.daisyRadius, map);
      estLandX = clipped.x;
      estLandY = clipped.y;
    }

    const estFacing =
      d.state === 'STARTUP' && hypot(estLandX - d.x, estLandY - d.y) > 0.1
        ? Math.atan2(estLandY - d.y, estLandX - d.x)
        : d.facing;
    const hitCx = estLandX + Math.cos(estFacing) * cfg.wsForwardOffset;
    const hitCy = estLandY + Math.sin(estFacing) * cfg.wsForwardOffset;

    const lagFrames = cfg.lagAffectsVisualCue ? Math.round((cfg.networkLagMs / 1000) * 60) : 0;
    const totalCastToLand = Math.max(1, Math.round(cfg.wsStartupFrames + cfg.wsLeapFrames));
    const remainingStartupFrames =
      d.state === 'STARTUP'
        ? Math.max(0, Math.round(cfg.wsStartupFrames) - d.castTotalFrame - lagFrames)
        : 0;
    const framesToLand =
      d.state === 'ACTIVE' ? 0 : Math.max(2, totalCastToLand - d.castTotalFrame - lagFrames);
    const pulseInterval = Math.max(1, Math.round(cfg.wsHitIntervalFrames));
    const totalActiveFrames = Math.max(4, (cfg.wsHitCount - 1) * pulseInterval);

    let evalFirst = clamp(framesToLand + 1, 2, 24);
    let evalFinal = clamp(framesToLand + totalActiveFrames + 1, 6, 38);
    if (d.state === 'ACTIVE') {
      const rem = Math.max(2, totalActiveFrames - d.stateFrame + 2);
      evalFirst = Math.min(rem, 6);
      evalFinal = rem;
    }

    // Visual lag (e.g. 80ms = 5f) already models real reaction time; only add brief 2f visual delay when lag is 0
    const reactionDelayFrames = lagFrames >= 3 ? 0 : 2;
    if (!this.dodgeCommitted && d.state === 'STARTUP' && this.threatFrames <= reactionDelayFrames) {
      const holdDir = this.neutralDir || dirs[0];
      const glyph = directionToGlyph(holdDir.x, holdDir.y);
      this.statusText = 'WS予兆を確認 → 回避方向へ切り替え!';
      this.guide = {
        phase: 'REACT',
        isThreat: true,
        attackAngle: d.facing,
        dodgeDir: holdDir,
        arrowGlyph: glyph,
        relationLabel: '予兆反応!',
        detailText: this.statusText,
      };
      return { moveX: holdDir.x, moveY: holdDir.y, dash: true, attack: false };
    }

    // Decide whether we need to pick (initial commit) or make AT MOST ONE deliberate adjustment
    let shouldPick = !this.dodgeCommitted || !this.lockedEscapeDir;

    if (!shouldPick && this.dodgeAdjustCount < 1) {
      const curEval = this.evaluateSingleDirectionEscape(
        this.lockedEscapeDir,
        p,
        d,
        cfg,
        map,
        hitCx,
        hitCy,
        maxRadius,
        evalFirst,
        evalFinal,
        remainingStartupFrames
      );
      const isBlocked = curEval.totalTravel < curEval.expectedTravel * 0.52;
      const failsFinal = curEval.m2 < -0.05;
      if (
        isBlocked ||
        (d.state === 'ACTIVE' && failsFinal) ||
        (d.state === 'LEAP' && d.stateFrame >= 2 && curEval.m1 < -0.1)
      ) {
        shouldPick = true;
      }
    }

    if (shouldPick) {
      let bestDir = this.lockedEscapeDir || dirs[0];
      let bestEval = null;

      for (const dir of dirs) {
        const res = this.evaluateSingleDirectionEscape(
          dir,
          p,
          d,
          cfg,
          map,
          hitCx,
          hitCy,
          maxRadius,
          evalFirst,
          evalFinal,
          remainingStartupFrames
        );
        if (!bestEval || res.score > bestEval.score) {
          bestEval = res;
          bestDir = dir;
        }
      }

      if (this.dodgeCommitted) {
        const curEval = this.evaluateSingleDirectionEscape(
          this.lockedEscapeDir,
          p,
          d,
          cfg,
          map,
          hitCx,
          hitCy,
          maxRadius,
          evalFirst,
          evalFinal,
          remainingStartupFrames
        );
        const dirChanged =
          Math.abs(bestDir.x - this.lockedEscapeDir.x) > 0.05 ||
          Math.abs(bestDir.y - this.lockedEscapeDir.y) > 0.05;
        if (dirChanged && bestEval.score > curEval.score + 1.8) {
          this.lockedEscapeDir = bestDir;
          this.dodgeAdjustCount++;
          const rel = this.classifyDodgeRelation(bestDir, d.facing);
          this.lockedRelationLabel = `${rel.glyph} 進路修正で離脱`;
          this.lockedBannerText = `跳躍軌道を確認 → ${rel.glyph} へ一直線離脱!`;
        }
      } else {
        this.dodgeCommitted = true;
        this.lockedEscapeDir = bestDir;
        const rel = this.classifyDodgeRelation(bestDir, d.facing);
        this.lockedRelationLabel = rel.short;
        this.lockedBannerText = rel.banner;
      }
    }

    const dir = this.lockedEscapeDir;
    const glyph = directionToGlyph(dir.x, dir.y);
    this.statusText = this.lockedBannerText;
    this.guide = {
      phase: d.state === 'ACTIVE' ? 'ACTIVE_EXIT' : 'DODGE',
      isThreat: true,
      attackAngle: d.facing,
      dodgeDir: dir,
      arrowGlyph: glyph,
      relationLabel: this.lockedRelationLabel,
      detailText: this.statusText,
    };

    return {
      moveX: dir.x,
      moveY: dir.y,
      dash: true,
      attack: false,
    };
  }

  // Calm, human-like steady neutral movement: holds ONE direction for 0.4-0.65s at a time!
  computeSteadyNeutralInput(p, d, cfg, map, dirs) {
    const solidDaisy = { x: d.x, y: d.y, r: cfg.daisyRadius };
    const dx = d.x - p.x;
    const dy = d.y - p.y;
    const dist = Math.max(0.01, hypot(dx, dy));
    const nx = dx / dist;
    const ny = dy / dist;
    const cx = map.width / 2;
    const cy = map.height / 2;

    if (this.orbitFlipCooldown > 0) this.orbitFlipCooldown--;

    const wsReadySoon = d.wsCooldown <= 0.55;
    const idealDist = wsReadySoon
      ? Math.max(2.75, cfg.aiCastMaxRange - 0.05)
      : Math.max(3.5, cfg.aiCastMaxRange + 0.7);

    // Check if our currently held neutral direction is still unobstructed and clean
    let mustChange = !this.neutralDir || this.neutralHoldFrames <= 0;
    if (!mustChange && this.neutralDir) {
      const probe = simulatePlayerStep(
        p.x,
        p.y,
        p.vx,
        p.vy,
        this.neutralDir.x,
        this.neutralDir.y,
        cfg.playerDashSpeed,
        cfg.playerRadius,
        map,
        12,
        solidDaisy
      );
      const travel = hypot(probe.x - p.x, probe.y - p.y);
      const expected = cfg.playerDashSpeed * (12 * FIXED_DT) * 0.55;
      const probeWall = Math.min(
        probe.x,
        map.width - probe.x,
        probe.y,
        map.height - probe.y
      );
      const probeDist = hypot(d.x - probe.x, d.y - probe.y);
      if (travel < expected || probeWall < 2.2 || probeDist < 1.75) {
        mustChange = true;
      }
    }

    if (mustChange) {
      const leftX = -ny;
      const leftY = nx;
      if (
        this.orbitFlipCooldown <= 0 &&
        isPointNearObstacle(
          p.x + leftX * this.orbitDir * 2.8,
          p.y + leftY * this.orbitDir * 2.8,
          cfg.playerRadius + 1.2,
          map
        )
      ) {
        this.orbitDir *= -1;
        this.orbitFlipCooldown = 45;
      }

      let bestDir = this.neutralDir || dirs[0];
      let bestScore = -Infinity;

      // Strong preference for clean perpendicular (横移動) during WS-ready state:
      // running straight away from Daisy traps you inside her +0.7t forward hitbox for 2 full hits!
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
          18,
          solidDaisy
        );

        const endDist = hypot(d.x - end.x, d.y - end.y);
        const distErr = Math.abs(endDist - idealDist);
        const tangentAlign = dir.x * (-ny * this.orbitDir) + dir.y * (nx * this.orbitDir);
        const awayDot = dir.x * (-nx) + dir.y * (-ny);
        const awayTrapPenalty = wsReadySoon && awayDot > 0.45 ? (awayDot - 0.45) * 4.5 : 0;

        const travel = hypot(end.x - p.x, end.y - p.y);
        const expected = cfg.playerDashSpeed * (18 * FIXED_DT) * 0.72;
        const stuckPenalty = travel < expected ? (expected - travel) * 5.2 : 0;

        let obstaclePenalty = 0;
        const wallMargin = Math.min(end.x, map.width - end.x, end.y, map.height - end.y);
        if (wallMargin < 3.0) obstaclePenalty += (3.0 - wallMargin) * 2.8;
        for (const obs of map.obstacles) {
          const nearX = clamp(end.x, obs.x, obs.x + obs.w);
          const nearY = clamp(end.y, obs.y, obs.y + obs.h);
          const oDist = hypot(end.x - nearX, end.y - nearY);
          if (oDist < 1.7) obstaclePenalty += (1.7 - oDist) * 2.2;
        }

        const centerPull = -hypot(end.x - cx, end.y - cy) * 0.34;
        const bodyPenalty = endDist < 2.15 ? (2.15 - endDist) * 3.8 : 0;

        // Smooth human preference: avoid abrupt jitter unless blocked
        const continuity = this.neutralDir
          ? (dir.x * this.neutralDir.x + dir.y * this.neutralDir.y) * 0.45
          : 0;

        const score =
          -distErr * 1.45 +
          tangentAlign * (wsReadySoon ? 2.4 : 1.55) +
          centerPull +
          continuity -
          awayTrapPenalty -
          obstaclePenalty -
          stuckPenalty -
          bodyPenalty;

        if (score > bestScore) {
          bestScore = score;
          bestDir = dir;
        }
      }

      this.neutralDir = bestDir;
      // Hold this single direction cleanly for ~0.48s (29 frames) so thumb motion is calm & easy to imitate!
      this.neutralHoldFrames = 29;
    } else {
      this.neutralHoldFrames--;
    }

    const dir = this.neutralDir;
    const glyph = directionToGlyph(dir.x, dir.y);
    this.statusText = wsReadySoon
      ? `WS警戒：${glyph} へ横移動キープ（後ろ逃げNG）`
      : `CD中：${glyph} へ移動して中央の間合い調整`;
    this.guide = {
      phase: 'NEUTRAL',
      isThreat: false,
      attackAngle: Math.atan2(p.y - d.y, p.x - d.x),
      dodgeDir: dir,
      arrowGlyph: glyph,
      relationLabel: wsReadySoon ? 'WS予兆待ち' : '間合い調整',
      detailText: this.statusText,
    };

    return { moveX: dir.x, moveY: dir.y, dash: true, attack: false };
  }
}
