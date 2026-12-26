// What the walks' logs say of the picture in a fight: tools/chain/lens.mjs
import { expect, it } from 'vitest';
// @ts-expect-error a tool without types
import { inPicture, LENS, lens, says, watchesLens } from '../../tools/chain/lens.mjs';
import { PerspectiveCamera, Vector3 } from 'three';
import { Rng } from '../../src/core/rng';

interface Sum { from: number; secs: number; unseen: number; between: number; longest: number; where: { x: number } | null; gone: number; nearest: number; blows: number; blind: number; by: string[]; room: string }
interface Lens { fights: Sum[]; rooms(): Sum[]; ends(): void; sees(q: object): void; blow(b: object): void }
const at = { x: 1, y: 2, z: 3 }, plays = (secs: number, look: (t: number) => object, l: Lens = lens(LENS)): Lens => { let next = 0; for (let i = 0; i <= secs * 60; i++) { const t = i / 60, asks = t >= next; if (asks) next = t + 1 / LENS.asks; const q = { t, fights: false, room: 'Red Door', at, shown: true, arm: 3, unseen: false, between: false, ...look(t) } as { between?: boolean }; if (!asks) delete q.between; l.sees(q); } l.ends(); return l; };
it('counts each fight by itself, in seconds', () => {
  const { fights } = plays(30, (t) => ({ fights: (t > 2 && t < 10) || (t > 16 && t < 20), unseen: t > 4 && t < 6, arm: t > 17 && t < 18 ? 0.8 : 3, shown: !(t > 8 && t < 9) }));
  expect(fights.map((f) => Math.round(f.secs))).toEqual([8, 4]); expect(fights.map((f) => +f.unseen.toFixed(1))).toEqual([2, 0]); expect(fights.map((f) => +f.gone.toFixed(1))).toEqual([1, 0]); expect(fights.map((f) => f.nearest)).toEqual([3, 0.8]);
});
it('a moment without anybody after him does not end a fight', () => { expect(plays(20, (t) => ({ fights: t < 5 || (t > 7 && t < 12) })).fights).toHaveLength(1); });
it('says where something stood between them longest, and calls a blink none', () => {
  const [f] = plays(20, (t) => ({ fights: t < 15, at: { ...at, x: t }, between: t > 5 && t < 7 })).fights; expect(f!.between).toBeCloseTo(2, 0); expect(f!.longest).toBeCloseTo(2, 0); expect(f!.where!.x).toBeGreaterThan(6);
  expect(plays(20, () => ({ fights: true })).fights[0]!.where).toBeNull();
});
it('takes a blow that lands in the first picture of a fight for its own, and names who struck from out of the picture', () => {
  const l: Lens = lens(LENS); l.blow({ t: 0, seen: false, by: 'Cleaver' }); plays(10, (t) => ({ fights: t < 5 }), l); const [f] = l.fights; expect([f!.blows, f!.blind, f!.by]).toEqual([1, 1, ['Cleaver']]); expect(says(f)).toContain('1 of 1 blows from out of it (Cleaver)');
});
it('counts what is outside of fights by the place', () => { const r = plays(20, (t) => ({ room: t < 10 ? 'Red Door' : 'The Well', shown: t < 12 })).rooms(); expect(r.map((x) => x.room)).toEqual(['Red Door', 'The Well']); expect(r[1]!.gone).toBeCloseTo(8, 0); });
it('reads it in the page itself, from its pictures', () => {
  const asked: ((now: number) => void)[] = [], ears: ((e: object) => void)[] = [], foe = { alive: true, name: 'Kang', pos: { x: 0, y: 0, z: -3 } }, hidden = { is: false }, camera = new PerspectiveCamera(60, 1.6), fight = { fighting: true, fighter: { down: false }, director: { tells: [{ foe, struck: false, cancelled: false }] }, on: (f: (e: object) => void) => { ears.push(f); } };
  const page: { one: object; hisLens?: Lens } = { one: { game: { hero: { pos: at }, camera, fight, cam: { hub: { x: 0, y: 0, z: 0 }, eye: { x: 0, y: 0, z: 3 }, arm: 3, heroShown: true }, phys: { cast: () => (hidden.is ? { t: 1 } : null) } } } };
  new Function('window', 'requestAnimationFrame', watchesLens)(page, (f: (now: number) => void) => asked.push(f)); for (let t = 0; t < 10; t += 1 / 60) { hidden.is = t > 4 && t < 6; foe.pos.z = hidden.is ? 9 : -3; if (Math.abs(t - 5) < 1 / 120) ears[0]!({ type: 'hurt', tell: { foe } }); asked.shift()!(t * 1000); }
  page.hisLens!.ends(); const [f] = page.hisLens!.fights; expect(ears).toHaveLength(1); expect(f!.unseen).toBeCloseTo(2, 0); expect(f!.between).toBeCloseTo(2, 0); expect([f!.blows, f!.blind]).toEqual([1, 1]);
});
it('holds a man for seen where the camera itself has him on the screen, however it is turned, upright phones too', () => {
  const rng = new Rng('lens'), v = new Vector3(); let seen = 0, many = 0;
  for (let i = 0; i < 4000; i++) {
    const cam = new PerspectiveCamera(rng.range(40, 75), rng.range(0.45, 2.2), 0.1, 100); cam.position.set(rng.range(-5, 5), rng.range(0, 5), rng.range(-5, 5)); cam.rotation.set(rng.range(-1.2, 1), rng.range(-3, 3), rng.range(-0.3, 0.3), 'YXZ'); cam.updateMatrixWorld();
    const p = { x: rng.range(-9, 9), y: rng.range(-2, 2), z: rng.range(-9, 9) };
    const is = [1, 1.6, 0.4].some((high) => { v.set(p.x, p.y + high, p.z).applyMatrix4(cam.matrixWorldInverse); if (v.z >= 0) return false; v.applyMatrix4(cam.projectionMatrix); return Math.abs(v.x) < 1 && Math.abs(v.y) < 1; });
    expect(inPicture(cam, p), `${i}`).toBe(is); many++; if (is) seen++;
  }
  expect(seen / many).toBeGreaterThan(0.05); expect(seen / many).toBeLessThan(0.6);
});
