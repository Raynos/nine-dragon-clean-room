// The last 10 s before a fall, a hang or an endless fight, as every walk's page keeps them (tools/zone/lately.mjs): it speaks then, once, and otherwise never.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
// @ts-expect-error a plain script without types
import { lately, SAYS } from '../../tools/zone/lately.mjs';

const hero = { pos: { x: 0, y: 100, z: 0 }, vel: { x: 0, y: 0, z: -5 }, st: 'move', grounded: true, hook: null }, thief = { name: 'Runner', alive: true, awake: true, st: 'fight', pos: { x: 1, y: 100, z: 1 } };
let now = 0, frame: (() => void) | null = null, said: string[] = [], keys: Record<string, (e: { code: string }) => void> = {}, fight: { fighting: boolean; foes: (typeof thief)[]; phys: object }, words: { talking: boolean };
/** so many seconds go by, sixty pictures each */
const runs = (secs: number, each = (): void => undefined): void => { for (let i = 0; i < secs * 60; i++) { now += 1000 / 60; each(); const f = frame; frame = null; f?.(); } };
beforeEach(() => {
  now = 0; frame = null; said = []; keys = {}; words = { talking: false }; Object.assign(hero, { pos: { x: 0, y: 100, z: 0 }, st: 'move', grounded: true });
  fight = { fighting: false, foes: [], phys: { cast: (_x: number, _y: number, _z: number, _dx: number, _dy: number, dz: number, max: number) => (dz < -0.9 && max > 0.4 ? { t: 0.4 } : null) } };
  vi.stubGlobal('window', { one: { game: { hero, fight, cam: { yaw: 0 }, input: { move: { x: 0, y: 1 } } }, playing: { roams: true }, words, mmo: { roads: [{ at: { x: 3, y: 100, z: -9 }, goal: { x: 90, y: 100, z: -9 }, long: 405, name: 'Riverside' }] } } });
  vi.stubGlobal('document', { querySelector: () => null }); vi.stubGlobal('addEventListener', (kind: string, f: (e: { code: string }) => void) => { keys[kind] = f; });
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => { frame = f; return 1; }); vi.stubGlobal('performance', { now: () => now });
  vi.spyOn(console, 'info').mockImplementation((s: string) => { said.push(s); }); lately({ says: SAYS, most: 12 });
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it('tells of a fall while he is still falling: where from, the keys, the arrow and its way, and the wall', () => {
  keys.keydown!({ code: 'KeyW' }); runs(12, () => { hero.pos.z -= 5 / 60; }); expect(said).toEqual([]); hero.grounded = false; runs(2, () => { hero.pos.y -= 8 / 60; });
  expect(said).toHaveLength(1); expect(said[0]).toContain(`${SAYS}: a fall`); for (const s of ['move 5.0 m/s', 'move IN THE AIR 5.0 m/s', 'W, stick 0 1', 'arrow 3 100 -9 for 90 100 -9 by Riverside, 405 m', 'wall 0.40 m at 0']) expect(said[0]).toContain(s);
  expect(said[0]!.split(' | ').length).toBeLessThanOrEqual(42);
});
it('of a hang once, and not while somebody talks', () => {
  words.talking = true; runs(40); expect(said).toEqual([]); words.talking = false; runs(19); expect(said).toEqual([]); runs(30); expect(said).toHaveLength(1); expect(said[0]).toContain('he stands within 1 m for 20 s');
});
it('and once when he goes back a few steps and tries again, and never 20 s within a metre', () => {
  let t = 0; const tries = (): void => { t += 1 / 60; hero.pos.z = t % 12 < 1 ? 3 * (t % 12) : t % 12 < 2 ? 3 * (2 - (t % 12)) : 0; };
  runs(39, tries); expect(said).toEqual([]); runs(30, tries); expect(said).toHaveLength(1); expect(said[0]).toContain('he gets no more than 5 m away for 40 s');
});
it('of a fight without an end, and who is in it', () => {
  fight.fighting = true; fight.foes = [thief]; runs(89); expect(said).toEqual([]); runs(60); expect(said).toHaveLength(1); expect(said[0]).toContain('a fight of 90 s'); expect(said[0]).toContain('after him Runner fight 1.4 m, 0 up');
});
it('and says nothing of a glide', () => { hero.grounded = false; hero.st = 'glide'; runs(4, () => { hero.pos.y -= 6 / 60; hero.pos.x += 0.1; }); expect(said).toEqual([]); });
it('keeps his last looks for whoever asks sooner, and tells which turn of the lens nobody asked for', () => {
  const w = window as unknown as { hisLooks: (n: number) => string; one: { game: { cam: { yaw: number; pitch?: number; arm?: number; turn?: (dx: number, dy: number) => void } } } };
  const cam = (w.one.game.cam = { yaw: 0, pitch: -0.2, arm: 2.4, turn(dx: number, _dy: number) { this.yaw -= dx; } });
  runs(2, () => { cam.turn(0.01, 0); }); expect(w.hisLooks(4).split(' | ')).toHaveLength(4); expect(w.hisLooks(4)).toContain('down 11, 2.4 m off'); expect(w.hisLooks(4)).not.toContain('BY ITSELF');
  runs(1, () => { cam.yaw += 0.01; cam.turn(0.02, 0); }); expect(w.hisLooks(1)).toContain('turned 9 BY ITSELF'); expect(said).toEqual([]);
});
