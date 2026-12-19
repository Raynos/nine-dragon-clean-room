// The thief's third time: up on the platform's roof by the hook, down on the train's, and after him along it. And nobody who
// rides inside, or falls off, is the worse for it.
import { describe, expect, it } from 'vitest';
import { testSave } from '../../src/game/state';
import { groundOf } from '../../src/game/where';
import { M } from '../../src/metrics';
import { beginSunny } from './sunny';

const QUEST = 'the-nineteenth-step', STEP = 'Take the train to Eighteen Steps';
/** on West Market's platform, with the train to take */
const there = async (seed: string) => {
  await beginSunny(1);
  const save = testSave(QUEST)!, s = await beginSunny(seed, { save }), n = s.game.log.get(QUEST).steps.findIndex((x) => x.text === STEP);
  s.game.log.save.on[QUEST] = n; s.game.log.raise('caught:parcel-road'); s.game.log.raise('caught:parcel-roofs');
  const p = groundOf('west-market:station', s.game.nav);
  s.hero.teleport({ x: p.x, y: p.y + 0.1, z: p.z });
  return { s, g: s.game, r: s.rides.rides[0] };
};
type There = Awaited<ReturnType<typeof there>>;
/** hands that only do as they are told */
const hands = ({ s, g }: There) => {
  const hand = s.bot.hand as typeof s.bot.hand & { move: { x: number; y: number } }, look = { yaw: 0, pitch: 0 };
  return {
    look,
    /** walk toward a point, as the stick would; true when there */
    to(x: number, z: number, near = 0.4): boolean {
      const h = s.hero.pos, dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz);
      look.yaw = Math.atan2(-dx, -dz); hand.move.x = 0; hand.move.y = d < near ? 0 : 1;
      return d < near;
    },
    stop(): void { hand.move.x = hand.move.y = 0; },
    tick(): void { g.tick(hand, look); },
  };
};
const until = (t: There, h: ReturnType<typeof hands>, secs: number, f: () => boolean): boolean => { for (let i = 0; i < secs / M.tick; i++) { if (f()) return true; h.tick(); } return f(); };
/** from the platform's roof down on to the train's */
const board = (t: There, h: ReturnType<typeof hands>): boolean => {
  const { s, r } = t;
  s.hero.teleport({ x: -144.2, y: 278.3, z: 33 });
  if (!until(t, h, 150, () => { h.stop(); return r.at !== null && r.spec.stops[r.at].id === 'West Market' && t.g.moments.roof?.state === 'run'; })) return false;
  return until(t, h, 6, () => { h.to(-141, 33); return r.onTop; });
};

describe('the thief on the roof of the train', () => {
  it('can be gone after by the hook: from the platform up to its roof, and down on the train', async () => {
    const t = await there('hook'), { s, g, r } = t, h = hands(t), hand = s.bot.hand;
    s.hero.teleport({ x: -151, y: 274.1, z: 28 }, Math.PI);
    expect(until(t, h, 150, () => { h.stop(); h.look.yaw = -1; return g.moments.roof?.state === 'run'; }), 'he is on it').toBe(true);
    h.look.yaw = -1; h.tick();
    expect(s.hero.hook?.id ?? 'no hook offered').toMatch(/market-platform-roof$/);
    hand.press('grapple');
    expect(until(t, h, 4, () => s.hero.grounded && s.hero.pos.y > 278), `up at ${JSON.stringify(s.hero.pos)}`).toBe(true);
    expect(until(t, h, 6, () => { h.to(-141, s.hero.pos.z); return r.onTop; }), `down at ${JSON.stringify(s.hero.pos)}`).toBe(true);
    expect(r.at).not.toBeNull();
  });
  it('is run down along it, gives the parcel up, and the porter has it back at the other end and knows the third time', async () => {
    const t = await there('run'), { s, g, r } = t, h = hands(t), said: string[] = [];
    g.on((e) => { if (e.type === 'line') said.push(e.words.id); });
    expect(board(t, h), `boarded; he is ${g.moments.roof?.state}, the train at ${r.at}`).toBe(true);
    const roof = g.moments.roof!;
    expect(until(t, h, 40, () => { h.to(roof.thief.pos.x, roof.thief.pos.z, 0.2); return roof.caught; }), `caught; ${roof.state}, hero on the roof ${r.onTop}`).toBe(true);
    expect(r.onTop).toBe(true);
    // ... and off at the other end
    expect(until(t, h, 40, () => { h.stop(); return g.atStop && r.spec.stops[r.at!].id === 'Eighteen Steps'; }), 'there').toBe(true);
    until(t, h, 20, () => { h.stop(); return false; });
    expect(r.at, 'the train waits for who is on its roof').not.toBeNull(); expect(r.onTop).toBe(true);
    const before = g.progress.save.coins;
    expect(until(t, h, 20, () => { h.to(roof.porter.pos.x, roof.porter.pos.z, 2); return roof.given; }), `given; hero at ${JSON.stringify(s.hero.pos)}, porter ${JSON.stringify(roof.porter.pos)}`).toBe(true);
    expect(g.progress.save.coins).toBeGreaterThan(before);
    until(t, h, 6, () => said.includes('porter.all'));
    expect(said).toContain('porter.magpie'); expect(said).toContain('porter.all');
    expect((g.log.save.on[QUEST] > 0)).toBe(true);
  });
  it('is nobody’s business but theirs: who rides inside gets there, and he is gone with his parcel', async () => {
    const { s, g, r } = await there('inside');
    let top = false;
    for (let i = 0; i < 150 / M.tick && !(g.log.save.on[QUEST] > 0); i++) { s.tick(); top ||= r.onTop; }
    expect((g.log.save.on[QUEST] > 0)).toBe(true); expect(top).toBe(false); expect(s.bot.lost).toEqual([]);
    expect(g.log.flag('caught:parcel-train')).toBe(false);
  });
  it('who falls off on the way stands on a platform again within a few seconds, and can still take the train', async () => {
    const t = await there('fall'), { s, g, r } = t, h = hands(t);
    expect(board(t, h)).toBe(true);
    until(t, h, 8, () => { h.stop(); return r.at === null && r.v > 12; });
    const c = r.cars[1].pose, side = { x: s.hero.pos.x + Math.cos(c.yaw) * 12, z: s.hero.pos.z - Math.sin(c.yaw) * 12 };
    expect(until(t, h, 3, () => { h.to(side.x, side.z); return !r.onTop; }), 'off').toBe(true);
    const off = g.time;
    const p = groundOf('west-market:station', g.nav);
    expect(until(t, h, 5, () => { h.stop(); return s.hero.grounded && Math.hypot(s.hero.pos.x - p.x, s.hero.pos.y - p.y, s.hero.pos.z - p.z) < 2; }), JSON.stringify(s.hero.pos)).toBe(true);
    expect(g.time - off).toBeLessThan(4);
    for (let i = 0; i < 200 / M.tick && !(g.log.save.on[QUEST] > 0); i++) s.tick();
    expect((g.log.save.on[QUEST] > 0)).toBe(true);
  });
  it('remembers: the porter calls across the square on the last day, if all three came back', async () => {
    for (const all of [true, false]) {
      await beginSunny(1);
      const s = await beginSunny('friend', { save: testSave('everyone-looks-up')! }), g = s.game, said: string[] = [];
      g.log.save.on['everyone-looks-up'] = 1;
      for (const id of ['parcel-road', 'parcel-roofs', ...(all ? ['parcel-train'] : [])]) g.log.raise(`caught:${id}`);
      g.on((e) => { if (e.type === 'line') said.push(e.words.id); });
      s.hero.teleport({ x: 50, y: 262.1, z: -20 });
      for (let i = 0; i < 12 / M.tick; i++) s.tick();
      expect(said.includes('porter.remembers')).toBe(all);
    }
  });
});
