// The bag and what is worn, as a page: five slots beside the Courier, a grid of what was found with the grade in each
// edge, and a card that says what a thing does and how much better or worse that is than what is on. The counter
// (game/counter.ts) lays things out the same way.
import { expectedTier, tierMul } from '../combat/balance';
import type { WeaponId } from '../combat/data';
import { newProgress, type ProgressSave } from './progress';
import { fitting } from './loadout';
import { picture, type PictureId } from '../ui/icons';
import { asks, BASES, better, canDiscard, GRADES, perkOf, pictureOf, price, ROOM, salvageYield, SLOTS, slotOf, titleOf, worth, type Gear, type Item, type Slot } from './items';

export const NAMES: Record<Slot, string> = { blade: 'Melee', bow: 'Ranged', coat: 'Coat', boots: 'Boots', module: 'Module' };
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
const arrow = (i: Item, gear: Gear, hero: number, p?: ProgressSave, drawn?: WeaponId): string => { const d = p ? fitting(i,gear,p,drawn).delta : better(i, gear, hero); return d > 0 ? '<i class="up">▲</i>' : d < 0 ? '<i class="less">▼</i>' : ''; };
export const thing = (i: Item, gear: Gear, hero: number, more = '', p?: ProgressSave, drawn?: WeaponId): string => `<button class="thing" data-thing="${i.id}" style="--grade:${GRADES[i.grade].colour}" title="${titleOf(i)}" aria-label="${titleOf(i)}, level ${i.level}"${more}>${picture(pictureOf(i))}${gear.worn[slotOf(i)]?.id === i.id ? '' : arrow(i, gear, hero, p, drawn)}<small>${i.level}</small></button>`;

/** The counter and bag use the same comparison, even when a special
 * property, rather than the colour or the grade, is the reason to change. */
export function comparison(i: Item, gear: Gear, p: ProgressSave, drawn?: WeaponId): string {
  const { current, label, from, to, delta, unit } = fitting(i,gear,p,drawn);
  const wearing = current?.id === i.id, existing = current && perkOf(current), perk = perkOf(i);
  const change = delta > 0 ? 'up' : delta < 0 ? 'less' : 'same';
  const amount = delta ? (delta>0?'+':'−') + Math.abs(delta) + (unit?' pp':'') : 'Same';
  const loses = existing && !wearing && existing !== perk;
  return `<div class="compare-loadout" aria-live="polite">
    <div class="measure"><span>${label}</span>${wearing ? '<b>Worn</b>' : `<b class="${change}"${unit&&delta?' title="Percentage points"':''}>${amount}</b>`}</div>
    <div class="outcome"><strong>${from}${unit}</strong>${wearing ? '' : ` <span aria-label="would become">⟶</span> <strong class="${change}">${to}${unit}</strong>`}</div>
    ${wearing?'':`<p class="replaced">Now · ${current ? titleOf(current) : 'Empty slot'}</p>`}
    ${perk?`<p class="special">${perk}</p>`:''}
    ${loses?`<p class="lost"><b>Lose</b> · ${existing}</p>`:''}
  </div>`;
}

export function card(i: Item, gear: Gear, hero: number, act = '', p: ProgressSave = {...newProgress(),level:hero}, drawn?: WeaponId): string {
  return `<article class="card" style="--grade:${GRADES[i.grade].colour}">
    <div class="chosen">${picture(pictureOf(i))}<div><span class="grade">${NAMES[slotOf(i)]} &nbsp;·&nbsp; Level ${i.level}${canDiscard(i)?'':' &nbsp;·&nbsp; Unique'}</span>
    <h4>${titleOf(i)}</h4></div></div>
    ${comparison(i,gear,p,drawn)}
    <p class="does">${effect(i,hero)}</p>
    <p class="what">${BASES[i.base].what}</p>${act ? `<div class="decision">${act}</div>` : ''}
  </article>`;
}
export function slotsSheet(gear: Gear, hero: number, picked: number|null = null): string {
  return `<ul class="slots" aria-label="What you wear">${SLOTS.map(s=>{
    const i = gear.worn[s];
    const cell = i ? thing(i,gear,hero,i.id===picked?' aria-pressed="true"':'') :
      `<span class="thing none" aria-label="${NAMES[s]}, empty">${picture(FADED[s])}</span>`;
    return `<li>${cell}<em>${NAMES[s]}</em></li>`;
  }).join('')}</ul>`;
}

export type Filter = Slot | 'all';
export function bagFilters(filter: Filter): string {
  return `<div class="gear-filters" role="group" aria-label="Show items for">${(['all',...SLOTS] as const).map(s=>
    `<button type="button" data-filter="${s}" aria-pressed="${filter===s}">${s==='all'?'All':NAMES[s]}</button>`
  ).join('')}</div>`;
}

/** the best first: what is better than what is on, then by grade and level */
export const sorted = (gear: Gear, hero: number): Item[] => [...gear.bag].sort((a, b) => Number(better(b, gear, hero) > 0) - Number(better(a, gear, hero) > 0) || b.grade - a.grade || b.level - a.level || b.id - a.id);
export function gridSheet(gear: Gear, hero: number, picked: number | null, filter: Filter = 'all', p?: ProgressSave, drawn?: WeaponId): string {
  const list = sorted(gear, hero).filter(i=>filter==='all'||slotOf(i)===filter);
  if (filter !== 'all' && !list.length) return `<p class="empty">No spare ${NAMES[filter].toLowerCase()} gear. Choose All to see the whole bag.</p>`;
  const capacity = filter==='all'?ROOM:list.length;
  return `<div class="grid">${list.map((i) => thing(i, gear, hero, i.id === picked ? ' aria-pressed="true"' : '',p,drawn)).join('')}${'<span class="thing"></span>'.repeat(Math.max(0,capacity-list.length))}</div>`;
}
export const byId = (gear: Gear, id: number | null): Item | null => (id === null ? null : [...gear.bag, ...gear.claimBox, ...Object.values(gear.worn)].find((i) => i?.id === id) ?? null);
export function claimSheet(gear: Gear, hero: number, picked: number | null, p?: ProgressSave, drawn?: WeaponId): string {
  if (!gear.claimBox.length) return '';
  const tip = gear.bag.length < ROOM ? 'Select a reward to move it into your bag.' : 'Make room by wearing, selling or recycling an item.';
  return `<section class="claims"><h3>Claim box · ${gear.claimBox.length}</h3><p>${tip}</p><div class="grid">${gear.claimBox
    .map((i) => thing(i, gear, hero, i.id === picked ? ' aria-pressed="true"' : '',p,drawn)).join('')}</div></section>`;
}
export function actions(i: Item, gear: Gear, confirming: boolean): string {
  if (gear.claimBox.includes(i)) return gear.bag.length < ROOM
    ? '<button class="main" data-do="claim">Move to bag</button>'
    : '<button class="main" disabled>Bag full</button>';
  if (!gear.bag.includes(i)) return '<button class="main equipped" disabled>Equipped</button>';
  const wear = '<button class="main" data-do="wear">Wear it</button>';
  if (!canDiscard(i)) return wear;
  const n = salvageYield(i), parts = n === 1 ? '1 part' : `${n} parts`;
  // Opposite positions prevent a double tap from destroying an item.
  return '<div class="item-actions">' + (confirming
    ? `<button class="confirm" data-do="recycle">Get ${parts}</button><button data-do="keep">Keep</button>`
    : `${wear}<button data-do="ask-recycle" aria-label="Recycle for ${parts}">Recycle</button>`) + '</div>';
}
/** what a counter pays and asks, for the button on the card */
export const sells = (i: Item): string => `Sell for ${price(i)}`;
export const costs = (i: Item): string => `Buy for ${asks(i)}`;
