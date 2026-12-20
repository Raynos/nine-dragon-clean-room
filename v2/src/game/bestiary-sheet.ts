import type { BestiaryEntry } from '../chapter/bestiary';
import type { FamilyId } from '../foes/data';
import { DISTRICTS } from '../ground/atlas';
import { deed, type DeedId } from '../ui/icons';

const FAMILIES: Record<FamilyId, { name: string; icon: DeedId }> = {
  carp: { name: 'Golden Carp', icon: 'cut' },
  faces: { name: 'Painted Faces', icon: 'throw' },
  visors: { name: 'Visors', icon: 'aim' },
  jiangshi: { name: 'Jiangshi', icon: 'thunder' },
};
const level = (e: BestiaryEntry): string => `Level ${e.level}${e.rank !== 'common' ? ` · ${e.rank[0].toUpperCase()}${e.rank.slice(1)}` : ''}`;
const badge = (e: BestiaryEntry): string => `<span class="foe-badge" aria-hidden="true" style="--foe-ink:#${e.tint.toString(16).padStart(6, '0')}">${deed(FAMILIES[e.family].icon)}</span>`;

export function bestiarySheet(entries: readonly BestiaryEntry[], pick: string | null): string {
  const e = entries.find((cell) => cell.id === pick) ?? entries[0];
  if (!e) return '<section class="bestiary-empty"><h3>Bestiary</h3><p>Enemies you spot or face will appear here.</p></section>';
  const list = entries.map((item) => `<li><button data-enemy="${item.id}" aria-pressed="${e === item}">${badge(item)}<span>${item.name}<small>${level(item)}</small></span></button></li>`).join('');
  const last = e.location === 'train' ? 'Monorail' : e.location ? DISTRICTS[e.location].name : 'Unrecorded';
  const related = e.related.map((r) => `<button data-enemy="${r.id}">${r.name}</button>`).join('');
  return `<section class="bestiary" aria-label="Bestiary">
    <ul class="foe-index" aria-label="Spotted foes">${list}</ul>
    <article class="foe-entry" aria-label="${e.name}">
      <div class="foe-name">${badge(e)}<div><h3>${e.name} <span lang="zh-Hant">${e.zh}</span></h3><small>${FAMILIES[e.family].name} · ${level(e)}</small></div></div>
      <dl><dt>Counter</dt><dd>${e.counter}</dd><dt>Moves</dt><dd>${e.moves.join(' · ')}</dd>
      <dt>Last seen</dt><dd>${last}</dd><dt>Defeated</dt><dd>${e.defeated}</dd><dt>Drop</dt><dd>${e.drop ?? 'Coins, with a chance of gear and parts'}</dd></dl>
      ${related ? `<div class="foe-kin"><h4>Related encounters</h4>${related}</div>` : ''}
    </article>
  </section>`;
}
