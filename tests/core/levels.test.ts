// B17: every place the engine study found looking only at x and z, on two streets 3 m apart. `flat` is how they looked before:
// each test shows first that the old question gives the wrong street.
import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { InSight, nearestOf, oneFloor } from '../../src/core/levels';
import { Passing } from '../../src/game/passing';
import { followField, fieldRound, streetField } from '../../src/look/street-light';
import { LampField } from '../../src/look/lamps';
import { Paving } from '../../src/look/paving';
import type { PlaceInput, PlacePart } from '../../src/look/place';
import { catchment, Showers } from '../../src/look/showers';
import { roundHim } from '../../src/page/round';
import { isHere } from '../../src/ui/mini';
import { box, rig } from '../bot';
import { ring } from '../combat/ring';

const LOW = 50, HIGH = 53, v = (x: number, y: number, z: number): Vec => ({ x, y, z });
const flat = (from: Vec, all: readonly Vec[]): number => all.reduce((b, p, i) => (Math.hypot(p.x - from.x, p.z - from.z) < Math.hypot(all[b].x - from.x, all[b].z - from.z) ? i : b), 0);
const floor = (y: number, x = 0, half = 12): PlacePart => ({ shade: 'floor', x, y: y - 0.15, z: 0, hx: half, hy: 0.15, hz: 12 });

describe('stops and trains', () => {
  // the stop above is a little nearer on the map; the one on his own street is a few steps away
  const stops = [v(4, LOW, 0), v(1, HIGH, 0), v(90, LOW, 0)], me = v(0, LOW, 0), up = v(0, HIGH, 0);
  it('he is given the stop on his own street', () => {
    expect(flat(me, stops)).toBe(1);
    expect(nearestOf(me, stops)).toBe(0); expect(nearestOf(up, stops)).toBe(1);
    expect(nearestOf(me, stops, (i) => i > 0)).toBe(1); expect(nearestOf(me, stops, () => false)).toBe(-1);
  });
  it('and one of a lift, whose stops are all in one column', () => {
    const lift = [0, 3, 6, 9].map((y) => v(2, LOW + y, 0));
    expect(lift.map((_, i) => nearestOf(v(0, LOW + i * 3, 0), lift))).toEqual([0, 1, 2, 3]);
    expect(lift.map((_, i) => flat(v(0, LOW + i * 3, 0), lift))).toEqual([0, 0, 0, 0]);
  });
  it('a train that passes on both streets is the car on his, and is sent for to his stop', () => {
    const asked: number[] = [], line = { cars: [{ pose: v(1, HIGH, 0) }, { pose: v(3, LOW, 0) }], track: { length: 12, at: () => v(150, LOW + 5, 0) }, spec: { stops: stops.map((at) => ({ at })) }, bring: (i: number) => { asked.push(i); return true; } };
    const p = new Passing({} as never, {} as never) as unknown as { car(r: unknown, h: Vec): { p: Vec }; send(r: unknown, h: Vec): void };
    expect(p.car(line, me).p.y).toBe(LOW); expect(p.car(line, up).p.y).toBe(HIGH);
    // (one that is out of the way is sent for, as long as the line itself is over the street, not a hundred metres over it)
    line.cars = [{ pose: v(150, LOW, 0) }]; p.send(line, me); expect(asked).toEqual([]);
    line.track.at = () => v(0, LOW + 5, 0); (p as unknown as { tried: number }).tried = 0; p.send(line, me); expect(asked).toEqual([0]);
    line.track.at = () => v(0, LOW + 105, 0); (p as unknown as { tried: number }).tried = 0; p.send(line, me); expect(asked).toEqual([0]);
  });
});

describe('people and foes', () => {
  it('nobody stares at what the floor over them hides', async () => {
    const place = await rig([box(0, HIGH - 0.15, 0, 12, 0.15, 12)]), sees = new InSight(), cage = v(6, HIGH + 8, 0), eye = (p: Vec) => v(p.x, p.y + 1.6, p.z);
    expect(sees.ask('under', eye(v(0, LOW, 0)), cage, place.phys)).toBe(false);
    expect(sees.ask('over', eye(v(0, HIGH, 0)), cage, place.phys)).toBe(true);
    expect(sees.ask('beside', eye(v(20, LOW, 0)), cage, place.phys)).toBe(true);
    // kept a while, then asked again
    let n = 0; const ray = { cast: () => { n++; return null; } }; for (let i = 0; i < 62; i++) sees.ask('kept', eye(v(0, LOW, 0)), cage, ray); expect(n).toBe(2);
  });
  it('foes on the street above do not fill the doorway below', async () => {
    const r = await ring({ boxes: [box(0, HIGH - 0.15, -9, 6, 0.15, 6)] }), dens = r.fight.dens as unknown as { arrival(d: unknown, at: Vec, to: Vec): Vec | undefined };
    const crowd = (y: number) => { const foes: { pos: Vec }[] = []; for (let x = -4; x <= 4; x++) for (let z = -13; z <= -5; z++) foes.push({ pos: v(x, y, z) }); return { den: {}, foes }; };
    expect(dens.arrival(crowd(LOW), v(0, LOW, -9), v(0, LOW, 0))).toBeUndefined();
    const at = dens.arrival(crowd(HIGH), v(0, LOW, -9), v(0, LOW, 0))!;
    expect(at).toBeDefined(); expect(oneFloor(at, v(0, LOW, 0))).toBe(true);
  });
});

describe('rain, wet floors and light', () => {
  const builds: PlaceInput[] = [{ parts: [floor(LOW), floor(HIGH, -6, 6)] }];
  it('it rains on the street above, not on the one under it, and on the lower one where it is open', () => {
    const s = new Showers(builds);
    expect(s.at(-6, 0)).toBeCloseTo(HIGH); expect(s.at(6, 0)).toBeCloseTo(LOW);
  });
  it('one bridge at the top of the city does not keep a street dry, and the map goes where he goes', () => {
    const parts = [floor(LOW), floor(HIGH, -6, 6), floor(400), floor(LOW, 220), floor(HIGH, 214, 6)], s = new Showers([{ parts }]);
    expect(s.at(6, 0)).toBeCloseTo(400); expect(s.at(220, 0)).toBe(0);
    const go = (p: Vec) => { for (let i = 0; i < 3; i++) s.near(p); };
    go(v(0, LOW, 0)); expect(s.at(-6, 0)).toBeCloseTo(HIGH); expect(s.at(6, 0)).toBeCloseTo(LOW);
    go(v(220, LOW, 0)); expect(s.at(214, 0)).toBeCloseTo(HIGH); expect(s.at(226, 0)).toBeCloseTo(LOW);
    go(v(0, 390, 0)); expect(s.at(6, 0)).toBeCloseTo(400);
    // a map made in batches is the map made at once
    const many = Array.from({ length: 4000 }, (_, i) => ({ ...floor(LOW + (i % 7) * 3, (i % 90) - 45, 0.5), z: Math.floor(i / 90) - 20 })), w = { x: 10, z: -5, ceiling: 62 }, b = new Showers([{ parts: many }]);
    for (let i = 0; i < 9; i++) b.near(v(0, 2, 0)); const all = catchment([{ parts: many }], { ...w, x: 0, z: 0 });
    for (let x = -40; x < 40; x += 3.7) { const k = 2 * (512 * 1024 + Math.floor(x * 4) + 512); expect(b.at(x, 0)).toBeCloseTo((all[k] * 256 + all[k + 1]) / 100); }
  });
  it('the mirror is the floor under him, on the way up and on the way down', () => {
    const contact = { pages: new Map([[LOW, { origin: new THREE.Vector2(), scale: new THREE.Vector2() }], [HIGH, { origin: new THREE.Vector2(), scale: new THREE.Vector2() }]]), origin: new THREE.Vector2(), scale: new THREE.Vector2() };
    const p = new Paving([{ parts: [floor(LOW), floor(HIGH)] }], LOW, contact as never), mid = 0.8;
    // (the lens gives his middle, 0.8 m over his feet)
    for (const [feet, on] of [[LOW, LOW], [LOW + 1.2, LOW], [HIGH, HIGH], [HIGH + 1.2, HIGH], [LOW, LOW], [HIGH, HIGH]]) expect(p.follow(v(0, feet + mid, 0)), `feet at ${feet}`).toBe(on);
  });
  it('a lamp hung under a floor does not light the street over it', () => {
    // `lift`: how far under the floor's lower side the lamp hangs
    const lit = (floors: boolean, lift: number, off = 0) => {
      const f = fieldRound(v(0, LOW, 0)), l = new LampField(f.fieldMin, f.fieldMax, f.fieldCell); l.floors = floors;
      l.occlude(-12, HIGH + off - 0.3, -12, 12, HIGH + off, 12);
      l.add({ x: 0, y: HIGH + off - 0.3 - lift, z: 0, r: 1, g: 1, b: 1, power: 10, radius: 9 }); l.bake();
      const at = (x: number, y: number, z: number) => { const i = Math.floor((x - l.min.x) / l.cell), j = Math.floor((y - l.min.y) / l.cell), k = Math.floor((z - l.min.z) / l.cell); return THREE.DataUtils.fromHalfFloat((l.texture.image.data as Uint16Array)[((k * l.ny + j) * l.nx + i) * 4]); };
      return { over: at(3, HIGH + off + 1.6, 0), under: at(3, LOW + off + 1.2, 0) };
    };
    // as it was: a good part of the light came up through the floor
    const was = lit(false, 0.9); expect(was.over / was.under).toBeGreaterThan(0.2);
    // wherever the floor lies in the field's cells, and however near it the lamp hangs
    for (const lift of [0.1, 0.9, 1.6]) for (const off of [0, 0.4, 0.8, 1.2]) { const now = lit(true, lift, off); expect(now.over, `lamp ${lift} under, floor at ${off}`).toBe(0); expect(now.under).toBeGreaterThan(0.1); }
  });
  it('a city too big for fine cells gets a small field that goes with him', () => {
    const wide = streetField(LOW, [{ parts: [floor(LOW, -200), floor(LOW, 200), floor(480)] }]);
    expect(wide.fieldCell).toBe(1.5); expect((wide.fieldMax.x - wide.fieldMin.x) / 1.5).toBe(64);
    const f = fieldRound(v(0, LOW, 0)), l = new LampField(f.fieldMin, f.fieldMax, f.fieldCell); l.bake();
    let moved = 0; for (let x = 0; x < 200; x += 0.5) { const at = v(x, LOW + x, 0); moved += Number(followField(l, at)); for (const a of ['x', 'y', 'z'] as const) { expect(at[a]).toBeGreaterThan(l.min[a] + 6); expect(at[a]).toBeLessThan(l.max[a] - 6); } }
    expect(moved).toBeGreaterThan(10); expect(moved).toBeLessThan(50);
  });
});

describe('a page with lamps and rain', () => {
  it('gets floors that stop the light, a field and a map of the rain that go with him, by one call', () => {
    const f = fieldRound(v(0, LOW, 0)), l = new LampField(f.fieldMin, f.fieldMax, f.fieldCell), frames: ((dt: number, feet: Vec) => void)[] = [], rain: Vec[] = []; l.bake();
    roundHim(frames, l, { near: (at) => { rain.push({ ...at }); } }); expect(l.floors).toBe(true); expect(frames).toHaveLength(1);
    const was = l.min.x; for (let x = 0; x <= 40; x += 0.5) frames[0](1 / 60, v(x, LOW, 0)); expect(l.min.x).toBeGreaterThan(was + 20); expect(rain).toHaveLength(81); expect(rain.at(-1)).toEqual(v(40, LOW, 0));
  });
  it('and is told when its lamps were hung too early', () => { const f = fieldRound(v(0, LOW, 0)), l = new LampField(f.fieldMin, f.fieldMax, f.fieldCell); l.add({ x: 0, y: LOW + 3, z: 0, r: 1, g: 1, b: 1, power: 10, radius: 9 }); expect(() => roundHim([], l, { near: () => {} })).toThrow(/after this/); });
  it('every page of the new city that has lamps or rain makes that call', async () => {
    // (read from the code: whoever makes a field of lamps or the rain for a page under pages/walk or src/page must come through round.ts)
    const { readdirSync, readFileSync } = await import('node:fs'), files = ['src/page', 'src/page/grounds', 'pages/walk'].flatMap((d) => readdirSync(d).filter((n) => n.endsWith('.ts')).map((n) => `${d}/${n}`));
    const lit = (code: string): boolean => /new (LampField|Showers|Look)\b|fieldRound\(|streetField\(/.test(code) && !/roundHim\(/.test(code);
    expect(files.length).toBeGreaterThan(12); expect(files.filter((n) => lit(readFileSync(n, 'utf8')))).toEqual([]); expect(lit('const l = new LampField(a, b, 1);')).toBe(true); expect(lit('const l = new LampField(a, b, 1); roundHim(p.frames, l, s);')).toBe(false);
  });
});

it('the small map tells two streets 3 m apart, and a few steps up is still this street', () => {
  expect(isHere(0, false)).toBe(true); expect(isHere(0.9, false)).toBe(true);
  expect(isHere(3, false)).toBe(false); expect(isHere(-3, false)).toBe(false);
});
