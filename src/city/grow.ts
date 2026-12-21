/**
 * Fills blank Mass with back lanes: seeded routes that leave one street, thread the solid between Districts,
 * keep clear of everything already there, and come out on another street or over a Well. Run by tools/city/grow.mjs, which
 * writes strata/back-lanes.ts. That file is plan data like the rest: edit it by hand, or grow it again.
 */
import { Rng } from '../core/rng';
import { area, clash, dist3, distXZ, inPoly, polyDist, samplePath, segDist, triDist, wellAt, type Way } from './geom';

import type { CityPlan, District, Vec2, Vec3 } from './types';

export interface Lane { id: string; name: string; width: number; open: number; path: Vec3[] }
export interface Court { id: string; name: string; y: number; clear: number; poly: Vec2[] }
export interface Grown { lanes: Record<string, Lane[]>; courts: Record<string, Court[]> }

const XZ = 8, Y = 4;
/** lanes wanted per District by stratum */
const WANT: Record<string, number> = { floor: 5, metro: 6, 'old-streets': 7, maze: 7, roads: 7, roofs: 6, heights: 2 };
const TRADES = ['Umbrella-menders', 'Cage-makers', 'Knife-grinders', 'Candle-dippers', 'Eel-sellers', 'Letter-writers', 'Button-makers', 'Fan-painters', 'Clock-menders', 'Rope-splicers', 'Tofu-pressers', 'Seal-cutters', 'Bone-setters', 'Lamp-trimmers', 'Net-tarrers', 'Sign-painters', 'Pot-tinkers', 'Wig-makers', 'Shoe-patchers', 'Ice-carriers', 'Bird-sellers', 'Paper-makers', 'Coal-heavers', 'Glass-blowers', 'Cork-cutters', 'Spice-grinders', 'Drum-stretchers', 'Key-cutters', 'Mat-weavers', 'Needle-makers', 'Herb-dryers', 'Wire-pullers', 'Soap-boilers', 'Fish-scalers', 'Print-cutters', 'Bean-sorters', 'Hat-blockers', 'Water-carriers', 'Dice-carvers', 'Moth-catchers', 'Oil-pressers', 'Brush-binders'];
const KIND = ['passage', 'steps', 'cut', 'row', 'back lane', 'gully', 'turnings', 'walk'];
const COURTS = ['Cat court', 'The dry cistern', 'Nobody’s shrine', 'Moss yard', 'The chess corner', 'The broken clock yard', 'Pigeon court', 'The old pump', 'Fern well-head', 'The bathtub garden', 'Broken-mirror yard', 'The listening place', 'Goldfish steps', 'The last mailbox', 'Two-chair court', 'The kite graveyard', 'The warm wall', 'Dripping gods', 'The stamp seller’s nook', 'Sleeping-dog court', 'The blue door yard', 'Echo corner', 'Jar court', 'The empty aviary'];

interface Solid { path: readonly Vec3[]; half: number; id: string; low: number; high: number }

export function grow(plan: CityPlan, seed = '2'): Grown {
  const rng = new Rng(seed), lanes: Grown['lanes'] = {}, courts: Grown['courts'] = {};
  const taken: Solid[] = [];
  const pads: { poly: readonly Vec2[]; y: number; clear: number }[] = [];
  const add = (path: readonly Vec3[], width: number, id: string, low = 4.6, high = 6.6): void => { taken.push({ path, half: width / 2, id, low, high }); };
  for (const d of plan.districts) {
    for (const s of d.streets) add(s.path, s.width, s.id);
    for (const p of d.places) pads.push(p);
  }
  for (const l of plan.links) add(l.path, l.kind === 'updraft' ? 12 : l.width + 1, l.id, 5, 7);
  for (const r of plan.rides) add(r.loop ? [...r.path, r.path[0]] : r.path, 8, r.id, 7, 8);
  const cell = new Map<string, Solid[]>();
  const index = (s: Solid): void => { for (const k of new Set(samplePath(s.path, 6).map((p) => `${Math.floor(p[0] / 24)},${Math.floor(p[2] / 24)}`))) cell.set(k, [...(cell.get(k) ?? []), s]); };
  taken.forEach(index);

  /** Room for a lane of half width `half` here. `own`: streets it may touch. */
  const free = (p: Vec3, half: number, own: readonly string[], near: Vec3[]): boolean => {
    if (Math.abs(p[0]) > 238 || Math.abs(p[2]) > 238 || p[1] < 4 || p[1] > 440) return false;
    const gx = Math.floor(p[0] / 24), gz = Math.floor(p[2] / 24), seen = new Set<Solid>();
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const s of cell.get(`${gx + a},${gz + b}`) ?? []) {
      if (seen.has(s)) continue;
      seen.add(s);
      if (own.includes(s.id) && near.some((n) => distXZ(n, p) < 13 + s.half)) continue;
      for (let i = 0; i + 1 < s.path.length; i++) {
        const A = s.path[i], B = s.path[i + 1], dx = B[0] - A[0], dz = B[2] - A[2], l2 = dx * dx + dz * dz;
        const t = l2 ? Math.max(0, Math.min(1, ((p[0] - A[0]) * dx + (p[2] - A[2]) * dz) / l2)) : 0;
        if (Math.hypot(p[0] - A[0] - dx * t, p[2] - A[2] - dz * t) > s.half + half + 2.6) continue;
        const ys = l2 ? [A[1] + (B[1] - A[1]) * t, A[1] + (B[1] - A[1]) * t] : [Math.min(A[1], B[1]), Math.max(A[1], B[1])];
        if (p[1] > ys[0] - s.high && p[1] < ys[1] + s.low) return false;
      }
    }
    for (const q of pads) if (p[1] > q.y - 7 && p[1] < q.y + Math.min(q.clear, 9) && polyDist(q.poly, p[0], p[2]) < half + 3) return false;
    for (const w of plan.wells) { const s = wellAt(w, p[1]) ?? wellAt(w, p[1] + 6); if (s && polyDist(s, p[0], p[2]) < half + 2.5) return false; }
    for (const s of plan.skies) { const k = wellAt(s, p[1]); if (k && polyDist(k, p[0], p[2]) < half + 2) return false; }
    for (const c of plan.viewCuts) if (triDist([p[0], p[1] + 2, p[2]], c.a, c.b, c.target) < c.half + half + 4) return false;
    for (const d of plan.districts) for (const b of d.landmark.body) if (p[1] > b.y0 - 7 && p[1] < b.y1 + 1 && polyDist(b.poly, p[0], p[2]) < half + 2.5) return false;
    for (const d of plan.dungeons) for (const b of d.body) if (p[1] > b.y0 - 7 && p[1] < b.y1 + 1 && polyDist(b.poly, p[0], p[2]) < half + 2) return false;
    return true;
  };
  const band = (d: District): readonly [number, number] => { const s = plan.strata.find((k) => k.id === d.stratum)!; return [s.y0 - 14, s.y1 + 14]; };
  const inside = (p: Vec3): District | null => plan.districts.find((d) => d.volumes.some((v) => p[1] >= v.y0 && p[1] <= v.y1 && inPoly(v.poly, p[0], p[2]))) ?? null;
  const kin = (a: District, b: District): boolean => a.levels[0] <= b.levels[1] + 1 && b.levels[0] <= a.levels[1] + 1 && (a.route === b.route || a.route === 'both' || b.route === 'both' || a.stratum === 'roofs');

  // every way there is, for the headroom rule, and how much level ground lies at each height
  const way = (id: string, width: number, path: readonly Vec3[]): Way => ({ id, width, path, pts: samplePath(path, 2), ends: [] });
  const ways = [...plan.districts.flatMap((d) => d.streets.map((s) => way(s.id, s.width, s.path))), ...plan.links.filter((l) => ['stairs', 'ramp', 'bridge'].includes(l.kind)).map((l) => way(l.id, l.width, l.path))];
  const level = new Float64Array(520);
  const pave = (path: readonly Vec3[], width: number, sign = 1): void => path.slice(1).forEach((q, i) => {
    const p = path[i], n = Math.max(1, Math.ceil(distXZ(p, q)));
    for (let k = 0; k < n; k++) level[Math.round(p[1] + ((q[1] - p[1]) * (k + 0.5)) / n)] += (sign * distXZ(p, q) * width) / n;
  });
  for (const w of plan.districts.flatMap((d) => d.streets)) pave(w.path, w.width);
  for (const p of pads) level[Math.round(p.y)] += area(p.poly);
  /** too much level ground at a height this lane adds to */
  const slab = (path: readonly Vec3[]): boolean => samplePath(path, 2).some((p) => { const y = Math.max(1, Math.round(p[1])); return [y - 1, y, y + 1].some((h) => h > 0 && level[h - 1] + level[h] + level[h + 1] > 0.0385 * 250_000); });
  const underSky = (path: readonly Vec3[]): boolean => path.some((p) => p[1] < 195 && plan.skies.some((s) => polyDist(s.sections[0].poly, p[0], p[2]) < 12));

  const trades = rng.shuffle([...TRADES]), yards = rng.shuffle([...COURTS]);
  let names = 0, yard = 0;
  const ends = (d: District): { p: Vec3; id: string; w: number }[] => d.streets.flatMap((s) => samplePath(s.path, 16).filter((_, i) => i % 1 === 0).map((p) => ({ p, id: s.id, w: s.width })));
  const districts = [...plan.districts];
  for (let round = 0; round < Math.max(...Object.values(WANT)); round++) for (const d of districts) {
    if (round >= WANT[d.stratum]) continue;
    const [lo, hi] = band(d), mine = rng.shuffle(ends(d));
    const overlook = round % 3 === 2;
    const theirs = plan.districts.filter((o) => o === d || (kin(d, o) && Math.abs(plan.strata.findIndex((s) => s.id === o.stratum) - plan.strata.findIndex((s) => s.id === d.stratum)) <= 0)).flatMap(ends);
    let made = false;
    for (let tries = 0; tries < 26 && !made; tries++) {
      const a = mine[tries % mine.length], width = rng.pick([3, 3.5, 4, 4, 5, 6]), half = width / 2;
      let goal: { p: Vec3; id: string } | null = null;
      if (overlook) {
        const w = rng.pick(plan.wells.filter((k) => k.sections[0].y < hi && k.sections[k.sections.length - 1].y > lo));
        if (!w) continue;
        const y = Math.max(lo + 14, Math.min(hi - 14, a.p[1] + rng.range(-16, 16))), ring = wellAt(w, y);
        if (!ring) continue;
        const v = rng.pick(ring), n = ring.length, c = [ring.reduce((s, q) => s + q[0], 0) / n, ring.reduce((s, q) => s + q[1], 0) / n], l = Math.hypot(v[0] - c[0], v[1] - c[1]);
        goal = { p: [v[0] + ((v[0] - c[0]) / l) * (half + 3), y, v[1] + ((v[1] - c[1]) / l) * (half + 3)], id: '' };
      } else {
        const far = rng.shuffle(theirs.filter((t) => t.id !== a.id && dist3(t.p, a.p) > 46 && dist3(t.p, a.p) < 105 && Math.abs(t.p[1] - a.p[1]) < 0.4 * distXZ(t.p, a.p)));
        goal = far[0] ?? null;
      }
      if (!goal || dist3(goal.p, a.p) > 115 || dist3(goal.p, a.p) < 30) continue;
      const path = route(a.p, goal.p, (p) => p[1] > lo && p[1] < hi && free(p, half, [a.id, goal!.id], [a.p, goal!.p]), (p) => { const o = inside(p); return o && o !== d && !kin(d, o) ? Infinity : o ? 1.5 : 1; }, rng);
      if (!path || path.length < 4) continue;
      const me = way('', width, path);
      if (path.some((p, i) => i > 0 && Math.abs(p[1] - path[i - 1][1]) > 0.6 * distXZ(p, path[i - 1]))) continue;
      // no hairpins: the far leg would hang right over or under the near one
      if (path.some((p, i) => i > 0 && i + 1 < path.length && (p[0] - path[i - 1][0]) * (path[i + 1][0] - p[0]) + (p[2] - path[i - 1][2]) * (path[i + 1][2] - p[2]) < -0.2 * distXZ(p, path[i - 1]) * distXZ(path[i + 1], p))) continue;
      // it leaves its street to the side: never along over or under it, where the paving would tear
      const ended = [a.id, goal.id].map((id) => ways.find((w) => w.id === id)).filter((w) => w !== undefined);
      if (me.pts.some((p) => dist3(p, a.p) > 10 && dist3(p, goal!.p) > 10 && ended.some((w) => w.pts.some((q) => Math.abs(q[1] - p[1]) < 7 && distXZ(p, q) < (w.width + width) / 2 + 1.5)))) continue;
      let flat = 0;
      if (path.some((p, i) => i > 0 && (flat = Math.abs(p[1] - path[i - 1][1]) < 0.03 * distXZ(p, path[i - 1]) ? flat + distXZ(p, path[i - 1]) : 0) > 56)) continue;
      if (ways.some((w) => clash(w, me)) || path.some((p, i) => path.slice(i + 2).some((q) => Math.abs(p[1] - q[1]) < 5 && distXZ(p, q) < width + 3))) continue;
      pave(path, width);
      if (slab(path)) { pave(path, width, -1); continue; }
      const tall = underSky(path) ? 1 : rng.next(), open = d.stratum === 'floor' || d.stratum === 'metro' ? (tall < 0.2 ? 18 : tall < 0.5 ? 11 : 6)
        : d.stratum === 'old-streets' ? (tall < 0.2 ? 26 : tall < 0.5 ? 13 : 6) : tall < 0.13 ? 42 : tall < 0.74 ? 26 + Math.round(rng.next() * 8) : tall < 0.82 ? 12 : 6;
      const id = `back-${round + 1}`, street = `${d.id}/${id}`;
      const name = overlook ? `${trades[names % trades.length]}’ overlook` : `${trades[names % trades.length]}’ ${rng.pick(KIND)}`;
      names++;
      (lanes[d.id] ??= []).push({ id, name, width, open, path });
      const s: Solid = { path, half, id: street, low: 4.6, high: 6.6 };
      taken.push(s); index(s); ways.push({ ...me, id: street });
      made = true;
      // a court off the lane, for no reason but to be found
      if (yard < yards.length && (overlook || rng.chance(0.5))) for (const at of rng.shuffle(path.slice(1, -1).map((_, k) => k + 1))) {
        const m = path[at], q = path[at - 1], l = distXZ(m, q) || 1, side = rng.sign(), r = rng.range(5.5, 9.5);
        const c: Vec3 = [m[0] + (-(m[2] - q[2]) / l) * side * r * 0.7, m[1], m[2] + ((m[0] - q[0]) / l) * side * r * 0.7];
        const poly = Array.from({ length: 6 }, (_, k): Vec2 => { const g = (k / 6) * Math.PI * 2 + rng.range(-0.2, 0.2), e = r * rng.range(0.8, 1.15); return [+(c[0] + Math.cos(g) * e).toFixed(1), +(c[2] + Math.sin(g) * e).toFixed(1)]; });
        // (level with the lane wherever the lane crosses it)
        if (me.pts.some((p) => Math.abs(p[1] - m[1]) > 1.5 && polyDist(poly, p[0], p[2]) < half + 0.5)) continue;
        if (![c, ...poly.map((v): Vec3 => [v[0], c[1], v[1]])].every((v) => free(v, 0.5, [street], [m, c]))) continue;
        const clear = rng.pick([9, 14, 22]);
        (courts[d.id] ??= []).push({ id: `court-${round + 1}`, name: yards[yard++], y: m[1], clear, poly });
        pads.push({ poly, y: m[1], clear });
        break;
      }
    }
  }
  return { lanes, courts };
}

/** A* over a coarse lattice, then straightened. Ends are exact. */
function route(a: Vec3, b: Vec3, ok: (p: Vec3) => boolean, cost: (p: Vec3) => number, rng: Rng): Vec3[] | null {
  const key = (i: number, j: number, k: number): string => `${i},${j},${k}`;
  const at = (i: number, j: number, k: number): Vec3 => [a[0] + i * XZ, a[1] + j * Y, a[2] + k * XZ];
  const best = new Map<string, number>([[key(0, 0, 0), 0]]), prev = new Map<string, string>(), okay = new Map<string, number>();
  const open: { f: number; i: number; j: number; k: number }[] = [{ f: 0, i: 0, j: 0, k: 0 }];
  const salt = Math.floor(rng.next() * 1e6);
  // a seeded unevenness, so routes wander
  const rough = (i: number, j: number, k: number): number => { const h = Math.sin(i * 12.9898 + j * 78.233 + k * 37.719 + salt) * 43758.5453; return 1 + (h - Math.floor(h)) * 1.3; };
  let steps = 0;
  while (open.length && steps++ < 2600) {
    let m = 0;
    for (let n = 1; n < open.length; n++) if (open[n].f < open[m].f) m = n;
    const c = open.splice(m, 1)[0], ck = key(c.i, c.j, c.k), p = at(c.i, c.j, c.k);
    if (distXZ(p, b) < XZ * 1.5 && distXZ(p, b) > 6 && Math.abs(p[1] - b[1]) <= Y * 0.55) {
      const out: Vec3[] = [];
      for (let k: string | undefined = ck; k; k = prev.get(k)) { const [x, y, z] = k.split(',').map(Number); out.unshift(at(x, y, z)); }
      return tidy([...out, b]);
    }
    for (let di = -1; di <= 1; di++) for (let dk = -1; dk <= 1; dk++) for (let dj = -1; dj <= 1; dj++) {
      // level off its street, and only then up or down
      if ((!di && !dk) || (dj && !c.i && !c.k)) continue;
      const n = { i: c.i + di, j: c.j + dj, k: c.k + dk }, nk = key(n.i, n.j, n.k);
      let w = okay.get(nk);
      if (w === undefined) { const q = at(n.i, n.j, n.k); w = ok(q) ? cost(q) * rough(n.i, n.j, n.k) : Infinity; okay.set(nk, w); }
      if (w === Infinity) continue;
      const half: Vec3 = [(p[0] + at(n.i, n.j, n.k)[0]) / 2, (p[1] + at(n.i, n.j, n.k)[1]) / 2, (p[2] + at(n.i, n.j, n.k)[2]) / 2];
      const g = best.get(ck)! + Math.hypot(di * XZ, dk * XZ) * w;
      if (g >= (best.get(nk) ?? Infinity) || !ok(half)) continue;
      best.set(nk, g); prev.set(nk, ck);
      open.push({ ...n, f: g + dist3(at(n.i, n.j, n.k), b) });
    }
  }
  return null;
}
/** Drops the points that lie on a line, and rounds the rest. */
function tidy(p: Vec3[]): Vec3[] {
  const out = [p[0]];
  for (let i = 1; i + 1 < p.length; i++) if (segDist(p[i], out[out.length - 1], p[i + 1]) > 0.8) out.push(p[i]);
  out.push(p[p.length - 1]);
  return out.map((v): Vec3 => [+v[0].toFixed(1), +v[1].toFixed(2), +v[2].toFixed(1)]);
}

