// A man sent for a fight who finds no way to the hero comes another way, and at last the fight goes on without him (src/foes/reach.ts). In mission 3 the last man stood on the stair, the hero two
// flights below, and nothing happened any more for 200 s (26 December 2026).
import { expect, it, vi } from 'vitest';
import type { Vec } from '../../src/core/hook';
import type { Nav } from '../../src/foes/nav';
import { REACH } from '../../src/foes/reach';
import { ring } from '../combat/ring';

const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);
/** a man at `at`, and no way from anywhere where `shut` says so */
async function open(shut: (from: Vec, at: Vec) => boolean, men = 1) {
  const r = await ring({ level: 6 }), { fight, hero } = r, nav = fight.nav as { path: Nav['path']; lineClear: Nav['lineClear'] }, path = nav.path.bind(fight.nav), line = nav.lineClear.bind(fight.nav), at = { x: hero.pos.x, y: hero.pos.y, z: hero.pos.z - 6 };
  /* (anywhere but to his own place: who can't get back there either counts as beaten after 12 s, an older rule) */ const no = (a: Vec, b: Vec): boolean => !Array.from({ length: men + 2 }, (_, i) => at.x + i * 1.2).some((x) => Math.hypot(b.x - x, b.z - at.z) < 0.2) && shut(a, at); nav.path = (a, b, most) => (no(a, b) ? null : path(a, b, most)); nav.lineClear = (a, b) => !no(a, b) && line(a, b); const said: string[] = [], log = vi.spyOn(console, 'info').mockImplementation((s: string) => { said.push(s); });
  const foes = Array.from({ length: men }, (_, i) => fight.spawn('cleaver_boy', 6, { ...at, x: at.x + i * 1.2 }, { committed: true })); for (const f of foes) f.wake(); return { r, fight, hero, at, foes, foe: foes[0]!, said, ends: () => log.mockRestore() };
}
it('he steps on to the floor beside him that has a way, after 6 s', async () => {
  const { r, foe, at, said, ends } = await open((a, p) => flat(a, p) < 0.8); r.run(REACH.steps - 0.5); expect(said).toEqual([]); r.run(1); expect(said).toHaveLength(1); expect(said[0]).toMatch(/steps beside/); expect(flat(foe.pos, at)).toBeLessThan(REACH.beside + 0.3); expect(r.run(6, () => flat(foe.pos, r.hero.pos) < 2.5)).toBe(true); ends();
}, 60_000);
it('and he who has a way but stands beside the floor it lies on, on a railing: he never set a foot on it', async () => {
  const { r, fight, foe, at, said, ends } = await open(() => false), nav = fight.nav as { nearest: Nav['nearest']; lineClear: Nav['lineClear'] }, nearest = nav.nearest.bind(fight.nav), line = nav.lineClear.bind(fight.nav); /* (from up there no straight step leads to him either) */ nav.lineClear = (a, b) => flat(a, at) > 0.45 && line(a, b); nav.nearest = (p, m) => { const q = nearest(p, m); return q && flat(p, at) < 0.45 && (m ?? 2) < 0.85 ? null : q; };
  const was = r.run(REACH.steps - 0.5, () => { return flat(foe.pos, at) > 1; }); if (was) throw new Error('nothing holds him here: the test is worth nothing'); expect(r.run(1.5, () => said.length > 0)).toBe(true); expect(said[0]).toMatch(/steps beside/); expect(r.run(6, () => flat(foe.pos, r.hero.pos) < 2.5)).toBe(true); ends();
}, 60_000);
it('none there: after 20 s he comes from behind the lens, 8 to 25 m by the way, with the health he had', async () => {
  const { r, fight, foe, said, hero, ends } = await open((a, p) => flat(a, p) < 4); foe.hp -= 5; const hp = foe.hp; r.run(REACH.comes - 0.5); expect(said).toEqual([]); expect(r.run(6, () => said.length > 0)).toBe(true); expect(said[0]).toMatch(/comes another way/);
  expect(flat(foe.pos, hero.pos)).toBeGreaterThan(REACH.never - 0.2); expect(fight.inView(foe)).toBe(false); expect(foe.hp).toBe(hp); expect(r.run(15, () => flat(foe.pos, hero.pos) < 2.5)).toBe(true); expect(said).toHaveLength(1); ends();
}, 60_000);
it('no way from anywhere: after a minute he has run off, and nobody is credited with him', async () => {
  const { r, fight, foe, said, ends } = await open(() => true); r.run(REACH.off - 1); expect(foe.alive).toBe(true); expect(r.run(3, () => !foe.alive && foe.gone)).toBe(true); expect(said).toHaveLength(1); expect(said[0]).toMatch(/has run off/); expect(fight.fighting).toBe(false); expect(r.log.filter((e) => e.type === 'kill').map((e) => e.type === 'kill' && e.credited)).toEqual([false]); ends();
}, 90_000);
it('never more than two at once, nor two in the same second', async () => {
  const { r, said, foes, ends } = await open((a, p) => flat(a, p) < 5, 4); const when: number[] = []; let n = 0; r.run(REACH.comes + 9, () => {  while (n < said.length) { n++; when.push(r.fight.time); } return false; });
  expect(when.length).toBeGreaterThan(1); for (let i = 1; i < when.length; i++) expect(when[i]! - when[i - 1]!).toBeGreaterThanOrEqual(REACH.apart - 0.05); for (const t of when) expect(when.filter((q) => q >= t && q < t + REACH.once - 0.05).length).toBeLessThanOrEqual(REACH.most); ends();
}, 90_000);
it('nobody comes while he hangs or is in the air, and who is not one of many waits for as long as it takes', async () => {
  const { r, fight, foe, said, hero, ends } = await open(() => true); const b = fight.spawn('cleaver_boy', 6, { ...foe.pos, x: foe.pos.x + 2.4 }, { committed: true, rare: true }); b.wake(); /* (and one who keeps his post) */ const p = fight.spawn('cleaver_boy', 6, { ...foe.pos, x: foe.pos.x + 1.2 }, { committed: true }); p.stayAtPost(true); p.wake(); Object.defineProperty(hero, 'grounded', { get: () => false, set: () => undefined, configurable: true }); r.run(30); expect(said).toEqual([]); expect(foe.alive).toBe(true);
  delete (hero as unknown as Record<string, unknown>).grounded; r.run(REACH.off); expect(b.alive).toBe(true); expect(p.alive).toBe(true); expect(foe.alive).toBe(false); ends();
}, 90_000);
