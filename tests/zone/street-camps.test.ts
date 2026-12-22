import { describe, expect, it } from 'vitest';
import type { Den } from '../../src/foes/dens';
import { OWN } from '../../src/foes/kinds';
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
  return { visit, there, fell, run, close: () => visit.keep() };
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

describe('two pages that thin one camp', () => {
  const camps = (x: Partial<Camps>): Camps => ({ beaten: {}, rares: {}, thinned: {}, ...x }), merge = campsPart.merge!;
  const t = (from: number, until: number, ...down: number[]) => ({ thinned: { c: { from, until, down } } });
  it('count together, unless it was full in between or has been beaten since', () => {
    expect(merge(camps(t(0, 600, 1)), camps(t(100, 700, 0, 1))).thinned.c).toEqual({ from: 0, until: 700, down: [0, 1] });
    expect(merge(camps(t(0, 600, 1)), camps(t(650, 1250, 2))).thinned.c.down).toEqual([2]);
    expect(merge(camps(t(0, 600, 1)), camps({ beaten: { c: 200 } })).thinned).toEqual({});
    expect(merge(camps(t(900, 1500, 1)), camps({ beaten: { c: 200 } })).thinned.c.down).toEqual([1]);
  });
  it('a damaged save is a full camp', () => { expect(campsPart.read({ thinned: { c: { down: 'all' }, d: null, e: { until: 9, down: [-1, 2.5] } } }).thinned).toEqual({}); });
});
