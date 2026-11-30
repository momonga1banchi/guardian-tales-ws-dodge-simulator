import { ARENA_MAPS, FIXED_DT, FIXED_FPS } from './config.js?v=0.11.0';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function hypot(dx, dy) {
  return Math.sqrt(dx * dx + dy * dy);
}

function resolveCircleRect(cx, cy, r, rect) {
  const nearestX = clamp(cx, rect.x, rect.x + rect.w);
  const nearestY = clamp(cy, rect.y, rect.y + rect.h);
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= r * r) {
    return { x: cx, y: cy, hit: false };
  }

  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    const push = r - dist;
    return {
      x: cx + (dx / dist) * push,
      y: cy + (dy / dist) * push,
      hit: true,
    };
  }

  // Center is inside rect: push out through nearest edge
  const leftPen = Math.abs(cx - rect.x);
  const rightPen = Math.abs(rect.x + rect.w - cx);
  const topPen = Math.abs(cy - rect.y);
  const bottomPen = Math.abs(rect.y + rect.h - cy);
  const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);

  if (minPen === leftPen) return { x: rect.x - r, y: cy, hit: true };
  if (minPen === rightPen) return { x: rect.x + rect.w + r, y: cy, hit: true };
  if (minPen === topPen) return { x: cx, y: rect.y - r, hit: true };
  return { x: cx, y: rect.y + rect.h + r, hit: true };
}

function resolveArenaBoundsAndObstacles(x, y, r, map, ignoreObstacles = false) {
  let nx = clamp(x, r, map.width - r);
  let ny = clamp(y, r, map.height - r);
  let collided = nx !== x || ny !== y;

  if (!ignoreObstacles) {
    for (let pass = 0; pass < 2; pass++) {
      for (const rect of map.obstacles) {
        const res = resolveCircleRect(nx, ny, r, rect);
        nx = res.x;
        ny = res.y;
        if (res.hit) collided = true;
      }
      nx = clamp(nx, r, map.width - r);
      ny = clamp(ny, r, map.height - r);
    }
  }
  return { x: nx, y: ny, collided };
}

// Treat the other grounded character as a solid obstacle (no mutual pushing/knockback).
// Includes realistic front-contact snagging so walking nearly head-on into an opponent blocks your path
// (matching Guardian Tales 8-way/4-way Arena body-blocking) instead of sliding frictionlessly around.
function resolveMoveAgainstSolidUnit(prevX, prevY, nextX, nextY, myR, otherX, otherY, otherR, map) {
  const minDist = myR + otherR;
  const prevDx = prevX - otherX;
  const prevDy = prevY - otherY;
  const prevDist = hypot(prevDx, prevDy);
  const dx = nextX - otherX;
  const dy = nextY - otherY;
  const nextDist = hypot(dx, dy);

  if (nextDist >= minDist) {
    return { x: nextX, y: nextY, blocked: false };
  }

  // If already overlapping (e.g. right after Daisy lands on top of player), never shove/teleport:
  // allow moving outward freely, only block moving even closer.
  if (prevDist < minDist - 1e-3) {
    if (nextDist >= prevDist) {
      return { x: nextX, y: nextY, blocked: false };
    }
    return { x: prevX, y: prevY, blocked: true };
  }

  if (nextDist < 1e-6 || prevDist < 1e-6) {
    return { x: prevX, y: prevY, blocked: true };
  }

  // Front-contact friction/snag: if moving within ~35 deg of head-on into the other character,
  // halt cleanly at contact instead of slipping sideways around them.
  const moveDx = nextX - prevX;
  const moveDy = nextY - prevY;
  const moveLen = hypot(moveDx, moveDy);
  if (moveLen > 1e-6) {
    const normalX = prevDx / prevDist;
    const normalY = prevDy / prevDist;
    const approachCos = (moveDx / moveLen) * normalX + (moveDy / moveLen) * normalY;
    if (approachCos < -0.82) {
      // Stop right at tangent contact distance along the line between centers
      const stopDist = Math.max(prevDist - Math.max(0, prevDist - minDist), minDist);
      const sx = otherX + normalX * stopDist;
      const sy = otherY + normalY * stopDist;
      const wallSafe = resolveArenaBoundsAndObstacles(sx, sy, myR, map, false);
      if (hypot(wallSafe.x - otherX, wallSafe.y - otherY) >= minDist - 1e-3) {
        return { x: wallSafe.x, y: wallSafe.y, blocked: true };
      }
      return { x: prevX, y: prevY, blocked: true };
    }
  }

  // Angled contact (> ~35 deg): slide around outer boundary cleanly, clamped by walls/pillars
  const nx = otherX + (dx / nextDist) * minDist;
  const ny = otherY + (dy / nextDist) * minDist;
  const wallSafe = resolveArenaBoundsAndObstacles(nx, ny, myR, map, false);

  // If pinned between a wall/pillar and the other unit, stop completely at previous position
  if (hypot(wallSafe.x - otherX, wallSafe.y - otherY) < minDist - 1e-3) {
    return { x: prevX, y: prevY, blocked: true };
  }
  return { x: wallSafe.x, y: wallSafe.y, blocked: true };
}

function isPointBlocked(x, y, clearance, map) {
  if (x < clearance || x > map.width - clearance || y < clearance || y > map.height - clearance) {
    return true;
  }
  for (const rect of map.obstacles) {
    if (
      x > rect.x - clearance &&
      x < rect.x + rect.w + clearance &&
      y > rect.y - clearance &&
      y < rect.y + rect.h + clearance
    ) {
      return true;
    }
  }
  return false;
}

// Returns earliest intersection t in [0, 1] between segment and expanded AABB, or null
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
    let tx1 = (minX - x1) / dx;
    let tx2 = (maxX - x1) / dx;
    if (tx1 > tx2) [tx1, tx2] = [tx2, tx1];
    tMin = Math.max(tMin, tx1);
    tMax = Math.min(tMax, tx2);
    if (tMin > tMax) return null;
  }

  if (Math.abs(dy) < 1e-8) {
    if (y1 < minY || y1 > maxY) return null;
  } else {
    let ty1 = (minY - y1) / dy;
    let ty2 = (maxY - y1) / dy;
    if (ty1 > ty2) [ty1, ty2] = [ty2, ty1];
    tMin = Math.max(tMin, ty1);
    tMax = Math.min(tMax, ty2);
    if (tMin > tMax) return null;
  }

  return tMin;
}

function isSegmentClearOfObstacles(x1, y1, x2, y2, clearance, map) {
  for (const rect of map.obstacles) {
    if (segmentExpandedRectHitT(x1, y1, x2, y2, rect, clearance) !== null) {
      return false;
    }
  }
  return true;
}

function clipSegmentToObstacles(x1, y1, x2, y2, clearance, map) {
  let bestT = 1;
  for (const rect of map.obstacles) {
    const t = segmentExpandedRectHitT(x1, y1, x2, y2, rect, clearance);
    if (t !== null && t < bestT) {
      bestT = t;
    }
  }
  if (bestT < 1) {
    const safeT = Math.max(0, bestT - 0.02);
    return {
      x: x1 + (x2 - x1) * safeT,
      y: y1 + (y2 - y1) * safeT,
      clipped: true,
    };
  }
  return { x: x2, y: y2, clipped: false };
}

// Lightweight 0.5-tile grid A* pathfinder for reliable obstacle navigation
const NAV_CELL_SIZE = 0.5;
const NAV_DIRS = [
  { dx: 1, dy: 0, cost: 1 },
  { dx: -1, dy: 0, cost: 1 },
  { dx: 0, dy: 1, cost: 1 },
  { dx: 0, dy: -1, cost: 1 },
  { dx: 1, dy: 1, cost: Math.SQRT2 },
  { dx: -1, dy: 1, cost: Math.SQRT2 },
  { dx: 1, dy: -1, cost: Math.SQRT2 },
  { dx: -1, dy: -1, cost: Math.SQRT2 },
];

function findNearestWalkableCell(cx, cy, cols, rows, blocked) {
  const startIdx = cy * cols + cx;
  if (!blocked[startIdx]) return { cx, cy };

  for (let radius = 1; radius <= 6; radius++) {
    let best = null;
    let bestDistSq = Infinity;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
        if (blocked[ny * cols + nx]) continue;
        const dSq = dx * dx + dy * dy;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          best = { cx: nx, cy: ny };
        }
      }
    }
    if (best) return best;
  }
  return { cx, cy };
}

function findNextWaypointAroundObstacles(startX, startY, goalX, goalY, clearance, map) {
  if (map.obstacles.length === 0 || isSegmentClearOfObstacles(startX, startY, goalX, goalY, clearance, map)) {
    return { x: goalX, y: goalY, direct: true };
  }

  const cols = Math.max(2, Math.round(map.width / NAV_CELL_SIZE));
  const rows = Math.max(2, Math.round(map.height / NAV_CELL_SIZE));
  const total = cols * rows;
  const blocked = new Uint8Array(total);

  for (let r = 0; r < rows; r++) {
    const wy = (r + 0.5) * NAV_CELL_SIZE;
    for (let c = 0; c < cols; c++) {
      const wx = (c + 0.5) * NAV_CELL_SIZE;
      if (isPointBlocked(wx, wy, clearance, map)) {
        blocked[r * cols + c] = 1;
      }
    }
  }

  const rawStartC = clamp(Math.floor(startX / NAV_CELL_SIZE), 0, cols - 1);
  const rawStartR = clamp(Math.floor(startY / NAV_CELL_SIZE), 0, rows - 1);
  const rawGoalC = clamp(Math.floor(goalX / NAV_CELL_SIZE), 0, cols - 1);
  const rawGoalR = clamp(Math.floor(goalY / NAV_CELL_SIZE), 0, rows - 1);

  const startCell = findNearestWalkableCell(rawStartC, rawStartR, cols, rows, blocked);
  const goalCell = findNearestWalkableCell(rawGoalC, rawGoalR, cols, rows, blocked);

  const startIdx = startCell.cy * cols + startCell.cx;
  const goalIdx = goalCell.cy * cols + goalCell.cx;
  if (startIdx === goalIdx) {
    return { x: goalX, y: goalY, direct: false };
  }

  const gScore = new Float32Array(total);
  gScore.fill(Infinity);
  const fScore = new Float32Array(total);
  fScore.fill(Infinity);
  const cameFrom = new Int32Array(total);
  cameFrom.fill(-1);
  const closed = new Uint8Array(total);
  const inOpen = new Uint8Array(total);

  gScore[startIdx] = 0;
  fScore[startIdx] = hypot(goalCell.cx - startCell.cx, goalCell.cy - startCell.cy);
  const openList = [startIdx];
  inOpen[startIdx] = 1;

  let found = false;

  while (openList.length > 0) {
    // Pick lowest fScore (grid is tiny, linear scan is < 0.03ms)
    let bestPos = 0;
    let bestF = fScore[openList[0]];
    for (let i = 1; i < openList.length; i++) {
      const f = fScore[openList[i]];
      if (f < bestF) {
        bestF = f;
        bestPos = i;
      }
    }

    const curr = openList[bestPos];
    openList[bestPos] = openList[openList.length - 1];
    openList.pop();
    inOpen[curr] = 0;

    if (curr === goalIdx) {
      found = true;
      break;
    }

    closed[curr] = 1;
    const cx = curr % cols;
    const cy = Math.floor(curr / cols);

    for (const dir of NAV_DIRS) {
      const nx = cx + dir.dx;
      const ny = cy + dir.dy;
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;

      const nIdx = ny * cols + nx;
      if (closed[nIdx] || blocked[nIdx]) continue;

      // Prevent diagonal corner cutting through obstacles
      if (dir.dx !== 0 && dir.dy !== 0) {
        if (blocked[cy * cols + nx] || blocked[ny * cols + cx]) continue;
      }

      const tentativeG = gScore[curr] + dir.cost;
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = curr;
        gScore[nIdx] = tentativeG;
        fScore[nIdx] = tentativeG + hypot(goalCell.cx - nx, goalCell.cy - ny);
        if (!inOpen[nIdx]) {
          openList.push(nIdx);
          inOpen[nIdx] = 1;
        }
      }
    }
  }

  if (!found) {
    return { x: goalX, y: goalY, direct: false };
  }

  // Reconstruct world-space path from start -> goal
  const path = [];
  let trace = goalIdx;
  while (trace !== -1 && trace !== startIdx) {
    const tx = (trace % cols + 0.5) * NAV_CELL_SIZE;
    const ty = (Math.floor(trace / cols) + 0.5) * NAV_CELL_SIZE;
    path.push({ x: tx, y: ty });
    trace = cameFrom[trace];
  }
  path.reverse();

  if (path.length === 0) {
    return { x: goalX, y: goalY, direct: false };
  }

  // String-pulling: pick the farthest waypoint with unobstructed line-of-sight
  for (let i = path.length - 1; i >= 0; i--) {
    if (isSegmentClearOfObstacles(startX, startY, path[i].x, path[i].y, clearance * 0.96, map)) {
      return { x: path[i].x, y: path[i].y, direct: false };
    }
  }

  return { x: path[0].x, y: path[0].y, direct: false };
}

export class DodgeSimulationEngine {
  constructor(config, onEvent = null) {
    this.config = { ...config };
    this.onEvent = onEvent;
    this.paused = false;
    this.frameCount = 0;
    this.accumulator = 0;

    this.reset(true);
  }

  getMap() {
    return ARENA_MAPS[this.config.mapId] || ARENA_MAPS.fourPillars;
  }

  updateConfig(partial) {
    const prevMapId = this.config.mapId;
    Object.assign(this.config, partial);
    if (partial.mapId && partial.mapId !== prevMapId) {
      this.reset(false);
    }
  }

  reset(resetStats = false) {
    const map = this.getMap();
    this.frameCount = 0;
    this.accumulator = 0;

    this.player = {
      x: map.playerSpawn.x,
      y: map.playerSpawn.y,
      vx: 0,
      vy: 0,
      facing: 0,
      isDashing: false,
      isAttacking: false,
      ailment: 0,
      ailmentDecayWait: 0,
      stunTimer: 0,
      airborneZ: 0,
      hitFlashTimer: 0,
      trail: [],
    };

    this.daisy = {
      x: map.daisySpawn.x,
      y: map.daisySpawn.y,
      z: 0,
      vx: 0,
      vy: 0,
      facing: Math.PI,
      state: 'IDLE', // IDLE | STARTUP | LEAP | ACTIVE | RECOVERY
      stateFrame: 0,
      castTotalFrame: 0,
      wsCooldown: Math.min(1.6, this.config.wsCooldownSec),
      aiDelayFrames: 12,
      aiStrafeDir: 1,
      aiFeintTimer: 0.7,
      aiPauseTimer: 0,
      defBuffTimer: 0,
      navWaypoint: null,
      navRepathTick: 0,
      // Leap skill runtime fields
      leapStartX: map.daisySpawn.x,
      leapStartY: map.daisySpawn.y,
      targetX: map.playerSpawn.x,
      targetY: map.playerSpawn.y,
      landX: map.daisySpawn.x,
      landY: map.daisySpawn.y,
      nextHitIndex: 0,
      nextHitFrame: 0,
      attemptHits: 0,
      attemptChained: false,
      attemptMinMargin: Infinity,
      trail: [],
    };

    this.activePulses = [];
    this.floatingTexts = [];
    this.playerHistory = [];
    this.daisyVisualHistory = [];
    this.seedHistories();

    if (resetStats || !this.stats) {
      this.stats = {
        totalAttempts: 0,
        perfectDodges: 0,
        grazes: 0,
        chainedCount: 0,
        currentStreak: 0,
        bestStreak: 0,
        totalHitsTaken: 0,
        lastResult: null,
        lastMargin: null,
        history: [],
      };
    }
  }

  seedHistories() {
    this.playerHistory = [];
    this.daisyVisualHistory = [];
    for (let i = 0; i < 65; i++) {
      this.playerHistory.push({ x: this.player.x, y: this.player.y });
      this.daisyVisualHistory.push(this.captureDaisyVisual());
    }
  }

  captureDaisyVisual() {
    const d = this.daisy;
    return {
      x: d.x,
      y: d.y,
      z: d.z,
      facing: d.facing,
      state: d.state,
      stateFrame: d.stateFrame,
      castTotalFrame: d.castTotalFrame,
      targetX: d.targetX,
      targetY: d.targetY,
      landX: d.landX,
      landY: d.landY,
      defBuffTimer: d.defBuffTimer,
      wsCooldown: d.wsCooldown,
    };
  }

  getLagFrames() {
    return clamp(Math.round((this.config.networkLagMs / 1000) * FIXED_FPS), 0, 60);
  }

  getLaggedPlayerPosition() {
    if (!this.config.lagAffectsTargetPos || this.playerHistory.length === 0) {
      return { x: this.player.x, y: this.player.y };
    }
    const lagFrames = this.getLagFrames();
    const idx = clamp(this.playerHistory.length - 1 - lagFrames, 0, this.playerHistory.length - 1);
    return this.playerHistory[idx];
  }

  getVisualDaisy() {
    if (!this.config.lagAffectsVisualCue || this.daisyVisualHistory.length === 0) {
      return this.captureDaisyVisual();
    }
    const lagFrames = this.getLagFrames();
    const idx = clamp(
      this.daisyVisualHistory.length - 1 - lagFrames,
      0,
      this.daisyVisualHistory.length - 1
    );
    return this.daisyVisualHistory[idx];
  }

  emit(type, payload = {}) {
    if (this.onEvent) this.onEvent(type, payload);
  }

  addFloatingText(x, y, text, color, scale = 1.0) {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      scale,
      age: 0,
      duration: 1.15,
    });
  }

  forceCastWS() {
    if (this.daisy.state === 'IDLE') {
      this.daisy.wsCooldown = 0;
      this.daisy.aiDelayFrames = 0;
      this.startLeapAttack();
    }
  }

  advance(realDt, inputState) {
    if (this.paused) return;
    const clampedRealDt = Math.min(realDt, 0.1);
    const scaledDt = clampedRealDt * this.config.timeScale;
    this.accumulator += scaledDt;

    let steps = 0;
    while (this.accumulator >= FIXED_DT && steps < 8) {
      this.stepFixed(inputState);
      this.accumulator -= FIXED_DT;
      steps++;
    }
  }

  stepOneFrame(inputState) {
    this.stepFixed(inputState);
  }

  stepFixed(inputState) {
    this.frameCount++;
    const map = this.getMap();

    this.updatePlayer(inputState, map);
    this.updateDaisy(map);
    this.updatePulses();
    this.updateFloatingTexts();

    // Push histories for lag simulation
    this.playerHistory.push({ x: this.player.x, y: this.player.y });
    if (this.playerHistory.length > 65) this.playerHistory.shift();

    this.daisyVisualHistory.push(this.captureDaisyVisual());
    if (this.daisyVisualHistory.length > 65) this.daisyVisualHistory.shift();
  }

  updatePlayer(input, map) {
    const p = this.player;
    const cfg = this.config;

    if (p.hitFlashTimer > 0) p.hitFlashTimer = Math.max(0, p.hitFlashTimer - FIXED_DT);

    // Airborne stun recovery
    if (p.stunTimer > 0) {
      p.stunTimer = Math.max(0, p.stunTimer - FIXED_DT);
      const t = 1 - p.stunTimer / Math.max(0.01, cfg.ailmentStunDurationSec);
      p.airborneZ = Math.sin(clamp(t, 0, 1) * Math.PI) * 1.15;
      p.vx *= 0.82;
      p.vy *= 0.82;
      if (p.stunTimer === 0) {
        p.airborneZ = 0;
        p.ailment = 0;
      }
    } else {
      p.airborneZ = 0;

      // Natural ailment decay
      if (p.ailment > 0) {
        if (p.ailmentDecayWait > 0) {
          p.ailmentDecayWait = Math.max(0, p.ailmentDecayWait - FIXED_DT);
        } else {
          p.ailment = Math.max(0, p.ailment - cfg.ailmentDecayPerSec * FIXED_DT);
        }
      }

      const ix = input.moveX || 0;
      const iy = input.moveY || 0;
      const mag = Math.min(1, hypot(ix, iy));

      p.isDashing = Boolean(input.dash);
      p.isAttacking = Boolean(input.attack);

      let maxSpeed = p.isDashing ? cfg.playerDashSpeed : cfg.playerWalkSpeed;
      if (p.isAttacking) {
        maxSpeed *= cfg.playerAttackSpeedMultiplier;
      }

      let targetVx = 0;
      let targetVy = 0;
      if (mag > 0.05) {
        const dirX = ix / mag;
        const dirY = iy / mag;
        const moveScale = p.isDashing ? 1.0 : mag;
        targetVx = dirX * moveScale * maxSpeed;
        targetVy = dirY * moveScale * maxSpeed;
        p.facing = Math.atan2(dirY, dirX);
      } else if (p.isDashing) {
        // Keep running in current facing direction while dash button is held (matches Guardian Tales)
        targetVx = Math.cos(p.facing) * maxSpeed;
        targetVy = Math.sin(p.facing) * maxSpeed;
      }

      const blend = 1 - Math.exp(-cfg.playerAccel * FIXED_DT);
      p.vx += (targetVx - p.vx) * blend;
      p.vy += (targetVy - p.vy) * blend;
    }

    const prevX = p.x;
    const prevY = p.y;
    const nextX = p.x + p.vx * FIXED_DT;
    const nextY = p.y + p.vy * FIXED_DT;
    const resolved = resolveArenaBoundsAndObstacles(nextX, nextY, cfg.playerRadius, map, false);

    // Treat grounded Daisy as an immovable solid obstacle: player cannot enter her hitbox circle
    const daisyAirborne = this.daisy.state === 'LEAP' && this.daisy.z > 0.22;
    if (!daisyAirborne) {
      const unitRes = resolveMoveAgainstSolidUnit(
        prevX,
        prevY,
        resolved.x,
        resolved.y,
        cfg.playerRadius,
        this.daisy.x,
        this.daisy.y,
        cfg.daisyRadius,
        map
      );
      p.x = unitRes.x;
      p.y = unitRes.y;
    } else {
      p.x = resolved.x;
      p.y = resolved.y;
    }

    if (this.frameCount % 2 === 0) {
      p.trail.push({ x: p.x, y: p.y, dash: p.isDashing });
      if (p.trail.length > 32) p.trail.shift();
    }
  }

  computeClampedLeapTarget(startX, startY, rawTargetX, rawTargetY) {
    const cfg = this.config;
    const map = this.getMap();
    const dx = rawTargetX - startX;
    const dy = rawTargetY - startY;
    const dist = hypot(dx, dy);

    const clampedDist = clamp(dist, cfg.wsLeapMinDist, cfg.wsLeapMaxDist);
    const angle = dist > 1e-4 ? Math.atan2(dy, dx) : this.daisy.facing;

    let tx = startX + Math.cos(angle) * clampedDist;
    let ty = startY + Math.sin(angle) * clampedDist;

    // Respect obstacles along the leap path unless wall-leap is explicitly enabled
    if (!cfg.wsCanLeapOverWalls) {
      const clipped = clipSegmentToObstacles(startX, startY, tx, ty, cfg.daisyRadius, map);
      tx = clipped.x;
      ty = clipped.y;
    }

    const safe = resolveArenaBoundsAndObstacles(tx, ty, cfg.daisyRadius, map, false);
    return { x: safe.x, y: safe.y, angle };
  }

  startLeapAttack() {
    const d = this.daisy;
    const laggedTarget = this.getLaggedPlayerPosition();

    d.state = 'STARTUP';
    d.stateFrame = 0;
    d.castTotalFrame = 0;
    d.leapStartX = d.x;
    d.leapStartY = d.y;
    d.vx = 0;
    d.vy = 0;

    const initial = this.computeClampedLeapTarget(d.x, d.y, laggedTarget.x, laggedTarget.y);
    d.targetX = initial.x;
    d.targetY = initial.y;
    d.facing = initial.angle;

    d.nextHitIndex = 0;
    d.nextHitFrame = 0;
    d.attemptHits = 0;
    d.attemptChained = false;
    d.attemptMinMargin = Infinity;

    this.emit('ws_cast', { x: d.x, y: d.y });
  }

  updateDaisy(map) {
    const d = this.daisy;
    const cfg = this.config;

    if (d.defBuffTimer > 0) {
      d.defBuffTimer = Math.max(0, d.defBuffTimer - FIXED_DT);
    }

    if (d.state === 'IDLE') {
      d.z = 0;
      if (d.wsCooldown > 0) {
        d.wsCooldown = Math.max(0, d.wsCooldown - FIXED_DT);
      }
      this.updateDaisyChaseAI(map);
      return;
    }

    d.stateFrame++;
    d.castTotalFrame++;

    if (d.state === 'STARTUP') {
      // Partial homing during startup wind-up
      if (d.castTotalFrame <= cfg.wsHomingFrames && cfg.wsHomingStrength > 0) {
        const lagged = this.getLaggedPlayerPosition();
        const desired = this.computeClampedLeapTarget(d.leapStartX, d.leapStartY, lagged.x, lagged.y);
        const alpha = clamp(cfg.wsHomingStrength * 0.22, 0.02, 0.45);
        d.targetX += (desired.x - d.targetX) * alpha;
        d.targetY += (desired.y - d.targetY) * alpha;
        if (!cfg.wsCanLeapOverWalls) {
          const clipped = clipSegmentToObstacles(
            d.leapStartX,
            d.leapStartY,
            d.targetX,
            d.targetY,
            cfg.daisyRadius,
            map
          );
          d.targetX = clipped.x;
          d.targetY = clipped.y;
        }
        d.facing = Math.atan2(d.targetY - d.leapStartY, d.targetX - d.leapStartX);
      }

      if (d.stateFrame >= Math.max(1, Math.round(cfg.wsStartupFrames))) {
        d.state = 'LEAP';
        d.stateFrame = 0;
        this.emit('ws_leap', { x: d.x, y: d.y });
      }
      return;
    }

    if (d.state === 'LEAP') {
      const leapFrames = Math.max(1, Math.round(cfg.wsLeapFrames));

      // Early-leap subtle homing if homingFrames extends into leap
      if (d.castTotalFrame <= cfg.wsHomingFrames && cfg.wsHomingStrength > 0) {
        const lagged = this.getLaggedPlayerPosition();
        const desired = this.computeClampedLeapTarget(d.leapStartX, d.leapStartY, lagged.x, lagged.y);
        const alpha = clamp(cfg.wsHomingStrength * 0.14, 0.01, 0.25);
        d.targetX += (desired.x - d.targetX) * alpha;
        d.targetY += (desired.y - d.targetY) * alpha;
        if (!cfg.wsCanLeapOverWalls) {
          const clipped = clipSegmentToObstacles(
            d.leapStartX,
            d.leapStartY,
            d.targetX,
            d.targetY,
            cfg.daisyRadius,
            map
          );
          d.targetX = clipped.x;
          d.targetY = clipped.y;
        }
        d.facing = Math.atan2(d.targetY - d.leapStartY, d.targetX - d.leapStartX);
      }

      const t = clamp(d.stateFrame / leapFrames, 0, 1);
      // Slightly snappier low-leap curve
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const desiredX = d.leapStartX + (d.targetX - d.leapStartX) * ease;
      const desiredY = d.leapStartY + (d.targetY - d.leapStartY) * ease;

      const resolved = resolveArenaBoundsAndObstacles(
        desiredX,
        desiredY,
        cfg.daisyRadius,
        map,
        cfg.wsCanLeapOverWalls
      );
      d.x = resolved.x;
      d.y = resolved.y;
      d.z = Math.sin(t * Math.PI) * 1.35;

      if (this.frameCount % 2 === 0) {
        d.trail.push({ x: d.x, y: d.y, z: d.z });
        if (d.trail.length > 18) d.trail.shift();
      }

      if (d.stateFrame >= leapFrames) {
        // Ensure valid landing position even if leaping over walls
        const safeLand = resolveArenaBoundsAndObstacles(d.x, d.y, cfg.daisyRadius, map, false);
        d.x = safeLand.x;
        d.y = safeLand.y;
        d.z = 0;
        d.landX = d.x;
        d.landY = d.y;
        d.state = 'ACTIVE';
        d.stateFrame = 0;
        d.nextHitIndex = 0;
        d.nextHitFrame = 0;
        d.defBuffTimer = 4.0; // Icicle Baron exclusive effect: +25% DEF for 4s
        this.triggerHitPulse(0);
        d.nextHitIndex = 1;
        d.nextHitFrame = Math.max(1, Math.round(cfg.wsHitIntervalFrames));
      }
      return;
    }

    if (d.state === 'ACTIVE') {
      const totalHits = Math.max(1, Math.round(cfg.wsHitCount));
      const interval = Math.max(1, Math.round(cfg.wsHitIntervalFrames));

      if (d.nextHitIndex < totalHits && d.stateFrame >= d.nextHitFrame) {
        this.triggerHitPulse(d.nextHitIndex);
        d.nextHitIndex++;
        d.nextHitFrame += interval;
      }

      const activeEndFrame = (totalHits - 1) * interval + 6;
      if (d.stateFrame >= activeEndFrame) {
        d.state = 'RECOVERY';
        d.stateFrame = 0;
      }
      return;
    }

    if (d.state === 'RECOVERY') {
      if (d.stateFrame >= Math.max(1, Math.round(cfg.wsRecoveryFrames))) {
        this.finalizeAttempt();
        d.state = 'IDLE';
        d.stateFrame = 0;
        d.wsCooldown = cfg.wsCooldownSec;
        d.aiDelayFrames = Math.floor(Math.random() * (cfg.aiCastDelayJitterFrames + 1));
      }
    }
  }

  updateDaisyChaseAI(map) {
    const d = this.daisy;
    const cfg = this.config;
    const target = this.getLaggedPlayerPosition();
    const directDx = target.x - d.x;
    const directDy = target.y - d.y;
    const directDist = hypot(directDx, directDy);

    const navClearance = cfg.daisyRadius + 0.08;
    const hasLineOfSight = isSegmentClearOfObstacles(
      d.x,
      d.y,
      target.x,
      target.y,
      navClearance,
      map
    );

    // Recompute obstacle-avoiding waypoint periodically (or immediately when LOS is blocked)
    d.navRepathTick--;
    if (!hasLineOfSight) {
      if (d.navRepathTick <= 0 || !d.navWaypoint) {
        d.navWaypoint = findNextWaypointAroundObstacles(
          d.x,
          d.y,
          target.x,
          target.y,
          navClearance,
          map
        );
        d.navRepathTick = 5;
      }
    } else {
      d.navWaypoint = { x: target.x, y: target.y, direct: true };
      d.navRepathTick = 0;
    }

    const steerTarget = d.navWaypoint || target;
    const sdx = steerTarget.x - d.x;
    const sdy = steerTarget.y - d.y;
    const steerDist = hypot(sdx, sdy);

    const closePressureZone = directDist < 1.85;

    // Feint / strafe timer for realistic Arena pacing at mid-range
    d.aiFeintTimer -= FIXED_DT;
    if (d.aiFeintTimer <= 0) {
      d.aiStrafeDir = Math.random() < 0.5 ? -1 : 1;
      d.aiFeintTimer = 0.45 + Math.random() * 0.85;
      if (hasLineOfSight && !closePressureZone && Math.random() < cfg.aiFeintIntensity * 0.55) {
        d.aiPauseTimer = 0.1 + Math.random() * 0.16;
      }
    }

    if (d.aiPauseTimer > 0 && hasLineOfSight && !closePressureZone) {
      d.aiPauseTimer = Math.max(0, d.aiPauseTimer - FIXED_DT);
      d.vx *= 0.8;
      d.vy *= 0.8;
    } else {
      const nx = steerDist > 1e-4 ? sdx / steerDist : 0;
      const ny = steerDist > 1e-4 ? sdy / steerDist : 0;
      let moveX = 0;
      let moveY = 0;

      if (!hasLineOfSight) {
        // Actively navigate around walls/pillars without getting stuck
        moveX = nx;
        moveY = ny;
      } else if (closePressureZone) {
        // Close-range tank pressure: stop backing away or dodging sideways;
        // step directly into the player's path so authentic Arena body-blocking occurs!
        const interceptX = target.x + this.player.vx * 0.16 - d.x;
        const interceptY = target.y + this.player.vy * 0.16 - d.y;
        const iLen = hypot(interceptX, interceptY);
        moveX = iLen > 1e-4 ? interceptX / iLen : nx;
        moveY = iLen > 1e-4 ? interceptY / iLen : ny;
      } else {
        // Mid-range feint & spacing (keeps the lively Arena mind-games!)
        let px = -ny * d.aiStrafeDir;
        let py = nx * d.aiStrafeDir;

        // Flip strafe direction if strafing would walk directly into an obstacle
        if (isPointBlocked(d.x + px * 0.75, d.y + py * 0.75, cfg.daisyRadius + 0.05, map)) {
          d.aiStrafeDir *= -1;
          px = -px;
          py = -py;
        }

        const desiredDist = d.wsCooldown <= 0.6 ? Math.min(cfg.aiCastMaxRange * 0.78, 2.3) : 2.6;
        if (directDist > desiredDist + 0.4) {
          moveX = nx + px * cfg.aiFeintIntensity * 0.36;
          moveY = ny + py * cfg.aiFeintIntensity * 0.36;
        } else {
          moveX = nx * 0.35 + px * (0.5 + cfg.aiFeintIntensity * 0.42);
          moveY = ny * 0.35 + py * (0.5 + cfg.aiFeintIntensity * 0.42);
        }
      }

      const mLen = hypot(moveX, moveY);
      const speed = cfg.daisyMoveSpeed;
      const tvx = mLen > 1e-4 ? (moveX / mLen) * speed : 0;
      const tvy = mLen > 1e-4 ? (moveY / mLen) * speed : 0;

      d.vx += (tvx - d.vx) * 0.24;
      d.vy += (tvy - d.vy) * 0.24;
    }

    if (hasLineOfSight && directDist > 0.01) {
      d.facing = Math.atan2(directDy, directDx);
    } else if (hypot(d.vx, d.vy) > 0.15) {
      d.facing = Math.atan2(d.vy, d.vx);
    }

    const prevX = d.x;
    const prevY = d.y;
    const nextX = d.x + d.vx * FIXED_DT;
    const nextY = d.y + d.vy * FIXED_DT;
    const resolved = resolveArenaBoundsAndObstacles(nextX, nextY, cfg.daisyRadius, map, false);

    // Treat player as a solid obstacle for Daisy's ground movement (player is never pushed back)
    const unitRes = resolveMoveAgainstSolidUnit(
      prevX,
      prevY,
      resolved.x,
      resolved.y,
      cfg.daisyRadius,
      this.player.x,
      this.player.y,
      cfg.playerRadius,
      map
    );
    d.x = unitRes.x;
    d.y = unitRes.y;

    // Auto-cast check: only cast when leap path is unobstructed (unless wall-leap is enabled)
    const canLeapToTarget =
      cfg.wsCanLeapOverWalls ||
      isSegmentClearOfObstacles(d.x, d.y, target.x, target.y, cfg.daisyRadius * 0.9, map);

    if (
      cfg.aiAutoCast &&
      canLeapToTarget &&
      d.wsCooldown <= 0 &&
      this.player.stunTimer <= 0 &&
      directDist >= cfg.aiCastMinRange &&
      directDist <= cfg.aiCastMaxRange
    ) {
      if (d.aiDelayFrames > 0) {
        d.aiDelayFrames--;
      } else {
        this.startLeapAttack();
      }
    }
  }

  triggerHitPulse(hitIndex) {
    const d = this.daisy;
    const p = this.player;
    const cfg = this.config;

    const cx = d.landX + Math.cos(d.facing) * cfg.wsForwardOffset;
    const cy = d.landY + Math.sin(d.facing) * cfg.wsForwardOffset;
    const radius = cfg.wsBaseRadius + hitIndex * cfg.wsExpandPerHit;

    const distToPlayer = hypot(p.x - cx, p.y - cy);
    const margin = distToPlayer - (radius + cfg.playerRadius);
    if (margin < d.attemptMinMargin) {
      d.attemptMinMargin = margin;
    }

    const didHit = margin <= 0;

    this.activePulses.push({
      x: cx,
      y: cy,
      radius,
      hitIndex,
      didHit,
      age: 0,
      duration: 0.34,
      facing: d.facing,
    });

    if (didHit) {
      d.attemptHits++;
      this.stats.totalHitsTaken++;
      p.hitFlashTimer = 0.22;
      p.ailment = Math.min(100, p.ailment + cfg.wsAilmentPerHit);
      p.ailmentDecayWait = cfg.ailmentDecayDelaySec;

      if (p.ailment >= 100 && p.stunTimer <= 0) {
        p.stunTimer = cfg.ailmentStunDurationSec;
        d.attemptChained = true;
        this.addFloatingText(p.x, p.y - 0.9, 'AIRBORNE! (浮き)', '#ff5d73', 1.25);
        this.emit('ailment_triggered', { hitIndex });
      } else {
        this.addFloatingText(
          p.x,
          p.y - 0.75,
          `HIT #${hitIndex + 1} (+${Math.round(cfg.wsAilmentPerHit)}%)`,
          '#ffb347',
          0.95
        );
        this.emit('ws_hit', { hitIndex, ailment: p.ailment });
      }
    } else {
      this.emit('ws_pulse', { hitIndex, radius });
    }
  }

  finalizeAttempt() {
    const d = this.daisy;
    const s = this.stats;
    s.totalAttempts++;

    let result = 'PERFECT';
    if (d.attemptChained) {
      result = 'CHAINED';
      s.chainedCount++;
      s.currentStreak = 0;
    } else if (d.attemptHits > 0) {
      result = 'GRAZE';
      s.grazes++;
      s.currentStreak = 0;
    } else {
      result = 'PERFECT';
      s.perfectDodges++;
      s.currentStreak++;
      if (s.currentStreak > s.bestStreak) s.bestStreak = s.currentStreak;
      const marginTxt =
        Number.isFinite(d.attemptMinMargin) ? ` (+${d.attemptMinMargin.toFixed(2)}t)` : '';
      this.addFloatingText(this.player.x, this.player.y - 0.85, `PERFECT DODGE${marginTxt}`, '#4ef0a3', 1.1);
      this.emit('perfect_dodge', { margin: d.attemptMinMargin, streak: s.currentStreak });
    }

    s.lastResult = result;
    s.lastMargin = Number.isFinite(d.attemptMinMargin) ? d.attemptMinMargin : null;
    s.history.unshift({
      id: s.totalAttempts,
      result,
      hits: d.attemptHits,
      margin: s.lastMargin,
    });
    if (s.history.length > 12) s.history.pop();

    this.emit('attempt_complete', { result, hits: d.attemptHits, margin: s.lastMargin });
  }

  updatePulses() {
    for (let i = this.activePulses.length - 1; i >= 0; i--) {
      const pulse = this.activePulses[i];
      pulse.age += FIXED_DT;
      if (pulse.age >= pulse.duration) {
        this.activePulses.splice(i, 1);
      }
    }
  }

  updateFloatingTexts() {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.age += FIXED_DT;
      ft.y -= 0.7 * FIXED_DT;
      if (ft.age >= ft.duration) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }
}
