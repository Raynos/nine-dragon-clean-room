// The quest log (key J): what he has taken on, what waits for its end and what is over, each with its steps, its place and its pay; one of them he
// follows, and that one stands in the tracker. The second list is the places he knows, with what he has found in each.
import type { Vec } from '../../core/hook';
import { picture } from '../../ui/icons';
import type { Mmo, Quest, QuestState, Task } from '../state';
import { SHEETS } from './city-map';
import { h } from './dom';
import { Pane, type Act, type Hold, type Row } from './pane';

const HEADS: Record<QuestState, string> = { ready: 'Done: go back for your pay', running: 'Running', new: 'To be had', later: 'Later in the story', done: 'Over' }, ORDER: readonly QuestState[] = ['ready', 'running', 'new', 'later', 'done'];
const KIND: Record<Quest['kind'], string> = { main: 'Main quest', side: 'Side quest', contract: 'Contract', activity: 'Activity', event: 'Event' };

/** a contract, or what a camp has put into the tracker: it has no entry in the log of its own */
const asQuest = (t: Task): Quest => ({ id: t.id, name: t.name, kind: t.kind === 'camp' ? 'side' : t.kind, state: t.id === 'board' ? 'new' : 'running', lines: t.lines, at: t.at ?? null, ...(t.pays ? { pays: t.pays } : {}), ...(t.area ? { area: t.area } : {}) });
/** A board, an offer or another accepted job can never stand in for his selection. */
const jobOf = (mmo: Mmo): Quest | null => {
  const t = mmo.tasks.find(x => x.kind === 'contract' && x.id !== 'board' && x.id === mmo.job);
  return t ? asQuest(t) : null;
};

/** His chosen job or story comes first, with the main quest underneath. The main quest takes priority while playing it or standing at its next step. */
export function tracked(mmo: Mmo): readonly Quest[] {
  const open = mmo.quests.filter((q) => q.kind !== 'contract' && (q.state === 'running' || q.state === 'ready' || (q.state === 'new' && q.id === mmo.followed && !!q.at))), main = open.find((q) => q.kind === 'main'), rest = open.filter((q) => q !== main);
  const his = jobOf(mmo) ?? rest.find((q) => q.id === mmo.followed && !q.rests), one = his ?? rest.find((q) => q.state === 'ready') ?? rest.find((q) => q.state !== 'new' && !q.away);
  return (his && !mmo.leads ? [one, main] : [main, one]).filter((q) => q !== undefined);
}
/** the one the arrow leads to: the first of those */
export const followed = (mmo: Mmo): Quest | null => tracked(mmo)[0] ?? null;
/** m from where the main quest goes on: so near it stands first again, until he is so far away; on the same floor */ const GROUND = { near: 10, far: 16, floor: 3 } as const;
export const leads = (at: Vec | null, him: Vec, was: boolean): boolean => !!at && Math.abs(at.y - him.y) < GROUND.floor && Math.hypot(at.x - him.x, at.z - him.z) < (was ? GROUND.far : GROUND.near);
export const asTask = (q: Quest): Task => ({ id: q.id, kind: q.kind === 'main' || q.kind === 'contract' ? q.kind : 'side', name: q.name, at: q.at ?? null, lines: q.state === 'ready' ? [{ text: q.from ? `Go back to ${q.from}` : 'Go back for your pay' }] : q.lines });

interface Entry { text: string; place: string }

export class QuestPane extends Pane {
  private recent: readonly Entry[] = [];
  private away: readonly Task[] = [];
  private visit = 0;
  protected override opens(): void {
    this.recent = this.history();
    const visit = ++this.visit;
    void this.mmo.otherJobs?.().then(tasks => {
      if (this.on && this.visit === visit && tasks.length) { this.away = tasks; this.fill(); }
    });
  }
  protected override shuts(): void { this.recent = []; this.away = []; }
  constructor(private readonly mmo: Mmo, still: Hold, closes: () => readonly string[], private readonly history: () => readonly Entry[] = () => []) { super('Quest log', still, closes); this.root.classList.add('quests'); this.head.textContent = 'Quest log'; }
  /** a contract that stands in the tracker by itself */ private told(id: string): boolean { return !this.mmo.quests.some((q) => q.id === id) && this.mmo.tasks.some((t) => t.id === id); }
  /** the quests, and what the camps and contracts have put into the tracker */
  private get all(): readonly Quest[] {
    const { quests, tasks } = this.mmo, seen = new Set(quests.map(q => q.id)), all = [...quests];
    for (const t of [...tasks, ...this.away]) if (!seen.has(t.id)) { seen.add(t.id); all.push(asQuest(t)); }
    return all;
  }
  /** where it goes on now: the district its goal lies in. (The mission that waits for him said 'Nine Dragon', and that is everywhere) */
  private where(q: Quest): string | undefined {
    if (q.kind === 'contract' && q.area) return q.area;
    const id = q.at && this.mmo.city?.find?.(q.at);
    return (id && SHEETS[id]?.name) || q.area;
  }
  protected names(): readonly string[] { return this.mmo.areas.length ? ['Quests', 'Places', 'History'] : ['Quests', 'History']; }
  protected empty(): string { if (this.names()[this.tab] === 'History') return 'Your rewards and discoveries this visit will appear here.'; return 'Nothing taken on yet. Whoever has work for you has a gold mark over his head and on the map.'; }
  protected rows(): readonly Row[] {
    if (this.names()[this.tab] === 'History') return this.recent.map(({ text, place }, i) => ({
      id: String(i), el: [h('div', '', h('b', '', text), ...(place ? [h('small', '', place)] : []))],
    }));
    const { mmo } = this; if (this.tab === 1) return mmo.areas.map((a) => { const have = a.found.reduce((n, f) => n + f.have, 0), of = a.found.reduce((n, f) => n + f.of, 0); return { id: a.id, cls: a.id === mmo.area?.id ? 'in' : '', el: [h('div', '', h('b', '', a.name), ...(a.under ? [h('small', '', a.under)] : [])), ...(of ? [h('span', '', `${have}/${of}`)] : [])] }; });
    const now = followed(mmo)?.id, all = this.all; const parts: readonly (readonly [string, readonly Quest[]])[] = [[KIND.main, all.filter((q) => q.kind === 'main')], ...ORDER.map((s) => [HEADS[s], all.filter((q) => q.state === s && q.kind !== 'main')] as const)];
    return parts.flatMap(([head, quests]) => quests.map((q, i) => ({ id: q.id, cls: `${q.state}${q.id === now ? ' here' : ''}`, ...(i ? {} : { head }), el: [h('div', '', h('b', '', q.name), h('small', '', this.where(q) ?? KIND[q.kind])), ...(q.level ? [h('span', '', `Level ${q.level}`)] : [])] })));
  }
  protected about(id: string): { el: readonly (Node | string)[]; acts: readonly Act[] } {
    if (this.names()[this.tab] === 'History') {
      const { text, place } = this.recent[Number(id)]!;
      return { el: [h('strong', '', place || 'This visit'), h('p', '', text)], acts: [] };
    }
    const { mmo } = this; if (this.tab === 1) {
      const a = mmo.areas.find((x) => x.id === id)!; return { el: [h('strong', '', a.name), ...(a.levels ? [h('small', '', a.levels[0] === a.levels[1] ? `Level ${a.levels[0]}` : `Levels ${a.levels[0]} to ${a.levels[1]}`)] : []), ...(a.under ? [h('p', 'dim', a.under)] : []), ...a.found.map((f) => { const bar = h('i'); bar.style.transform = `scaleX(${f.of ? f.have / f.of : 0})`; return h('div', `mmo-found-of${f.have >= f.of ? ' all' : ''}`, h('span', '', f.word), h('b', '', `${f.have} of ${f.of}`), h('u', '', bar)); })], acts: [] };
    }
    const q = this.all.find((x) => x.id === id)!, open = q.state === 'running' || q.state === 'ready', on = followed(mmo)?.id === id, thing = q.pays?.thing, coin = h('i'), art = h('i', `mmo-thing q${thing?.quality ?? 0}`); coin.innerHTML = picture('coins'); if (thing) art.innerHTML = picture(thing.picture);
    const pays = [...(q.pays?.xp ? [h('span', 'mmo-price xp', `${q.pays.xp.toLocaleString('en')} XP`)] : []), ...(q.pays?.coins ? [h('span', 'mmo-price', coin, q.pays.coins.toLocaleString('en'))] : []), ...(thing ? [h('span', `mmo-price q${thing.quality}`, art, thing.name)] : [])];
    const actions = (): Act[] => {
      if (q.kind === 'contract') {
        if (q.accept) return [{ word: 'Accept', does: () => { if (q.accept!()) this.turn(false); } }, { word: 'Not now', does: () => this.turn(false) }];
        if (!open || id === 'board') return [];
        const selected = mmo.job === id;
        return [{ word: selected ? 'Stop tracking' : 'Track', does: () => mmo.chooseJob(selected ? null : id) }];
      }
      const follow = (): void => { mmo.chooseJob(null); mmo.followed = id; mmo.follows?.(id); };
      if (q.state === 'new') return q.rests ? [] : [{ word: 'Show the way', not: mmo.followed === id && !mmo.job ? 'The arrow leads there' : null, does: follow }];
      if (!open || this.told(id)) return [];
      return [{ word: 'Follow', not: on && !mmo.job ? 'You follow this' : null, does: follow },
        ...(q.drop ? [{ word: 'Give up', does: () => { q.drop!(); mmo.fresh?.(); } }] : [])];
    };
    return {
      el: [h('strong', '', q.name), h('small', '', [KIND[q.kind], q.from ? `from ${q.from}` : '', this.where(q) ?? ''].filter(Boolean).join(', ')), ...(q.about ? [h('p', '', q.about)] : []), h('ul', '', ...(q.state === 'ready' ? asTask(q).lines : q.lines).map((l) => h('li', l.done ? 'done' : '', l.text, ...(l.of !== undefined ? [h('b', '', `${l.have ?? 0}/${l.of}`)] : [])))), ...(pays.length ? [h('div', 'mmo-pays', ...pays)] : [])],
      acts: actions(),
    };
  }
}
