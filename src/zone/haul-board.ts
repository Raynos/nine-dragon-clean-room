// What his haul tells the screen (src/mmo/state.ts): true numbers once a tick, and a note for each thing that happens.
import { cityPerk, inventory, usable } from '../bow/inventory';
import { BASES, better, canDiscard, pictureOf, slotOf, SLOTS, titleOf, type Item } from '../game/items';
import { does } from '../menu/pages/gear';
import type { Mmo, Thing } from '../mmo/state';
import type { PictureId } from '../ui/icons';
import type { Haul } from './haul';

const thing = (i: Item) => ({ name: titleOf(i), quality: i.grade, picture: pictureOf(i) as PictureId });
const WORN = { blade: 'Your blade', bow: 'Your bow', coat: 'Your coat', boots: 'Your boots', module: 'Your charm' } as const;
/** his bag, as the screen wants it */
function bagOf(haul: Haul, mmo: Mmo): void {
  const { gear, level } = haul, as = (i: Item): Thing => ({
    id: i.id, ...thing(i), slot: slotOf(i), level: i.level, does: does(i, level),
    about: [BASES[i.base].what, cityPerk(i)].filter(Boolean).join(' '),
    ...(!canDiscard(i) && { protected: true }),
  });
  const { slots, bag, room } = inventory(gear, haul.ownsBow);
  mmo.worn = Object.fromEntries(slots.flatMap((s) => { const i = gear.worn[s]; return i ? [[s, as(i)]] : []; })); mmo.room = room; mmo.parts = gear.parts;
  mmo.bag = bag.map((i) => { const d = better(i, gear, level); return { ...as(i), better: Math.sign(d) as -1 | 0 | 1, than: d ? does(i, level, d) : 'The same' }; });
}
/** The first time in each place it says what helps. (After 26 minutes a new player had 1,900 coins and a full bag, and nobody had told him of the smith) */ export const FULL = 'Bag full, so it was taken apart. A smith buys and improves gear';
/** gives back what is to be called after every tick */
export function board(haul: Haul, mmo: Mmo): () => void {
  let full = false;
  haul.on((e) => {
    switch (e.type) {
      case 'bow': mmo.note({ type: 'say', text: e.text }); break;
      case 'paid': if (e.xp) mmo.note({ type: 'xp', amount: e.xp, from: e.foe, ...(e.at ? { at: e.at } : {}) }); if (e.coins) mmo.note({ type: 'coins', amount: e.coins, from: e.foe }); break;
      case 'end': if (e.xp) mmo.note({ type: 'xp', amount: e.xp, from: 'Mission' }); if (e.coins) mmo.note({ type: 'coins', amount: e.coins, from: 'Mission' }); break;
      case 'took':
        if (!usable(e.item, haul.ownsBow)) { mmo.note({ type: 'say', text: haul.harness ? 'Reward kept. Ask the smith to fit it.' : 'Reward kept for you.' }); break; }
        mmo.note({ type: 'loot', ...thing(e.item) });
        if (e.how === 'worn') mmo.note({ type: 'say', text: `${pictureOf(e.item).endsWith('-hat') ? 'Your hat' : WORN[slotOf(e.item)]} now: ${titleOf(e.item)}` });
        else if (e.how === 'parts') { mmo.note({ type: 'say', text: full ? 'Bag full. Taken apart' : FULL }); full = true; }
        break;
      // (a lent level may be gone again: nobody congratulates him on it)
      case 'level': if (haul.lent) mmo.note({ type: 'say', text: `Level ${e.level} for this mission` }); else mmo.note({ type: 'level', level: e.level, gives: e.learns }); break;
      case 'keeps': mmo.note({ type: 'say', text: `Level ${e.level} is yours now` }); break;
    }
  });
  let was = '', told = false;
  const tell = () => {
    if (!told) { told = true; if (haul.lent) mmo.note({ type: 'say', text: `Level ${haul.level} for this mission. Finish it to keep it` }); }
    const { gear } = haul, is = `${haul.level} ${haul.ownsBow} ${gear.parts} ${[...SLOTS.map((s) => gear.worn[s]), null, ...gear.bag].map((i) => i && `${i.id}.${i.level}.${i.grade}`).join()}`; if (is !== was) { was = is; bagOf(haul, mmo); }
    const { now, next } = haul.xp; mmo.level = haul.level; mmo.fights = haul.fights < haul.level ? haul.fights : null; mmo.xp = now; mmo.next = next; mmo.coins = haul.coins;
    const lies = haul.fallen; if (lies.length || mmo.marks.some((m) => m.kind === 'loot')) mmo.marks = [...mmo.marks.filter((m) => m.kind !== 'loot'), ...lies.filter(x => usable(x.item, haul.ownsBow)).map((x) => ({ id: `loot ${x.id}`, kind: 'loot' as const, at: x.at, name: titleOf(x.item) }))];
  };
  // (under a window the game stands still, and nobody ticks: whoever changes something there asks for the new state)
  const shown = (id: number) => haul.gear.bag.some(i => i.id === id && usable(i, haul.ownsBow));
  mmo.fresh = tell; mmo.wear = (id) => { const is = shown(id) && haul.wear(id); tell(); return is; }; mmo.salvage = (id) => { const is = shown(id) && haul.salvage(id); tell(); return is; }; haul.on((e) => { if (e.type === 'fits') tell(); }); return tell;
}
