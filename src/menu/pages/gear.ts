// What he wears, and what is in the bag that would go in its place.
import { better, claim, perkOf, ROOM, slotOf, SLOTS, titleOf, wear, worth, type Gear, type Item, type Slot } from '../../game/items';
import type { Page, Row } from '../data';

const NAMES: Record<Slot, string> = { blade: 'Sword', bow: 'Bow', coat: 'Coat', boots: 'Boots', module: 'Charm' };
/** what a thing is worth, in words. The number is its slot's own (items.ts) */
const does = (i: Item, level: number, v = worth(i, level)): string => {
  const n = Math.abs(v), sign = v < 0 ? '−' : '+';
  switch (slotOf(i)) {
    case 'blade': case 'bow': return `${sign}${Math.round(n * 22)}% damage`;
    case 'coat': return `${sign}${Math.round(n)} health`;
    case 'module': return `${sign}${(n * 100).toFixed(1)}% hard hits`;
    case 'boots': return `${sign}${n.toFixed(1)} breath a hit`;
  }
};
const about = (i: Item): string => (perkOf(i) ? ` ${perkOf(i)}` : '');

export const gearPage = (gear: Gear, level: number): Page => ({
  id: 'gear', title: 'Gear', han: '行裝',
  rows: () => [
    ...SLOTS.map((s): Row => {
      const i = gear.worn[s], up = gear.bag.some((x) => slotOf(x) === s && better(x, gear, level) > 0);
      return { go: NAMES[s], note: `${i ? titleOf(i) : 'Nothing'}${up ? ' · better in the bag' : ''}`, open: () => slotPage(gear, level, s) };
    }),
    { text: `${gear.bag.length} of ${ROOM} places in the bag are full. ${gear.parts} parts for the smith.`, quiet: true },
    ...(gear.claimBox.length ? [{ head: 'Kept for you' }, ...gear.claimBox.map((i): Row => ({ act: titleOf(i), note: gear.bag.length < ROOM ? 'Take it' : 'The bag is full', off: gear.bag.length >= ROOM, do: () => { claim(gear, i.id); } }))] : []),
  ],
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
      ...bag.map((i, n): Row => { const d = better(i, gear, level); return { act: name(n), note: `${d === 0 ? 'The same' : `${does(i, level, d)} ${d > 0 ? 'better' : 'worse'}`}${perkOf(i) ? ` · ${perkOf(i)}` : ''}`, do: () => { wear(gear, i.id); } }; }),
    ];
  },
});
