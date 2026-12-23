import { describe, expect, it } from 'vitest';
import { ARENAS, Bout, DEN, levelOf, waveOf, WAVES } from '../../src/life/arena';
import { pit } from '../../src/life/pit';
import { OWN, send } from '../../src/foes/kinds';
import foes from '../../story/foes.json';
import { Clock, DAY } from '../../src/zone/clock';
import { Earner } from '../../src/zone/earn';
import arenaPart, { type Arenas } from '../../src/zone/parts/arena';
import personPart from '../../src/zone/parts/person';
import { foePay } from '../../src/zone/pay';
import { yard } from '../foes/yard';

const LOWER = ARENAS.get('lower')!;
async function bout(level: number, o: { seed?: number; day?: number; saved?: Arenas; strong?: boolean; data?: typeof LOWER } = {}) {
  const p = pit(50), r = await yard({ level, boxes: p.solids, at: p.floor.home, seed: o.seed ?? 1 }), e = new Earner(personPart.fresh()), saved = o.saved ?? arenaPart.fresh(), clock = new Clock({ t: (o.day ?? 0) * DAY, seed: 1 });
  p.furnish(r.field); e.person.level = level;
  const b = new Bout(o.data ?? LOWER, r.fight, p.floor, saved, e, clock);
  r.play(undefined, o.seed ?? 1);
  const run = (secs: number, stop: () => boolean) => r.run(secs, () => { if (o.strong) r.fighter.hp = r.fighter.maxHp; b.tick(1 / 60); return stop(); });
  return { r, b, e, saved, clock, run };
}

describe('the list the camps and arenas are written from', () => {
  type Kinds = Record<string, { levels: readonly (readonly number[])[] }>;
  /** the foe's own file says from which level he is met: his fight is tested there. The list says in which bands */
  const differ = (list: Kinds): string[] => Object.entries(OWN).flatMap(([id, k]) => (!list[id] ? [`${id} is not in the list`] : list[id].levels[0][0] !== k.levels[0] ? [`${id} is met from ${k.levels[0]}, and the list says ${list[id].levels[0][0]}`] : []));
  const list = foes as unknown as Kinds;
  it('has every kind that is made, by the same name and from the same level', () => { expect(differ(list)).toEqual([]); });
  it('is refused when one of them drifts, or is missing', () => {
    const { baton: _, ...rest } = list, first = OWN.docker.levels[0];
    expect(differ({ ...list, docker: { levels: [[first + 1, 6], [13, 15]] } })).toEqual([`docker is met from ${first}, and the list says ${first + 1}`]);
    expect(differ(rest)).toEqual(['baton is not in the list']);
  });
});

describe('waves', () => {
  it('grow, keep to what a fight may hold, and are the same all day', () => {
    for (const a of ARENAS.values()) for (let level = 1; level <= 20; level++) for (let day = 0; day < 4; day++) for (let n = 0; n < 12; n++) {
      const w = waveOf(a, n, level, day), kinds = new Set(w), what = `${a.id} level ${level} day ${day} wave ${n}: ${w.join(' ')}`;
      expect(waveOf(a, n, level, day)).toEqual(w);
      expect(w.length, what).toBeLessThanOrEqual(7); expect(w.length, what).toBeGreaterThanOrEqual(2); expect(kinds.size, what).toBeLessThanOrEqual(4);
      for (const id of kinds) { const k = (foes as unknown as Record<string, { family: string; most?: number }>)[id]; expect(level >= OWN[id].levels[0] && level <= OWN[id].levels[1], what).toBe(true); expect(a.who, what).toContain(k.family); expect(w.filter((x) => x === id).length, what).toBeLessThanOrEqual(k.most ?? 7); }
    }
    expect(new Set(Array.from({ length: 8 }, (_, d) => waveOf(LOWER, 2, 6, d).join())).size, 'another day, other waves').toBeGreaterThan(3);
    expect([0, 4, 5, 10].map((n) => levelOf(n, 6))).toEqual([6, 6, 7, 8]); expect(levelOf(30, 19)).toBe(20);
  });
});

describe('a bout', () => {
  it('every wave ends, at every level from 1 to 6 and beyond: nobody is left hiding', async () => {
    const slow: string[] = [];
    for (const [level, day] of [[1, 0], [2, 1], [3, 2], [4, 3], [5, 4], [6, 5], [6, 6], [12, 7]]) {
      const { r, b, run } = await bout(level, { day, seed: day + 1, strong: true });
      for (let n = 0; n < WAVES + 1; n++) {
        const who = b.next.join(' '), t0 = r.fight.time;
        if (!run(150, () => b.wave > n)) { slow.push(`level ${level}, wave ${n} (${who}): left ${r.fight.foes.filter((f) => f.alive && !f.yielded).map((f) => `${f.kind.id} ${f.st} at ${f.pos.x.toFixed(0)},${(f.pos.y - 50).toFixed(1)},${f.pos.z.toFixed(0)}`).join('; ')}`); break; }
        if (r.fight.time - t0 > 100) slow.push(`level ${level}, wave ${n} (${who}) took ${Math.round(r.fight.time - t0)} s`);
      }
    }
    expect(slow).toEqual([]);
  }, 240_000);
  it('a foe that lost sight of him and went to sleep is woken, and a friend that was fetched counts', async () => {
    const { r, b, run } = await bout(4, { strong: true });
    run(9, () => b.state === 'fight');
    for (const f of r.fight.foes) f.awake = false;
    b.tick(1 / 60);
    expect(r.fight.foes.every((f) => f.awake)).toBe(true);
    for (const f of [...r.fight.foes]) f.hit({ amount: 99999, poise: 0, knock: 0, heavy: true, dx: 0, dz: -1 });
    const friend = send(r.fight, 'baton', 4, { x: 3, y: 50, z: 3 }, { den: DEN, unpaid: true }); friend.wake();
    b.tick(1 / 60);
    expect(b.wave, 'the friend still stands').toBe(0);
    friend.hit({ amount: 99999, poise: 0, knock: 0, heavy: true, dx: 0, dz: -1 }); b.tick(1 / 60);
    expect(b.wave).toBe(1);
  });
  it('an ordinary player gets some way, and not for ever', async () => {
    const rows: string[] = [];
    for (const level of [1, 6]) {
      const waves: number[] = [];
      for (const seed of [1, 2, 3]) { const { b, run } = await bout(level, { seed, day: seed }); run(600, () => b.state === 'over' || b.wave >= 25); waves.push(b.wave); }
      rows.push(`level ${level}: ${waves.join(', ')}`);
      expect(Math.max(...waves), `level ${level}`).toBeGreaterThanOrEqual(2); expect(Math.min(...waves)).toBeLessThan(25);
    }
    console.info(`waves an ordinary player beats before he falls, three tries each. ${rows.join('; ')}`);
  }, 240_000);
  it('pays a purse he may take between waves; a fall costs half of it and nothing he had', async () => {
    const { b, e, run, saved } = await bout(6, { strong: true });
    e.person.coins = 100;
    run(200, () => b.wave === 2);
    const held = { ...b.purse };
    expect(held.coins).toBeGreaterThan(0); expect(e.person.coins, 'not yet his').toBe(100);
    expect(b.leave()).toBe(true);
    expect(b.end).toMatchObject({ how: 'left', waves: 2, best: true, ...held }); expect(e.person.coins).toBe(100 + held.coins); expect(saved.purse).toBe(null); expect(saved.best.lower).toBe(2);

    const c = await bout(6, { strong: true });
    c.e.person.coins = 100;
    c.run(200, () => c.b.wave === 2);
    const purse = c.b.purse.coins;
    c.run(9, () => c.b.state === 'fight');
    expect(c.b.leave(), 'not out of a fight').toBe(false);
    c.r.fighter.hp = 0; c.r.fighter.alive = false; c.b.tick(1 / 60);
    expect(c.b.end).toMatchObject({ how: 'fell', coins: Math.floor(purse / 2) }); expect(c.e.person.coins).toBe(100 + Math.floor(purse / 2)); expect(c.r.fight.foes.length).toBe(0);
  }, 60_000);
  it('a page that closes in the middle pays the purse, once', async () => {
    const a = await bout(6, { strong: true });
    a.run(200, () => a.b.wave === 1); a.run(9, () => a.b.state === 'fight');
    const coins = a.b.purse.coins, again = arenaPart.read(JSON.parse(JSON.stringify(a.saved))), b = await bout(6, { saved: again });
    expect(coins).toBeGreaterThan(0); expect(b.e.person.coins - personPart.fresh().coins).toBe(coins); expect(again.purse).toBe(null); expect(b.b.wave).toBe(0);
  }, 60_000);
  it('five waves are a win: a prize once a day', async () => {
    const a = await bout(3, { strong: true });
    a.run(400, () => a.b.wave === WAVES); a.b.leave();
    expect(a.b.end!.how).toBe('won'); expect(a.saved.paid.lower).toBe(0);
    const b = await bout(3, { strong: true, saved: a.saved });
    b.run(400, () => b.b.wave === WAVES); const purse = b.b.purse.coins; b.b.leave();
    expect(b.b.end!.coins, 'the same day: the purse alone').toBe(purse);
  }, 120_000);
  it('is no better living than the camps in the street', async () => {
    let coins = 0, xp = 0, secs = 0;
    for (const seed of [1, 2, 3]) { const { b, r, run } = await bout(6, { strong: true, seed, day: seed }); run(400, () => b.wave === WAVES); coins += b.purse.coins; xp += b.purse.xp; secs += r.fight.time; }
    const camp = foePay('common', 6, 6), a = { coins: coins / secs * 60, xp: xp / secs * 60 };
    console.info(`an arena at level 6 pays ${a.xp.toFixed(0)} experience and ${a.coins.toFixed(0)} coins a minute; camps at four foes a minute pay ${camp.xp * 4} and ${camp.coins * 4}`);
    expect(a.xp).toBeLessThan(camp.xp * 4 * 1.25);
  }, 120_000);
});
