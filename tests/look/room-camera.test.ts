// The game's own camera in the five small rooms, with every wall, thing, shelf and pile in its way: does the hero stay in the picture?
import { beforeAll, describe, expect, it } from 'vitest';
import RAPIER from '@dimforge/rapier3d-compat';
import { SpringCamera } from '../../src/actors/camera';
import { G_PLATFORM, G_WORLD, groups, Physics, type BoxCol } from '../../src/core/physics';
import { lineClear } from '../../src/core/never-stuck';
import { M } from '../../src/metrics';
import { Shape, type V3 } from '../../src/look/parts/shape';
import { dressRoom, type Dressed } from '../../src/look/things/room';
import { appendFileSync } from 'node:fs';
import { SMALL, type Small } from './small-rooms';

const SOLID = groups(0xffff, G_WORLD | G_PLATFORM), WIDE = 1440 / 900, TALL = 402 / 874;
const box = ([a, b]: readonly [V3, V3]): BoxCol => ({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, hx: Math.max(.01, (b[0] - a[0]) / 2), hy: Math.max(.01, (b[1] - a[1]) / 2), hz: Math.max(.01, (b[2] - a[2]) / 2) });
async function build(q: Small, high = q.high): Promise<{ phys: Physics; d: Dressed; w: number; l: number }> {
  const rows = q.sheet.plan[0]!.split('\n'), w = rows[0]!.length, l = rows.length, d = dressRoom(new Shape(), q.sheet, { high, windows: q.windows, view: q.view }), phys = await Physics.create();
  // glass in the windows, and every door shut behind him: the worst there is
  const shut = [...q.sheet.doors.map((v) => v.at), ...q.windows ?? []].map((at) => { const m = /([xz])(\S+) (\S+)-(\S+)/.exec(at)!, [line, a, b] = [Number(m[2]), Number(m[3]), Number(m[4])] as [number, number, number], L = line < .3 ? -.05 : line + .05; return box(m[1] === 'x' ? [[L - .05, 0, a], [L + .05, high, b]] : [[a, 0, L - .05], [b, high, L + .05]]); });
  phys.addStatic([...shut, box([[-2, -.5, -2], [w + 2, 0, l + 2]]), box([[-2, high, -2], [w + 2, high + .4, l + 2]]), ...d.solids.map(box), ...d.over.map(box), ...d.placed.map(({ thing: t }) => box([[t.x - t.hx, 0, t.z - t.hz], [t.x + t.hx, t.high, t.z + t.hz]]))]); phys.step(); phys.step(); phys.refreshQueries(); return { phys, d, w, l };
}
/** every place, on a grid of .1 m, where a body of that radius stands clear, joined to the door */
function reach(q: Small, d: Dressed, radius: number): [number, number][] {
  const rows = q.sheet.plan[0]!.split('\n'), W = rows[0]!.length, D = rows.length, G = .1, nx = Math.round(W / G), nz = Math.round(D / G), free = (i: number, k: number): boolean => { const x = i * G, z = k * G; if (x < radius + .1 || z < radius + .1 || x > W - radius - .1 || z > D - radius - .1) return false; return d.placed.every(({ thing: t }) => Math.hypot(Math.max(0, Math.abs(x - t.x) - t.hx), Math.max(0, Math.abs(z - t.z) - t.hz)) >= radius); };
  const m = /([xz])(\S+) (\S+)-(\S+)/.exec(q.sheet.doors[0]!.at)!, line = Number(m[2]), mid = (Number(m[3]) + Number(m[4])) / 2, inn = line < .3 ? radius + .15 : line - radius - .15, start = m[1] === 'x' ? [Math.round(inn / G), Math.round(mid / G)] : [Math.round(mid / G), Math.round(inn / G)], seen = new Set<string>(), todo = [start as [number, number]], out: [number, number][] = [];
  for (const [i, k] of todo) { const key = `${i},${k}`; if (seen.has(key) || i < 0 || k < 0 || i > nx || k > nz || !free(i, k)) continue; seen.add(key); out.push([i * G, k * G]); todo.push([i + 1, k], [i - 1, k], [i, k + 1], [i, k - 1]); } return out;
}
interface Seen { /** he is drawn, the lens is in the room, and nothing stands between it and his neck: as soon as the player has turned it, and when it has settled */ first: number; shown: number; /** how far it has turned by itself from where the player pointed it, in degrees, in the middle and at the worst */ turned: number; most: number; off: number; outside: number; bad: number; n: number }
function look(phys: Physics, spots: readonly (readonly [number, number])[], aspect: number, w: number, l: number, high: number): Seen {
  let first = 0, shown = 0, bad = 0, outside = 0, n = 0; const turns: number[] = [], offs: number[] = []; for (const [x, z] of spots) for (let yaw = 0; yaw < 8; yaw++) {
    const cam = new SpringCamera(phys), feet = { x, y: 0, z }, asked = (cam.yaw = yaw / 8 * Math.PI * 2), neck = { x, y: M.bodyRadius + 2 * M.bodyHalfHeight, z }; cam.pitch = -.08;
    const seen = (): boolean => cam.heroShown && lineClear(RAPIER, phys.world, neck, cam.eye, SOLID, new Set());
    for (let i = 0; i < 8; i++) cam.update(1 / 20, feet, aspect); if (seen()) first++; for (let i = 0; i < 42; i++) cam.update(1 / 20, feet, aspect); n++; if (seen()) shown++; // (two and a half seconds without a hand on it)
    turns.push(Math.abs(Math.atan2(Math.sin(cam.look.yaw - asked), Math.cos(cam.look.yaw - asked))) * 180 / Math.PI); offs.push(Math.hypot(cam.eye.x - x, cam.eye.z - z)); const e = cam.eye; if (e.x < -1 || e.z < -1 || e.x > w + 1 || e.z > l + 1 || e.y > high || e.y < 0) outside++;
    if (phys.world.intersectionWithShape(e, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Ball(M.lensRadius - .005), undefined, SOLID)) bad++;
  }
  const mid = (a: number[]): number => a.sort((p, q) => p - q)[a.length >> 1]!; return { first: first / n, shown: shown / n, turned: mid(turns), most: turns[turns.length - 1]!, off: mid(offs), outside, bad, n };
}
/** CAMERA_OUT=<file>: writes down what the camera saw */
const say = (id: string, high: number, name: string, s: Seen): void => { if (process.env.CAMERA_OUT) appendFileSync(process.env.CAMERA_OUT, `${id}, ${high} m high, ${name}: in sight at once ${(s.first * 100).toFixed(0)}%, settled ${(s.shown * 100).toFixed(0)}%, turned by itself ${s.turned.toFixed(0)} (most ${s.most.toFixed(0)}) degrees, lens ${s.off.toFixed(2)} m off, outside ${s.outside}, of ${s.n}\n`); };
describe('small rooms', () => {
  for (const q of SMALL) describe(q.sheet.id, () => {
    let r: Awaited<ReturnType<typeof build>>, spots: [number, number][]; beforeAll(async () => { r = await build(q); spots = reach(q, r.d, M.bodyRadius + M.bodySkin); });
    it('leaves one way through, .9 m wide, to within reach of all that people use', () => { const way = reach(q, r.d, .45); expect(way.length, 'room to stand by the door').toBeGreaterThan(20); for (const { thing: t, look: l } of r.d.placed) { if (t.name === 'plant') continue; const near = Math.min(...way.map(([x, z]) => Math.hypot(Math.max(0, Math.abs(x - t.x) - t.hx), Math.max(0, Math.abs(z - t.z) - t.hz)))); expect(near, `to the ${l.name}`).toBeLessThan(1.25); } });
    it('is full: at least three quarters of its walls have something at them, up to the ceiling', () => { const floor = r.w * r.l; expect((r.d.placed.length + r.d.small) / floor, 'things for each square metre').toBeGreaterThan(q.sheet.job === 'fight' ? 1.6 : 2.5); expect(r.d.over.length).toBeGreaterThan(3); });
    it('keeps him in the picture, and the lens out of the walls', () => { const some = spots.filter((_, i) => i % Math.max(1, Math.floor(spots.length / 24)) === 0); for (const [name, aspect] of [['wide', WIDE], ['tall', TALL]] as const) { const s = look(r.phys, some, aspect, r.w, r.l, q.high); say(q.sheet.id, q.high, name, s); expect(s.bad).toBe(0); expect(s.outside).toBe(0); expect(s.shown, name).toBeGreaterThan(.9); } }, 60_000);
  });
  // how low may a ceiling be? The same room at three heights
  if (process.env.CAMERA_OUT) it('says what each height does', async () => { for (const high of [2.4, 2.6, 3, 3.35]) for (const n of [2, 3]) { const q = SMALL[n]!, r = await build(q, high), all = reach(q, r.d, M.bodyRadius + M.bodySkin), some = all.filter((_, i) => i % Math.max(1, Math.floor(all.length / 24)) === 0); for (const [name, aspect] of [['wide', WIDE], ['tall', TALL]] as const) say(`height: ${q.sheet.id}`, high, name, look(r.phys, some, aspect, r.w, r.l, high)); } }, 120_000);
  it('sees a room that is too tight', async () => { const q = SMALL[3]!, r = await build(q); r.phys.addStatic([box([[1.2, 0, 0], [1.21, 2.5, 4]]), box([[1.95, 0, 0], [1.96, 2.5, 4]]), box([[1.2, 1.75, 0], [1.96, 1.76, 4]])]); r.phys.step(); r.phys.refreshQueries(); expect(look(r.phys, [[1.57, 1.0], [1.57, 1.8]], WIDE, r.w, r.l, q.high).shown).toBeLessThan(.9); });
});
