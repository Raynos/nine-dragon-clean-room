// The quest log (key J): what he has taken on, what waits for its end and what is over, each with its steps, its place and its pay; one of them he
// follows, and that one stands in the tracker. The second list is the places he knows, with what he has found in each.
import { picture } from '../../ui/icons';
import type { Mmo, Quest, QuestState, Task } from '../state';
import { SHEETS } from './city-map';
import { h } from './dom';
import { Pane, type Act, type Hold, type Row } from './pane';

const HEADS: Record<QuestState, string> = { ready: 'Done: go back for your pay', running: 'Running', new: 'To be had', later: 'Later in the story', done: 'Over' }, ORDER: readonly QuestState[] = ['ready', 'running', 'new', 'later', 'done'];
const KIND: Record<Quest['kind'], string> = { main: 'Main quest', side: 'Side quest', contract: 'Contract', activity: 'Activity', event: 'Event' };

/** a contract, or what a camp has put into the tracker: it has no entry in the log of its own */
const asQuest = (t: Task): Quest => ({ id: t.id, name: t.name, kind: t.kind === 'camp' ? 'side' : t.kind, state: 'running', lines: t.lines, at: t.at ?? null, ...(t.pays ? { pays: t.pays } : {}) });
/** the contract he has chosen, or the one he has here, if there is a place to go for it (the board itself is none) */
const jobOf = (mmo: Mmo): Quest | null => { const all = mmo.tasks.filter((x) => x.kind === 'contract' && x.id !== 'board' && !!x.at), t = all.find((x) => x.id === mmo.job) ?? all[0]; return t ? asQuest(t) : null; };

/** What the tracker shows: the main quest first, whatever he follows, and then the one he has chosen; or else the first that is ready or runs, or his contract.
 *  The way on foot is looked for to these, and to no others (zone/open/road.ts) */
export function tracked(mmo: Mmo): readonly Quest[] {
  const open = mmo.quests.filter((q) => q.state === 'running' || q.state === 'ready'), main = open.find((q) => q.kind === 'main'), rest = open.filter((q) => q !== main), job = jobOf(mmo), one = (job?.id === mmo.job ? job : null) ?? rest.find((q) => q.id === mmo.followed) ?? rest.find((q) => q.state === 'ready') ?? rest[0] ?? job ?? undefined;
  return [main, one].filter((q) => q !== undefined);
}
/** the one he follows: what he has chosen, or the first of those */
export const followed = (mmo: Mmo): Quest | null => { const all = tracked(mmo); return all.find((q) => q.id === mmo.job) ?? all.find((q) => q.id === mmo.followed) ?? all[0] ?? null; };
export const asTask = (q: Quest): Task => ({ id: q.id, kind: q.kind === 'main' || q.kind === 'contract' ? q.kind : 'side', name: q.name, at: q.at ?? null, lines: q.state === 'ready' ? [{ text: q.from ? `Go back to ${q.from}` : 'Go back for your pay' }] : q.lines });

export class QuestPane extends Pane {
  constructor(private readonly mmo: Mmo, still: Hold, closes: () => readonly string[]) { super('Quest log', still, closes); this.root.classList.add('quests'); this.head.textContent = 'Quest log'; }
  /** a contract that stands in the tracker by itself */ private told(id: string): boolean { return !this.mmo.quests.some((q) => q.id === id) && this.mmo.tasks.some((t) => t.id === id); }
  /** the quests, and what the camps and contracts have put into the tracker */
  private get all(): readonly Quest[] { const { quests, tasks } = this.mmo; return [...quests, ...tasks.filter((t) => !quests.some((q) => q.id === t.id)).map(asQuest)]; }
  /** where it goes on now: the district its goal lies in. (The mission that waits for him said 'Nine Dragon', and that is everywhere) */
  private where(q: Quest): string | undefined { const id = q.at && this.mmo.city?.find?.(q.at); return (id && SHEETS[id]?.name) || q.area; }
  protected names(): readonly string[] { return this.mmo.areas.length ? ['Quests', 'Places'] : ['Quests']; }
  protected empty(): string { return 'Nothing taken on yet. Whoever has work for you has a gold mark over his head and on the map.'; }
  protected rows(): readonly Row[] {
    const { mmo } = this; if (this.tab === 1) return mmo.areas.map((a) => { const have = a.found.reduce((n, f) => n + f.have, 0), of = a.found.reduce((n, f) => n + f.of, 0); return { id: a.id, cls: a.id === mmo.area?.id ? 'in' : '', el: [h('div', '', h('b', '', a.name), ...(a.under ? [h('small', '', a.under)] : [])), ...(of ? [h('span', '', `${have}/${of}`)] : [])] }; });
    const now = followed(mmo)?.id, all = this.all; const parts: readonly (readonly [string, readonly Quest[]])[] = [[KIND.main, all.filter((q) => q.kind === 'main')], ...ORDER.map((s) => [HEADS[s], all.filter((q) => q.state === s && q.kind !== 'main')] as const)];
    return parts.flatMap(([head, quests]) => quests.map((q, i) => ({ id: q.id, cls: `${q.state}${q.id === now ? ' here' : ''}`, ...(i ? {} : { head }), el: [h('div', '', h('b', '', q.name), h('small', '', this.where(q) ?? KIND[q.kind])), ...(q.level ? [h('span', '', `Level ${q.level}`)] : [])] })));
  }
  protected about(id: string): { el: readonly (Node | string)[]; acts: readonly Act[] } {
    const { mmo } = this; if (this.tab === 1) {
      const a = mmo.areas.find((x) => x.id === id)!; return { el: [h('strong', '', a.name), ...(a.levels ? [h('small', '', a.levels[0] === a.levels[1] ? `Level ${a.levels[0]}` : `Levels ${a.levels[0]} to ${a.levels[1]}`)] : []), ...(a.under ? [h('p', 'dim', a.under)] : []), ...a.found.map((f) => { const bar = h('i'); bar.style.transform = `scaleX(${f.of ? f.have / f.of : 0})`; return h('div', `mmo-found-of${f.have >= f.of ? ' all' : ''}`, h('span', '', f.word), h('b', '', `${f.have} of ${f.of}`), h('u', '', bar)); })], acts: [] };
    }
    const q = this.all.find((x) => x.id === id)!, open = q.state === 'running' || q.state === 'ready', on = followed(mmo)?.id === id, thing = q.pays?.thing, coin = h('i'), art = h('i', `mmo-thing q${thing?.quality ?? 0}`); coin.innerHTML = picture('coins'); if (thing) art.innerHTML = picture(thing.picture);
    const pays = [...(q.pays?.xp ? [h('span', 'mmo-price xp', `${q.pays.xp.toLocaleString('en')} XP`)] : []), ...(q.pays?.coins ? [h('span', 'mmo-price', coin, q.pays.coins.toLocaleString('en'))] : []), ...(thing ? [h('span', `mmo-price q${thing.quality}`, art, thing.name)] : [])];
    return {
      el: [h('strong', '', q.name), h('small', '', [KIND[q.kind], q.from ? `from ${q.from}` : '', this.where(q) ?? ''].filter(Boolean).join(', ')), ...(q.about ? [h('p', '', q.about)] : []), h('ul', '', ...(q.state === 'ready' ? asTask(q).lines : q.lines).map((l) => h('li', l.done ? 'done' : '', l.text, ...(l.of !== undefined ? [h('b', '', `${l.have ?? 0}/${l.of}`)] : [])))), ...(pays.length ? [h('div', 'mmo-pays', ...pays)] : [])],
      acts: open && (!this.told(id) || (q.kind === 'contract' && q.at)) ? [{ word: 'Follow', not: on ? 'You follow this' : null, does: () => { if (this.told(id)) { mmo.job = id; return; } mmo.job = null; mmo.followed = id; mmo.follows?.(id); } }, ...(q.drop ? [{ word: 'Give up', does: () => { q.drop!(); mmo.fresh?.(); } }] : [])] : [],
    };
  }
}
