// The bag and what is worn, as a page: five slots beside the Courier, a grid of what was found with the grade in each
// edge, and a card that says what a thing does and how much better or worse that is than what is on. The counter
// (game/counter.ts) lays things out the same way.
import { expectedTier, tierMul } from '../combat/balance';
import { picture, type PictureId } from '../ui/icons';
import { asks, BASES, better, GRADES, pictureOf, price, ROOM, SLOTS, slotOf, titleOf, worth, type Gear, type Item, type Slot } from './items';

const NAMES: Record<Slot, string> = { blade: 'Melee', bow: 'Ranged', coat: 'Coat', boots: 'Boots', module: 'Module' };
const FADED: Record<Slot, PictureId> = { blade: 'rail-jian', bow: 'tram-bow', coat: 'post-coat', boots: 'step-boots', module: 'parts' };
const MEASURE: Record<Slot, string> = { blade: 'cut damage', bow: 'bolt damage', coat: 'health', boots: 'breath for each hit', module: 'hard hits' };

/** a worth in the words of its slot: tiers are no number anybody can use, so they are told as what they add */
function told(s: Slot, v: number, hero: number): string {
  const t = expectedTier(hero), n = s === 'blade' || s === 'bow' ? 100 * (tierMul(t + v) / tierMul(t) - 1) : s === 'module' ? 100 * v : v, whole = s === 'coat' ? Math.round(n) : Math.round(n * 10) / 10;
  return `${whole}${s === 'coat' || s === 'boots' ? '' : '%'}`;
}
/** (a blade too far behind its wearer adds nothing at all: said, and not "+0%") */
export const effect = (i: Item, hero: number): string => worth(i, hero) < 1e-6 ? 'No help at your level' : `+${told(slotOf(i), worth(i, hero), hero)} ${MEASURE[slotOf(i)]}`;
/** against what is worn there: an arrow and how much, or that it is the same */
export function against(i: Item, gear: Gear, hero: number): string {
  const s = slotOf(i), now = gear.worn[s], d = better(i, gear, hero);
  if (now?.id === i.id) return '<b class="same">Worn</b>';
  if (!d) return '<b class="same">The same as yours</b>';
  const a = Number.parseFloat(told(s, worth(i, hero), hero)), b = now ? Number.parseFloat(told(s, worth(now, hero), hero)) : 0, n = Math.round(Math.abs(a - b) * 10) / 10, unit = s === 'coat' || s === 'boots' ? '' : '%';
  return `<b class="${d > 0 ? 'up' : 'less'}">${d > 0 ? '▲' : '▼'} ${n}${unit}</b>`;
}
const arrow = (i: Item, gear: Gear, hero: number): string => { const d = better(i, gear, hero); return d > 0 ? '<i class="up">▲</i>' : d < 0 ? '<i class="less">▼</i>' : ''; };
export const thing = (i: Item, gear: Gear, hero: number, more = ''): string => `<button class="thing" data-thing="${i.id}" style="--grade:${GRADES[i.grade].colour}" aria-label="${titleOf(i)}"${more}>${picture(pictureOf(i))}${gear.worn[slotOf(i)]?.id === i.id ? '' : arrow(i, gear, hero)}<small>${i.level}</small></button>`;

/** the card: a name in its grade's colour, the one number, the difference, a line about it */
export function card(i: Item, gear: Gear, hero: number, act = ''): string {
  return `<div class="card" style="--grade:${GRADES[i.grade].colour}"><h4>${titleOf(i)}</h4><p class="does">${effect(i, hero)} ${against(i, gear, hero)}</p><p class="what">${NAMES[slotOf(i)]}, level ${i.level}. ${BASES[i.base].what}</p>${act}</div>`;
}
export const slotsSheet = (gear: Gear, hero: number): string => `<ul class="slots" aria-label="What you wear">${SLOTS.map((s) => { const i = gear.worn[s]; return `<li>${i ? thing(i, gear, hero) : `<span class="thing none" title="${NAMES[s]}">${picture(FADED[s])}</span>`}<em>${NAMES[s]}</em></li>`; }).join('')}</ul>`;

/** the best first: what is better than what is on, then by grade and level */
export const sorted = (gear: Gear, hero: number): Item[] => [...gear.bag].sort((a, b) => Number(better(b, gear, hero) > 0) - Number(better(a, gear, hero) > 0) || b.grade - a.grade || b.level - a.level || b.id - a.id);
export function gridSheet(gear: Gear, hero: number, picked: number | null): string {
  const list = sorted(gear, hero);
  return `<div class="grid">${list.map((i) => thing(i, gear, hero, i.id === picked ? ' aria-pressed="true"' : '')).join('')}${'<span class="thing"></span>'.repeat(ROOM - list.length)}</div>`;
}
export const byId = (gear: Gear, id: number | null): Item | null => (id === null ? null : [...gear.bag, ...Object.values(gear.worn)].find((i) => i?.id === id) ?? null);
/** what a counter pays and asks, for the button on the card */
export const sells = (i: Item): string => `Sell for ${price(i)}`;
export const costs = (i: Item): string => `Buy for ${asks(i)}`;
