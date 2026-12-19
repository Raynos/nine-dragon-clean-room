// Dragon Gate Square and the Covered Road: the opposite of a maze. Everything asked for can be stood on and walked to,
// every way out and the mark behind it is in plain sight, and no walkable ground leads nowhere.
import { beforeAll, describe, expect, it } from 'vitest';
import { bakeGround } from '../../src/ground/bake';
import { HandCity } from '../../src/ground/city';
import { FlatNav, pack, unpack } from '../../src/ground/flat-nav';
import { GATES, HEART, LIFE, roadY, spots } from '../../src/places/dragon-gate-square/plan';
import { place } from '../../src/places/dragon-gate-square/layout';
import type { P3 } from '../../src/places/build';
import { SUNNY } from '../../src/ground/sunny';
import { noWayDown, runAtWalls, runThrough } from './body';
import { massing } from '../../src/places/massing';

const V = (p: P3): { x: number; y: number; z: number } => ({ x: p[0], y: p[1], z: p[2] });
// (with every District that is built: they share their joins and their sight lines)
const city = new HandCity(SUNNY), parts = [...city.builds.values()].flatMap((b) => b.parts);
/** the first thing seen between two points, if any: every part that can be seen, a turned one by its own axes */
function blocked(from: P3, to: P3): string | null {
  for (const p of parts) {
    if (p.ghost) continue;
    const r = p.rot, half = [p.hx, p.hy, p.hz], o = [from[0] - p.x, from[1] - p.y, from[2] - p.z], d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
    const turn = (v: number[]): number[] => { if (!r) return v; const [x, y, z, w] = [-r.x, -r.y, -r.z, r.w], t = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])]; return [v[0] + w * t[0] + y * t[2] - z * t[1], v[1] + w * t[1] + z * t[0] - x * t[2], v[2] + w * t[2] + x * t[1] - y * t[0]]; };
    const a = turn(o), b = turn(d); let lo = 0.001, hi = 0.999;
    for (let k = 0; k < 3 && lo <= hi; k++) { if (Math.abs(b[k]) < 1e-9) { if (Math.abs(a[k]) > half[k]) hi = -1; continue; } const s = (-half[k] - a[k]) / b[k], e = (half[k] - a[k]) / b[k]; lo = Math.max(lo, Math.min(s, e)); hi = Math.min(hi, Math.max(s, e)); }
    if (lo <= hi) return `${p.shade} at ${[p.x, p.y, p.z].map((n) => n.toFixed(1))} size ${half.map((n) => (2 * n).toFixed(1))}`;
  }
  return null;
}
let nav: FlatNav;
beforeAll(async () => { nav = new FlatNav(unpack(pack(await bakeGround(city)))); }, 120_000);
const ways = place.roads.filter((r) => r.id !== 'rim');

describe('Dragon Gate Square', () => {
  it('can be walked from the first step to every place the story asks for, and back', () => {
    const bad: string[] = [];
    for (const [id, p] of Object.entries(spots)) { const out = nav.path(V(place.spawn.at), V(p)), back = nav.path(V(p), V(place.spawn.at)); if (!out || !back) bad.push(`${id} ${out ? 'no way back' : 'no way there'}`); }
    expect(bad).toEqual([]);
  });
  it('lets you walk each of the four ways to its end', () => {
    expect(nav.path(V(HEART), city.spot('through-tower-station:station'))).not.toBeNull();
    for (const r of ways) for (const p of r.path) { const way = nav.path(V(HEART), V(p)); expect(way && Math.hypot(way.at(-1)!.x - p[0], way.at(-1)!.z - p[2]), `${r.id} ${p}`).toBeLessThan(1); }
  });
  it('shows the temple from the first step', () => { const x = place.spawn.at[0]; expect(blocked([x, roadY(x) + 1.6, 0], [19, 284.8, -2])).toBeNull(); });
  it('shows all four gates, and the mark behind each, from the heart', () => {
    const eye: P3 = [HEART[0], HEART[1] + 1.6, HEART[2]], bad: string[] = [];
    for (const [id, g] of Object.entries(GATES)) for (const [what, to] of [['gate', [g.at[0], g.at[1] + 1.6, g.at[2]]], ['mark', g.mark]] as [string, P3][]) {
      // (nine points 6 m wide and 4 high, less than any of the marks: a lantern or a shirt before one of them hides nothing; most must be in sight)
      const by = what === 'mark' ? 3 : 1.5, hits = [-by, 0, by].flatMap((u) => [-by, 0, by].map((h) => { const v = h * 0.67; const along = Math.abs(to[0] - eye[0]) > Math.abs(to[2] - eye[2]); return blocked(eye, along ? [to[0], to[1] + v, to[2] + u] : [to[0] + u, to[1] + v, to[2]]); })).filter((h) => h);
      if (hits.length > 3) bad.push(`${id} ${what}: ${hits.length} of 9 hidden, by ${hits[0]}`);
    }
    expect(bad).toEqual([]);
  });
  it('shows the player each next thing with no marker', () => {
    const see = (what: string, from: P3, to: P3): string[] => { const h = blocked([from[0], from[1] + 1.6, from[2]], to); return h ? [`${what}: ${h}`] : []; }, stall: P3 = [93, 265.95, -34.5], clock: P3 = [26.5, 274.8, -32];
    expect([
      ...see('the foot of the stairs, from the mouth of the road', [106, 262, 0], [41.4, 262.6, -45.9]), ...see('the red banners, from the gate', [102, 262, 0], [43.9, 267.5, -45.9]), ...see('the red side of the stair, from the gate', [102, 262, 0], [48.5, 264, -46]), ...see('Yeung, from the mouth of the road', [106, 262, 0], [51.4, 267.5, -48.4]),
      ...see('the red awning, from the roof the first hook lands you on', [66.2, 270, -47.2], stall), ...see('the red awning, from the roof by the South Road', [46, 269, 51.4], stall),
      ...see('the clock, from the tea stall', [91, 262, -28.4], clock), ...see('the clock, from the tea yard', spots['dragon-gate-square:tea-yard'], clock), ...see('the clock, from the mouth of the road', [104, 262, 0], clock), ...see('the clock, from the heart', HEART, clock),
      ...see("Train Street's mouth, from the clock", spots['dragon-gate-square:clock-yard'], [31, 264, -51]), ...see('the far end of Train Street, from its mouth', [33, 262, -47], [33, 270, -94]),
    ]).toEqual([]);
  });
  it('stands everybody on a floor with room for a body', () => {
    // (who leans on a balcony or sells behind a counter stands where the hero cannot go: there the floor alone is asked for)
    const floor = (p: P3): boolean => blocked([p[0], p[1] + 0.9, p[2]], [p[0], p[1] - 0.2, p[2]]) !== null && blocked([p[0], p[1] + 1.7, p[2]], [p[0], p[1] + 0.1, p[2]]) === null;
    const bad = LIFE.spots.filter((s) => { if (s.doing === 'lean' || s.doing === 'sell') return !floor(s.at as P3); const q = nav.nearest(V(s.at), 0.8); return !q || Math.abs(q.y - s.at[1]) > 0.3; }).map((s) => `${s.doing} ${s.at}`);
    expect(bad).toEqual([]);
  });
  it('has no bare paving to cross: something within 10 m wherever you stand (12 on the ground of the first fight)', () => {
    const things = place.build().parts.filter((p) => !p.ghost && p.y + p.hy > 262.4 && p.y - p.hy < 263.5), bad: string[] = [];
    for (let x = 6; x <= 104; x += 2) for (let z = -49; z <= 49; z += 2) { const d = Math.min(...things.map((p) => Math.hypot(Math.max(0, Math.abs(p.x - x) - (p.rot ? Math.max(p.hx, p.hz) : p.hx)), Math.max(0, Math.abs(p.z - z) - (p.rot ? Math.max(p.hx, p.hz) : p.hz))))); if (d > (Math.hypot(x - spots['dragon-gate-square:tea-yard'][0], z - spots['dragon-gate-square:tea-yard'][2]) < 6 ? 12 : 10)) bad.push(`${x} ${z}: ${d.toFixed(1)}`); }
    expect(bad).toEqual([]);
  });
  it('has people in the first look from the gate', () => {
    const eye: P3 = [103, 263.6, 0], seen = (half: number): number => LIFE.spots.filter(({ at: [x, y, z] }) => x < 100 && y < 263 && Math.abs(z) < half * (103 - x) && blocked(eye, [x, y + 1.5, z]) === null).length;
    console.log(`first look: ${seen(0.28)} on an upright phone, ${seen(1.16)} on a desktop, and ${LIFE.ways.reduce((n, w) => n + w.people, 0)} on the ways`);
    expect(seen(0.28)).toBeGreaterThanOrEqual(20); expect(seen(1.16)).toBeGreaterThanOrEqual(40);
  });
  it('leaves the first fight its ground', () => {
    const [x, , z] = spots['dragon-gate-square:tea-yard'], near = place.build().parts.filter((p) => p.y + p.hy > 262.1 && p.y - p.hy < 264 && Math.hypot(Math.max(0, Math.abs(p.x - x) - p.hx), Math.max(0, Math.abs(p.z - z) - p.hz)) < 6);
    expect(near.map((p) => `${p.shade} ${p.x.toFixed(1)} ${p.z.toFixed(1)}`)).toEqual([]);
  });
  it('keeps the loops clear', () => {
    const bad: string[] = [];
    for (const w of LIFE.ways) for (let i = w.loop ? 0 : 1; i < w.points.length; i++) { const a = w.points.at(i - 1)!, c = w.points[i]; if (!nav.lineClear(V(a), V(c))) bad.push(`${w.id} ${a} to ${c}`); }
    expect(bad).toEqual([]);
  });
  it('has none of the plain city standing in its road or its floor', () => {
    const { walls } = massing(new Set(SUNNY.map((p) => p.id))), rooms = [[[105, 250], [248, 285], [-11.9, 11.9]], [[5, 105], [262.1, 281], [-47, 49]]] as const;
    const bad = walls.map((w): { at: readonly number[]; size: readonly number[] } => { if (w.basis) { const at = [0, 1, 2].map((k) => Math.abs(w.basis![0][k] * w.size[0]) + Math.abs(w.basis![1][k] * w.size[1]) + Math.abs(w.basis![2][k] * w.size[2])); return { at: w.at, size: at }; } return w; })
      .filter((w) => rooms.some((r) => r.every(([a, b], k) => w.at[k] - w.size[k] / 2 < b && w.at[k] + w.size[k] / 2 > a))).map((w) => `${w.at.map((n) => n.toFixed(1))} size ${w.size.map((n) => n.toFixed(1))}`);
    expect(bad).toEqual([]);
  });
});

describe('the Square, under the hero', () => {
  it('is run from place to place with no stop over half a second, and the camera stays out of the walls', async () => {
    expect(await runThrough(city, nav, ['way-in', 'heart', 'first-scene', 'yeung', 'far-rail', 'upper-street', 'tea-stall', 'tea-yard', 'cat-low', 'clock-yard', 'station', 'heart', 'way-in'].map((n) => spots[`dragon-gate-square:${n}`]))).toEqual([]);
  }, 120_000);
  it('holds whoever runs at its walls and rails: nobody falls off, nobody is shut in', async () => { expect(await runAtWalls(city, nav, place, HEART)).toEqual([]); }, 120_000);
  it('lets whoever hooks up to a roof down again', () => { expect(noWayDown(nav, place, HEART)).toEqual([]); });
});
