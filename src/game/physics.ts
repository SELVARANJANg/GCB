import {
  clamp,
  POCKETS,
  PR,
  R,
  rnd,
  XMAX,
  XMIN,
  type Disc,
  type DiscType,
  type GameMode,
} from './constants.ts';

export const PTS = (t: DiscType): number => (t === 'q' ? 50 : t === 0 ? 20 : 10);

export function disc(x: number, y: number, t: DiscType, r = R, m = 1): Disc {
  return { x, y, px: x, py: y, vx: 0, vy: 0, t, r, m, out: false };
}

export function rack(md: GameMode): Disc[] {
  const ds: Disc[] = [];
  const g = R * 2 + 0.5;
  const add = (a: number, d: number, t: DiscType) =>
    ds.push(disc(500 + d * Math.cos(a), 500 + d * Math.sin(a), t));
  if (md !== 'pool') add(0, 0, 'q');
  for (let i = 0; i < 6; i++) add((i * Math.PI) / 3 - Math.PI / 2, g, (i % 2) as 0 | 1);
  for (let i = 0; i < 12; i++) {
    add((i * Math.PI) / 6 - Math.PI / 2, i % 2 ? g * Math.sqrt(3) : g * 2, (i % 2 ? 0 : 1) as 0 | 1);
  }
  let w = ds.filter((d) => d.t === 0).length;
  for (const d of ds) {
    if (w > 9 && d.t === 0) {
      d.t = 1;
      w--;
    } else if (w < 9 && d.t === 1) {
      d.t = 0;
      w++;
    }
  }
  return ds;
}

export function scatter(n: number): Disc[] {
  const ds: Disc[] = [];
  let guard = 0;
  while (ds.length < n && guard < 1000) {
    guard++;
    const x = rnd(130, 870);
    const y = rnd(150, 660);
    if (ds.every((d) => Math.hypot(d.x - x, d.y - y) > 70)) ds.push(disc(x, y, 0));
  }
  return ds;
}

export function segDist(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

export function snapX(x: number, tour: boolean): number {
  let out = clamp(x, XMIN, XMAX);
  if (tour) {
    for (const [c, dir] of [
      [XMIN, 1],
      [XMAX, -1],
    ] as const) {
      const d = Math.abs(out - c);
      if (d < 60) out = d < 30 ? c : c + dir * 60;
    }
  }
  return out;
}

export function forwardDir(dy: number, turn: number, tour: boolean): boolean {
  return !tour || (turn ? dy > -0.05 : dy < 0.05);
}

export type PhysicsEventFn = (
  type: 'pocket' | 'wall' | 'hit',
  d: Disc,
  a: number,
  b?: number
) => void;

export function step(ds: Disc[], ev?: PhysicsEventFn): boolean {
  for (let s = 0; s < 6; s++) {
    for (const d of ds) {
      if (d.out) continue;
      d.x += d.vx / 6;
      d.y += d.vy / 6;
      for (const [px, py] of POCKETS) {
        const dx = px - d.x;
        const dy = py - d.y;
        const q = Math.hypot(dx, dy);
        if (q < PR - d.r * 0.3) {
          d.out = true;
          if (ev) ev('pocket', d, px, py);
          d.vx = d.vy = 0;
          break;
        }
        if (q < PR + 8) {
          d.vx += (dx / q) * 0.1;
          d.vy += (dy / q) * 0.1;
        }
      }
      if (d.out) continue;
      if (d.x < d.r || d.x > 1000 - d.r) {
        if (ev && Math.abs(d.vx) > 2) ev('wall', d, Math.abs(d.vx));
        d.x = clamp(d.x, d.r, 1000 - d.r);
        d.vx *= -0.76;
      }
      if (d.y < d.r || d.y > 1000 - d.r) {
        if (ev && Math.abs(d.vy) > 2) ev('wall', d, Math.abs(d.vy));
        d.y = clamp(d.y, d.r, 1000 - d.r);
        d.vy *= -0.76;
      }
    }
    for (let i = 0; i < ds.length; i++) {
      const a = ds[i];
      if (a.out) continue;
      for (let j = i + 1; j < ds.length; j++) {
        const b = ds[j];
        if (b.out) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const min = a.r + b.r;
        const q2 = dx * dx + dy * dy;
        if (q2 >= min * min || !q2) continue;
        const q = Math.sqrt(q2);
        const nx = dx / q;
        const ny = dy / q;
        const ov = min - q;
        const ia = 1 / a.m;
        const ib = 1 / b.m;
        const sum = ia + ib;
        a.x -= (nx * ov * ia) / sum;
        a.y -= (ny * ov * ia) / sum;
        b.x += (nx * ov * ib) / sum;
        b.y += (ny * ov * ib) / sum;
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel < 0) {
          const k = (-1.93 * rel) / sum;
          a.vx -= k * ia * nx;
          a.vy -= k * ia * ny;
          b.vx += k * ib * nx;
          b.vy += k * ib * ny;
          if (ev && rel < -1.2) ev('hit', a, -rel);
        }
      }
    }
  }
  let moving = false;
  for (const d of ds) {
    const sp = Math.hypot(d.vx, d.vy);
    if (!sp) continue;
    const n = sp * 0.991 - 0.2;
    if (n <= 0.05) {
      d.vx = d.vy = 0;
    } else {
      d.vx *= n / sp;
      d.vy *= n / sp;
      moving = true;
    }
  }
  return moving;
}
