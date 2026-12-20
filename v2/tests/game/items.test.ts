// Loot: what falls and how often, what it is worth to whom, the bag, the counter, and what a kept game gives back.
import { describe, expect, it } from 'vitest';
import { expectedTier, tierMul } from '../../src/combat/balance';
import { Rng } from '../../src/core/rng';
import { against, card, effect, gridSheet, sorted } from '../../src/game/bag';
import { asks, BASE_IDS, better, drop, GRADES, newGear, pictureOf, price, readGear, rework, roll, ROOM, slotOf, SLOTS, stow, titleOf, wear, worth, wornOf, type BaseId, type Gear, type Grade, type Item, type Rank } from '../../src/game/items';
import { PICTURES } from '../../src/ui/icons';

const thing = (gear: Gear, base: BaseId, grade: Grade, level: number): Item => ({ id: gear.next++, base, grade, level });
/** so many foes of a kind, for a hero of that level */
function hunt(n: number, rank: Rank, level = 3): { found: Item[]; parts: number; gap: number } {
  const rng = new Rng(`hunt ${rank}`), gear = newGear(), found: Item[] = [];
  let parts = 0, since = 0, gap = 0;
  for (let i = 0; i < n; i++) { const d = drop(rng, gear, { level, rank }, level); parts += d.parts; since++; if (d.item) { found.push(d.item); gap = Math.max(gap, since); since = 0; } }
  return { found, parts, gap };
}

describe('what falls', () => {
  it('is something to wear about every sixth foe, and never nothing for long', () => {
    const { found, gap } = hunt(3000, 'common');
    expect(3000 / found.length).toBeGreaterThan(4); expect(3000 / found.length).toBeLessThan(8);
    expect(gap).toBeLessThan(25);
  });
  it('is better off an elite, and best off a rare one or a boss', () => {
    const mean = (r: Rank): number => { const { found } = hunt(2000, r); return found.reduce((a, i) => a + i.grade, 0) / found.length; };
    expect(mean('elite')).toBeGreaterThan(mean('common') + 0.4); expect(mean('rare')).toBeGreaterThan(mean('elite')); expect(mean('boss')).toBeGreaterThan(mean('rare'));
    expect(hunt(500, 'rare').found).toHaveLength(500);
    expect(hunt(3000, 'common').found.some((i) => i.grade === 3)).toBe(false);
  });
  it('is for every slot, and no higher than one level over the hero', () => {
    const { found } = hunt(3000, 'common');
    expect(new Set(found.map(slotOf)).size).toBe(SLOTS.length);
    const gear = newGear(), rng = new Rng('high');
    for (let i = 0; i < 200; i++) expect(drop(rng, gear, { level: 9, rank: 'rare' }, 3).item!.level).toBeLessThanOrEqual(4);
  });
});

describe('what it is worth', () => {
  it('goes up with the grade, and with the level except where only the grade counts', () => {
    const gear = newGear();
    for (const base of BASE_IDS) for (let g = 1; g < 4; g++) expect(worth(thing(gear, base, g as Grade, 4), 4)).toBeGreaterThan(worth(thing(gear, base, (g - 1) as Grade, 4), 4));
    for (const base of BASE_IDS) expect(worth(thing(gear, base, 2, 5), 5)).toBeGreaterThan(worth(thing(gear, base, 2, 2), 5));
  });
  it('helps, and does not play the game for them: the best of everything is less than a fifth', () => {
    for (let level = 1; level <= 6; level++) {
      const gear = newGear();
      for (const [s, b] of [['blade', 'carp-jian'], ['bow', 'visor-bow'], ['module', 'opera-hat'], ['coat', 'plate-coat'], ['boots', 'roof-boots']] as const) gear.worn[s] = thing(gear, b, 3, level);
      const w = wornOf(gear, level), t = expectedTier(level);
      expect(tierMul(t + w.blade) / tierMul(t)).toBeLessThan(1.2); expect(w.luck).toBeLessThan(0.1); expect(w.breath).toBeLessThan(7);
    }
  });
  it('is said in numbers anybody can use, with how much better or worse', () => {
    const gear = newGear(), fine = thing(gear, 'rail-jian', 1, 4), old = thing(gear, 'rail-jian', 0, 1), coat = thing(gear, 'post-coat', 2, 4);
    gear.worn.blade = fine; gear.bag.push(old, coat);
    expect(effect(fine, 4)).toMatch(/^\+[\d.]+% cut damage$/); expect(effect(coat, 4)).toMatch(/^\+\d+ health$/);
    expect(effect(old, 4)).toBe('No help at your level');
    expect(against(old, gear, 4)).toContain('▼'); expect(against(coat, gear, 4)).toContain('▲'); expect(against(fine, gear, 4)).toContain('Worn');
    expect(card(coat, gear, 4)).toContain('Master post coat');
  });
  it('has a picture for every thing there is', () => {
    const gear = newGear();
    for (const b of BASE_IDS) expect(PICTURES[pictureOf(thing(gear, b, 0, 1))], b).toBeTruthy();
    expect(PICTURES.parts).toBeTruthy();
  });
});

describe('the bag', () => {
  it('puts a thing on and takes the other off into its place', () => {
    const gear = newGear(), a = thing(gear, 'rail-jian', 0, 1), b = thing(gear, 'carp-jian', 1, 2);
    gear.bag.push(a, b);
    expect(wear(gear, a.id)).toBe(true); expect(gear.worn.blade).toBe(a); expect(gear.bag).toEqual([b]);
    expect(wear(gear, b.id)).toBe(true); expect(gear.worn.blade).toBe(b); expect(gear.bag).toEqual([a]);
    expect(wear(gear, 99)).toBe(false);
  });
  it('holds so many; the next goes for parts, and nothing is lost', () => {
    const gear = newGear(), rng = new Rng('full');
    for (let i = 0; i < ROOM; i++) expect(stow(gear, roll(rng, gear, 2))).toBe(true);
    expect(stow(gear, thing(gear, 'post-coat', 2, 2))).toBe(false);
    expect(gear.bag).toHaveLength(ROOM); expect(gear.parts).toBe(3);
  });
  it('shows what is better first, in as many cells as there is room', () => {
    const gear = newGear();
    gear.worn.blade = thing(gear, 'rail-jian', 2, 4);
    gear.bag.push(thing(gear, 'carp-jian', 1, 4), thing(gear, 'reed-hat', 0, 1), thing(gear, 'carp-jian', 3, 4));
    expect(sorted(gear, 4).map((i) => better(i, gear, 4) > 0)).toEqual([true, true, false]);
    expect(gridSheet(gear, 4, null).match(/class="thing"/g)).toHaveLength(ROOM);
  });
});

describe('the counter', () => {
  it('asks more than it gives, and more for a better grade', () => {
    const gear = newGear();
    for (let g = 0; g < 4; g++) { const i = thing(gear, 'reed-hat', g as Grade, 3); expect(asks(i)).toBeGreaterThan(price(i) * 2); if (g) expect(price(i)).toBeGreaterThan(price(thing(gear, 'reed-hat', (g - 1) as Grade, 3))); }
  });
  it('the smith brings an old thing up to its wearer, and has nothing to do on a new one', () => {
    const gear = newGear(), i = thing(gear, 'rail-jian', 1, 2);
    expect(rework(i, 2)).toBeNull(); expect(rework(i, 4)).toEqual({ parts: 5, coins: 32 });
  });
});

describe('a kept game', () => {
  it('gives back what was worn and carried', () => {
    const gear = newGear(), rng = new Rng('keep');
    for (let i = 0; i < 9; i++) stow(gear, roll(rng, gear, 3, [1, 1, 1, 1]));
    wear(gear, gear.bag[0].id); gear.parts = 7;
    const back = readGear(JSON.parse(JSON.stringify(gear))), bare = (g: Gear) => [SLOTS.map((s) => g.worn[s] && [titleOf(g.worn[s]), g.worn[s].level]), g.bag.map((i) => [titleOf(i), i.level]), g.parts];
    expect(bare(back)).toEqual(bare(gear));
    const ids = [...back.bag, ...Object.values(back.worn)].map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length); expect(back.next).toBeGreaterThan(Math.max(...ids));
  });
  it('believes only what can be', () => {
    expect(readGear(undefined)).toEqual(newGear());
    expect(readGear({ worn: { blade: { base: 'reed-hat', grade: 1, level: 1 }, hat: { base: 'crown', grade: 1, level: 1 }, coat: { base: 'post-coat', grade: 7, level: 1 } }, bag: 'x', parts: -4 })).toEqual({ ...newGear(), next: 2 });
    expect(GRADES).toHaveLength(4);
  });
});
