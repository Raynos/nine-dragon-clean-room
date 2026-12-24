// The Last Day, mission 19, in the city: the Night Market, where he fell in mission 1, with four hired blades in it and Mrs Fong at her tea; and the valve hall behind it, where
// her best come two at a time and she turns the room against him, up to the last of the six wheels. The beats are src/one/m19/*.ts; here is only where they are, what each step
// of the quest is done with, and how he begins and goes on.
//
// It is not whole: before the market the way down is missing, and after the sixth wheel all that comes then. So it is shut, and nobody is offered it (`untried`).
import type { Beat, Cue, Game, Mark, Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import { LIES } from '../../../kit/wreck-hall';
import { comesTo } from '../../../zone/city/now';
import beatPart from '../../../zone/parts/beat';
import { as } from '../../../zone/stories/as';
import { Beats, type BeatPart } from '../../../zone/stories/beats';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import { ticks } from '../../../zone/stories/ticks';
import { fights } from '../../m1/hall';
import { pairs } from '../../m19/hall';
import { lightsOut, relit } from '../../m19/lights-out';
import { lastWheel, sixth } from '../../m19/last';
import { before, blades, folkOf, marketIn, peopled, SEATS, tea } from '../../m19/market';
import { ValveRoom } from '../../m19/room';
import { AtDoor, Doorway } from '../../m3/where';

const ID = 'm19', /** kept while it is played: whoever opens the page again in the middle of it is in the middle of it again */ AMID = 'm19 amid', PI = Math.PI;
const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), mark = (x: number, z: number, facing: number): Mark => ({ at: V(x, 0.05, z), facing });
/** the market's hall in metres of its own, as mission 1 has them: in line with the city */
export const MARKET = new Doorway(LIES, 0);
/** `start`: at the foot of its stair; `tea`: before Mrs Fong's table; `back`: where he comes out of her hall again */
const MARKS: Readonly<Record<string, Mark>> = { start: mark(12.6, 0, -PI / 2), stair: mark(12.6, 0, -PI / 2), tea: mark(SEATS.table.x, SEATS.fong.z - SEATS.talks, 0), back: mark(SEATS.fong.x, 11.2, PI) };

interface Row { readonly id: string; readonly in: 'market' | 'hall'; readonly play: Beat; readonly step?: string; /** he fights in it */ readonly armed?: true; /** he is put somewhere else for it, or things are made: nothing is to be seen until that is done */ readonly dark?: true; /** where in her hall he comes in */ readonly mark?: string }
export const ROWS: readonly Row[] = [
  { id: 'blades', in: 'market', play: blades, armed: true, dark: true }, { id: 'before', in: 'market', play: before, step: 'streets' },
  { id: 'steam', in: 'hall', play: pairs(0), armed: true, dark: true, mark: 'start' }, { id: 'water', in: 'hall', play: pairs(1), armed: true, mark: 'water' }, { id: 'dark', in: 'hall', play: pairs(2), armed: true, mark: 'dark' },
  { id: 'last-wheel', in: 'hall', play: lastWheel, step: 'valves', mark: 'last' }, { id: 'sixth', in: 'hall', play: sixth, mark: 'last' },
  { id: 'lights-out', in: 'market', play: lightsOut, dark: true },
];
const FIRST = ROWS[0]!, rowOf = (id: string | undefined): Row => ROWS.find((r) => r.id === id) ?? FIRST, STAIR = MARKET.to(12.6, 0.05, 0), DOOR = MARKET.to(SEATS.fong.x, 0.05, 11.2);
/** m: so near he comes before anybody is made for it, and so far off he has walked away */ const MAKES = 45, AWAY = 40, GONE = 60;
const far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

type Body = ReturnType<Game['fight']['phys']['addStatic']>;
interface Here { readonly city: Game; readonly market: AtDoor; readonly hall: ValveRoom; table: Body | null; beats: Beats | null; made: Promise<void> | null; again: boolean; tries: number; undo(): void }
const all = new WeakMap<Tools, Here>();

/** the market is his to break and has her people in it, or it is as people live in it. (What he broke stays so while he is in her hall) */
function sets(t: Tools, it: Here, on: boolean): void {
  const { phys } = t.o.fight, { x, z } = SEATS.table; if (on === !!it.table) return; it.market.group.visible = on; fights(it.city, on);
  if (on) it.table = phys.addStatic([{ ...MARKET.to(x, 0.37, z), hx: 0.36, hy: 0.37, hz: 0.36 }]); else { phys.removeBody(it.table!); it.table = null; }
}
/** her people and the market's, and hers in the hall: before he is there */
const makes = (t: Tools, it: Here): Promise<void> => (it.made ??= (async () => { await peopled(it.market.game); await t.props.makes(it.market.group); await it.hall.readies(); })().catch((e: unknown) => { console.warn('not made beforehand:', e); }));

/** its beats, each in its place */
export const parts = (t: Tools, it: Here): BeatPart[] => ROWS.map((r): BeatPart => ({ id: r.id, ...(r.step ? { step: r.step } : {}), ...(r.dark ? { dark: true as const } : {}), async start(fresh) {
  t.scene(null); it.city.armed = !!r.armed; await makes(t, it); const { room, at } = it.hall, cue = (game: Game): Cue => ({ game, place: game, other: () => null, tries: it.tries, fresh });
  if (r.in === 'hall') { if (!room.on) await it.hall.goes(r.mark!); return at.tells(r.play)(cue(at.game)); }
  await comesTo(LIES); if (room.on) await it.hall.leaves({ at: MARKET.to(SEATS.fong.x, 0.05, 11.2), facing: PI }); sets(t, it, true); return it.market.tells(r.play)(cue(it.market.game));
} }));

function plays(t: Tools, it: Here): void {
  const { quests, file } = t.o.visit; if (it.beats) return; if (!quests.on(ID)) t.begins(); const kept = file.mine.get(beatPart).at, { game } = t.o, armed = game.armed; let gone = false;
  /* (the steps before the beat he goes on with are behind him) */ for (const r of ROWS.slice(0, ROWS.indexOf(rowOf(kept[ID])))) if (r.step) ticks(t.o.visit, ID, r.step);
  const beats: Beats = new Beats(parts(t, it), {
    at: kept[ID], on: (id) => { if (kept[ID] !== id) it.tries = 0; kept[ID] = id; t.o.hears?.({ mission: ID, beat: id }); t.o.soon(); }, done: (step) => { ticks(t.o.visit, ID, step); },
    fell: () => game.hero.dead, left: () => !game.hero.dead && !it.hall.room.on && !it.hall.room.busy && (gone = far(game.hero.pos, LIES) > AWAY),
  });
  const over = (how: string): void => {
    it.beats = null; game.armed = armed; t.scene(null); t.o.hears?.(null); if (how === 'done') { delete kept[AMID]; kept[ID] = 'over'; t.o.soon(); return; }
    it.tries++; it.again = !gone; if (gone) { delete kept[AMID]; if (it.table) relit(it.market.game); sets(t, it, false); } t.o.soon();
  };
  if (!t.o.plays(beats.playing, over)) { beats.playing.stop(); return; } it.beats = beats; kept[AMID] = 'yes';
}
/** no lamp burns in the market, and it stays so until he is out of its sight: then it is as people live in it */
function lightsUp(t: Tools, it: Here): void { if (it.beats || !it.table || far(t.o.game.hero.pos, LIES) < GONE) return; relit(it.market.game); sets(t, it, false); }

function act(t: Tools): Act {
  const it = all.get(t)!, { o } = t, beat = (): string | undefined => o.visit.file.mine.get(beatPart).at[ID], at = (): Vec => (rowOf(beat()).in === 'hall' ? DOOR : STAIR);
  const offer = { id: 'the last day', get at() { return at(); }, reach: 2.6, get word() { return beat() === undefined ? 'Into the Night Market' : 'Go on: The Last Day'; }, press: () => { void o.covered?.(() => { plays(t, it); }); } };
  return {
    says: () => (it.beats ? null : rowOf(beat()).in === 'hall' ? 'Go back to the hall behind the Night Market' : 'Go to the Night Market'), offers: () => (it.beats ? [] : [offer]),
    to: () => (it.beats ? (it.beats.playing as Playing & { to?: Vec | null }).to ?? null : at()),
    tick() { it.hall.room.tick(); if (far(o.game.hero.pos, at()) < MAKES) void makes(t, it); if (it.again && !it.beats && o.calm && !o.game.hero.dead) { it.again = false; void o.covered?.(() => { plays(t, it); }); } },
  };
}

/** nothing of these two is there yet: he is sent nowhere */ const unbuilt = (t: Tools): Act => { const it = all.get(t)!; return { says: () => null, offers: () => [], to: () => null, tick() { it.hall.room.tick(); lightsUp(t, it); } }; };

export const story: Story = {
  untried: true, quest: ID, giver: 'fong', roles: {}, before: act, places: { 'fong-market-seat': MARKET.to(SEATS.fong.x, 0, SEATS.fong.z), 'fong-valve-hall': DOOR }, acts: { streets: act, valves: act, studio: unbuilt, highest: unbuilt },
  begin(t) {
    const { visit } = t.o, own = (name: string): string => (name.includes('/') ? name : `${ID}/${name}`), city = as(t.o.game, { talk: (id: string) => t.o.game.talk(own(id)), said: (scene: string, line?: string) => t.o.game.said(own(scene), line), chose: (name: string) => t.o.game.chose(own(name)), mark: (name: string, option: string) => visit.quests.mark(ID, name, option) });
    const market = new AtDoor(city, MARKET, MARKS, { id: 'market' }), hall = new ValveRoom(t, city); marketIn.set(market.game, MARKET); market.group.visible = false; market.group.add(tea());
    const follows = { draw(dt: number) { market.follow(); hall.draw(dt); }, stop: () => undefined }; city.extras.add(follows);
    all.set(t, { city, market, hall, table: null, beats: null, made: null, again: !!visit.file.mine.get(beatPart).at[AMID] && !!visit.quests.on(ID), tries: 0, undo: () => { city.extras.delete(follows); } });
  },
  sets() { /* (its people are its own) */ },
  end(t) { const it = all.get(t); if (!it) return; if (it.made) { relit(it.market.game); folkOf(it.market.game).stop(); } sets(t, it, false); it.hall.stop(); it.market.stop(); it.undo(); all.delete(t); },
};
