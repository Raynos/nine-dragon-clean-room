// What his hands can do in a room (src/zone/rooms/things-to-do.ts): each can be done, each can be left at any moment, and none goes on by itself for good.
import { describe, expect, it } from 'vitest';
import { Object3D, PerspectiveCamera, Vector3 } from 'three/webgpu';
import { dice } from '../../src/look/stand/street';
import { Shape } from '../../src/look/parts/shape';
import { fits, plays, STILL, type Hands, type Now } from '../../src/zone/rooms/hands';
import * as things from '../../src/zone/rooms/things-to-do';
import * as more from '../../src/zone/rooms/more-to-do';
import * as games from '../../src/zone/rooms/games';

const all = Object.entries({ ...things, ...more, ...games }) as [string, Hands][], DT = 1 / 60;
const page = (h: Hands, seed = 3) => {
  const now = { ...STILL } as Now, q = h.begins(dice(seed)); let pressed = false, ends = 0, stops = 0; const input = { get move() { return { x: now.x, y: now.y }; }, isHeld: () => now.held, consume: () => { const p = pressed; pressed = false; return p; }, device: 'desktop' as const };
  const p = plays(h, q, { at: { x: 0, y: 0, z: 0 }, turn: 0.4 }, { input: input as never, sound() {}, aspect: () => 0.5, ends: () => { ends++; }, stops: () => { stops++; } });
  return { q, p, now, press: () => { pressed = true; }, get ends() { return ends; }, get stops() { return stops; } };
};
describe.each(all)('%s', (_, h) => {
  it.each([1, 2, 3, 4, 5])('is done by a good hand in less than a minute, dice %i', (seed) => { const q = h.begins(dice(seed)); let t = 0; for (; t < 60 && !q.done; t += DT) q.tick(DT, q.wise()); expect(q.done).toBe(true); expect(t).toBeGreaterThan(3); });
  it('is not done by nobody', () => { const q = h.begins(dice(2)); for (let t = 0; t < 40; t += DT) q.tick(DT, STILL); expect(q.done).toBe(false); });
  it('shows every piece it has, in numbers, from the start to the end', () => {
    const q = h.begins(dice(4)), parts = new Map(Object.keys(h.parts).map((k) => [k, new Object3D()])), seen = new Set<string>(); const part = (n: string): Object3D => { const o = parts.get(n); if (!o) throw new Error(`no piece ${n}`); seen.add(n); return o; };
    for (let t = 0; t < 60 && !q.done; t += DT) { q.tick(DT, q.wise()); q.shows(part, t); for (const o of parts.values()) expect([o.position.x, o.position.y, o.position.z, o.rotation.x, o.rotation.z, o.scale.y].every(Number.isFinite)).toBe(true); } expect([...seen].sort()).toEqual([...parts.keys()].sort());
    let n = 0; for (const draw of Object.values(h.parts)) { const s = new Shape(); draw(s); expect(s.triangles).toBeGreaterThan(0); n += s.triangles; } expect(n).toBeLessThan(40_000);
  });
  it('pays once, and stands up by itself then', () => { const g = page(h); let how = 'on', t = 0; for (; t < 70 && how === 'on'; t += DT) { Object.assign(g.now, STILL, g.p.prompt?.press === 'walk' && t > 9 ? {} : g.q.wise()); if (g.now.press) g.press(); how = g.p.tick(DT) as string; } expect(how).toBe('done'); expect(g.ends).toBe(1); });
  it('is left by the stick back, or by the button, and by doing nothing', () => {
    const left = (does: (g: ReturnType<typeof page>, t: number) => void): number => { const g = page(h); let t = 0; for (; t < 30; t += DT) { does(g, t); if (g.p.tick(DT) === 'done') break; } expect(g.ends).toBe(0); return t; };
    if (h.back) expect(left((g, t) => { if (t > 1) g.press(); })).toBeLessThan(1.2); else expect(left((g) => { Object.assign(g.now, { y: -1 }); })).toBeLessThan(1.5); expect(left(() => {})).toBeLessThan(20);
  });
  it.each([390 / 844, 844 / 390, 16 / 9])('has every piece in the picture all the time, in a window of %f', (aspect) => {
    const { back, fov } = fits(h, aspect), to = new Vector3(...h.to), eye = new PerspectiveCamera(fov, aspect, 0.01, 20); eye.position.set(...h.from).sub(to).multiplyScalar(back).add(to); eye.lookAt(to); eye.updateMatrixWorld(); expect(fov).toBeLessThan(81); expect(eye.position.z).toBeLessThan(2.2);
    const q = h.begins(dice(4)), parts = new Map(Object.keys(h.parts).map((k) => [k, new Object3D()])); for (let t = 0; t < 60 && !q.done; t += DT) { q.tick(DT, q.wise()); q.shows((n) => parts.get(n)!, t); for (const [n, o] of parts) if (o.visible) expect(Math.abs(o.position.clone().project(eye).x), `${n} at ${t.toFixed(1)} s`).toBeLessThan(0.97); }
  });
  it('says how in one line of a phone', () => { for (const w of [h.keys, h.glass]) expect(w.length).toBeLessThan(48); });
});
