// The Last Day, mission 19, in the city: by Kang's door on Red Door's terrace, where Fei says who has agreed; the 6:10 with no power, over the city; the gate where air is sold by the hour; the Night Market, where he fell in mission 1, with four hired blades in it and Mrs Fong at her tea; and the valve hall behind it, where
// her best come two at a time and she turns the room against him, up to the last of the six wheels. The beats are src/one/m19/*.ts; here is only where they are, what each step
// of the quest is done with, and how he begins and goes on.
//
// It is whole, and shut (`untried`) until it has been walked through once, and the mission before it is open.
import type * as THREE from 'three/webgpu';
import type { Beat, Cue, Game, Mark, Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import { turn } from '../../../core/physics';
import { LIES } from '../../../kit/wreck-hall';
import type { Lends } from '../../../zone/city/lent';
import { comesTo, lends } from '../../../zone/city/now';
import beatPart from '../../../zone/parts/beat';
import { street } from '../../../zone/people';
import { as } from '../../../zone/stories/as';
import { Beats, type BeatPart, stillOf } from '../../../zone/stories/beats';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import { ticks } from '../../../zone/stories/ticks';
import { fights } from '../../m1/hall';
import { Downhill, downhill } from '../../m19/downhill';
import type { Closed } from '../../m19/closed';
import { afterIt, everyScreen } from '../../m19/every-screen';
import { gateRoom, hour } from '../../m19/gate19';
import { pairs } from '../../m19/hall';
import { WaterMain, waterMain } from '../../m19/main19';
import { studioRoom } from '../../m13/studio';
import { lightsOut, relit } from '../../m19/lights-out';
import { lastWheel, sixth, streetsOf } from '../../m19/last';
import { before, blades, folkOf, marketIn, peopled, SEATS, tea } from '../../m19/market';
import { Gift, GIFT_STANDS, plan, PLAN_MARKS } from '../../m19/plan';
import { ValveRoom } from '../../m19/room';
import { stage, StageRoom } from '../../m19/stage19';
import { three, threeMade, threeOf } from '../../m19/three';
import { LAST, LAST_MARKS } from '../../m20/where';
import { Rooms19 } from '../../m19/rooms19';
import { AtDoor, Doorway } from '../../m3/where';
import { Cast } from '../../m4/cast';
import { drawLeaf, FRAME, frameUp, HINGE, SHUT, STANDS, TABLE } from '../../m7/set';
import { FRAMED } from '../../m7/where';

const ID = 'm19', /** kept while it is played: whoever opens the page again in the middle of it is in the middle of it again */ AMID = 'm19 amid', PI = Math.PI;
const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), mark = (x: number, z: number, facing: number): Mark => ({ at: V(x, 0.05, z), facing });
/** the market's hall in metres of its own, as mission 1 has them: in line with the city */
export const MARKET = new Doorway(LIES, 0);
/** `start`: at the foot of its stair; `tea`: before Mrs Fong's table; `back`: where he comes out of her hall again */
const MARKS: Readonly<Record<string, Mark>> = { start: mark(12.6, 0, -PI / 2), stair: mark(12.6, 0, -PI / 2), tea: mark(SEATS.table.x, SEATS.fong.z - SEATS.talks, 0), back: mark(SEATS.fong.x, 11.2, PI) };

interface Row { readonly id: string; readonly in: 'door' | 'train' | 'gate' | 'market' | 'hall' | 'main' | 'stage' | 'studio' | 'out'; readonly play: Beat; readonly step?: string; /** he fights in it */ readonly armed?: true; /** he is put somewhere else for it, or things are made: nothing is to be seen until that is done */ readonly dark?: true; /** where in her hall he comes in */ readonly mark?: string }
export const ROWS: readonly Row[] = [
  { id: 'plan', in: 'door', play: (c) => { const it = here.get(c.game)!; return plan(it.gift, it.rooms)(c); }, dark: true },
  { id: 'downhill', in: 'train', play: (c) => downhill(here.get(c.game)!.ride)(c), armed: true, dark: true }, { id: 'hour', in: 'gate', play: hour, dark: true },
  { id: 'blades', in: 'market', play: blades, armed: true, dark: true }, { id: 'before', in: 'market', play: before, step: 'streets' },
  { id: 'steam', in: 'hall', play: pairs(0), armed: true, dark: true, mark: 'start' }, { id: 'water', in: 'hall', play: pairs(1), armed: true, mark: 'water' }, { id: 'dark', in: 'hall', play: pairs(2), armed: true, mark: 'dark' },
  { id: 'last-wheel', in: 'hall', play: lastWheel, step: 'valves', mark: 'last' }, { id: 'sixth', in: 'hall', play: sixth, mark: 'last' },
  { id: 'lights-out', in: 'market', play: lightsOut, dark: true },
  { id: 'main', in: 'main', play: (c) => waterMain(here.get(c.game)!.main)(c), dark: true },
  { id: 'stage', in: 'stage', play: stage, dark: true }, /* cutscene C5: Zhen kills Shing, and every screen shows it */ { id: 'every-screen', in: 'stage', play: everyScreen }, { id: 'after-it', in: 'stage', play: afterIt },
  { id: 'three', in: 'studio', play: three, step: 'studio', dark: true }, /* he comes out where mission 20 begins */ { id: 'out', in: 'out', play: () => ({ hands: 'walk', tick: () => 'done', stop: () => undefined }), step: 'highest', dark: true },
];
const FIRST = ROWS[0]!, rowOf = (id: string | undefined): Row => ROWS.find((r) => r.id === id) ?? FIRST, ROSE = FRAMED.to(PLAN_MARKS.start!.at.x, 0.05, PLAN_MARKS.start!.at.z), STAIR = MARKET.to(12.6, 0.05, 0), /** Engine Row's last street */ ROW = LAST.to(LAST_MARKS.start!.at.x, LAST_MARKS.start!.at.y, LAST_MARKS.start!.at.z), DOOR = MARKET.to(SEATS.fong.x, 0.05, 11.2);
/** who of the terrace's own people is away while the four stand there */ const STAYS = ['digs-low', 'listens', 'foreman', 'waits', 'waits-too', 'calls-top', 'carries', 'brings'].map((id) => `red-door/${id}`);
/** m: so near he comes before anybody is made for it, and so far off he has walked away */ const MAKES = 45, AWAY = 40, GONE = 60;
const far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

type Body = ReturnType<Game['fight']['phys']['addStatic']>;
interface Here { readonly city: Game; readonly market: AtDoor; readonly hall: ValveRoom; readonly gate: Closed; readonly main: WaterMain; readonly stage: StageRoom; readonly studio: Closed; readonly ride: Downhill; readonly door: AtDoor; readonly gift: Gift; readonly rooms: Rooms19; /** Kang's door with its table is there, and is solid */ readonly framed: THREE.Object3D[]; stands: Body | null; table: Body | null; beats: Beats | null; readonly made: Map<'market' | 'hall', Promise<void>>; /** the last talk's things are made */ last: boolean; again: boolean; tries: number; undo(): void }
const all = new WeakMap<Tools, Here>(), /** by the game of the door */ here = new WeakMap<Game, Here>();

/** the market is his to break and has her people in it, or it is as people live in it. (What he broke stays so while he is in her hall) */
function sets(t: Tools, it: Here, on: boolean): void {
  const { phys } = t.o.fight, { x, z } = SEATS.table; if (on === !!it.table) return; it.market.group.visible = on; fights(it.city, on);
  if (on) it.table = phys.addStatic([{ ...MARKET.to(x, 0.37, z), hx: 0.36, hy: 0.37, hz: 0.36 }]); else { phys.removeBody(it.table!); it.table = null; }
}
/** Kang's door with the crew's table, and Shing's gift before it, are there or not */
function framed(t: Tools, it: Here, on: boolean): void {
  const { phys } = t.o.fight; if (on === !!it.stands) return; for (const o of [...it.framed, it.door.group]) o.visible = on; for (const who of STAYS) if (on) street.gone.add(who); else street.gone.delete(who);
  if (on) it.stands = phys.addStatic([...STANDS, SHUT, GIFT_STANDS].map(({ x, y, z, hx, hy, hz }) => ({ ...FRAMED.to(x, y, z), hx, hy, hz, rot: turn('y', FRAMED.out) }))); else { phys.removeBody(it.stands!); it.stands = null; Cast.in(it.door.game).clear(); it.rooms.shows(-1); }
  const lamp = (x: number, y: number, z: number, power: number): Lends => { const p = FRAMED.to(x, y, z); return { at: [p.x, p.y, p.z], colour: [1, 0.66, 0.38], power }; }; lends(on ? [lamp(FRAME.x, FRAME.high + 0.1, FRAME.z + 0.7, 34), lamp(TABLE.x + 0.7, TABLE.high + 0.75, TABLE.z + 0.1, 22)] : null);
}
/** a beat in that place is on, or still to come, for whoever is at `from` */
const wants = (place: Row['in'], from: Row): boolean => ROWS.slice(ROWS.indexOf(from)).some((r) => r.in === place);
/** her people and the market's, and hers in the hall: before he is there */
async function makes(t: Tools, it: Here, from: Row): Promise<void> {
  const once = (place: 'market' | 'hall', make: () => Promise<void>): Promise<void> => { let p = it.made.get(place); if (!p) it.made.set(place, (p = make().catch((e: unknown) => { console.warn('not made beforehand:', e); }))); return p; };
  if (wants('market', from)) await once('market', async () => { await peopled(it.market.game); await t.props.makes(it.market.group); }); if (wants('hall', from)) await once('hall', () => it.hall.readies());
}
/** Up to 60 bodies stood hidden in the places behind him until the mission was over, and three drew up its lists with them (25 December 2026). Whose place no beat has any more goes, under the dark in which he is brought to the next */
function empties(it: Here, from: Row): void {
  if (!wants('door', from)) it.rooms.empties(); if (!wants('gate', from)) it.gate.empties(); if (!wants('hall', from)) streetsOf.goes(it.hall.at.game); if (!wants('stage', from)) it.stage.empties();
  if (!wants('market', from)) { it.made.delete('market'); folkOf.goes(it.market.game); }
}

/** its beats, each in its place */
export const parts = (t: Tools, it: Here): BeatPart[] => ROWS.map((r): BeatPart => ({ id: r.id, ...(r.step ? { step: r.step } : {}), ...(r.dark ? { dark: true as const } : {}), async start(fresh) { const p = await starts(t, it, r, fresh); if (r.dark) empties(it, r); return p; } }));
async function starts(t: Tools, it: Here, r: Row, fresh: boolean): Promise<Playing> {
  t.scene(null); it.city.armed = !!r.armed; if (r.in === 'market' || r.in === 'hall') await makes(t, it, r); const { room, at } = it.hall, cue = (game: Game): Cue => ({ game, place: game, other: () => null, tries: it.tries, fresh });
  if (r.in === 'hall') { framed(t, it, false); if (!room.on) await it.hall.goes(r.mark!); return at.tells(r.play)(cue(at.game)); }
  if (r.in === 'door') { await comesTo(FRAMED.at); await it.rooms.readies(); framed(t, it, true); return it.door.tells(r.play)(cue(it.door.game)); } framed(t, it, false);
  if (r.in === 'train') { await it.ride.begins(); return r.play(cue(it.city)); } it.ride.ends();
  if (r.in === 'gate') { await it.gate.readies(); if (!it.gate.room.on) await it.gate.goes('start'); return it.gate.at.tells(r.play)(cue(it.gate.at.game)); }
  if (r.in === 'main') { await it.main.readies(); if (!it.main.room.on) await it.main.goes('start'); return it.main.at.tells(r.play)(cue(it.main.at.game)); }
  if (r.in === 'stage') { await it.stage.readies(); if (!it.stage.room.on) await it.stage.goes('start'); return it.stage.at.tells(r.play)(cue(it.stage.at.game)); }
  if (r.in === 'studio') { await it.studio.readies(); await threeMade(it.studio.at.game); it.last = true; if (!it.studio.room.on) await it.studio.goes('room'); return it.studio.at.tells(r.play)(cue(it.studio.at.game)); }
  if (r.in === 'out') { await comesTo(ROW); if (it.studio.room.on) await it.studio.leaves({ at: ROW, facing: PI }); return r.play(cue(it.city)); }
  await comesTo(LIES); if (it.gate.room.on) await it.gate.leaves({ at: STAIR, facing: -PI / 2 }); if (room.on) await it.hall.leaves({ at: MARKET.to(SEATS.fong.x, 0.05, 11.2), facing: PI }); sets(t, it, true); /* (nobody fights in it any more: its stalls are solid as they stand. While he was in the hall the district went and came back like that by itself, and opened anew at this beat it did not) */ if (r.id === 'lights-out') fights(it.city, false); return it.market.tells(r.play)(cue(it.market.game));
}

function plays(t: Tools, it: Here): void {
  const { quests, file } = t.o.visit; if (it.beats) return; if (!quests.on(ID)) t.begins(); const kept = file.mine.get(beatPart).at, { game } = t.o, armed = game.armed; let gone = false;
  /* (the steps before the beat he goes on with are behind him) */ for (const r of ROWS.slice(0, ROWS.indexOf(rowOf(kept[ID])))) if (r.step) ticks(t.o.visit, ID, r.step);
  const beats: Beats = new Beats(parts(t, it), {
    at: kept[ID], on: (id) => { if (kept[ID] !== id) it.tries = 0; kept[ID] = id; t.o.hears?.({ mission: ID, beat: id, place: rowOf(id).in }); t.o.soon(); }, done: (step) => { ticks(t.o.visit, ID, step); },
    fell: () => game.hero.dead, left: () => !game.hero.dead && rowOf(kept[ID]).in !== 'train' && ![it.hall, it.gate, it.main, it.stage, it.studio].some(({ room }) => room.on || room.busy) && (gone = far(game.hero.pos, rowOf(kept[ID]).in === 'out' ? game.hero.pos : ['door', 'gate'].includes(rowOf(kept[ID]).in) ? ROSE : LIES) > AWAY),
  });
  const over = (how: string): void => {
    it.beats = null; game.armed = armed; t.scene(null); t.o.hears?.(null); if (how === 'done') { delete kept[AMID]; kept[ID] = 'over'; t.o.soon(); return; }
    it.tries++; it.again = !gone; it.ride.ends(); if (gone) { delete kept[AMID]; framed(t, it, false); if (it.table) relit(it.market.game); sets(t, it, false); } t.o.soon();
  };
  if (!t.o.plays(beats.playing, over)) { beats.playing.stop(); return; } it.beats = beats; kept[AMID] = 'yes';
}
/** no lamp burns in the market, and it stays so until he is out of its sight: then it is as people live in it */
function lightsUp(t: Tools, it: Here): void { if (it.beats || !it.table || far(t.o.game.hero.pos, LIES) < GONE) return; relit(it.market.game); sets(t, it, false); }

function act(t: Tools): Act {
  const it = all.get(t)!, { o } = t, beat = (): string | undefined => o.visit.file.mine.get(beatPart).at[ID], at = (): Vec => ({ door: ROSE, train: ROSE, gate: ROSE, hall: DOOR, market: STAIR, main: DOOR, stage: DOOR, studio: DOOR, out: DOOR })[rowOf(beat()).in];
  const offer = { id: 'the last day', get at() { return at(); }, reach: 2.6, get word() { return beat() === undefined ? 'Talk to Fei' : 'Go on: The Last Day'; }, press: () => { void o.covered?.(() => { plays(t, it); }); } };
  return {
    count: () => stillOf(it.beats), says: () => (it.beats ? stillOf(it.beats)?.text ?? null : ({ door: "Go to Kang's door, on Red Door's terrace", train: "Go to Kang's door, on Red Door's terrace", gate: "Go to Kang's door, on Red Door's terrace", hall: 'Go back to the hall behind the Night Market', main: 'Go back to the hall behind the Night Market', stage: 'Go back to the hall behind the Night Market', studio: 'Go back to the hall behind the Night Market', out: 'Go back to the hall behind the Night Market', market: 'Go to the Night Market' })[rowOf(beat()).in]), offers: () => (it.beats ? [] : [offer]),
    to: () => (it.beats ? (it.beats.playing as Playing & { to?: Vec | null }).to ?? null : at()),
    tick() { it.hall.room.tick(); it.gate.room.tick(); it.main.room.tick(); it.stage.room.tick(); it.studio.room.tick(); lightsUp(t, it); if (far(o.game.hero.pos, at()) < MAKES) void (rowOf(beat()).in === 'door' ? it.rooms.readies() : makes(t, it, rowOf(beat()))); if (it.again && !it.beats && o.calm && !o.game.hero.dead) { it.again = false; void o.covered?.(() => { plays(t, it); }); } },
  };
}

export const story: Story = {
  quest: ID, giver: 'fong', roles: {}, before: act, places: { 'fong-market-seat': MARKET.to(SEATS.fong.x, 0, SEATS.fong.z), 'fong-valve-hall': DOOR }, acts: { streets: act, valves: act, studio: act, highest: act },
  begin(t) {
    const { visit } = t.o, own = (name: string): string => (name.includes('/') ? name : `${ID}/${name}`), city = as(t.o.game, { talk: (id: string) => t.o.game.talk(own(id)), said: (scene: string, line?: string) => t.o.game.said(own(scene), line), chose: (name: string) => t.o.game.chose(own(name)), mark: (name: string, option: string) => visit.quests.mark(ID, name, option) });
    const market = new AtDoor(city, MARKET, MARKS, { id: 'market' }), hall = new ValveRoom(t, city), gate = gateRoom(t, city), main = new WaterMain(t, city), stageRoom = new StageRoom(t, city), studio = studioRoom(t, city), ride = new Downhill(t), door = new AtDoor(city, FRAMED, PLAN_MARKS, { id: 'kang-door' }), rooms = new Rooms19(t, city), gift = new Gift(); marketIn.set(market.game, MARKET); market.group.visible = false; market.group.add(tea());
    const leaf = t.props.add(drawLeaf), kang = t.props.add(frameUp, FRAMED.at, FRAMED.out); leaf.position.set(HINGE.x, 0, HINGE.z); leaf.visible = true; kang.visible = door.group.visible = false; door.group.add(gift.group, leaf);
    const follows = { draw(dt: number) { market.follow(); door.follow(); hall.draw(dt); gate.draw(); main.draw(); stageRoom.draw(); studio.draw(); if (it.last) threeOf(studio.at.game).on = studio.room.on; }, stop: () => undefined }; city.extras.add(follows);
    const it: Here = { city, market, hall, gate, main, stage: stageRoom, studio, ride, door, gift, rooms, framed: [kang], stands: null, table: null, beats: null, made: new Map(), last: false, again: !!visit.file.mine.get(beatPart).at[AMID] && !!visit.quests.on(ID), tries: 0, undo: () => { city.extras.delete(follows); } }; all.set(t, it); here.set(door.game, it); here.set(city, it); here.set(main.at.game, it);
  },
  sets() { /* (its people are its own) */ },
  end(t) { const it = all.get(t); if (!it) return; if (it.made.size) relit(it.market.game); folkOf.goes(it.market.game); streetsOf.goes(it.hall.at.game); sets(t, it, false); framed(t, it, false); it.rooms.stop(); it.door.stop(); it.ride.ends(); it.gate.stop(); it.main.stop(); it.stage.stop(); if (it.last) threeOf(it.studio.at.game).stop(); it.studio.stop(); it.hall.stop(); it.market.stop(); it.undo(); all.delete(t); },
};
