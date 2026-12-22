import { describe, expect, it } from 'vitest';
import { CHEST, FINDS, FLATS, Home, type Flat } from '../../src/life/flat';
import { mission } from '../../src/zone/pay';
import homesPart from '../../src/zone/parts/homes';
import type { Shelf } from '../../src/zone/saves';
import { City, Visit } from '../../src/zone/visit';
import { TEST_FINDS } from './finds';

const shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
const open = (s: Shelf, flats: readonly Flat[] = FLATS) => { const v = new Visit(new City(s), s), homes = v.file.mine.get(homesPart); return { v, homes, home: new Home(homes, v.won, flats, TEST_FINDS) }; };
const IDS = Object.keys(TEST_FINDS), seen = (h: Home, flat: string) => h.in(flat).map((x) => `${x.id} ${x.place.id}`).sort();
const [SMALL, MIDDLE, BIG] = FLATS;

describe('a flat', () => {
  it('costs what the plan says, and the story alone pays for two', () => {
    expect(FLATS.map((f) => f.price)).toEqual([2000, 6000, 20000]);
    const story = Array.from({ length: 20 }, (_, n) => mission(n + 1)).reduce((s, m) => s + m.end.coins + m.purse.coins, 0);
    expect(story).toBeGreaterThan(8000); expect(story).toBeLessThan(20000);
    const { v, home } = open(shelf());
    v.earner.person.coins = 2500;
    expect(home.buy(MIDDLE.id, v.earner)).toBe(false); expect(home.buy('nowhere', v.earner)).toBe(false);
    expect(home.buy(SMALL.id, v.earner)).toBe(true); expect(v.earner.person.coins).toBe(500);
    expect(home.buy(SMALL.id, v.earner), 'twice').toBe(false); expect(v.earner.person.coins).toBe(500);
  });
  it('shows what he found, and nothing he has not', () => {
    const { v, home } = open(shelf());
    v.earner.person.coins = 2000; home.buy(SMALL.id, v.earner); home.enter(SMALL.id);
    expect(home.in(SMALL.id)).toEqual([]);
    v.won.finds.push(IDS[0], IDS[2]); v.won.rares.push(IDS[5]); v.won.finds.push('a-find-nobody-drew');
    home.enter(SMALL.id);
    expect(home.in(SMALL.id).map((x) => x.id).sort()).toEqual([IDS[0], IDS[2], IDS[5]].sort());
  });
  it('is as he left it after the page was closed, also when more was found', () => {
    const s = shelf(), a = open(s);
    a.v.earner.person.coins = 2000; a.home.buy(SMALL.id, a.v.earner);
    a.v.won.finds.push(...IDS.slice(0, 4)); a.home.enter(SMALL.id);
    const free = SMALL.places.find((p) => p.on === 'shelf' && !a.home.in(SMALL.id).some((x) => x.place.id === p.id))!;
    expect(a.home.put(IDS[0], SMALL.id, free.id)).toBe(true);
    const was = seen(a.home, SMALL.id);
    a.v.keep();
    const b = open(s);
    expect(b.home.owns(SMALL.id)).toBe(true); expect(seen(b.home, SMALL.id)).toEqual(was);
    b.v.won.finds.push(IDS[6]); b.home.enter(SMALL.id);
    expect(seen(b.home, SMALL.id)).toEqual(expect.arrayContaining(was)); expect(b.home.in(SMALL.id).length).toBe(was.length + 1);
  });
  it('puts what has no room in the chest, and a bigger flat has room for it', () => {
    const { v, home } = open(shelf());
    v.earner.person.coins = 30000; home.buy(SMALL.id, v.earner); v.won.finds.push(...IDS); home.enter(SMALL.id);
    expect(home.chest.length).toBeGreaterThan(0);
    expect(home.in(SMALL.id).length + home.chest.length, 'nothing is lost').toBe(IDS.length);
    const before = seen(home, SMALL.id);
    home.buy(BIG.id, v.earner); home.enter(BIG.id);
    expect(home.chest).toEqual([]); expect(seen(home, SMALL.id)).toEqual(before);
  });
  it('lets him swap and hide things, and refuses what does not fit', () => {
    const { v, home } = open(shelf());
    v.earner.person.coins = 2000; home.buy(SMALL.id, v.earner); v.won.finds.push(IDS[0], IDS[1], IDS[2]); home.enter(SMALL.id);
    const bell = home.in(SMALL.id).find((x) => x.id === IDS[1])!.place.id;
    expect(home.put(IDS[0], SMALL.id, bell)).toBe(true); expect(home.chest).toEqual([IDS[1]]);
    home.enter(SMALL.id); expect(home.chest, 'he put it away himself').toEqual([IDS[1]]);
    expect(home.put(IDS[2], SMALL.id, bell), 'a poster on a shelf').toBe(false);
    expect(home.put(IDS[7], SMALL.id, 'back-1'), 'not found yet').toBe(false);
    expect(home.put(IDS[0], MIDDLE.id, 'low-1'), 'not his').toBe(false);
  });
  it('takes a thing from one flat to another, and never two on to one place', () => {
    const { v, home } = open(shelf());
    v.earner.person.coins = 30000; home.buy(SMALL.id, v.earner); v.won.finds.push(...IDS.slice(0, 4)); home.enter(SMALL.id); home.buy(MIDDLE.id, v.earner); home.enter(MIDDLE.id);
    expect(home.in(MIDDLE.id), 'what stands somewhere stays there').toEqual([]); expect(home.elsewhere(MIDDLE.id).map((x) => [x.id, x.at?.id])).toEqual(IDS.slice(0, 4).map((id) => [id, SMALL.id]));
    expect(home.bring(IDS[1], BIG.id), 'not his').toBe(false); expect(home.bring(IDS[7], MIDDLE.id), 'not found yet').toBe(false);
    for (const id of IDS.slice(0, 4)) expect(home.bring(id, MIDDLE.id)).toBe(true);
    expect(home.in(SMALL.id)).toEqual([]); expect(new Set(home.in(MIDDLE.id).map((x) => x.place.id)).size).toBe(4); expect(home.elsewhere(MIDDLE.id)).toEqual([]);
    home.away(IDS[0]); expect(home.elsewhere(MIDDLE.id)).toMatchObject([{ id: IDS[0], at: null }]); expect(home.bring(IDS[0], MIDDLE.id)).toBe(true);
  });
  it('that is built differently later loses nothing', () => {
    const s = shelf(), a = open(s);
    a.v.earner.person.coins = 2000; a.home.buy(SMALL.id, a.v.earner); a.v.won.finds.push(IDS[0], IDS[1]); a.home.enter(SMALL.id); a.v.keep();
    const b = open(s, [{ ...SMALL, places: SMALL.places.filter((p) => p.on !== 'shelf').concat({ id: 'new', on: 'shelf', at: [0, 1, 0], turn: 0, room: [0.5, 0.5, 0.5] }) }]);
    b.home.enter(SMALL.id);
    expect(b.home.in(SMALL.id).length).toBe(1); expect(b.home.chest.length).toBe(1);
  });
  it('has places inside its walls that do not run into each other, and the big one holds a whole city of finds', () => {
    for (const f of FLATS) {
      const box = f.places.map((p) => { const [w, h, d] = p.room, side = Math.abs(p.turn) === 90, x = (side ? d : w) / 2, z = (side ? w : d) / 2, y = p.on === 'wall' ? p.at[1] - h / 2 : p.at[1]; return { id: p.id, x0: p.at[0] - x, x1: p.at[0] + x, z0: p.at[2] - z, z1: p.at[2] + z, y0: y, y1: y + h }; });
      for (const b of box) expect(b.x0 >= -f.size[0] / 2 - 0.01 && b.x1 <= f.size[0] / 2 + 0.01 && b.z0 >= -f.size[1] / 2 - 0.01 && b.z1 <= f.size[1] / 2 + 0.01 && b.y0 >= 0 && b.y1 <= f.size[2], `${f.id} ${b.id} is inside`).toBe(true);
      box.forEach((a, i) => box.slice(i + 1).forEach((b) => expect(a.x0 < b.x1 - 0.01 && b.x0 < a.x1 - 0.01 && a.z0 < b.z1 - 0.01 && b.z0 < a.z1 - 0.01 && a.y0 < b.y1 - 0.01 && b.y0 < a.y1 - 0.01, `${f.id}: ${a.id} and ${b.id}`).toBe(false)));
    }
    expect(FLATS.map((f) => f.places.length)).toEqual([9, 28, 78]);
  });
});
it('every find of the game has a look that some flat has room for', () => {
  for (const [id, f] of Object.entries(FINDS)) expect(BIG.places.some((p) => p.on === f.on && f.size.every((x, i) => x <= p.room[i])), id).toBe(true);
  expect(CHEST).toBe('chest');
});
