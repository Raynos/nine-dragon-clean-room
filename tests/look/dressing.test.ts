import { describe, expect, it } from 'vitest';
import { Shape } from '../../src/look/parts/shape';
import { LOOKS, sizeOf } from '../../src/look/things/all';
import { dressRoom, likeness, placeThings, wallsOf } from '../../src/look/things/room';
import { sheets } from '../rooms/sheets';
import { inside } from './inside';
import { SMALL } from './small-rooms';
import { THINGS } from '../../src/plan/rooms/things';
import { things } from '../../src/plan/rooms/sheet';

const rooms = sheets().filter((s) => s.job !== 'route');
describe('dressed rooms', () => {
  it('are made out of 150 objects', () => expect(LOOKS.length).toBeGreaterThanOrEqual(150));
  for (const sheet of rooms) it(`${sheet.id}: everything of its sheet is there, in a draw and 60,000 triangles`, () => {
    const s = new Shape(), d = dressRoom(s, sheet); expect(d.placed.length).toBe(sheet.things.split(';').filter((t) => !/\+/.test(t)).length); expect(d.small).toBeGreaterThan(3); expect(d.lamps).toBeGreaterThan(0);
    expect(s.triangles).toBeLessThan(60_000); expect(inside(s)).toBeLessThan(.03);
    // nothing leaves the room, but for the frames of its doors
    const b = s.build().boundingBox!, rows = sheet.plan[0]!.split('\n'); expect(b.min.x).toBeGreaterThan(-.15); expect(b.min.z).toBeGreaterThan(-.15); expect(b.max.x).toBeLessThan(rows[0]!.length + .15); expect(b.max.z).toBeLessThan(rows.length + .15); expect(b.min.y).toBeGreaterThan(-.05);
  });
  // the rooms of the size this city has: full to the ceiling, with somebody's last hour in them
  const small = SMALL.map((q) => { const s = new Shape(); return { q, s, d: dressRoom(s, q.sheet, { high: q.high, windows: q.windows, view: q.view }) }; });
  for (const { q, s, d } of small) it(`the small ${q.sheet.id}: whole, inside its walls, in a draw and 60,000 triangles`, () => {
    const read = things(q.sheet.things, THINGS); expect(read.bad).toEqual([]); expect(d.placed.length).toBe(read.all.length); expect(s.triangles).toBeLessThan(60_000); expect(inside(s)).toBeLessThan(.03);
    for (const [i, a] of read.all.entries()) for (const b of read.all.slice(0, i)) expect(Math.min(a.hx + b.hx - Math.abs(a.x - b.x), a.hz + b.hz - Math.abs(a.z - b.z)), `${a.name} at ${a.x} ${a.z} and ${b.name}`).toBeLessThan(.03);
    const b = s.build().boundingBox!, rows = q.sheet.plan[0]!.split('\n'); expect(b.min.x).toBeGreaterThan(-.15); expect(b.min.z).toBeGreaterThan(-.15); expect(b.max.x).toBeLessThan(rows[0]!.length + .15); expect(b.max.z).toBeLessThan(rows.length + .15); expect(b.max.y).toBeLessThan(q.high + .02);
  });
  it('show traces of people, and more than one light', () => { for (const { q, s, d } of small) {
    for (const mark of ['a shrine with a stick burning', 'a month with its days crossed out', 'a bowl half eaten', 'a shirt over the seat', ...q.sheet.job === 'fight' ? ['a tally in chalk'] : ['slippers at the door', 'a child’s drawing']]) expect(d.names, `${q.sheet.id}: ${mark}`).toContain(mark);
    expect(s.lamps.length, q.sheet.id).toBeGreaterThan(2); expect(s.lamps.some((l) => l.colour[0] > l.colour[1] * 4), 'the red of the shrine').toBe(true); } });
  it('do not look alike, and the measure sees a copy', () => {
    const d = small.map((v) => v.d), q = SMALL[0]!; expect(likeness(d[0]!, dressRoom(new Shape(), q.sheet, { high: q.high, windows: q.windows, view: q.view }))).toBe(1);
    for (let i = 0; i < d.length; i++) for (let j = 0; j < i; j++) expect(likeness(d[i]!, d[j]!), `${SMALL[i]!.sheet.id} and ${SMALL[j]!.sheet.id}`).toBeLessThan(.4);
  });
  it('turn the back of a thing to the nearer wall', () => { const den = rooms.find((r) => r.id === 'mah-jong den')!, seat = placeThings(den).filter((p) => p.thing.name === 'bench seat'); expect(seat.map((p) => p.turn)).toEqual([90, 90, 270]); });
  it('have a wall on every side of every space, with its doors in it', () => {
    const w = wallsOf(rooms[0]!); expect(w.filter((q) => q.own === 'S' && !q.other).reduce((n, q) => n + q.long, 0)).toBeCloseTo(24); expect(w.filter((q) => q.holes.length).length).toBe(6);
  });
  it('keep the size a sheet gives each thing', () => { for (const sheet of rooms) for (const p of placeThings(sheet)) expect(sizeOf(p.look)[2]).toBe(p.thing.high); });
});
