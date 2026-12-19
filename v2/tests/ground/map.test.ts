import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { landing, Ways } from '../../src/game/way';
import { standOn } from '../../src/game/where';
import { bakeGround } from '../../src/ground/bake';
import { HandCity } from '../../src/ground/city';
import { FlatNav } from '../../src/ground/flat-nav';
import { SUNNY } from '../../src/ground/sunny';
import type { P3 } from '../../src/places/build';
import { atlasOf, type Atlas } from '../../src/ui/atlas';
import { climbs, place } from '../../src/ui/map-draw';
import type { Piece } from '../../src/ui/map-shape';

let city: HandCity, nav: FlatNav, atlas: Atlas;
beforeAll(async () => { city = new HandCity(SUNNY); nav = new FlatNav(await bakeGround(city)); standOn(city); atlas = atlasOf(city, nav.d); }, 120_000);
afterAll(() => standOn(null));

/** in the piece, its holes left out */
const holds = (p: Piece, x: number, z: number): boolean => {
  let inside = false;
  for (const r of p.rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) inside = !inside;
  return inside;
};

describe('the map of the city', () => {
  it('draws floors of every open District, and knows the others as shut', () => {
    expect(atlas.wards.filter((w) => w.open).map((w) => w.id)).toEqual(SUNNY.map((p) => p.id));
    atlas.wards.forEach((w, i) => expect(atlas.pieces.some((p) => p.zone === i), w.id).toBe(w.open));
    for (const w of atlas.wards) { expect(w.name.length * w.zh.length, w.id).toBeGreaterThan(0); if (!w.open) expect(w.first, w.id).toBeGreaterThan(0); }
  });
  it('has a floor under nearly every place the game knows', () => {
    const spots = SUNNY.flatMap((p) => Object.entries(p.spots)).filter(([, [x, y, z]]) => nav.nearest({ x, y, z }, 0.6));
    const off = spots.filter(([, [x, y, z]]) => !atlas.pieces.some((p) => Math.abs(p.y - y) < 1.6 && holds(p, x, z))).map(([id]) => id);
    expect(off.length / spots.length, off.join(' ')).toBeLessThan(0.04);
  });
  it('stays small enough to draw on a phone', () => {
    expect(atlas.pieces.length).toBeLessThan(500);
    expect(atlas.pieces.reduce((n, p) => n + p.rings.reduce((m, r) => m + r.length / 2, 0), 0)).toBeLessThan(6000);
  });
  it('puts what is lower in the city lower on the sheet', () => {
    expect(place(0, 200, 0)[1]).toBeGreaterThan(place(0, 262, 0)[1]);
    expect(place(0, 20, 0)[1]).toBeGreaterThan(place(0, 200, 0)[1]);
  });
  it('has the stops of the train on its line', () => {
    expect(atlas.stops.length).toBe(4);
    for (const s of atlas.stops) { const q = atlas.rail[s.on]; expect(Math.hypot(q[0] - s.at[0], q[1] - s.at[1], q[2] - s.at[2]), s.id).toBeLessThan(8); }
  });
  it('tells each climb of a way once, landings and all', () => {
    const way: P3[] = [[0, 0, 0], [9, 0, 0], [20, 6, 0], [24, 6, 0], [34, 12, 0], [60, 12, 0], [75, 2, 0]];
    expect(climbs(way).map((c) => c.up)).toEqual([12, -10]);
    expect(climbs([[0, 0, 0], [5, 1, 0], [9, 0, 0]])).toEqual([]);
  });
});

describe('the way there', () => {
  const p = (w: string) => nav.nearest(city.pointOf(w)!, 2)!;
  it('is found on foot from any open District to any other', () => {
    const hearts = SUNNY.map((d) => nav.nearest({ x: d.spawn.at[0], y: d.spawn.at[1], z: d.spawn.at[2] }, 3)!);
    for (const b of hearts.slice(1)) { const ways = new Ways(); ways.to(hearts[0], b, nav); const line = ways.line(hearts[0], nav); expect(line && Math.hypot(line.at(-1)!.x - b.x, line.at(-1)!.y - b.y, line.at(-1)!.z - b.z)).toBeLessThan(3); }
  });
  it('has the mark at the foot of the stair, not part of the way up it', () => {
    const a = p('through-tower-station:toll-yard'), b = p('through-tower-station:platform'), m = new Ways().to({ x: 30, y: a.y, z: -150 }, b, nav).at;
    expect(b.y - a.y).toBeGreaterThan(4);
    expect(Math.abs(m.y - a.y)).toBeLessThan(0.6);
  });
  it('lands at a stair foot, and on a stair at its end', () => {
    const line = [0, 0, 0, 0, 0, 1, 2, 3, 4, 5, 5, 5].map((y, x) => ({ x, y, z: 0 }));
    expect(line[landing(line)].y).toBeLessThan(0.6);
    expect(line.slice(6)[landing(line.slice(6))].y).toBeGreaterThan(4.4);
  });
});
