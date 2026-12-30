import { GRID_H, GRID_W, PLAYER_RADIUS, SOLID_OBSTACLES, WORLD_BOUNDS } from './factoryData';
import { Vec2 } from './types';

const CELL_SUB = 4; // 0.25-tile high-resolution navgrid for smooth doorway & prop routing
const COLS = GRID_W * CELL_SUB;
const ROWS = GRID_H * CELL_SUB;
const DEFAULT_PAD = PLAYER_RADIUS;

export function isPointWalkable(gx: number, gy: number, pad = DEFAULT_PAD): boolean {
  if (
    gx < WORLD_BOUNDS.x1 + pad * 0.45 ||
    gx > WORLD_BOUNDS.x2 - pad * 0.45 ||
    gy < WORLD_BOUNDS.y1 + pad * 0.45 ||
    gy > WORLD_BOUNDS.y2 - pad * 0.45
  ) {
    return false;
  }
  for (let i = 0; i < SOLID_OBSTACLES.length; i++) {
    const r = SOLID_OBSTACLES[i];
    if (gx > r.x1 - pad && gx < r.x2 + pad && gy > r.y1 - pad && gy < r.y2 + pad) {
      return false;
    }
  }
  return true;
}

export function resolveCollision(x: number, y: number, radius = PLAYER_RADIUS): Vec2 {
  const minX = WORLD_BOUNDS.x1 + radius * 0.45;
  const maxX = WORLD_BOUNDS.x2 - radius * 0.45;
  const minY = WORLD_BOUNDS.y1 + radius * 0.45;
  const maxY = WORLD_BOUNDS.y2 - radius * 0.45;

  let nx = Math.max(minX, Math.min(maxX, x));
  let ny = Math.max(minY, Math.min(maxY, y));

  // Four iterative relaxation passes prevent corner tunneling & allow buttery wall-sliding!
  for (let pass = 0; pass < 4; pass++) {
    let moved = false;
    for (let i = 0; i < SOLID_OBSTACLES.length; i++) {
      const r = SOLID_OBSTACLES[i];
      const closestX = Math.max(r.x1, Math.min(r.x2, nx));
      const closestY = Math.max(r.y1, Math.min(r.y2, ny));
      const dx = nx - closestX;
      const dy = ny - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq < radius * radius) {
        if (distSq > 0.000001) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          nx += (dx / dist) * push;
          ny += (dy / dist) * push;
        } else {
          // Deep overlap fallback: eject along shortest face normal
          const dLeft = Math.abs(nx - r.x1);
          const dRight = Math.abs(r.x2 - nx);
          const dTop = Math.abs(ny - r.y1);
          const dBottom = Math.abs(r.y2 - ny);
          const minD = Math.min(dLeft, dRight, dTop, dBottom);
          if (minD === dLeft) nx = r.x1 - radius;
          else if (minD === dRight) nx = r.x2 + radius;
          else if (minD === dTop) ny = r.y1 - radius;
          else ny = r.y2 + radius;
        }
        moved = true;
      }
    }
    nx = Math.max(minX, Math.min(maxX, nx));
    ny = Math.max(minY, Math.min(maxY, ny));
    if (!moved) break;
  }

  return { x: nx, y: ny };
}

function lineOfSightClear(a: Vec2, b: Vec2): boolean {
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  const steps = Math.max(2, Math.ceil(dist / 0.14));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (!isPointWalkable(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, PLAYER_RADIUS)) {
      return false;
    }
  }
  return true;
}

function findNearestWalkableCell(cx: number, cy: number): { c: number; r: number } {
  const clampedC = Math.max(0, Math.min(COLS - 1, cx));
  const clampedR = Math.max(0, Math.min(ROWS - 1, cy));
  if (isPointWalkable((clampedC + 0.5) / CELL_SUB, (clampedR + 0.5) / CELL_SUB, PLAYER_RADIUS)) {
    return { c: clampedC, r: clampedR };
  }

  for (let rad = 1; rad <= 14; rad++) {
    let best: { c: number; r: number; d: number } | null = null;
    for (let dr = -rad; dr <= rad; dr++) {
      for (let dc = -rad; dc <= rad; dc++) {
        if (Math.abs(dr) !== rad && Math.abs(dc) !== rad) continue;
        const nc = clampedC + dc;
        const nr = clampedR + dr;
        if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
        if (isPointWalkable((nc + 0.5) / CELL_SUB, (nr + 0.5) / CELL_SUB, PLAYER_RADIUS)) {
          const d = dc * dc + dr * dr;
          if (!best || d < best.d) best = { c: nc, r: nr, d };
        }
      }
    }
    if (best) return { c: best.c, r: best.r };
  }
  return { c: clampedC, r: clampedR };
}

export function findPath(start: Vec2, goal: Vec2): Vec2[] {
  const safeStart = resolveCollision(start.x, start.y, PLAYER_RADIUS);
  const safeGoal = resolveCollision(goal.x, goal.y, PLAYER_RADIUS);
  if (lineOfSightClear(safeStart, safeGoal)) {
    return [safeGoal];
  }

  const sc = findNearestWalkableCell(
    Math.floor(safeStart.x * CELL_SUB),
    Math.floor(safeStart.y * CELL_SUB)
  );
  const gc = findNearestWalkableCell(
    Math.floor(safeGoal.x * CELL_SUB),
    Math.floor(safeGoal.y * CELL_SUB)
  );

  const startIdx = sc.r * COLS + sc.c;
  const goalIdx = gc.r * COLS + gc.c;
  if (startIdx === goalIdx) return [safeGoal];

  const total = COLS * ROWS;
  const gScore = new Float32Array(total);
  gScore.fill(1e9);
  const fScore = new Float32Array(total);
  fScore.fill(1e9);
  const cameFrom = new Int32Array(total);
  cameFrom.fill(-1);
  const closed = new Uint8Array(total);
  const inOpen = new Uint8Array(total);

  // Compact binary min-heap for instant sub-millisecond A* on 0.25-tile grid
  const heap: number[] = [];
  const pushHeap = (idx: number) => {
    heap.push(idx);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (fScore[heap[p]] <= fScore[heap[i]]) break;
      const tmp = heap[p];
      heap[p] = heap[i];
      heap[i] = tmp;
      i = p;
    }
  };
  const popHeap = (): number => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length > 0) {
      heap[0] = last;
      let i = 0;
      const n = heap.length;
      while (true) {
        const l = i * 2 + 1;
        const r = l + 1;
        let smallest = i;
        if (l < n && fScore[heap[l]] < fScore[heap[smallest]]) smallest = l;
        if (r < n && fScore[heap[r]] < fScore[heap[smallest]]) smallest = r;
        if (smallest === i) break;
        const tmp = heap[i];
        heap[i] = heap[smallest];
        heap[smallest] = tmp;
        i = smallest;
      }
    }
    return top;
  };

  gScore[startIdx] = 0;
  fScore[startIdx] = Math.hypot(gc.c - sc.c, gc.r - sc.r);
  pushHeap(startIdx);
  inOpen[startIdx] = 1;

  const dirs = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.4142],
    [1, -1, 1.4142],
    [-1, 1, 1.4142],
    [-1, -1, 1.4142],
  ];

  let found = false;
  let iterations = 0;

  while (heap.length > 0 && iterations < 8000) {
    iterations++;
    const current = popHeap();
    if (closed[current]) continue;

    if (current === goalIdx) {
      found = true;
      break;
    }
    closed[current] = 1;

    const cr = Math.floor(current / COLS);
    const cc = current % COLS;

    for (let d = 0; d < dirs.length; d++) {
      const [dc, dr, cost] = dirs[d];
      const nc = cc + dc;
      const nr = cr + dr;
      if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
      const nIdx = nr * COLS + nc;
      if (closed[nIdx]) continue;

      const gx = (nc + 0.5) / CELL_SUB;
      const gy = (nr + 0.5) / CELL_SUB;
      if (!isPointWalkable(gx, gy, PLAYER_RADIUS)) continue;

      // Prevent diagonal corner cutting around walls, crates & door posts
      if (dc !== 0 && dr !== 0) {
        if (
          !isPointWalkable((cc + dc + 0.5) / CELL_SUB, (cr + 0.5) / CELL_SUB, PLAYER_RADIUS) ||
          !isPointWalkable((cc + 0.5) / CELL_SUB, (cr + dr + 0.5) / CELL_SUB, PLAYER_RADIUS)
        ) {
          continue;
        }
      }

      const tentativeG = gScore[current] + cost;
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = current;
        gScore[nIdx] = tentativeG;
        fScore[nIdx] = tentativeG + Math.hypot(gc.c - nc, gc.r - nr);
        if (!inOpen[nIdx]) {
          inOpen[nIdx] = 1;
        }
        pushHeap(nIdx);
      }
    }
  }

  if (!found) return [safeGoal];

  // Reconstruct raw path
  const raw: Vec2[] = [];
  let cur = goalIdx;
  while (cur !== -1 && cur !== startIdx) {
    const r = Math.floor(cur / COLS);
    const c = cur % COLS;
    raw.push({ x: (c + 0.5) / CELL_SUB, y: (r + 0.5) / CELL_SUB });
    cur = cameFrom[cur];
  }
  raw.reverse();
  raw[raw.length - 1] = safeGoal;

  // Greedy line-of-sight smoothing for graceful diagonal paths through doorways
  const smooth: Vec2[] = [];
  let anchor = safeStart;
  let i = 0;
  while (i < raw.length) {
    let farthest = i;
    for (let j = raw.length - 1; j > i; j--) {
      if (lineOfSightClear(anchor, raw[j])) {
        farthest = j;
        break;
      }
    }
    smooth.push(raw[farthest]);
    anchor = raw[farthest];
    i = farthest + 1;
  }

  return smooth;
}
