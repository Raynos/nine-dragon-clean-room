// Train Street and Through-Tower Station: read, not solved. The tower's hole is in sight from the first step, everything
// the story asks for can be walked to and back, every hook climb has a way down, and the street's people stand clear.
import { beforeAll, describe, expect, it } from 'vitest';
import { bakeGround } from '../../src/ground/bake';
import { HandCity } from '../../src/ground/city';
import { FlatNav, pack, unpack } from '../../src/ground/flat-nav';
import type { P3 } from '../../src/places/build';
import { massing } from '../../src/places/massing';
import { buildStation, place } from '../../src/places/through-tower-station/layout';
import { COURT, G, HOLE, LIFE, LINE, MID, ROAD, STREET, TOWER, YARD } from '../../src/places/through-tower-station/plan';

const V = (p: P3): { x: number; y: number; z: number } => ({ x: p[0], y: p[1], z: p[2] });
const built = buildStation(), parts = built.parts;
/** the first thing seen between two points, if any */
function blocked(from: P3, to: P3): string | null {
  for (const p of parts) {
    if (p.ghost || p.rot) continue;
    const half = [p.hx, p.hy, p.hz], a = [from[0] - p.x, from[1] - p.y, from[2] - p.z], b = [to[0] - from[0], to[1] - from[1], to[2] - from[2]]; let lo = 0.001, hi = 0.999;
    for (let k = 0; k < 3 && lo <= hi; k++) { if (Math.abs(b[k]) < 1e-9) { if (Math.abs(a[k]) > half[k]) hi = -1; continue; } const s = (-half[k] - a[k]) / b[k], e = (half[k] - a[k]) / b[k]; lo = Math.max(lo, Math.min(s, e)); hi = Math.min(hi, Math.max(s, e)); }
    if (lo <= hi) return `${p.shade} at ${[p.x, p.y, p.z].map((n) => n.toFixed(1))} size ${half.map((n) => (2 * n).toFixed(1))}`;
  }
  return null;
}
/** how many of nine points round `to`, `wide` across and `high` up and down, are hidden from an eye 1.6 m over `from` */
const hidden = (from: P3, to: P3, wide: number, high: number): string[] => [-1, 0, 1].flatMap((u) => [-1, 0, 1].map((v) => blocked([from[0], from[1] + 1.6, from[2]], [to[0] + u * wide, to[1] + v * high, to[2]]))).filter((h): h is string => h !== null);
let nav: FlatNav;
beforeAll(async () => { nav = new FlatNav(unpack(pack(await bakeGround(new HandCity([place]))))); }, 120_000);
const spawn = place.spawn.at, heart: P3 = [MID - 3, G, (COURT[0] + COURT[1]) / 2 + 8];

describe('Train Street and Through-Tower Station', () => {
  it('is one level: the street, the forecourt, the yard, the passage and the back court', () => {
    for (const p of [[MID - 4, STREET[1] - 2], [MID + 4, -100], [MID - 4, -140], [YARD.x[0] + 4, -138], [7, -170], [20, -210], [MID + 3, TOWER[0] + 10]]) { const f = nav.nearest({ x: p[0], y: G, z: p[1] }, 1); expect(f && Math.abs(f.y - G), `${p}`).toBeLessThan(0.05); }
  });
  it('can be walked from the Square end to every place the story asks for, and back', () => {
    const bad: string[] = [];
    for (const [id, p] of Object.entries(place.spots)) { const out = nav.path(V(spawn), V(p)), back = nav.path(V(p), V(spawn)); if (!out || !back) bad.push(`${id} ${out ? 'no way back' : 'no way there'}`); }
    expect(bad).toEqual([]);
  });
  it('shows the hole in the tower from the first step, from either side of the line, and all the way up the street', () => {
    const hole: P3 = [MID, (LINE + HOLE) / 2 + 1, TOWER[1] - 0.5], bad: string[] = [];
    for (const z of [STREET[1] - 1, -70, -90, -110, COURT[1] - 4]) for (const x of [MID - 4, MID + 4]) { const h = hidden([x, G, z], [x < MID ? MID - 4 : MID + 4, hole[1], hole[2]], 1.4, 2.5); if (h.length > 3) bad.push(`from ${x}, ${z}: ${h.length} of 9 hidden, by ${h[0]}`); }
    expect(bad).toEqual([]);
  });
  it('shows the hall, the toll yard and the Conductor’s booth from the forecourt', () => {
    const see = (what: string, to: P3, from: P3 = heart): string[] => { const h = blocked([from[0], from[1] + 1.6, from[2]], to); return h ? [`${what}: ${h}`] : []; }, east: P3 = [MID + 3, G, heart[2]];
    expect([
      ...see('the west platform', [ROAD[0] + 3, LINE + 1.2, TOWER[1] - 2]), ...see('the east platform, from east of the line', [ROAD[1] - 3, LINE + 1.2, TOWER[1] - 2], east), ...see('the back court, through the hole', [MID - 4, G + 1.5, TOWER[0] - 6]),
      ...see('the middle of the toll yard', [-2, G + 1.5, -138]), ...see('the deck on the yard’s far wall', [YARD.x[0] + 1.5, G + 5.4, -141]), ...see('the booth', [ROAD[0] + 1.9, G + 1.6, -163]),
      ...see('the foot of the west stair', [14, G + 1, TOWER[1] + 3.4]), ...see('the foot of the east stair', [48, G + 1, TOWER[1] + 3.4], east),
    ]).toEqual([]);
  });
  it('ends every hook climb at a deck with a way back down to the road', () => {
    expect(built.anchors.length).toBeGreaterThanOrEqual(3);
    for (const a of built.anchors) { expect(a.land!.y - G, a.id).toBeGreaterThan(3); expect(nav.path(a.land!, V(spawn)), a.id).not.toBeNull(); }
  });
  it('has a perch 3 to 8 m over each fight that has one, and it can be walked off', () => {
    for (const [role, decks] of Object.entries(place.perches ?? {})) for (const d of decks) { expect(d[1] - place.spots[role][1], role).toBeGreaterThanOrEqual(3); expect(d[1] - place.spots[role][1], role).toBeLessThanOrEqual(8); expect(nav.path(V(d), V(place.spots[role])), role).not.toBeNull(); }
  });
  it('stands everybody on a floor with room for a body, off the middle of the road', () => {
    // (who keeps a shop stands behind a counter, where the hero does not go: there the floor alone is asked for)
    const floor = (p: P3): boolean => blocked([p[0], p[1] + 0.9, p[2]], [p[0], p[1] - 0.2, p[2]]) !== null && blocked([p[0], p[1] + 1.7, p[2]], [p[0], p[1] + 0.1, p[2]]) === null;
    const bad = LIFE.spots.filter((s) => { if (s.doing === 'sell' || s.doing === 'cook') return !floor(s.at as P3); const q = nav.nearest(V(s.at as P3), 0.8); return !q || Math.abs(q.y - s.at[1]) > 0.3; }).map((s) => `${s.id} ${s.at}`);
    expect(bad).toEqual([]);
    expect(LIFE.spots.filter((s) => s.at[1] < G + 1 && s.at[2] > COURT[1] && Math.abs(s.at[0] - MID) < 5).map((s) => s.id)).toEqual([]);
    expect(LIFE.spots.length).toBeGreaterThanOrEqual(38);
    expect(LIFE.ways.reduce((n, w) => n + w.people, 0)).toBeGreaterThanOrEqual(8);
  });
  it('keeps the ways people walk clear', () => {
    const bad: string[] = [];
    for (const w of LIFE.ways) for (let i = w.loop ? 0 : 1; i < w.points.length; i++) { const a = w.points.at(i - 1)!, c = w.points[i]; if (!nav.lineClear(V(a as P3), V(c as P3))) bad.push(`${w.id} ${a} to ${c}`); }
    expect(bad).toEqual([]);
  });
  it('has none of the plain city standing in its street or its courts', () => {
    const { walls } = massing(new Set([place.id])), rooms = [[ROAD, [G + 0.1, G + 30], [STREET[0], STREET[1] - 0.1]], [[-15.9, 49.7], [G + 0.1, G + 17], [COURT[0], COURT[1]]], [[2.1, 49.7], [G + 0.1, G + 17], [-231.9, TOWER[0]]]] as const;
    const bad = walls.filter((w) => !w.basis && rooms.some((r) => r.every(([a, b], k) => w.at[k] - w.size[k] / 2 < b && w.at[k] + w.size[k] / 2 > a))).map((w) => `${w.at.map((n) => n.toFixed(1))} size ${w.size.map((n) => n.toFixed(1))}`);
    expect(bad).toEqual([]);
  });
});
