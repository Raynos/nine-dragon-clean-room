// Notices what he does that people would talk about, out of what is kept anyway: quests, heads, races, levels. Whoever builds one of
// those need not think of the news. What happens in a home is told by the home itself (homeNews).
import type { Happened, House } from '../enter/house';
import type { Arenas } from '../zone/parts/arena';
import type { Homes } from '../zone/parts/homes';
import type { NewsSave } from '../zone/parts/news';
import type { Night } from '../zone/parts/night';
import type { Person } from '../zone/parts/person';
import type { Races } from '../zone/parts/races';
import type { Won } from '../zone/parts/won';
import type { Clock } from '../zone/clock';
import { FACTS, N, type News } from './news';

/** the parts of the save that are looked at. `over`: the quests he has played to an end */
export interface Kept { won: Won; homes: Homes; races: Races; arena: Arenas; night: Night; person: Person; over: () => readonly { id: string; kind: string }[]; /** what people call a head, a camp or a rare */ name?: (id: string) => string | undefined }
/** what there was to tell of him at one moment: [what it is, the fact, the name in it] */
function deeds(k: Kept): Map<string, readonly [fact: string, what?: string]> {
  const m = new Map<string, readonly [string, string?]>(), { won, person, night } = k, named = (id: string): string | undefined => k.name?.(id);
  for (const q of k.over()) m.set(`q ${q.id}`, [q.kind === 'main' ? q.id : 'errand']);
  for (const id of won.heads) m.set(`h ${id}`, ['head', named(id)]); for (const id of won.camps) m.set(`c ${id}`, ['camp', named(id)]); for (const id of won.rares) m.set(`r ${id}`, ['rare', named(id)]);
  for (let n = N.finds; n <= won.finds.length; n += N.finds) m.set(`f ${n}`, ['find']);
  for (const id of k.homes.own) m.set(`o ${id}`, ['flat']);
  // (a better time is a new deed)
  for (const [id, s] of Object.entries(k.races.best)) m.set(`s ${id} ${s}`, ['race']);
  for (const [id, n] of Object.entries(k.arena.best)) if (n >= N.waves && FACTS.has(`floor-${id}`)) m.set(`a ${id} ${n}`, [`floor-${id}`]);
  if (Math.abs(night.net) >= N.purse) m.set(`n ${night.day} ${night.net > 0}`, [night.net > 0 ? 'tables-won' : 'tables-lost']);
  for (const level of [10, 20]) if (person.level >= level) m.set(`l ${level}`, [`level-${level}`]);
  return m;
}
export class Watch {
  private had: Set<string>; private wait = 0; private readonly save: NewsSave;
  private keeps(all: ReadonlySet<string>): void { this.save.had = [...all]; }
  constructor(private readonly kept: Kept, private readonly news: News, save: NewsSave, clock: Pick<Clock, 'now'>, place: string) {
    const now = deeds(kept); this.had = new Set(save.had ?? now.keys());
    // a save from before there was news: all he had done by then has long gone round
    if (save.since === null) { for (const [id, what] of now.values()) if (FACTS.has(id)) news.tell(id, place, what, clock.now - N.all); save.since = clock.now; this.had = new Set(now.keys()); }
    this.save = save; this.keeps(this.had);
  }
  /** once a tick; `place`: the district he is in. True: there is something new to tell */
  tick(dt: number, place: string): boolean {
    if ((this.wait -= dt) > 0) return false; this.wait = 0.5;
    let news = false; const now = deeds(this.kept); for (const [key, [id, what]] of now) if (!this.had.has(key)) { news = true; if (FACTS.has(id)) this.news.tell(id, place, what); }
    if (news || now.size !== this.had.size) { this.had = new Set(now.keys()); this.keeps(this.had); } return news;
  }
}
/** What happens in a home, told to the district it lies in. What the girl whispers is told to nobody */
export function homeNews(house: House, news: News, place: string): void {
  let worth: string | undefined, put = false;
  house.on((h: Happened) => {
    // (they know a theft when they have seen it, or when they come home and find him with it)
    if (h.type === 'says' && house.home.says.some((s) => s.on === 'theft' && s.text === h.say.text)) { worth = house.home.owned.find((x) => x.id === house.memory.taken.at(-1)?.id)?.name; news.tell(house.memory.thefts > 1 ? 'robbed-twice' : 'robbed', place, worth); }
    else if (h.type === 'gave' && h.seen && !put && house.mood !== 'guards') news.tell('gave-back', place, h.thing.name);
    else if (h.type === 'paid') news.tell('paid-up', place);
    else if (h.type === 'drank') news.tell('sat-with', place);
    else if (h.type === 'thrownOut') { if (!put) news.tell('put-out', place); put = true; }
    else if (h.type === 'enters') put = false;
    else if (h.type === 'says' && house.home.says.some((s) => s.on === 'beaten' && s.text === h.say.text)) news.tell('den', place);
  });
}
