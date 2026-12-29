// What he wears, and what is in the bag that would go in its place.
import { better, claim, slotOf, titleOf, wear, worth, type Gear, type Item, type Slot } from '../../game/items';
import { cityPerk, inventory } from '../../bow/inventory';
import { FITTINGS, fittingsPage } from '../../bow/fittings';
import type { Harness } from '../../zone/parts/bow';
import type { Page, Row } from '../data';

const NAMES: Record<Slot, string> = { blade: 'Sword', bow: 'Bow', coat: 'Coat', boots: 'Boots', module: 'Charm' };
/** what a thing is worth, in words, or with `than` how much more or less than the one he wears. The number is its slot's own (items.ts) */
export const does = (i: Item, level: number, than?: number): string => {
  const v = than ?? worth(i, level), n = Math.abs(v), say = (much: string, what: string): string => (than === undefined ? `${v < 0 ? '−' : '+'}${much} ${what}` : `${much} ${v < 0 ? 'less' : 'more'} ${what}`);
  switch (slotOf(i)) {
    case 'blade': case 'bow': return say(`${Math.round(n * 22)}%`, 'damage');
    case 'coat': return say(`${Math.round(n)}`, 'health');
    case 'module': return say(`${(n * 100).toFixed(1)}%`, 'hard hits');
    case 'boots': return say(n.toFixed(1), 'breath a hit');
  }
};
const about = (i: Item): string => (cityPerk(i) ? ` ${cityPerk(i)}` : '');

export const gearPage = (gear: Gear, level: number, h?: Harness | null): Page => ({
  id: 'gear', title: 'Gear', han: '行裝',
  rows: () => {
    const { slots, bag, room, waiting } = inventory(gear, h?.owned.includes('arc'));
    return [
      ...(h?.owned.length ? [{ go: 'Smith fittings', note: h.active ? FITTINGS[h.active].name : 'Standard harness', open: () => fittingsPage(h) }] : []),
      ...slots.map((s): Row => {
        const i = gear.worn[s], up = bag.some((x) => slotOf(x) === s && better(x, gear, level) > 0);
        return { go: NAMES[s], note: `${i ? titleOf(i) : 'Nothing'}${up ? ' · better in the bag' : ''}`, open: () => slotPage(gear, level, s) };
      }),
      { text: `${bag.length} of ${room} places in the bag are full. ${gear.parts} parts for the smith.`, quiet: true },
      ...(waiting.length ? [{ head: 'Kept for you' }, ...waiting.map((i): Row => ({ act: titleOf(i), note: bag.length < room ? 'Take it' : 'The bag is full', off: bag.length >= room, do: () => { claim(gear, i.id); } }))] : []),
    ];
  },
});

const slotPage = (gear: Gear, level: number, slot: Slot): Page => ({
  id: 'slot', title: NAMES[slot],
  rows: () => {
    const now = gear.worn[slot], bag = gear.bag.filter((i) => slotOf(i) === slot).sort((a, b) => better(b, gear, level) - better(a, gear, level));
    // (two things may have the same name: the number tells them apart)
    const names = bag.map((i) => `${titleOf(i)}, level ${i.level}`), name = (n: number): string => { const same = names.slice(0, n).filter((x) => x === names[n]).length; return same ? `${names[n]} (${same + 1})` : names[n]; };
    return [
      { head: 'You wear' },
      { text: now ? `${titleOf(now)}, level ${now.level}. ${does(now, level)}.${about(now)}` : 'Nothing.' },
      { head: 'In the bag' },
      ...(bag.length ? [] : [{ text: 'Nothing that goes here. Bosses and camps leave the best.', quiet: true }]),
      ...bag.map((i, n): Row => { const d = better(i, gear, level); return { act: name(n), note: `${d === 0 ? 'The same' : does(i, level, d)}${cityPerk(i) ? ` · ${cityPerk(i)}` : ''}`, do: () => { wear(gear, i.id); } }; }),
    ];
  },
});
