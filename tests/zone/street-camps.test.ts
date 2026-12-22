import { describe, expect, it } from 'vitest';
import type { Den } from '../../src/foes/dens';
import { OWN } from '../../src/foes/kinds';
import { quits } from '../../src/foes/mind';
import { camp, holdCamps } from '../../src/zone/street-camps';
import { CAMP_BACK, City, Visit } from '../../src/zone/visit';
import campsPart, { type Camps } from '../../src/zone/parts/camps';
import type { Shelf } from '../../src/zone/saves';
import { ring } from '../combat/ring';

const shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
const DEN: Den = camp({
  id: 'test-toll', name: 'Toll', level: 1, box: { min: { x: -9, y: 49, z: -24 }, max: { x: 9, y: 54, z: -8 } },
  foes: [-6, -2, 2, 6].map((x) => ({ kind: 'cleaver_boy' as const, own: OWN.baton, at: { x, y: 50, z: -16 } })),
});
/** he opens the page, this near to the camp. `held`: the city is asked about it */
async function open(s: Shelf, held = true, slot = '1') {
  const visit = new Visit(new City(s), s, slot), r = await ring({ at: { x: 0, y: 50, z: 6 } });
  r.fight.dens.add(DEN);
  if (held) holdCamps(r.fight, visit, [DEN]);
  const there = () => r.fight.dens.of(DEN.id).filter((f) => f.alive).map((f) => f.place).sort();
  const fell = (place: number) => { const f = r.fight.dens.of(DEN.id).find((x) => x.place === place)!; f.hit({ amount: 99999, poise: 0, knock: 0, heavy: true, dx: 0, dz: -1 }); };
  const run = (secs: number) => { r.run(secs, () => { visit.city.tick(1 / 60); r.fighter.hp = r.fighter.maxHp; return false; }); };
  run(0.2);
  /** health of each who stands, 0 to 1, by place */
  const health = () => Object.fromEntries(r.fight.dens.of(DEN.id).filter((f) => f.alive).map((f) => [f.place, Math.round(f.hp / f.maxHp * 100) / 100]));
  const wound = (place: number, to: number) => { const f = r.fight.dens.of(DEN.id).find((x) => x.place === place)!; f.hp = Math.round(f.maxHp * to); };
  /** he goes so far off that the camp is taken away, and comes back */
  const away = () => { r.hero.teleport({ x: 0, y: 50, z: 6 }); for (const f of r.fight.dens.of(DEN.id)) f.awake = false; const b = DEN.box as { min: { z: number }; max: { z: number } }, was = [b.min.z, b.max.z]; b.min.z -= 200; b.max.z -= 200; run(0.1); const gone = there().length; [b.min.z, b.max.z] = was; run(0.1); return gone; };
  return { r, visit, there, fell, run, health, wound, away, close: () => visit.keep() };
}

describe('a street camp', () => {
  it('that is half beaten is half beaten when the page opens again, for him and for the other hero', async () => {
    const s = shelf(), a = await open(s);
    expect(a.there()).toEqual([0, 1, 2, 3]);
    a.fell(1); a.fell(3); a.run(0.1); a.close();
    expect((await open(s)).there()).toEqual([0, 2]);
    expect((await open(s, true, '2')).there()).toEqual([0, 2]);
    expect((await open(s, false)).there(), 'as it was: nobody asked the city, and all four came back').toEqual([0, 1, 2, 3]);
  });
  it('can be finished over three openings, and then stays empty as long as the city says', async () => {
    const s = shelf();
    for (const place of [0, 2]) { const a = await open(s); a.fell(place); a.run(0.1); a.close(); }
    const a = await open(s);
    expect(a.there()).toEqual([1, 3]);
    a.fell(1); a.fell(3); a.run(0.1);
    expect(a.visit.won.camps).toEqual([DEN.id]);
    a.close();
    const b = await open(s);
    expect(b.there()).toEqual([]);
    b.visit.city.tick(CAMP_BACK); b.close();
    expect((await open(s)).there()).toEqual([0, 1, 2, 3]);
  });
  it('is full again when others have had time to come', async () => {
    const s = shelf(), a = await open(s);
    a.fell(0); a.run(0.1); a.visit.city.tick(CAMP_BACK + 1); a.close();
    expect((await open(s)).there()).toEqual([0, 1, 2, 3]);
  });
});

describe('the wounded of a street camp', () => {
  const rounded = (x: Record<string, number>): Record<string, number> => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, Math.round(v * 10) / 10]));
  it('that is half beaten are as he left them: when he walks away, when the page opens again, and for the other hero', async () => {
    const s = shelf(), a = await open(s);
    a.fell(1); a.wound(2, 0.4); a.wound(3, 0.7); a.run(0.1);
    const left = { 0: 1, 2: 0.4, 3: 0.7 };
    expect(rounded(a.health())).toEqual(left);
    expect(a.away(), 'they were taken away').toBe(0);
    expect(rounded(a.health())).toEqual(left);
    a.close();
    const b = await open(s, true, '2');
    expect(rounded(b.health())).toEqual(left);
    b.close();
    expect(rounded((await open(s)).health()), 'he only looked, and changed nothing').toEqual(left);
  });
  it('do not get well on the way home from a chase', async () => {
    const chased = async (down: boolean): Promise<number> => {
      const a = await open(shelf());
      if (down) a.fell(1);
      a.wound(2, 0.4); a.run(0.1);
      // (he is far above them, until they turn round and are home)
      const f = a.r.fight.dens.of(DEN.id).find((x) => x.place === 2)!;
      a.r.fight.dens.engage(DEN.id); a.run(1);
      for (let n = 0; n < 60 * 60 && (f.awake || f.st === 'home'); n++) { a.r.hero.teleport({ x: 0, y: 90, z: 6 }); a.run(1 / 60); }
      expect([f.awake, f.st]).toEqual([false, 'idle']);
      return a.health()[2];
    };
    expect(await chased(true)).toBeCloseTo(0.4, 1);
    expect(await chased(false), 'nobody is down: they had their rest, and are whole').toBe(1);
  }, 60_000);
  it('are whole again when others have had time to come, and when he falls', async () => {
    const s = shelf(), a = await open(s);
    a.fell(0); a.wound(2, 0.4); a.run(0.1); a.close();
    const b = await open(s);
    expect(rounded(b.health())).toEqual({ 1: 1, 2: 0.4, 3: 1 });
    b.r.fight.revive({ x: 0, y: 50, z: 6 }); b.run(0.2); b.close();
    const c = await open(s);
    expect(rounded(c.health()), 'the save does not bring the wound back').toEqual({ 1: 1, 2: 1, 3: 1 });
    c.wound(3, 0.5); c.run(0.1); c.close();
    c.visit.city.tick(CAMP_BACK + 1); c.close();
    expect(rounded((await open(s)).health())).toEqual({ 0: 1, 1: 1, 2: 1, 3: 1 });
  });
});

describe('one of a street camp who gave up', () => {
  const gaveUp = (a: Awaited<ReturnType<typeof open>>, ...places: number[]): void => { for (const f of [...a.r.fight.dens.of(DEN.id)]) if (places.includes(f.place)) quits(f); };
  it('sits there while he looks, goes when he goes, and is not there when he comes back', async () => {
    const a = await open(shelf());
    gaveUp(a, 1); a.wound(2, 0.4); a.run(0.1);
    expect(a.there()).toEqual([0, 1, 2, 3]);
    expect(a.away(), 'they were taken away').toBe(0);
    expect(a.health()).toMatchObject({ 0: 1, 3: 1 }); expect(a.health()[2]).toBeCloseTo(0.4, 1); expect(a.there()).toEqual([0, 2, 3]);
  });
  it('when it is all of them, the camp is empty, and fills again in its time without a reload', async () => {
    const a = await open(shelf());
    gaveUp(a, 0, 1, 3); a.fell(2); a.run(0.1);
    expect(a.r.fight.dens.cleared(DEN.id)).toBe(true); expect(a.visit.won.camps).toEqual([DEN.id]);
    expect([a.away(), a.there().length], 'he came back too soon').toEqual([0, 0]);
    expect(a.r.fight.dens.cleared(DEN.id)).toBe(true);
    const back = a.r.fight.dens.returnIn(DEN.id)!;
    expect(back).toBeGreaterThan(CAMP_BACK - 5); expect(back).toBeLessThan(CAMP_BACK);
    a.r.fight.time += back + 1; a.run(0.1);
    expect(a.health()).toEqual({ 0: 1, 1: 1, 2: 1, 3: 1 });
  });
  it('and he never left: they go when the others come', async () => {
    const a = await open(shelf());
    gaveUp(a, 0, 1, 2, 3); a.run(0.1); a.r.fight.time += CAMP_BACK + 1; a.run(0.2);
    expect(a.r.fight.dens.of(DEN.id).map((f) => f.yielded)).toEqual([false, false, false, false]);
  });
});

describe('two pages that thin one camp', () => {
  const camps = (x: Partial<Camps>): Camps => ({ beaten: {}, rares: {}, thinned: {}, ...x }), merge = campsPart.merge!;
  const t = (from: number, until: number, ...down: number[]) => ({ thinned: { c: { from, until, down, hurt: {}, seen: from } } });
  it('count together, unless it was full in between or has been beaten since', () => {
    expect(merge(camps(t(0, 600, 1)), camps(t(100, 700, 0, 1))).thinned.c).toMatchObject({ from: 0, until: 700, down: [0, 1] });
    expect(merge(camps(t(0, 600, 1)), camps(t(650, 1250, 2))).thinned.c.down).toEqual([2]);
    expect(merge(camps(t(0, 600, 1)), camps({ beaten: { c: 200 } })).thinned).toEqual({});
    expect(merge(camps(t(900, 1500, 1)), camps({ beaten: { c: 200 } })).thinned.c.down).toEqual([1]);
  });
  it('believe whoever saw the wounded last, and nobody is both down and wounded', () => {
    const one = (seen: number, hurt: Record<number, number>, ...down: number[]): Camps => camps({ thinned: { c: { from: 0, until: 600, down, hurt, seen } } });
    for (const [a, b] of [[one(50, { 2: 0.4, 3: 0.2 }, 1), one(90, { 2: 0.9 }, 0)], [one(90, { 2: 0.9 }, 0), one(50, { 2: 0.4, 3: 0.2 }, 1)]]) expect(merge(a, b).thinned.c).toMatchObject({ down: [0, 1], hurt: { 2: 0.9 }, seen: 90 });
    expect(merge(one(90, { 2: 0.9, 3: 0.5 }, 0), one(50, {}, 3)).thinned.c.hurt).toEqual({ 2: 0.9 });
  });
  it('a save from before the wounds were kept, or a damaged one, has none', () => {
    const c = (x: object) => campsPart.read({ thinned: { c: { from: 0, until: 9, down: [1], ...x } } }).thinned.c.hurt;
    expect([c({}), c({ hurt: [0.5] }), c({ hurt: { 1: 0.5, 2: 'half', 3: 0, 4: 7, x: 0.5 } })]).toEqual([{}, {}, {}]);
  });
  it('a damaged save is a full camp', () => { expect(campsPart.read({ thinned: { c: { down: 'all' }, d: null, e: { until: 9, down: [-1, 2.5] } } }).thinned).toEqual({}); });
});
