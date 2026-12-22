// Water that slows, tells and can be walked through (K15), in its three rooms.
import { expect, it } from 'vitest';
import { play, type Scene } from '../../src/kit/bout';
import { bouts, Watch, Through, type River } from '../../src/kit/bouts/water';
import { Curtain } from '../../src/kit/curtain';
import { MOST, RING, Rings, type Ring } from '../../src/kit/rings';
import type { Tell } from '../../src/combat/events';
import { M } from '../../src/metrics';

const room = (id: string) => bouts.find((b) => b.id === id)!;
/** what every blow in a fight looked like on the water: when its ring was first there, and when it touched him */
async function log(how: string, late = 0): Promise<{ seen: { tell: Tell; at: number; touched: number | null }[]; s: Scene; g: Watch; t: number }> {
  const seen = new Map<Tell, { tell: Tell; at: number; touched: number | null }>(), told = new Map<Tell, number>();
  const { game, t, ...s } = await play(room('watch'), { how, secs: 70, each: (s, g) => {
    const now = s.fight.time; for (const x of s.fight.director.tells) if (x.attack.mul > 0 && !told.has(x)) told.set(x, now);
    // (`late`: a broken water, whose rings only start so long after the blow is told)
    for (const r of (g as Watch).rings.all) if (r.kind === 'blow' && r.t >= late) {
      const o = seen.get(r.tell!) ?? { tell: r.tell!, at: now, touched: null }; seen.set(r.tell!, o); const d = Math.hypot(s.hero.pos.x - r.x, s.hero.pos.z - r.z); if (o.touched === null && r.r - r.speed * late >= d) o.touched = now;
    }
  } });
  for (const x of told.keys()) if (!seen.has(x)) seen.set(x, { tell: x, at: Infinity, touched: null });
  return { seen: [...seen.values()], s, g: game as Watch, t };
}
/** the blows whose ring came after their own tell, or touched him too late to be of use */
const slow = (l: Awaited<ReturnType<typeof log>>['seen']): number => l.filter((o) => o.tell.struck && (o.at > o.tell.t0 + M.tick * 1.5 || o.touched === null || o.touched > o.tell.strikeAt - 0.08)).length;

it('shows every blow on the water in the tick it is told, and touches him before it lands', async () => {
  const { seen } = await log('idle'); expect(seen.filter((o) => o.tell.struck).length).toBeGreaterThan(3); expect(slow(seen)).toBe(0);
  const broken = await log('idle', 0.4); expect(slow(broken.seen), 'and the check sees it when the rings are late').toBeGreaterThan(3);
}, 60_000);
it('is enough by itself: who looks at nothing but the water stops them all and wins, who guesses does not', async () => {
  const well = await log('well'), guess = await log('guesses'), idle = await log('idle');
  expect(well.g.ended, `${well.t} s, ${well.g.stopped} stopped, ${well.g.taken} taken`).toBe('done'); expect(well.g.taken).toBeLessThanOrEqual(1); expect(well.g.stopped).toBeGreaterThan(3);
  expect(guess.g.taken).toBeGreaterThan(well.g.taken + 1); expect(idle.g.ended).not.toBe('done');
}, 60_000);
it('gives a blow in the water at least the time it has on dry ground, and slows everybody by the same water', async () => {
  const winds = async (top: number): Promise<number[]> => { const got = new Map<Tell, number>(); await play(room('watch'), { how: 'idle', secs: 12, each: (s, g) => { (g as Watch).flood.rise('pool', top, 50); for (const x of s.fight.director.tells) if (x.attack.mul > 0) got.set(x, x.strikeAt - x.t0); } }); return [...got.values()].sort((a, b) => a - b); };
  const dry = await winds(0), wet = await winds(1); expect(dry.length).toBeGreaterThan(2); expect(wet.length).toBeGreaterThan(1); expect(wet[0]).toBeGreaterThanOrEqual(dry[0] - 1e-6);
}, 60_000);
it('walks slower the deeper it is, and jumps out of it as high as ever', async () => {
  const run = async (top: number): Promise<{ far: number; up: number }> => {
    let x0 = 0, x1 = 0, up = 0; const w = room('watch'), bot = { ...w, bot: (g: never, s: Scene) => { const b = w.bot(g, s, 'idle'), hand = b.hand as never as { now: number; to(...a: unknown[]): void; tap(k: string): void; press(k: string): void; release(k: string): void }; let t = 0;
      return { hand: b.hand, look: b.look, think: () => { t += M.tick; hand.now += M.tick; hand.to(s.hero.pos, 0, 20, b.look); if (Math.abs(t - 1.2) < M.tick / 2) hand.press('jump'); if (Math.abs(t - 1.55) < M.tick / 2) { hand.release('jump'); hand.press('jump'); } } }; } };
    await play(bot as never, { secs: 2.4, each: (s, g, t) => { const f = (g as unknown as Watch).flood; f.rise('pool', top, 50); if (t < 0.25) x0 = s.hero.pos.z; if (t < 1.15) x1 = s.hero.pos.z; else up = Math.max(up, s.hero.pos.y); } });
    return { far: x1 - x0, up };
  };
  const dry = await run(0), knee = await run(0.5), waist = await run(1.1);
  expect(dry.far).toBeGreaterThan(3); expect(knee.far / dry.far).toBeCloseTo(0.75, 1); expect(waist.far / dry.far).toBeCloseTo(0.55, 1); expect(waist.up, 'both jumps').toBeGreaterThan(dry.up - 0.02); expect(dry.up).toBeGreaterThan(1.5);
}, 60_000);
it('follows him in: who ties and goes gets out, who stands there is too late, and is borne up, not drowned', async () => {
  const well = await play(room('river'), { secs: 90 }); expect(well.game.ended, `${well.t} s at ${JSON.stringify(well.hero.pos)}, ${(well.game as River).left} left`).toBe('done');
  let swam = false; const idle = await play(room('river'), { how: 'idle', secs: 90, each: (s) => { if (s.hero.st === 'swim') swam = true; } }); expect(idle.game.ended).toBe('failed'); expect(swam || idle.hero.pos.y > 0).toBe(true); expect(idle.fight.fighter.down).toBe(false);
}, 60_000);
it('lets him walk through a fall: nothing stops him, it slows and blinds him, he comes out wet, and it says so once', async () => {
  let least = 9, blind = 0, n = 0; const { game, hero, t } = await play(room('fall'), { secs: 30, each: (s, g) => { const c = (g as Through).curtain; if (!n++) c.onThrough(() => { least += 0; }); if (c.on(s.hero.pos) > 0.9) least = Math.min(least, s.hero.wade); blind = Math.max(blind, c.blind); } });
  expect(game.ended, `at ${JSON.stringify(hero.pos)} after ${t}`).toBe('done'); expect(least).toBeLessThan(0.7); expect(blind).toBe(1); expect((game as Through).curtain.wet(hero)).toBeGreaterThan(0.8); expect(hero.wade).toBeGreaterThan(0.6);
  const c = new Curtain({ a: { x: -2, z: 0 }, b: { x: 2, z: 0 }, top: 5, foot: 0 }), him = { pos: { x: 0, y: 0, z: 2 }, wade: 1 }; const out: number[] = []; c.onThrough((_w, way) => out.push(way));
  const go = (to: number): void => { while (Math.abs(him.pos.z - to) > 0.03) { him.pos.z += Math.sign(to - him.pos.z) * 0.05; c.tick(M.tick, [him]); } };
  go(-2); go(2); expect(out).toHaveLength(2); expect(out[0]).toBe(-out[1]); c.pour(0); c.tick(M.tick, [him]); go(-2); expect(out, 'no water, no way through it').toHaveLength(2);
  c.pour(0.1); go(2); c.pour(0.1); him.wade = 1; go(0); expect(him.wade, 'a thread stops nobody').toBe(1); c.pour(1, 2); for (let i = 0; i < 60; i++) c.tick(M.tick, [him]); expect(c.share).toBeCloseTo(0.55, 1);
}, 60_000);
it('starts the ring at the point that lifts, for whoever has two in the water, and never lets steps push a blow off it', async () => {
  const { game: g, fight } = await play(room('watch'), { how: 'idle', secs: 3 }), foe = fight.foes[0], side = { x: foe.pos.x + 0.8, y: 0, z: foe.pos.z }, two = new Rings(fight, g.flood, () => side), got: Ring[] = []; two.onRing((r) => got.push(r));
  const tell = { id: 1, foe, attack: (foe as unknown as { attacks: Tell['attack'][] }).attacks[0], t0: fight.time, strikeAt: fight.time + 0.9, at: { ...foe.pos }, yaw: 0, spot: null, to: null, locked: false, struck: false, cancelled: false, done: false, flying: 0 } as Tell;
  fight.director.tells.push(tell); two.tick(); const blow = got.find((r) => r.tell === tell)!; expect(blow).toMatchObject({ x: side.x, z: side.z, r: RING.from });
  for (let i = 0; i < 40; i++) (two as unknown as { add(r: object, w: number): void }).add({ kind: 'mine', x: 0, z: 0, y: 0, speed: 1, loud: 1, lasts: 9, tell: null, foe: null }, 0); expect(two.all).toHaveLength(MOST); expect(two.all).toContain(blow);
  tell.cancelled = true; two.tick(); expect(two.all, 'called off: gone').not.toContain(blow); expect(two.shades).toHaveLength(0);
}, 60_000);
