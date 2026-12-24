// The Count, mission 11, in the city: under the Foundry's gate into the dark, along the black road with its queue to the pump pit, down the hatch into the drains, and at the foot of the
// old hoist shaft through an iron door on to the stair of the First Station. The beats are src/one/m11/*.ts; here is only where they are, what each step of the quest is done with,
// and how he comes in, goes out, and goes on.
import type { Beat, Cue, Game, Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import type { Closed } from '../../../drains/closed';
import beatPart from '../../../zone/parts/beat';
import { comesTo } from '../../../zone/city/now';
import { as } from '../../../zone/stories/as';
import { Beats, type BeatPart, stillOf } from '../../../zone/stories/beats';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import { finishes, ticks } from '../../../zone/stories/ticks';
import { M11, type M11Beat } from '../../m11/beats';
import { click, door, doored, warm } from '../../m11/door';
import { carried } from '../../m11/flame';
import { drained, drop, forks, rope } from '../../m11/line';
import { pit, pitted, sealed, six } from '../../m11/pit';
import { dark, queue, queued, way } from '../../m11/queue';
import { drains, road } from '../../m11/rooms';
import { BACK, GATE, KNOCK } from '../../m11/where';
import { YARD } from '../../m10/gate';
import { GATE_YARD } from '../../m10/where';

const ID = 'm11', /** kept while it is played: whoever opens the page again in the middle of it is in the middle of it again */ AMID = 'm11 amid', /** m: so near the gate he comes before anybody is made for it */ MAKES = 45;
type Row = { readonly id: M11Beat; readonly place: 'riverside' | 'drains'; readonly step?: string };
const ROWS: readonly Row[] = M11, rowOf = (id: string | undefined): Row => ROWS.find((b) => b.id === id) ?? ROWS[0]!, nth = (id: string | undefined): number => ROWS.findIndex((b) => b.id === id);
const START: Readonly<Record<M11Beat, Beat>> = { dark, queue, way, sealed, pit, six, forks, rope, drop, door, click, warm };
/** where he stands who comes into a place at that beat; the beat itself puts him right if it likes */
const AT: Readonly<Record<M11Beat, string>> = { dark: 'start', queue: 'queue', way: 'queue', sealed: 'rim', pit: 'rim', six: 'hatch', forks: 'start', rope: 'head', drop: 'head', door: 'foot', click: 'foot', warm: 'stair' };
/** where there is somebody to fight; in all the others his sword is on his back */ const DRAWN: readonly M11Beat[] = ['pit', 'forks', 'drop', 'door'];
/** he is put somewhere else there, or people are made: nothing is to be seen until it is done */ const DARK: readonly M11Beat[] = ['dark', 'forks', 'warm'];

interface Here { city: Game; road: Closed; drains: Closed; beats: Beats | null; made: Promise<void> | null; again: boolean; /** he goes out by the tunnel's end */ out: boolean; tries: number }
const all = new WeakMap<Tools, Here>();
/** By the way he came in he may go out again, as long as nothing holds him: the queue stays, and so does what he has done */
const withDoor = (it: Here, p: Playing): Playing => Object.create(p, { use: { value: () => { const { room, door: d } = it.road; return room.on && !room.busy && d.from(it.city.hero.pos).z > 23 ? { at: d.to(BACK.x, BACK.y, BACK.z), word: 'Leave for now', press() { it.out = true; } } : p.use?.() ?? null; } } }) as Playing;

export const parts = (t: Tools, it: Here): BeatPart[] => ROWS.map(({ id, step, place }): BeatPart => ({ id, ...(step ? { step } : {}), ...(DARK.includes(id) ? { dark: true as const } : {}), async start(fresh) {
  t.scene(id === 'way' ? 'street-before' : null); await makes(it); it.city.armed = DRAWN.includes(id); const at = place === 'riverside' ? it.road : it.drains, { game } = at.at;
  /* (the hall he comes out into is loaded while the queue runs past him) */ if (id === 'door' || id === 'click' || id === 'warm') void comesTo(KNOCK.at);
  if (!at.room.on) await at.goes(AT[id]); const p = await at.at.tells(START[id])({ game, place: game, other: () => null, tries: it.tries, fresh } satisfies Cue as Cue); return id === 'dark' || id === 'way' ? withDoor(it, p) : p;
} }));

/** the tunnel behind the leaf, where mission 10 leaves him: from in there he goes straight on */
const BEHIND = GATE_YARD.to(0, 0, 4.4 - YARD.deep), behind = (p: Vec): boolean => { const q = GATE_YARD.from(p); return Math.abs(q.x) < YARD.leaf.hx && q.z < -0.5 && q.z > -YARD.deep && Math.abs(q.y) < 2; };
const far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** the lamp, the queue and the men's pictures all stand there before he sees anything */
const makes = (it: Here): Promise<void> => (it.made ??= (async () => { await it.road.readies(); const r = it.road.at.game, d = it.drains.at.game; carried(r); queued(r); pitted(r); carried(d); drained(d); doored(d); })().catch((e: unknown) => { console.warn('not made beforehand:', e); }));

function plays(t: Tools, it: Here): void {
  const { quests, file } = t.o.visit; if (it.beats) return; if (!quests.on(ID)) t.begins(); const kept = file.mine.get(beatPart).at, { game } = t.o, { armed } = game; it.out = false; let gone = false;
  /* (the steps before the beat he goes on with are behind him) */ for (const p of ROWS.slice(0, Math.max(0, nth(kept[ID])))) if (p.step) ticks(t.o.visit, ID, p.step);
  const inside = (): boolean => [it.road, it.drains].some(({ room }) => room.on || room.busy);
  const beats: Beats = new Beats(parts(t, it), { at: kept[ID], on: (id) => { if (kept[ID] !== id) it.tries = 0; kept[ID] = id; t.o.hears?.({ mission: ID, beat: id, place: rowOf(id).place }); t.o.soon(); }, done: (s) => { ticks(t.o.visit, ID, s); }, fell: () => game.hero.dead, left: () => !game.hero.dead && (gone = it.out || (!inside() && far(game.hero.pos, GATE.at) > 45)) });
  const over = (how: string): void => {
    it.beats = null; t.scene(null); /* (his sword is out again only when nobody sees it any more) */ const arms = (): void => { game.armed = armed; }; t.o.hears?.(null); const on = [it.road, it.drains].find(({ room }) => room.on);
    if (how === 'done') { delete kept[AMID]; delete kept[ID]; finishes(t.o.visit, ID); if (on) on.room.leaves(KNOCK, arms); else arms(); t.o.soon(); return; }
    arms();
    it.tries++; it.again = !gone; if (gone) { delete kept[AMID]; on?.room.leaves({ at: GATE.at, facing: GATE.facing + Math.PI }); } t.o.soon();
  };
  if (!t.o.plays(beats.playing, over)) { beats.playing.stop(); return; } it.beats = beats; kept[AMID] = 'yes';
}

function act(t: Tools): Act {
  const it = all.get(t)!, { o } = t, beat = (): string | undefined => o.visit.file.mine.get(beatPart).at[ID];
  const offer = { id: 'the count', get at() { return behind(o.game.hero.pos) ? BEHIND : GATE.at; }, reach: 2.4, get word() { return beat() !== undefined ? 'Go on: The Count' : behind(o.game.hero.pos) ? 'On into the dark' : 'Go in under the gate'; }, press: () => { void o.covered?.(() => { plays(t, it); }); } };
  return {
    count: () => stillOf(it.beats), says: () => (it.beats ? stillOf(it.beats)?.text ?? null : beat() === undefined && behind(o.game.hero.pos) ? 'Go on along the tunnel, into the dark' : beat() === undefined ? 'Go in under the gate, at the end of the Foundry\u2019s hall' : 'Go back in under the Foundry\u2019s gate'),
    offers: () => (it.beats ? [] : [offer]), to: () => (it.beats ? (it.beats.playing as Playing & { to?: Vec | null }).to ?? null : behind(o.game.hero.pos) ? BEHIND : GATE.at),
    tick() {
      const { pos, dead } = o.game.hero; if (far(pos, GATE.at) < MAKES) void makes(it); for (const { room } of [it.road, it.drains]) room.tick();
      if (!it.beats && it.again && o.calm && !dead) { it.again = false; void o.covered?.(() => { plays(t, it); }); }
    },
  };
}

export const story: Story = {
  // (whole, and shut until the missions before it are in the city as well: pages/one/missions.ts, INSIDE)
  quest: ID, giver: 'mrs-au', roles: {}, before: act, /* (his act says where to go, step by step; where only the flame shows the way there is no mark, and none of the city's either) */ places: {}, acts: { hatch: act, pit: act, ahead: act, rings: act, 'one-short': act },
  begin(t) {
    const { visit } = t.o, own = (scene: string): string => (scene.includes('/') ? scene : `${ID}/${scene}`), /* (its talks, its lines and what it keeps are this quest's, whatever mission the page itself was opened with) */ city = as(t.o.game, { talk: (id: string) => t.o.game.talk(own(id)), said: (scene: string, line?: string) => t.o.game.said(own(scene), line), chose: (name: string) => t.o.game.chose(own(name)), mark: (name: string, option: string) => visit.quests.mark(ID, name, option) });
    all.set(t, { city, road: road(t, city), drains: drains(t, city), beats: null, made: null, again: !!visit.file.mine.get(beatPart).at[AMID] && !!visit.quests.on(ID), out: false, tries: 0 });
  },
  sets() { /* (its people are its own) */ },
  end(t) { const it = all.get(t); if (!it) return; it.road.stop(); it.drains.stop(); all.delete(t); },
};
