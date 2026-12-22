// What he has to do without (K4a): a bot wins each, and in each there is a way of playing that must not.
import { describe, expect, it } from 'vitest';
import type { Fight } from '../../src/combat/fight';
import { AIR } from '../../src/kit/air';
import { open, play } from '../../src/kit/bout';
import { type Arms, bouts, type Broken, type Pit, type Yonder } from '../../src/kit/bouts/less';
import { HALF, LESS } from '../../src/kit/less';
import { WEAPONS } from '../../src/combat/data';

const room = <T>(id: string) => bouts.find((b) => b.id === id) as unknown as Parameters<typeof play>[0] & { game?: T };
const swings = (fight: Fight): string[] => { const l: string[] = []; fight.on((e) => { if (e.type === 'swing') l.push(e.move); }); return l; };

describe('his sword is at the other end of the yard', () => {
  it('hands until he has it, steel after', async () => {
    for (const seed of [1, 2]) {
      let before: string[] | null = null, log: string[] | null = null;
      const { game, t } = await play(room<Yonder>('sword'), { seed, secs: 90, each: (s, g) => {
        log ??= swings(s.fight);
        const { less } = g as unknown as Yonder;
        if (less.lies) before = [...log]; else if (less.armed && before === null) log.length = 0;
      } });
      expect(game.ended, `after ${t}: ${game.said}`).toBe('done');
      for (const m of before!) expect(['jab', 'cross', 'elbow', 'kick']).toContain(m);
      expect(log!.some((m) => m === 'cut')).toBe(true);
    }
  }, 90_000);
  it('who stands there loses', async () => { expect((await play(room('sword'), { how: 'idle', secs: 90 })).game.ended).toBe('failed'); }, 60_000);
});

describe('half a sword', () => {
  it('reaches half as far, every cut of it', () => {
    HALF.lights.forEach((m, i) => expect(m.reach).toBeCloseTo(WEAPONS.jian.lights[i].reach * LESS.half));
    expect(HALF.heavy.reach).toBeCloseTo(WEAPONS.jian.heavy.reach / 2); expect(HALF.counter!.reach).toBeCloseTo(1.5);
  });
  it('is enough for who goes in and wards; who only cuts pays more for it, and who stands there goes down', async () => {
    for (const seed of [1, 2]) {
      const well = await play(room<Broken>('half'), { seed, secs: 90 }), cuts = await play(room('half'), { how: 'mashes', seed, secs: 90 });
      expect(well.game.ended, `after ${well.t}`).toBe('done'); expect(cuts.fight.fighter.hp).toBeLessThan(well.fight.fighter.hp * 0.75);
    }
    expect((await play(room('half'), { how: 'idle', secs: 90 })).game.ended).toBe('failed');
  }, 90_000);
});

describe('one breath', () => {
  it('ten seconds, and then the edges close and it hurts', async () => {
    const s = await open(room('pit')), g = room('pit').begin(s) as unknown as Pit, bot = room('pit').bot(g as never, s, 'idle');
    for (const f of [...s.fight.foes]) s.fight.remove(f);
    s.hero.teleport({ x: 0, y: 0.02, z: 3 });
    let dark = 0, t = 0;
    const full = s.fight.fighter.hp;
    for (; t < 30 && s.fight.fighter.alive; t += 1 / 60) { g.air.tick(); s.fight.tick(bot.hand, bot.look); if (!dark && g.air.dark > 0) { dark = t; expect(s.fight.fighter.hp).toBe(full); } }
    expect(dark).toBeCloseTo(AIR.breath, 0); expect(t).toBeGreaterThan(20); expect(t).toBeLessThan(28);
  }, 30_000);
  it('up for air, down again, and a mask when he can: the hatch opens. Who stays down there does not', async () => {
    let took = 0;
    for (const seed of [1, 2]) {
      const { game, t } = await play(room('pit'), { seed, secs: 240, each: (_s, g, at) => { if (at === 0) (g as unknown as Pit).air.onEvent((e) => { if (e.type === 'took') took++; }); } });
      expect(game.ended, `after ${t}: ${game.count}, ${game.said}`).toBe('done');
    }
    expect(took).toBeGreaterThan(0);
    let ups = 0;
    const bare = await play(room('pit'), { how: 'bare', secs: 300, each: (_s, g, at) => { if (at === 0) (g as unknown as Pit).air.onEvent((e) => { if (e.type === 'gasps') ups++; }); } });
    expect(bare.game.ended, `bare, after ${bare.t}: ${bare.game.count}`).toBe('done'); expect(ups).toBeGreaterThan(2);
    expect((await play(room('pit'), { how: 'stays', secs: 120 })).game.ended).toBe('failed');
  }, 180_000);
});

describe('one arm, and then the other', () => {
  it('no hook, no heavy cut; the bad side turned away, and the cut goes on in the other hand', async () => {
    for (const seed of [1, 2]) {
      let one: string[] | null = null;
      const { game, t } = await play(room('arm'), { seed, secs: 200, each: (s, g) => { const { less } = g as unknown as Arms; if (less.open && !one) one = swings(s.fight); } });
      const g = game as unknown as Arms;
      expect(game.ended, `after ${t}: ${game.said}`).toBe('done'); expect(g.caught).toBe(true); expect(g.less.hand).toBe('left');
      for (const m of one!) expect(['cut', 'back cut', 'thrust', 'counter', 'finisher', 'catch']).toContain(m);
    }
  }, 180_000);
  it('who faces her and wards is hit on the dead side, again and again', async () => {
    let open = 0;
    const { game } = await play(room('arm'), { how: 'straight', secs: 200, each: (_s, g, at) => { if (at === 0) (g as unknown as Arms).less.onEvent((e) => { if (e.type === 'openSide') open++; }); } });
    expect(open).toBeGreaterThan(1); expect(game.ended).toBe('failed');
  }, 120_000);
  it('she comes for one who only stands there, too', async () => {
    // (she went round him for ever, out of her own reach: he was alive after four minutes)
    for (const seed of [1, 2, 3, 4]) { const { game, t } = await play(room('arm'), { how: 'idle', seed, secs: 60 }); expect(game.ended, `seed ${seed}, after ${t}`).toBe('failed'); }
  }, 60_000);
});
