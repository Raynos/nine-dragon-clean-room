// Where the things of roofs.ts stand, found by a rule and not set by hand (tools/zone/roofs.mjs): on every roof and bare terrace of the plain city that lies under free air and
// on which nobody has a street. The largest things look for room first; one may pass between all of them; at the edges stand signs and pieces of parapet, but none where his line
// holds or where he lands with it (hooks.ts).
import places from '../../../pages/city/places.json';
import { CUBE_HALF } from '../../core/space';
import { builtCity, type Packed } from '../../page/city-file';
import type { Finds } from '../finds';
import { hookOf, type Hook, type OwnHooks, type Row } from '../hooks';
import { places as stepsOf } from './climb';
import { EVERY, type Box } from './district';
import { Solids, type Block } from './hooks-bake';
import { KINDS, kept, type RoofRow } from './roofs';
import { undress } from './undress';

/** m: between two things, and to the edge; free air over a roof; how far a spot, a stop or a hook's landing stays clear; a drop that asks for a parapet */
const RULE = { apart: .75, edge: .5, air: 3.4, clear: 3.2, drop: 2.6 } as const;
/** the share of a roof that is built on, by its size (m2): a small one is nearly full, a wide terrace keeps its paths */
const share = (area: number): number => (area < 40 ? .5 : area < 150 ? .4 : area < 500 ? .3 : .2);
const dice = (seed: number): (() => number) => { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const within = (x: number, y: number, z: number, r: number, { min, max }: Box): boolean => x + r > min.x && x - r < max.x && z + r > min.z && z - r < max.z && y + RULE.air > min.y && y < max.y;

export function findRoofs(blocks: readonly Block[], shut: readonly Box[], clear: readonly (readonly [number, number, number])[]): RoofRow[] {
  const all = new Solids(blocks), out: RoofRow[] = [], n1 = (v: number): number => Math.round(v * 10) / 10, n2 = (v: number): number => Math.round(v * 100) / 100, put: { x: number; y: number; z: number; r: number }[] = [], near = new Map<string, typeof put>(), key = (x: number, z: number): string => `${Math.floor(x / 8)},${Math.floor(z / 8)}`;
  const taken = (x: number, y: number, z: number, r: number): boolean => { for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const q of near.get(key(x + i * 8, z + k * 8)) ?? []) if (Math.abs(q.y - y) < 5 && Math.hypot(q.x - x, q.z - z) < q.r + r) return true; return false; };
  const holds = (q: { x: number; y: number; z: number; r: number }): void => { const id = key(q.x, q.z), l = near.get(id); if (l) l.push(q); else near.set(id, [q]); };
  const tops = blocks.filter((b) => Math.min(b.hx, b.hz) >= 1.2 && b.hx * b.hz * 4 >= 10 && (!b.rot || Math.hypot(b.rot.x, b.rot.z) < .01) && b.y + b.hy < 494).sort((a, b) => b.hx * b.hz - a.hx * a.hz || a.x - b.x || a.z - b.z || a.y - b.y);
  for (const [no, b] of tops.entries()) {
    const top = b.y + b.hy, [c, s] = all.way(b), deg = Math.atan2(s, c) * 180 / Math.PI, at = (u: number, v: number): [number, number] => [b.x + u * c + v * s, b.z - u * s + v * c], r = dice(no + 11);
    // how much of it lies under free air, on a grid of a metre and a half; without this most of the 22,000 tops are floors inside of houses
    const step = Math.max(1.2, Math.min(b.hx, b.hz) / 4), open: [number, number][] = []; let many = 0;
    for (let u = -b.hx + step / 2; u < b.hx; u += step) for (let v = -b.hz + step / 2; v < b.hz; v += step) { many++; const [x, z] = at(u, v); if (!all.full(x, z, top + .06, top + RULE.air, .3) && all.floor(x, z, top + .03, .1) !== null && !shut.some((q) => within(x, top, z, 1, q))) open.push([u, v]); }
    const area = open.length / Math.max(1, many) * b.hx * b.hz * 4; if (area < 9) continue; let left = area * share(area); /* (a street or a bridge has railings where it needs them: only a house gets a parapet) */ const house = area > 22 && b.hy > 1.1;
    /** does it fit there, on this very top and with nothing in it or over it? */
    const fits = (u: number, v: number, hu: number, hv: number, high: number, edge: boolean): boolean => {
      const rim = edge ? -.02 : RULE.edge; if (Math.abs(u) + hu > b.hx - rim && !edge || Math.abs(v) + hv > b.hz - rim && !edge) return false; const [mx, mz] = at(u, v), far = Math.hypot(hu, hv);
      if (clear.some((q) => Math.abs(q[1] - top) < 4 && Math.hypot(q[0] - mx, q[2] - mz) < RULE.clear + Math.min(hu, hv)) || shut.some((q) => within(mx, top, mz, far + 1, q)) || taken(mx, top, mz, edge ? .2 : Math.max(hu, hv) * .85 + RULE.apart)) return false;
      const nu = Math.max(1, Math.ceil(hu * 2 / .8)), nv = Math.max(1, Math.ceil(hv * 2 / .8)); for (let i = 0; i <= nu; i++) for (let k = 0; k <= nv; k++) { const [x, z] = at(u + (i / nu * 2 - 1) * hu, v + (k / nv * 2 - 1) * hv); if (Math.max(Math.abs(x), Math.abs(z)) > CUBE_HALF - .35 || all.full(x, z, top + .06, top + Math.min(high, RULE.air + 2) + .3, .15) || (!edge && all.floor(x, z, top + .03, .12) === null)) return false; } return true;
    };
    const lay = (kind: number, u: number, v: number, turn: number, long?: number): void => { const k = KINDS[kind]!, [x, z] = at(u, v); out.push([kind, n1(x), n2(top), n1(z), Math.round(((deg + turn) % 360 + 360) % 360), Math.floor(r() * 1000), ...(long ? [n1(long)] as const : [])] as RoofRow); holds({ x, y: top, z, r: Math.max(k.half[0], k.half[1]) * .85 }); };
    // its edges: is there a drop before this one? Then pieces of parapet with gaps between them, and here and there a sign on it
    for (const [side, long, half] of [[0, b.hx, b.hz], [1, b.hz, b.hx], [2, b.hx, b.hz], [3, b.hz, b.hx]] as const) {
      const out1 = (q: number, d: number): [number, number] => (side === 0 ? [q, half + d] : side === 1 ? [half + d, -q] : side === 2 ? [-q, -half - d] : [-half - d, q]), free = (q: number): boolean => { const [x, z] = at(...out1(q, .7)); return !all.full(x, z, top - RULE.drop, top + 2.4, .3); };
      for (let q = -long + .2; q < long - 1.4;) {
        const most = Math.min(4 + r() * 3, long - q - .2); let ok = most; for (let d = .2; d < most; d += .7) if (!free(q + d)) { ok = d - .7; break; } if (ok < 1.4) { q += 1; continue; }
        const mid = q + ok / 2, [u, v] = out1(mid, -.16), turn = side * 90, sign = area > KINDS[16]!.least && ok > 4.9 && r() < .22 && top > 90;
        if (sign && fits(...out1(mid, -.6), side % 2 ? .5 : 2.6, side % 2 ? 2.6 : .5, 5, true)) lay(16, ...out1(mid, -.6), turn); else if (house && r() < .7 && fits(u, v, side % 2 ? .1 : ok / 2, side % 2 ? ok / 2 : .1, .8, true)) { const [x, z] = at(u, v); out.push([17, n2(x), n2(top), n2(z), Math.round(((deg + turn) % 360 + 360) % 360), Math.floor(r() * 1000), n1(ok)]); }
        q += ok + (r() < .3 ? 1.6 : 0);
      }
    }
    // and what stands on it, the largest first
    const may = KINDS.map((k, i) => ({ ...k, i })).filter((k) => k.often && !k.edge && area >= k.least && !(k.name === 'pavilion' && top < 200)), sum = may.reduce((t, k) => t + k.often, 0); if (!may.length) continue;
    const want: (typeof may)[number][] = []; for (let room = left, guard = 0; room > 0 && guard < 400; guard++) { let t = r() * sum; const k = may.find((q) => (t -= q.often) <= 0) ?? may[0]!; want.push(k); room -= (k.half[0] * 2 + .8) * (k.half[1] * 2 + .8); }
    for (const k of want.sort((p, q) => q.half[0] * q.half[1] - p.half[0] * p.half[1])) for (let tries = 0; tries < (k.half[0] > 1.6 ? 40 : 12); tries++) {
      const [ou, ov] = open[Math.floor(r() * open.length)]!, u = ou + (r() - .5) * step, v = ov + (r() - .5) * step, turn = Math.floor(r() * 4) * 90, long = k.long ? 2.5 + r() * 5 : 0, hu = long ? long / 2 : k.half[0], [w, d] = turn % 180 ? [k.half[1], hu] : [hu, k.half[1]];
      if (!fits(u, v, w, d, k.high, false)) continue; lay(k.i, u, v, turn, long || undefined); left -= w * d * 4; break;
    }
  }
  return out;
}
type Spot = readonly [number, number, number];
const HOOKS = import.meta.glob<OwnHooks>('../../districts/*/hooks.ts', { eager: true }), FINDS = import.meta.glob<{ finds?: Finds }>('../../districts/*/finds.ts', { eager: true });
const landing = (h: Hook): Spot[] => { const a = h.turn * Math.PI / 180, d = h.in ?? 1; return [[h.at[0], h.floor, h.at[2]], [h.at[0] + Math.sin(a) * d, h.floor, h.at[2] + Math.cos(a) * d]]; };
/** every two metres of every hidden climb, and what is hidden in the districts: some of it lies on a roof outside of their streets */
function hidden(city: readonly Hook[]): Spot[] {
  const own = (id: string): readonly Hook[] => HOOKS[`../../districts/${id}/hooks.ts`]?.hooks ?? [], out: Spot[] = [];
  for (const { id, climb } of EVERY) if (climb) {
    let was: Spot = climb.from; out.push(was, climb.sign.at);
    for (const to of stepsOf(climb, [...own(id), ...city.map((h) => ({ ...h, id: `city/${h.id}` }))])) { if (!to) continue; const n = Math.ceil(Math.hypot(to[0] - was[0], to[1] - was[1], to[2] - was[2]) / 2), a = was; for (let k = 1; k <= n; k++) out.push([a[0] + (to[0] - a[0]) * k / n, a[1] + (to[1] - a[1]) * k / n, a[2] + (to[2] - a[2]) * k / n]); was = to; }
  }
  for (const { finds } of Object.values(FINDS)) for (const { on } of [...finds?.views ?? [], ...finds?.hidden ?? []]) if (on) out.push([on.at.x, on.at.y, on.at.z]);
  for (const { hooks } of Object.values(HOOKS)) for (const h of hooks ?? []) out.push(...landing(h)); return out;
}
/** those of the whole city. `hooks`: hooks/<city>.json */
export function bakeRoofs(file: Packed, hooks: readonly Row[]): RoofRow[] {
  undress(file, EVERY); const { solids } = builtCity(file, places).geo, irons = hooks.map(hookOf);
  const ways = EVERY.flatMap((c) => (c.ways ?? []).map(({ at, facing, wide }): Box => { const r = wide / 2 + 3; return { min: { x: at.x - r + Math.min(0, Math.sin(facing) * 5), y: at.y - 1, z: at.z - r + Math.min(0, Math.cos(facing) * 5) }, max: { x: at.x + r + Math.max(0, Math.sin(facing) * 5), y: at.y + 6, z: at.z + r + Math.max(0, Math.cos(facing) * 5) } }; }));
  const spots = [...EVERY.flatMap((c) => Object.values(c.spots).map((m) => [m.at.x, m.at.y, m.at.z] as const)), ...places.map(({ at }) => [at[0]!, at[1]!, at[2]!] as const)];
  return findRoofs(solids, [...kept(EVERY), ...ways], [...irons.flatMap(landing), ...hidden(irons), ...spots]);
}
