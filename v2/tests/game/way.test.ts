// A stove that runs away down Chalk Street, and a lion that cannot reach its cabbage: each may be left, and each may be joined.
import { beforeAll, describe, expect, it } from 'vitest';
import { M } from '../../src/metrics';
import { MOMENTS, wasCaught, wasOn, type Moment } from '../../src/game/moments';
import type { Runaway } from '../../src/game/cart-run';
import type { LionDance } from '../../src/game/lion-run';
import { testSave } from '../../src/game/state';
import { MAIN } from '../../src/quests/main';
import { beginSunny, type Sunny } from './sunny';

const stove = MOMENTS.find((m): m is Runaway => m.kind === 'cart')!, lion = MOMENTS.find((m): m is LionDance => m.kind === 'lion')!;
// (the places are known once the city stands)
beforeAll(async () => { await beginSunny(1); }, 180000);
type P = { x: number; z: number };
async function at(m: Moment, seed: string, [x, y, z]: readonly [number, number, number]) {
  const save = testSave(m.quest)!, q = MAIN.find((x) => x.id === m.quest)!;
  save.quests.on[m.quest] = q.steps.findIndex((s) => s.text === m.step); save.spot.at = { x, y, z };
  const s = await beginSunny(seed, { save }), p = s.game.nav.nearest(save.spot.at, 3)!, said: string[] = [];
  s.hero.teleport({ ...p, y: p.y + 0.1 }, 0); s.game.on((e) => { if (e.type === 'line') said.push(e.words.id); });
  const run = (to: P, fast = false): void => { const h = s.hero.pos; s.bot.look.yaw = Math.atan2(-(to.x - h.x), -(to.z - h.z)); s.bot.hand.move.x = 0; s.bot.hand.move.y = 1; if (fast) s.bot.hand.press('sprint'); else s.bot.hand.release('sprint'); };
  return { s, g: s.game, said, run };
}
const until = (s: Sunny, secs: number, act: () => void, done: () => boolean = () => false): number => { const t0 = s.game.time; while (s.game.time - t0 < secs && !done()) { s.bot.hand.now += M.tick; act(); s.game.tick(s.bot.hand, s.bot.look); } return s.game.time - t0; };
const still = (s: Sunny) => (): void => { s.bot.hand.move.y = 0; s.bot.hand.release('sprint'); };
const DOOR = [-115.4, 194, 62] as const, DOWN = { x: -113.2, z: 18 };

describe('a stove that runs away', () => {
  it('waits while they read the door, then goes past them, down the steps, on the ground and round their feet', async () => {
    const { s, g, said, run } = await at(stove, 'stove', DOOR), coins = g.progress.save.coins;
    until(s, 5, still(s));
    expect(g.moments.cart?.state).toBe('wait');
    let near = 9, off = 0, first = 0;
    const t = until(s, 20, () => {
      const c = g.moments.cart!; if (g.time - first < 1.6 || !c.speed) run(DOWN); else still(s)();
      if (c.state === 'runs') { first ||= g.time; near = Math.min(near, Math.hypot(c.pos.x - s.hero.pos.x, c.pos.z - s.hero.pos.z)); const hit = g.fight.phys.cast(c.pos.x, c.pos.y + 1, c.pos.z, 0, -1, 0, 3); off = Math.max(off, Math.abs((hit ? c.pos.y + 1 - hit.t : 1e3) - c.pos.y)); }
    }, () => g.moments.cart?.state === 'broken');
    expect(g.moments.cart?.state).toBe('broken');
    expect(near, 'from the hero').toBeGreaterThan(1.56);
    expect(off, 'from the floor').toBeLessThan(0.45);
    until(s, 20, still(s), () => said.includes(stove.gone));
    console.info(`stove: let go, against the wall ${t.toFixed(1)} s after the door`);
    expect([said.filter((l) => l === stove.says).length, said.includes(stove.gone), said.includes(stove.thanks), g.progress.save.coins, g.log.flag(wasOn(stove.id)), g.log.flag(wasCaught(stove.id))]).toEqual([1, true, false, coins, true, false]);
  });
  it('is stopped by whoever runs after it, and the porter takes it home', async () => {
    const { s, g, said, run } = await at(stove, 'stop', DOOR), coins = g.progress.save.coins;
    let seen = 0;
    const took = until(s, 20, () => { const c = g.moments.cart; if (c?.state === 'runs') seen ||= g.time; run(seen && g.time - seen > 1.2 ? c!.pos : DOWN, !!seen && g.time - seen > 1.2); }, () => g.moments.cart?.state === 'held');
    expect(g.moments.cart?.state, `after ${took.toFixed(1)} s`).toBe('held');
    console.info(`stove: held ${(g.time - seen).toFixed(1)} s after it got away, at z ${g.moments.cart!.pos.z.toFixed(0)}`);
    until(s, 20, still(s), () => said.includes(stove.thanks));
    expect([said.includes(stove.thanks), g.progress.save.coins]).toEqual([true, coins + stove.coins]);
    until(s, 80, () => run(g.moments.cart!.state === 'home' ? g.moments.cart!.cast[0].pos : s.hero.pos), () => Math.hypot(g.moments.cart!.cast[0].pos.x - stove.home[0], g.moments.cart!.cast[0].pos.z - stove.home[2]) < 1);
    const { cast: [p], pos } = g.moments.cart!;
    expect(Math.hypot(p.pos.x - stove.home[0], p.pos.z - stove.home[2]), 'home').toBeLessThan(1);
    expect(Math.hypot(p.pos.x - pos.x, p.pos.z - pos.z), 'his hands on it').toBeCloseTo(1.5, 1);
  });
  it('is stopped by the hook', async () => {
    const { s, g, run } = await at(stove, 'hooked', DOOR);
    until(s, 12, () => run(DOWN), () => !!g.moments.cart?.hold());
    for (let i = 0; i < 20 && g.moments.cart!.state === 'runs'; i++) { const c = g.moments.cart!.chest, h = s.hero.pos; run(DOWN); s.bot.look.yaw = Math.atan2(-(c.x - h.x), -(c.z - h.z)); if (i % 5 === 3) s.bot.hand.press('grapple'); else s.bot.hand.release('grapple'); until(s, 0.1, () => {}); }
    expect(g.moments.cart!.state).toBe('held');
  });
});

describe('a lion and its cabbage', () => {
  const FROM = [26, 262, -42] as const;
  it('stands beside the way, on ground there is, and the drum stops when the lift falls', async () => {
    const { s, g, said, run } = await at(lion, 'lion', FROM), to = g.target()!.at;
    until(s, 1, still(s));
    const d = g.moments.lion!, way = [{ x: 10, y: 262, z: -44.8 }, ...(g.nav.path({ x: 10, y: 262, z: -44.8 }, to) ?? [])];
    for (const a of d.cast) { expect(Math.abs(g.nav.nearest(a.pos, 0.5)!.y - a.pos.y), a.who).toBeLessThan(0.3); for (const b of d.cast) if (a !== b) expect(Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z), `${a.who} ${b.who}`).toBeGreaterThan(1); }
    for (let i = 1; i < way.length; i++) for (let k = 0; k <= 1; k += 0.02) expect(Math.hypot(way[i - 1].x + (way[i].x - way[i - 1].x) * k - d.at.x, way[i - 1].z + (way[i].z - way[i - 1].z) * k - d.at.z), 'the way from the middle').toBeGreaterThan(5);
    until(s, 30, () => run(to), () => Math.hypot(s.hero.pos.x - to.x, s.hero.pos.z - to.z) < 3);
    expect([said.filter((l) => l === lion.says).length, d.state, g.log.flag(wasOn(lion.id)), g.log.flag(wasCaught(lion.id))]).toEqual([1, 'dance', true, false]);
    const drums = (): number => d.cues.splice(0).filter(([c]) => c === 'drum').length;
    drums(); until(s, 4, still(s)); expect(drums()).toBeGreaterThan(7);
    g.box = { scene: 'lift-sticks', who: 'seven', text: '' } as never; d.tick(); drums();
    for (let i = 0; i < 240; i++) d.tick();
    expect([d.state, drums(), d.cast.some((a) => a.job)]).toEqual(['hush', 0, false]);
  });
  it('has it when the hook takes it down, and they pay up', async () => {
    const { s, g, said } = await at(lion, 'fed', [38, 262, -38]), coins = g.progress.save.coins;
    until(s, 1, still(s));
    const c = g.moments.lion!.greens, h = s.hero.pos;
    s.bot.look.yaw = Math.atan2(-(c.x - h.x), -(c.z - h.z)); s.bot.look.pitch = 0.3;
    until(s, 1, still(s));
    expect(g.fight.hero.hook?.id).toBe(`way-${lion.id}`);
    s.bot.hand.press('grapple'); until(s, 0.2, () => {}); s.bot.hand.release('grapple');
    until(s, 12, still(s), () => said.includes(lion.after));
    expect([g.moments.lion!.state, said.includes(lion.after), g.progress.save.coins, g.log.flag(wasCaught(lion.id))]).toEqual(['fed', true, coins + lion.coins, true]);
  });
});
