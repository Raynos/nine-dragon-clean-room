// What the MMO round the story tells the screen: one board a page. Whoever makes something true (levels, loot, camps, contracts: MMO PLAY)
// writes it here; whoever draws it (MMO HUD, src/mmo/hud/) reads it once a picture and listens to `on`. Nothing here is ever a stand-in:
// what nobody has written is null or empty, and then the screen does not show it.
//
// Not in here, because the screen reads it straight from the fight: health, stamina, cooldowns, the foes with their names, levels, health
// and stagger, the damage done (fight.on 'hit' and 'hurt').
import type { Vec } from '../core/hook';
import type { DeedId, PictureId } from '../ui/icons';

/** worn white, green, blue, purple (game/items.ts, Grade 0 to 3) */
export type Quality = 0 | 1 | 2 | 3;

/** a pin on the round map and the big one. Foes are not marks: the map finds them in the fight */
export interface Mark {
  id: string; kind: 'goal' | 'giver' | 'board' | 'shop' | 'food' | 'activity' | 'view' | 'mission' | 'camp' | 'elite' | 'boss' | 'rare' | 'door' | 'friend' | 'loot' | 'stop';
  at: Vec; name?: string; level?: number;
  /** a camp that is empty now: s until they are back */ back?: number;
  /** somebody with a quest: he has one to give, it is running, or he waits for its end */ quest?: QuestState;
  /** his sign hangs in the picture as well, so far over `at` (m). Left out: over 2.15 for people, camps have none. Null: only on the maps */ over?: number | null;
  /** he has been there or has found it already: drawn pale. A boss: beaten, drawn with a tick */ done?: boolean;
  /** a boss who is still too strong for him: grey */ pale?: boolean; /** the district he keeps: the whole city's map shows him there */ district?: string;
  /** shown on the round map's rim when it is further away than the map reaches */ rim?: boolean;
}
/** 'new': to be had here; 'running'; 'ready': all done, back to whoever gave it; 'done': over */
export type QuestState = 'new' | 'running' | 'ready' | 'done' | /** it waits for the main quest */ 'later';
/** One quest in the log (key J). `main`: the story's own; there is one at a time, and it stands first, in the tracker too */
export interface Quest {
  id: string; name: string; kind: 'main' | 'side' | 'contract' | 'activity' | 'event'; state: QuestState; /** a mission is played on its ground: it is not to be followed until that is over */ rests?: boolean; /** begun, and it goes on in another district: in the log, and in the tracker only if he follows it */ away?: true; /** who gave it, and where */ from?: string; area?: string;
  /** what it is about, in the story's own words */ about?: string; lines: Task['lines']; /** where he has to go now */ at?: Vec | null; level?: number;
  pays?: { xp?: number; coins?: number; thing?: { name: string; quality: Quality; picture: PictureId } };
  /** A local contract in a street without a board. Acceptance never changes the chosen goal. */ accept?(): boolean;
  /** he gives it up. Left out: he can't */ drop?(): void;
}
/** One place with a name. `found`: what there is to be found in it, counted: { word: 'Viewpoints', have: 1, of: 4 } */
export interface Area { id: string; name: string; under?: string; /** a part with a name of its own: what is said of its district's gangs holds for it */ in?: string; /** its own gangs keep their levels, though its district's don't */ fixed?: true; levels?: readonly [number, number]; found: readonly { word: string; have: number; of: number }[] }
/** One thing on a shop's shelf. `slot`, `level`, `quality`, `better` and `than` as in Thing, if it is something to wear */
export interface Offer {
  id: string; name: string; picture: PictureId; price: number; does: string; about?: string; quality?: Quality; slot?: Thing['slot']; level?: number; better?: -1 | 0 | 1; than?: string;
  /** how many there are; left out: as many as he wants */ left?: number; /** why he can't have it just now: 'Level 4', 'Sold out'. Too few coins the window sees by itself */ not?: string | null;
  /** it is his by now and lies in the bag: this puts it on. Left out: it is not his, or he wears it. False: it did not happen */ wear?(): boolean;
}
/** A shop, while its window is open. The screen draws it and asks; whoever owns the shop does it, pays, saves, and writes `stock` anew */
export interface Shop {
  id: string; name: string; /** who stands behind it: a name of story/people.json for a face */ keeper?: string; word?: string; stock: readonly Offer[];
  /** false: it did not happen */ buy(id: string): boolean;
  /** what he would get for a thing out of his bag, and the sale. Left out: this shop buys nothing */ worth?(id: number): number; sell?(id: number): boolean;
  /** it takes scrap too, at so many coins each. Left out: it does not */ scrap?: { each: number; sell(n: number): boolean };
  /** Exact sales still held for him, newest first. Keys identify sales, even on resale of the same piece. */
  buyback?: { readonly stock: readonly Offer[]; buy(id: string): boolean };
  /** a smith: what the next step of a thing costs and gives (worn or in the bag), null: it can't go further; and doing it */ improve?: { cost(id: number): { coins: number; parts: number; does: string } | null; do(id: number): boolean };
  /** Leave the counter to practise with the smith, even if the shelf is empty. */ practice?: { word: string; start(): void };
  /** the window has been shut, and `mmo.shop` is null again */ left?(): void;
}
/** Something he has on him for a while */
export interface Buff { id: string; name: string; deed: DeedId; /** s that are left, of how many; null: until something ends it */ left: number | null; of: number | null; /** it harms him */ bad?: boolean }
/** One thing in the quest tracker beside the main goal */
export interface Task { id: string; kind: 'main' | 'side' | 'contract' | 'camp' | 'event'; name: string; lines: { text: string; have?: number; of?: number; done?: boolean; /** too strong for him still: it stands in red */ above?: boolean; /** not what to do, but why: small under it */ why?: boolean }[]; /** where it is: the tracker says how far */ at?: Vec | null; /** where the job is done, when at is only a way there */ area?: string; /** what it pays */ pays?: { xp?: number; coins?: number } }
/** One slot of the action bar beside what his hands can do: a thing to eat or to throw */
export interface Item { id: string; name: string; picture: PictureId; count: number; /** 0 ready, 1 just used */ wait?: number; key?: string }

/** One thing he found, as the bag shows it */
export interface Thing {
  id: number; name: string; quality: Quality; picture: PictureId; slot: 'blade' | 'bow' | 'coat' | 'boots' | 'module'; level: number;
  /** A story reward he must keep. */ protected?: boolean;
  /** what it is worth: '+4 health' */ does: string; /** where it was got, or what it is made of */ about: string;
  /** in the bag: against what he wears there, 1 better, 0 the same, -1 worse, and in words: '3% more damage' */ better?: -1 | 0 | 1; than?: string;
}

/** something has just happened, once */
export type Note =
  | { type: 'xp'; amount: number; /** 'Docker', 'Contract: Clear the lane' */ from?: string; /** where it came from, for a number that flies up there */ at?: Vec }
  | { type: 'coins'; amount: number; from?: string }
  | { type: 'loot'; name: string; count?: number; quality: Quality; picture?: PictureId }
  | { type: 'level'; level: number; /** what he can do now that he could not before: 'Rising Cut' */ gives: readonly string[] }
  | { type: 'zone'; name: string; under?: string; /** the levels of its foes */ levels?: readonly [number, number]; /** far above him, a few levels above him, or cut down to one above him or to his own level (hud/city-map.ts, `foesOf`) */ foes?: 'far' | 'above' | 'bites' | 'meets' | null }
  | { type: 'task'; name: string; what: 'new' | 'done' | 'failed' | /** a side story whose next part comes only after a mission */ 'rests'; /** left out: a job from the board */ of?: 'mission' | 'story' }
  | { type: 'found'; name: string; /** 'Viewpoint', and how many of them he has now */ word: string; have?: number; of?: number }
  | { type: 'say'; text: string }
  /** he was down in the free city, and stands again */
  | { type: 'beaten' };

/** A stop he can travel to from any other, once he has walked up to it. `at`: in the whole city's metres */
export interface Stop { id: string; name: string; /** the district's folder */ district: string; at: { x: number; z: number }; /** one goes there by train */ train?: boolean; /** he stands at it */ here?: boolean }
/** What the map of the whole city shows of the game (src/mmo/hud/city-map.ts); the outlines and names are data */
export interface City {
  /** the districts that are open, by their folders */ open: readonly string[]; /** has he finished that quest? */ done(quest: string): boolean;
  /** `floor`: of the map, 0 the highest; `facing` as his own */ him: { x: number; z: number; floor: number; facing: number; district: string | null } | null;
  /** where the main quest goes on */ goal: { district: string; name: string; at?: { x: number; z: number } } | null;
  /** the district at that spot, by its folder. Left out: the main quest is shown where it began */ find?(at: Vec): string | null;
  stops: readonly Stop[]; /** takes him to that stop. Left out: nobody travels yet */ go?(stop: string): void; /** why he can't now: 'Not in a fight' */ not?: string | null;
}

/** The way on foot to a goal: `at` is the next gate or corner on it, `long` about how far it is (m), `name` the next district by its name, or 'a travel stop': nobody can walk there, and `at` and `long` are the stop's */
export interface Road { goal: Vec; at: Vec; long: number; name?: string; /** in place of 'By way of' that name */ says?: string; /** the travel stop that the line speaks of */ quick?: Vec }
/** the room he is in (zone/open/rooms.ts): the inside of its door, and what lies in it */
export interface InRoom { door: Vec; holds(p: Vec): boolean }
/** m on foot from which the tracker says that it means the way */ export const FAR = 60;
/** m from him to the arrow in the picture at least, as long as it shows him a corner */ export const SHOWN = 3;
export class Mmo {
  /** the ways to what the tracker shows (zone/open/road.ts); none for what lies before him or can't be reached on foot */ roads: readonly Road[] = []; within: InRoom | null = null;
  /** the travel stop that the tracker speaks of: its post stands some steps beside the spot where he gets up. (The line named a stop 90 m off, and nothing showed which) */
  meant(m: Mark): boolean { return m.kind === 'stop' && this.roads.some(({ quick: q }) => !!q && Math.hypot(q.x - m.at.x, q.y - m.at.y, q.z - m.at.z) < 8); }
  road(goal: Vec | null | undefined): Road | null { return (goal && this.roads.find((r) => Math.hypot(r.goal.x - goal.x, r.goal.y - goal.y, r.goal.z - goal.z) < 0.5)) || null; }
  /** m to it, as the tracker and the arrow in the picture both tell them: the whole way on foot, far off in tens; without a way, straight there. (The arrow told the metres to the next corner: 7 m beside the tracker's 15) */
  metres(goal: Vec, from: Vec): number { const w = this.road(goal); return w ? (w.long > FAR ? Math.round(w.long / 10) * 10 : Math.round(w.long)) : Math.round(Math.hypot(goal.x - from.x, goal.y - from.y, goal.z - from.z)); }
  /** where he has to go for that now: the next corner of the way there, or the thing itself */ lead(goal: Vec | null): Vec | null { return this.road(goal)?.at ?? goal; }
  /** The same for the arrow in the picture. It goes when he is at the thing itself (hud/over.ts), but a corner of the way so near is none: then it stands SHOWN metres off where that corner lies from him, or
   *  whoever stood still beside one had nothing on his screen at all */
  shows(goal: Vec | null, from: Vec): Vec | null {
    const at = this.lead(goal); if (!at || !goal || at === goal || Math.hypot(at.x - goal.x, at.y - goal.y, at.z - goal.z) < 0.5) return at; const x = at.x - from.x, z = at.z - from.z, flat = Math.hypot(x, z), d = Math.hypot(x, at.y - from.y, z); if (d >= SHOWN || flat < 0.05) return at;
    const k = Math.sqrt(Math.max(0, SHOWN ** 2 - (at.y - from.y) ** 2)) / flat; return { x: from.x + x * k, y: at.y, z: from.z + z * k };
  }
  /** who he is by now: written by whoever pays him, from the save (visit.earner) */
  level = 1; xp = 0; /** experience from this level to the next; 0: there is none above it */ next = 0; coins = 0;
  /** the level he fights at here: in an earlier mission lower than his own, and what he can do is that level's. Null: his own */ fights: number | null = null;
  /** where he is, under the round map: 'The gorge line' */ zone: string | null = null;
  /** (those of the fight and the camps: MMO PLAY's own. Everybody else uses `pin`) */ marks: readonly Mark[] = []; tasks: readonly Task[] = []; buffs: readonly Buff[] = []; items: readonly Item[] = [];
  /** what he wears, and what is in the bag, the newest first; `room`: how many go in. Written anew only when it changes */
  worn: Readonly<Partial<Record<Thing['slot'], Thing>>> = {}; bag: readonly Thing[] = []; room = 0; /** scrap for the smith */ parts = 0;
  /** he puts that one on, out of the bag; and takes that one apart for scrap. Null: there is no bag yet. False: it is not in there, or cannot be */
  wear: ((id: number) => boolean) | null = null; salvage: ((id: number) => boolean) | null = null;
  /** the place he is in, and all he may know of. (`zone` is only the words under the round map; left null, the area's name stands there) */
  area: Area | null = null; areas: readonly Area[] = [];
  /** the whole city, for its map; asked each time the map is drawn. Null: there is only the place he is in */ city: City | null = null;
  /** he asks a travel stop where it goes: the screen opens the map of the whole city and takes this back */ trip = false;
  /** the shop whose window is open. Whoever has a shop writes it here when he speaks to the keeper; the screen holds the game still and shuts it */ shop: Shop | null = null;
  /** the quest he follows: it stands in the tracker with its distance, and its mark on the rim. Whoever keeps the save keeps this too (`follows`) */ followed: string | null = null; follows: ((id: string | null) => void) | null = null;
  /** His explicit contract selection. The story he was following stays available underneath it. */
  job: string | null = null; tracks: ((id: string | null) => void) | null = null;
  chooseJob(id: string | null): void { this.job = id; this.tracks?.(id); }
  /** Fetch other accepted jobs only when opening the log. */ otherJobs: (() => Promise<readonly Task[]>) | null = null;
  /** a mission is played, or he stands where the main quest goes on: then that is first, whatever he has chosen (hud/quests.ts) */ leads = false;
  private readonly pinned = new Map<string, readonly Mark[]>(); private readonly logged = new Map<string, readonly Quest[]>(); private readonly felt = new Map<string, readonly Buff[]>();
  /** Many write marks, quests and buffs: each under a name of its own, the whole list each time, and nobody touches another's. An empty list takes them away */
  pin(who: string, marks: readonly Mark[]): void { if (marks.length) this.pinned.set(who, marks); else this.pinned.delete(who); }
  buff(who: string, buffs: readonly Buff[]): void { if (buffs.length) this.felt.set(who, buffs); else this.felt.delete(who); }
  log(who: string, quests: readonly Quest[]): void { if (quests.length) this.logged.set(who, quests); else this.logged.delete(who); }
  /** everybody's together, for whoever draws them */
  /** what somebody in the street says to him, over whoever says it (zone/open/news.ts) */ spoken: { /** a resident's */ id: string; at: Vec; /** m */ over: number; text: string; han?: string } | null = null;
  /** big words stand over the picture (a contract, a place, a level): written by the screen that shows them (hud/hud.ts) */ banner = false;
  /** people with a name, while he is near them: it stands over them, and no map shows them (zone/open/people.ts) */ named: readonly Mark[] = [];
  get pins(): readonly Mark[] { return this.pinned.size ? [...this.marks, ...[...this.pinned.values()].flat()] : this.marks; }
  get has(): readonly Buff[] { return this.felt.size ? [...this.buffs, ...[...this.felt.values()].flat()] : this.buffs; }
  get quests(): readonly Quest[] { return [...this.logged.values()].flat(); }
  /** writes the bag, coins and levels anew at once: under a window the game doesn't tick */ fresh: (() => void) | null = null;
  private readonly ears: ((n: Note) => void)[] = [];
  /** The most recent remark addressed to the courier, for the timing of other street voices. */
  private reply: Extract<Note, { type: 'say' }> | null = null;
  get lastReply() { return this.reply; }
  on(f: (n: Note) => void): void { this.ears.push(f); }
  note(n: Note): void {
    if (n.type === 'say') this.reply = n;
    for (const f of this.ears) f(n);
  }
}
