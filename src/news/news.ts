// What people say about him, and when they can know it (row R6). A deed is known where it happened at once, next door ten minutes
// later and everywhere after half an hour. Nobody says a line that anybody said within the hour.
//
//   const news = new News(save, near, clock, holds);
//   news.tell('den', 'lower-lanes');            he did it, there
//   news.known('ladder-street');                what they know in that district by now, the newest first
//   news.pick('ladder-street');                 something to say there, or null. It counts as said
import data from '../../story/news.json';
import { hash2 } from '../core/rng';
import { isSaid, type LinesData, type Outside } from '../talk/lines';
import type { Clock } from '../zone/clock';
import { MOST, type Deed, type NewsSave } from '../zone/parts/news';
import type { When } from '../zone/when';

export interface Said { text: string; han?: string; /** its take, by the script's name: mission/scene.line */ voice?: string }
/** one thing to say; more lines than one are an exchange between people who stand together */
export interface Talk { key: string; lines: readonly Said[]; /** only where it happened */ here: boolean; if?: When }
export interface Fact { id: string; /** what he did */ about: string; talks: readonly Talk[]; /** a mission: people stop talking of it some missions later */ mission?: number }
/** [value, what it is] */
export const N = Object.fromEntries(Object.entries(data.guesses.all).map(([k, v]) => [k, (v as [number, string])[0]])) as { readonly [K in keyof typeof data.guesses.all]: number };

const names = import.meta.glob<string>('../../story/quests/m*.json', { eager: true, import: 'name' });
const books = import.meta.glob<LinesData>('../../story/lines/m*.json', { eager: true, import: 'default' });
interface Told { /** said by people anywhere */ away: readonly (string | readonly string[])[]; /** only where it happened */ here: readonly (string | readonly string[])[] }
interface Own { about: string; says: readonly { text: string; here?: boolean }[] }
/** the words before and after a mission are the mission's own: story/lines, scenes street-before and street-after */
function mission(id: string, t: Told, of = 'street-after'): Fact {
  const scene = Object.values(books).find((b) => b.quest === id)?.scenes.find((s) => s.id === of), own = of === 'street-after' ? id : `${id} ${of}`;
  const talk = (ids: string | readonly string[], here: boolean): Talk => {
    const all = (typeof ids === 'string' ? [ids] : ids).map((l) => { const x = scene?.lines.find((s) => 'who' in s && s.id === l) as Outside | undefined; if (!x) throw new Error(`${id} has no street line "${l}"`); return x; });
    return { key: `${own}.${all[0].id}`, lines: all.map(({ id: l, text, han }) => ({ text, voice: `${id}/${of}.${l}`, ...(han && { han }) })), here, ...(all[0].if && { if: all[0].if }) };
  };
  return { id: own, about: `played ${names[`../../story/quests/${id}.json`]} to its end`, mission: Number(id.slice(1)), talks: [...t.away.map((l) => talk(l, false)), ...t.here.map((l) => talk(l, true))] };
}
export const FACTS: ReadonlyMap<string, Fact> = new Map([
  ...Object.entries(data.missions as Record<string, Told>).map(([id, t]) => [id, mission(id, t)] as const),
  ...Object.entries(data.deeds as Record<string, Own>).map(([id, d]) => [id, { id, about: d.about, talks: d.says.map((s, i) => ({ key: `${id}.${i}`, lines: [{ text: s.text }], here: !!s.here })) }] as const),
]);

/** what is said before a mission, of whose beginning no street hears (before.ts), by the mission */
export const BEFORE: ReadonlyMap<string, Fact> = new Map(Object.entries(data.before as Record<string, Told['away']>).map(([id, away]) => [id, { ...mission(id, { away, here: [] }, 'street-before'), about: `is on his way to ${names[`../../story/quests/${id}.json`]}` }]));

/** What the street says of a side story, by its scene ('<story>/street-before'): its own words in their order, one by one, a question together with its answer. Only what anybody in the
 *  street may say: a line of somebody with a name is left out */
export function tale(scene: string, lines: Readonly<Record<string, LinesData>>): Fact | null {
  const [quest, of] = scene.split('/') as [string, string], all = lines[quest]?.scenes.find((s) => s.id === of)?.lines.filter(isSaid).filter((l) => l.how === 'street' && l.who === 'street') ?? []; if (!all.length) return null;
  const talks: (Talk & { lines: Said[] })[] = []; let asks = false;
  for (const { id, text, han, if: when } of all) {
    const line: Said = { text, voice: `${scene}.${id}`, ...(han && { han }) }, was = talks.at(-1);
    if (asks && was && JSON.stringify(was.if) === JSON.stringify(when)) was.lines.push(line); else talks.push({ key: `${scene}.${id}`, lines: [line], here: false, ...(when && { if: when }) }); asks = text.endsWith('?') && !han;
  }
  return { id: scene, about: `had to do with ${quest}`, talks };
}

export interface Heard { deed: Deed; fact: Fact; /** when they heard of it there */ since: number }
export class News {
  /** `near`: the districts next to each. `holds`: is a condition of the story met? */
  constructor(private readonly save: NewsSave, private readonly near: Readonly<Record<string, readonly string[]>>, private readonly clock: Pick<Clock, 'now'>, private readonly holds: (w: When) => boolean = () => true, /** the mission before which they have something to say now */ private readonly soon: () => string | null = () => null, /** the side story whose places he is near: that comes before all else */ private readonly story: () => Fact | null = () => null) {}
  /** how many districts on: 0 the same, 1 next door, 2 any other */
  steps(from: string, to: string): 0 | 1 | 2 { return from === to ? 0 : this.near[from]?.includes(to) || this.near[to]?.includes(from) ? 1 : 2; }
  /** when they hear of it there */
  arrives(d: Deed, place: string): number { return d.at + [0, N.next, N.all][this.steps(d.from, place)]; }
  tell(id: string, from: string, what?: string, at = this.clock.now): void {
    if (!FACTS.has(id)) throw new Error(`nobody has a word for "${id}"`);
    const { deeds } = this.save; deeds.push({ id, at, from, ...(what && { what }) }); if (deeds.length > MOST) deeds.splice(0, deeds.length - MOST);
  }
  /** What they know there by now, the newest first. Of two deeds of one kind they talk about the last one they heard of */
  known(place: string): Heard[] {
    const now = this.clock.now, all = this.save.deeds.flatMap((deed): Heard[] => { const fact = FACTS.get(deed.id), since = this.arrives(deed, place); return fact && since <= now ? [{ deed, fact, since }] : []; }).sort((a, b) => b.since - a.since);
    const last = Math.max(0, ...all.map((h) => h.fact.mission ?? 0)), seen = new Set<string>();
    return all.filter((h) => { if (seen.has(h.fact.id) || (h.fact.mission && h.fact.mission <= last - N.passes)) return false; seen.add(h.fact.id); return true; });
  }
  private due(key: string): boolean {
    const said = this.save.said[key], now = this.clock.now;
    return said === undefined || now - said >= N.again || said > now;
  }
  private free(h: Heard, t: Talk, place: string): boolean {
    return this.due(t.key) && (!t.here || h.deed.from === place) && (!!h.deed.what || !t.lines.some((l) => l.text.includes('{what}'))) && (!t.if || this.holds(t.if));
  }
  /** A local answer has its own hour, starting when the neighbour actually speaks. */
  answer(key: string): boolean {
    if (!this.due(key)) return false;
    this.save.said[key] = this.clock.now;
    return true;
  }
  /** it was broken off: somebody may begin it again */
  unsaid(key: string): void { delete this.save.said[key]; }
  /** Something to say there: about the newest things most of the time. `dice`: 0 to 1 */
  pick(place: string, dice = hash2(Math.floor(this.clock.now * 10), 4409)): { fact: Fact; key: string; lines: Said[]; report?: Readonly<Deed> } | null {
    const { said } = this.save, now = this.clock.now, open = this.known(place).map((h) => ({ h, talks: h.fact.talks.filter((t) => this.free(h, t, place)) })).filter((x) => x.talks.length).slice(0, 3);
    const about = this.story(), of = about?.talks.find((t) => this.free({ deed: { id: about.id, at: now, from: place }, fact: about, since: now }, t, place)); if (of) { said[of.key] = now; return { fact: about!, key: of.key, lines: [...of.lines] }; }
    // (what is about to happen comes in between, in the order it is written, and by itself where nobody has heard of him)
    const next = BEFORE.get(this.soon() ?? ''), then = next && { deed: { id: next.id, at: now, from: place }, fact: next, since: now }, first = then && next.talks.find((t) => this.free(then, t, place));
    // (but what they have only just heard, and nobody has spoken of yet, comes before that)
    const hot = open[0] && now - open[0].h.since < N.next && open[0].talks.length === open[0].h.fact.talks.filter((t) => !t.here || open[0]!.h.deed.from === place).length;
    if (first && !hot && (!open.length || (dice * 13) % 1 < 0.4)) { said[first.key] = now; return { fact: next!, key: first.key, lines: [...first.lines] }; }
    if (!open.length) return null;
    // (the newest half of the time, then the one before it)
    const { h, talks } = open[Math.min(open.length - 1, hot || dice < 0.5 ? 0 : dice < 0.8 ? 1 : 2)], t = talks[Math.floor(dice * 997) % talks.length]!;
    for (const [k, at] of Object.entries(said)) if (now - at >= N.again) delete said[k];
    said[t.key] = now;
    const what = h.deed.what ?? '', put = (text: string): string => { const s = text.replaceAll('{what}', what); return s[0].toUpperCase() + s.slice(1); };
    // Only what this speaker has heard and actually says. A repair known in
    // another district may take half an hour to catch up with this report.
    const report = what && t.lines.some(l => l.text.includes('{what}')) ? h.deed : undefined;
    return { fact: h.fact, key: t.key, lines: t.lines.map((l) => ({ ...l, text: put(l.text) })), ...(report && {report}) };
  }
}

/** How many heads in the city have a cut hat on, by his level: none at 1, one in twenty at 7, as the story has it, one in three at 20 */
export const hats = (level: number): number => N.hats * Math.max(0, Math.min(1, (level - 1) / 19)) ** N.bend;
/** Does this one wear it? Whoever has put it on keeps it on */
export const hatted = (seed: number, level: number): boolean => hash2(seed, 6113) < hats(level);

/** What is wrong with the data, in plain words */
export function faults(facts: Iterable<Fact> = FACTS.values()): string[] {
  const out: string[] = [], keys = new Set<string>(), texts = new Set<string>(); let n = 0;
  for (const f of facts) {
    n++; if (!f.talks.length) out.push(`${f.id}: nobody has a word for it`);
    if (!f.mission && !f.talks.some((t) => !t.here && !t.lines.some((l) => l.text.includes('{what}')))) out.push(`${f.id}: nothing that can be said anywhere, without a name in it`);
    for (const t of f.talks) {
      if (keys.has(t.key)) out.push(`${f.id}: "${t.key}" is there twice`); keys.add(t.key);
      for (const l of t.lines) { if (texts.has(l.text)) out.push(`${f.id}: "${l.text}" is there twice`); texts.add(l.text); if (l.text.split(' ').length > 16) out.push(`${f.id}: "${l.text}" is too long`); }
    }
  }
  if (n !== data.count) out.push(`there are ${n} facts, and the plan has ${data.count}`);
  return out;
}
