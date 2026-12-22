import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { Shape } from '../../src/look/parts/shape';
import { LOOKS, sizeOf } from '../../src/look/things/all';
import { dressRoom, likeness, placeThings, wallsOf } from '../../src/look/things/room';
import { sheets } from '../rooms/sheets';
import { hung, plain } from '../../src/look/things/make';
import { way } from '../../src/plan/rooms/sheet';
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
  it('show what their sheet tells: the empty stool, the glued tiles, the oiled silk, nine radios of which one listens', () => {
    const of = (id: string) => small.find((v) => v.q.sheet.id === id)!.d.names, n = (id: string, name: string): number => of(id).filter((v) => v === name).length;
    expect(n('noodle shop', 'a bowl for the empty stool')).toBe(1); expect(n('mah-jong den', 'a table top hung with its tiles on')).toBe(1); expect(n('umbrella mender', 'the oiled silk')).toBe(1); expect(n('radio girl', 'radio')).toBe(9); expect(n('radio girl', 'a dial on the patrol')).toBe(1);
    for (const v of small) for (const mark of ['a bowl for the empty stool', 'a table top hung with its tiles on', 'the oiled silk', 'a dial on the patrol']) if (!v.q.sheet.one.match(/kept empty|tiles are glued|oiled silk|nine radios/i)) expect(v.d.names).not.toContain(mark);
  });
  it('leave out what the game puts there itself, and say where it stood', () => {
    for (const [id, mark] of [['radio girl', 'a dial on the patrol'], ['umbrella mender', 'the oiled silk']] as const) {
      const { q, s, d } = small.find((v) => v.q.sheet.id === id)!, b = new Shape(), e = dressRoom(b, q.sheet, { high: q.high, windows: q.windows, view: q.view, without: [mark] }), one = e.takes.find((v) => v.mark === mark)!, own = new Shape(); expect(e.names).not.toContain(mark); expect(d.takes.find((v) => v.mark === mark)!.at).toEqual(one.at);
      if (id === 'radio girl') expect(e.names.filter((v) => v === 'radio').length).toBe(8);
      // drawn again at its place it is the very same: together they are the whole room, and every one of its points is a point of that room
      own.at(one.at, one.turn, () => one.draw(own)); expect(b.triangles + own.triangles).toBe(s.triangles); const key = (g: Shape): string[] => { const p = g.build().getAttribute('position'); return Array.from({ length: p.count }, (_, i) => `${p.getX(i).toFixed(3)} ${p.getY(i).toFixed(3)} ${p.getZ(i).toFixed(3)}`); }, all = new Set(key(s)), mine = key(own); expect(mine.filter((v) => all.has(v)).length / mine.length).toBeGreaterThan(.9);
    }
  });
  /** of 45 looks from 1.3 m behind him in a doorway to the people inside, how many something hides that hangs over the first two metres */
  const hidden = (s: Shape, at: string): number => {
    const v = way({ at, to: 'x' })!, inn = v.line < .6 ? 1 : -1, mid = (v.lo + v.hi) / 2, spot = (across: number, along: number, y: number): THREE.Vector3 => { const l = v.line + inn * along; return v.ax === 'x' ? new THREE.Vector3(l, y, across) : new THREE.Vector3(across, y, l); };
    const mesh = new THREE.Mesh(s.build(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(), eye = spot(mid, -1.3, 2), half = Math.min(.6, (v.hi - v.lo) / 2 - .2); let n = 0;
    for (let i = 0; i < 9; i++) for (let k = 0; k < 5; k++) { const to = spot(mid + (i / 8 * 2 - 1) * half, 2.5, .95 + k * .16), d = to.clone().sub(eye), long = d.length(); ray.set(eye, d.normalize()); ray.far = long; if (ray.intersectObject(mesh).some((h) => h.point.y > 1.45)) n++; } return n;
  };
  it('hang nothing over the way in that hides the people from who comes in', () => {
    for (const { q, s } of small) for (const d of q.sheet.doors) expect(hidden(s, d.at), `${q.sheet.id}, ${d.at}`).toBeLessThan(5);
    // (as the radio girl's washing hung once: across the door, 1.3 m in)
    const bad = new Shape(); for (const x of [1.3, 1.75, 2.2]) hung(bad, [x, x + .42], 2.3, .8, 1.3, plain([.3, .3, .3]), { folds: 3, deep: .02, seed: x }); expect(hidden(bad, 'R z0 1.4-2.6')).toBeGreaterThan(15);
  });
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
