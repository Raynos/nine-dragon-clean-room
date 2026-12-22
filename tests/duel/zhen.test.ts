// Zhen, one hand (src/duel/): what nobody gets past, what somebody does who waits, and that no one trick wins. Fought by bots
// with a player's buttons (src/duel/bots.ts), on a bare floor.
import { describe, expect, it } from 'vitest';
import { DuelBot, type Style } from '../../src/duel/bots';
import { Guard, ONE_HAND } from '../../src/duel/guard';
import { WAYS, zhenOneHand, type DuelEvent, type OneHand, type WayId } from '../../src/duel/zhen';
import { M } from '../../src/metrics';
import { ring } from '../combat/ring';

interface Duel { log: (DuelEvent & { t: number })[]; through: number; blocked: number; hurt: number; least: number; back: number; tips: number[]; gaps: number[]; secs: number; over: boolean; down: boolean }
async function duel(id: WayId, style: Style, seed: number, secs = 100, each?: (her: OneHand) => void): Promise<Duel> {
  const r = await ring({ seed }), { fight, fighter } = r, out: Duel = { log: [], through: 0, blocked: 0, hurt: 0, least: 1, back: 0, tips: [], gaps: [], secs: 0, over: false, down: false };
  const foe = fight.spawn('cleaver_boy', 1, { x: 0, y: 50 + M.bodySkin, z: -4 }, { own: zhenOneHand(WAYS[id], (e) => out.log.push({ ...e, t: fight.time })), facing: 0 }), her = foe.mind as OneHand;
  foe.wake();
  const bot = new DuelBot(fight, foe, style, seed), was = { ...foe.pos }, start = fight.time;
  let last = -9;
  fight.on((e) => {
    if (e.type === 'hit') { if (e.hit.blocked) out.blocked++; else out.through++; }
    if (e.type === 'hurt') { out.hurt++; }
    if (e.type === 'strike') { out.tips.push(her.look.tip); out.gaps.push(fight.time - last); last = fight.time; }
  });
  for (let i = 0; i < secs * 60 && her.phase !== 'over' && !fighter.down; i++) {
    each?.(her); bot.think(); fight.tick(bot.hand, bot.look);
    const h = r.hero.pos, d = Math.hypot(h.x - foe.pos.x, h.z - foe.pos.z) || 1;
    out.back += Math.max(0, -((foe.pos.x - was.x) * (h.x - foe.pos.x) + (foe.pos.z - was.z) * (h.z - foe.pos.z)) / d - 1e-3); Object.assign(was, foe.pos);
    out.least = Math.min(out.least, fighter.hp / fighter.maxHp);
  }
  out.secs = fight.time - start; out.over = her.phase === 'over'; out.down = fighter.down;
  return out;
}
const ways = (d: Duel) => d.log.flatMap((e) => (e.type === 'cut' ? [e.by] : []));
/** the longest run of the same way in, one after another */
const running = (list: readonly string[]): number => list.reduce((s, x, i) => { const n = x === list[i - 1] ? s.n + 1 : 1; return { n, most: Math.max(s.most, n) }; }, { n: 0, most: 0 }).most;
const SEEDS = [1, 2, 3, 4, 5];

describe('her sword', () => {
  it('covers all of her but the side her arm is tied on', () => {
    const g = new Guard(() => 0), deg = (d: number) => g.covers(0, (d * Math.PI) / 180);
    for (const d of [0, 30, 55, -30, -90, -150, -175]) expect(deg(d), `${d}`).toBe(true);
    for (const d of [65, 90, 120, 175]) expect(deg(d), `${d}`).toBe(false);
  });
  it.each(SEEDS)('a bot that attacks her front lands nothing (%i)', async (seed) => {
    const d = await duel('second', 'front', seed);
    expect(d.blocked).toBeGreaterThan(10); expect(d.through).toBe(0);
  });
  it.each(SEEDS)('one that dashes left after her blow does (%i)', async (seed) => {
    const d = await duel('second', 'left', seed, 30);
    expect(d.log.find((e) => e.type === 'cut')).toMatchObject({ by: 'dash' });
  });
});

describe('the second fight is a fight and not a trick', () => {
  it.each(SEEDS)('the same dash again and again never wins it (%i)', async (seed) => {
    const d = await duel('second', 'left', seed);
    expect(d.over).toBe(false); expect(running(ways(d))).toBeLessThan(2);
  });
  it.each(SEEDS)('who learns her three answers wins it, and never the same way twice running (%i)', async (seed) => {
    const d = await duel('second', 'learns', seed, 200);
    expect(d.over).toBe(true); expect(running(ways(d))).toBe(1); expect(new Set(ways(d)).size).toBe(3);
  });
  it('somebody as slow and as fallible as a person is busy with her for a minute or so, wins some and loses some', async () => {
    const all: Duel[] = [];
    for (let seed = 1; seed <= 10; seed++) all.push(await duel('second', 'person', seed, 200));
    const secs = all.map((d) => d.secs).sort((a, b) => a - b), won = all.filter((d) => d.over).length;
    console.info('person', secs.map((s) => s.toFixed(0)).join(' '), 'won', won);
    expect(secs[0]).toBeGreaterThan(30); expect(secs[5]).toBeGreaterThan(50); expect(secs[9]).toBeLessThan(180);
    expect(won).toBeGreaterThan(3); expect(won).toBeLessThan(10);
  });
  it.each(SEEDS)('going round and round her finds no way in (%i)', async (seed) => { expect((await duel('second', 'round', seed, 60)).through).toBe(0); });
  it('and that is what it catches: a Zhen who remembers nothing is beaten five times by one dash', async () => {
    const d = await duel('second', 'left', 1, 60, (her) => { her.knows = null; });
    expect(d.over).toBe(true); expect(running(ways(d))).toBe(5);
  });
});

describe('the first fight', () => {
  it('she waits, shows him three times, and comes; his health is never under a tenth; it is over at the first swing after a minute', async () => {
    const d = await duel('first', 'front', 1);
    expect(d.log.filter((e) => e.type !== 'lifts').map((e) => e.type)).toEqual(['touch', 'touch', 'touch', 'comes', 'over']); // (he turns nothing: he never sees her mean it)
    expect(d.log.findIndex((e) => e.type === 'lifts')).toBeGreaterThan(d.log.findIndex((e) => e.type === 'comes'));
    expect(d.through).toBe(0); expect(d.down).toBe(false); expect(d.least).toBeGreaterThanOrEqual(0.1);
    expect(d.secs).toBeGreaterThan(58); expect(d.secs).toBeLessThan(66);
  });
  it.each(['front', 'still'] as const)('whoever turns none of her blows never sees her mean it (%s)', async (style) => {
    const d = await duel('first', style, 2, 130); expect(d.over).toBe(true); expect(d.log.some((e) => e.type === 'clean' || e.type === 'rolls' || e.type === 'means')).toBe(false);
  });
  it('earned late, at nearly a minute, it still has all of its twenty seconds, and then the next swing ends it', async () => {
    const d = await duel('first', 'parry', 1, 130, (her) => { if (her.lasted < 54) her.clean = 0; }), on = d.log.find((e) => e.type === 'means' && e.on)!, off = d.log.find((e) => e.type === 'means' && !e.on)!, over = d.log.find((e) => e.type === 'over')!;
    console.info('earned late', { on: on.t - d.log[0].t, off: off.t - d.log[0].t, over: over.t - d.log[0].t });
    expect(on.t - d.log[0].t).toBeGreaterThan(50); expect(off.t - on.t).toBeGreaterThan(19); expect(over.t).toBeGreaterThanOrEqual(off.t); expect(d.over).toBe(true);
  });
  it('three clean parries, and she means it for twenty seconds; who never swings again is let go at ninety', async () => {
    const d = await duel('first', 'parry', 1, 110), on = d.log.find((e) => e.type === 'means' && e.on)!, off = d.log.find((e) => e.type === 'means' && !e.on)!;
    expect(d.log.filter((e) => e.type === 'clean' && e.t < on.t).length).toBe(3);
    expect(off.t - on.t).toBeGreaterThan(19); expect(off.t - on.t).toBeLessThan(25); // (on the fight's clock: a hold stops hers and not that)
    expect(d.over).toBe(true); expect(d.secs).toBeGreaterThan(85);
  });
  it('nobody is stuck with her: whoever he is, she comes, and it is over; and whoever tries to turn her blows earns it, slow hands too', async () => {
    for (const style of ['middling', 'late', 'still'] as const) for (const seed of [1, 2, 3]) {
      const d = await duel('first', style, seed, 130), first = (t: string, n?: number) => { const e = d.log.find((x) => x.type === t && (n === undefined || (x as { n: number }).n === n)); return e ? +(e.t - d.log[0].t).toFixed(1) : null; };
      console.info('stuck', style, seed, { comes: first('comes'), good: first('clean', 1), third: first('clean', 3), means: first('means'), left: first('left'), over: first('over'), secs: +d.secs.toFixed(1), least: +d.least.toFixed(2) });
      expect(d.over).toBe(true); expect(d.down).toBe(false); expect(d.secs).toBeLessThan(115); expect(d.log.filter((e) => e.type === 'means').length).toBe(style === 'still' ? 0 : 2);
      if (style !== 'still') { expect(first('clean', 1)).not.toBeNull(); expect(first('means')!).toBeLessThan(style === 'late' ? 60 : 45); }
    }
  }, 120000);
  it('who goes for her left finds the sword there, and hears so once', async () => {
    const d = await duel('first', 'left', 1);
    expect(d.log.filter((e) => e.type === 'left').length).toBe(1); expect(d.through).toBe(0);
  });
});

it.each([['first', 'left'], ['second', 'learns'], ['second', 'any']] as const)('in every fight: her point is up at every blow, two are never closer than the sword can come back, and she never steps back (%s, %s)', async (id, style) => {
  const d = await duel(id, style, 2);
  expect(d.tips.length).toBeGreaterThan(3);
  expect(Math.min(...d.tips)).toBeGreaterThan(0.95);
  expect(Math.min(...d.gaps)).toBeGreaterThanOrEqual(ONE_HAND.rest - 1e-6);
  expect(d.back).toBeLessThan(0.1);
});
