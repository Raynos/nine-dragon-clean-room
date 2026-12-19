/**
 * What crosses a canyon overhead: bridges, balconies and pipes, every 25 m or so along the street and one over
 * another, each chain step one hook apart. Worked out from the plan alone, so every reader gets the same ones.
 */
import { M } from '../metrics';
import { hash2 } from '../core/rng';
import { dist3, inPoly, lerp3, pathLength, segDist, triDist } from './geom';
import { CANYON } from './open';
import type { CityQuery } from './query';
import type { Street, Vec3 } from './types';

export interface Crossing {
  readonly id: string;
  readonly street: string;
  /** 'bridge' runs wall to wall; 'balcony' hangs on one wall; both can be stood on and carry an anchor. 'pipe' is a pipe. */
  readonly kind: 'bridge' | 'balcony' | 'pipe';
  /** Middle of its top face. */
  readonly at: Vec3;
  /** Unit vector in plan, across the street. */
  readonly across: readonly [x: number, z: number];
  /** Along `across`, and along the street. */
  readonly length: number;
  readonly width: number;
  /** Height over the paving. */
  readonly over: number;
  /** Where the hook that lands here is thrown from: the paving, or the step below. */
  readonly from?: Vec3;
}

const EVERY = 26;
/** Chain steps in height: a hook with room to spare. */
const STEP = [8.5, 10.5] as const;
/** The lowest one clears the roofs of the shops along the paving. */
const LOWEST = 12.6;
const DECK = { bridge: 3, balcony: 2.6, pipe: 0.9 } as const;

export function crossings(q: CityQuery): Crossing[] {
  const out: Crossing[] = [];
  for (const d of q.plan.districts) d.streets.forEach((s, si) => {
    if (s.open < CANYON || s.covered || s.bridge) return;
    const len = pathLength(s.path), n = Math.floor(len / EVERY);
    for (let k = 0; k < n; k++) {
      const rnd = (salt: number): number => hash2(d.n * 64 + si, k, salt);
      site(q, s, ((k + 0.3 + 0.4 * rnd(1)) / n) * len, rnd, out, k);
    }
  });
  return out;
}

function site(q: CityQuery, s: Street, along: number, rnd: (salt: number) => number, out: Crossing[], k: number): void {
  let run = along, i = 0;
  while (i + 2 < s.path.length && run > dist3(s.path[i], s.path[i + 1])) run -= dist3(s.path[i], s.path[i + 1]), i++;
  const a = s.path[i], b = s.path[i + 1], l = dist3(a, b), flat = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const foot = lerp3(a, b, Math.max(0.15, Math.min(0.85, run / l)));
  const across: [number, number] = [-(b[2] - a[2]) / flat, (b[0] - a[0]) / flat];
  // A street with a place or a Well beside it is open there already.
  if (q.plan.wells.some(() => q.wellAt(foot[0], foot[1] + 5, foot[2])) || q.district(s.district).places.some((p) => inPoly(p.poly, foot[0], foot[2]) && Math.abs(p.y - foot[1]) < p.clear)) return;
  let from: Vec3 = foot;
  let side = rnd(2) < 0.5 ? -1 : 1;
  for (let j = 0, over = LOWEST + rnd(3) * 0.6; over < s.open - 4; j++, over += STEP[0] + rnd(10 + j) * (STEP[1] - STEP[0])) {
    const kind = rnd(20 + j) < 0.45 ? 'bridge' : 'balcony';
    const off = kind === 'bridge' ? 0 : side * (s.gap / 2 - 1.2);
    const at: Vec3 = [foot[0] + across[0] * off, foot[1] + over, foot[2] + across[1] * off];
    const length = kind === 'bridge' ? s.gap + 5 : 5;
    const half = length / 2;
    const ends = [-half, 0, half].map((t): Vec3 => [at[0] + across[0] * t, at[1], at[2] + across[1] * t]);
    // Another street close over or under it, or a line of sight through it: the chain ends here.
    if (ends.some((p) => !free(q, p, kind === 'bridge' && s.gap > 0)) || rides(q, at, across, half)) return;
    out.push({ id: `${s.id}/over-${k}-${j}`, street: s.id, kind, at, across, length, width: DECK[kind], over, from });
    const pipe: Vec3 = [foot[0] + (b[0] - a[0]) / flat * 5, foot[1] + over + 3.2, foot[2] + (b[2] - a[2]) / flat * 5];
    if (rnd(40 + j) < 0.6 && over + 5 < s.open && !rides(q, pipe, across, half) && [-half, 0, half].every((t) => free(q, [pipe[0] + across[0] * t, pipe[1], pipe[2] + across[1] * t], true))) {
      out.push({ id: `${s.id}/pipe-${k}-${j}`, street: s.id, kind: 'pipe', at: pipe, across, length: s.gap + 5, width: DECK.pipe, over: over + 3.2 });
    }
    from = at;
    side = -side;
  }
}

/** Does a ride pass where this one would hang? */
function rides(q: CityQuery, at: Vec3, across: readonly [number, number], half: number): boolean {
  for (let t = -half; t <= half + 1; t += 2) for (const r of q.plan.rides) {
    const p: Vec3 = [at[0] + across[0] * t, at[1] - 1.5, at[2] + across[1] * t], n = r.path.length;
    for (let i = 0; i + (r.loop ? 0 : 1) < n; i++) if (segDist(p, r.path[i], r.path[(i + 1) % n]) < 8) return true;
  }
  return false;
}

function free(q: CityQuery, p: Vec3, wide: boolean): boolean {
  for (let y = p[1] - 5; y <= p[1] + 4.5; y += 1.25) {
    for (const [dx, dz] of wide ? [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]] : [[0, 0], [2, 2], [-2, -2]]) {
      if (q.deckAt(p[0] + dx, y, p[2] + dz, 1.3)) return false;
    }
  }
  for (const c of q.plan.viewCuts) if (triDist(p, c.a, c.b, c.target) < c.half + 3.5) return false;
  return !q.wellAt(p[0], p[1], p[2]) && q.at(p[0], p[1], p[2]).fill !== 'landmark' && p[1] < M.cubeSize - 5;
}
