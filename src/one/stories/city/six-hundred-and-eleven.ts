// Six Hundred and Eleven, mission 7, in the city: on the heap that lies before Red Door since mission 6, where Mrs Fong reads her book and somebody knocks; under it, down to the red
// door and Fei's drone; on the terrace, where the street lines up; up the company's real lift on the roof of its car, past the city's own bridges; the changing room at its head; down
// over three roofs under Kang's umbrella; and in the evening the door without a house. The beats are src/one/m7; here is only where they are, what each step of the quest is done with,
// and how he begins and goes on.
import * as THREE from 'three/webgpu';
import type { Beat, Cue, Game, Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import { type BoxCol, turn } from '../../../core/physics';
import beatPart from '../../../zone/parts/beat';
import { comesTo, lends } from '../../../zone/city/now';
import type { Lends } from '../../../zone/city/lent';
import { street } from '../../../zone/people';
import { as } from '../../../zone/stories/as';
import { Beats, type BeatPart } from '../../../zone/stories/beats';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import { finishes, ticks } from '../../../zone/stories/ticks';
import { AtDoor, type Doorway } from '../../m3/where';
import { Cast } from '../../m4/cast';
import { Lift } from '../../m7/aboard';
import { M7, type M7Beat } from '../../m7/beats';
import { goodNews, LINES, rollCall } from '../../m7/call';
import { forty } from '../../m7/forty';
import { frame } from '../../m7/frame';
import { glide, starts } from '../../m7/glide';
import { book, mouth, wayIn } from '../../m7/heap';
import { DEEP_MARKS, down, ends, Under } from '../../m7/inside';
import { People } from '../../m7/people';
import { drone, faces, guards, rideIn, winchman } from '../../m7/ride';
import { drawHoist, drawLamps, hat, hoistSolids } from '../../m7/roofs';
import { Changing } from '../../m7/room';
import { drawLeaf, FRAME, frameUp, HINGE, leaf, STANDS, TABLE } from '../../m7/set';
import { drawnSlab, floorAt, lifts, slabs } from '../../m7/slabs';
import { drawPlank, drawPost, plankSolids } from '../../m7/terrace';
import { DEEP, FRAMED, FRAMED_MARKS, HEAP, HEAP_MARKS, HUT, LAMPS, LINE, LINE_MARKS, PLANK_MARK, RAILS } from '../../m7/where';

const ID = 'm7', /** kept while it is played: whoever opens the page again in the middle of it is in the middle of it again */ AMID = 'm7 amid', /** m: so near he comes before anything is made for it, and so far he walks away from it */ MAKES = 60, AWAY = 45;
type Where7 = (typeof M7)[number]['place'];
type Row = { readonly id: M7Beat; readonly place: Where7; readonly step?: string };
const ROWS: readonly Row[] = M7, rowOf = (id: string | undefined): Row => ROWS.find((b) => b.id === id) ?? ROWS[0]!, nth = (id: string | undefined): number => ROWS.findIndex((b) => b.id === id);
/** whose lines may be said, from that beat on */
const SCENES: Partial<Readonly<Record<M7Beat, string | null>>> = { book: null, sill: 'bottom', 'roll-call': 'above', 'good-news': 'screen', faces: 'lift', drone: 'lift', guards: 'lift', winchman: 'lift', forty: null, glide: null, frame: null };
/** he is put somewhere else there, or things are made: nothing is to be seen until it is done */ const DARK: readonly M7Beat[] = ['book', 'way-down', 'roll-call', 'faces', 'forty', 'glide', 'frame'];
/** who of the terrace's own people is away while it is played: they stand where its beats are */ const GONE = ['digs-low', 'listens', 'foreman', 'waits', 'waits-too', 'calls-top', 'carries', 'brings'].map((id) => `red-door/${id}`);

type Group = 'mouth' | 'line' | 'plank' | 'roofs' | 'frame';
/** what of it is there from which beat to which */
const THERE: Readonly<Record<Group, readonly [from: M7Beat, to: M7Beat]>> = { mouth: ['book', 'way-in'], line: ['roll-call', 'faces'], plank: ['faces', 'faces'], roofs: ['forty', 'glide'], frame: ['frame', 'frame'] };
const isThere = (g: Group, id: M7Beat): boolean => nth(id) >= nth(THERE[g][0]) && nth(id) <= nth(THERE[g][1]);
interface Here {
  city: Game; heap: AtDoor; line: AtDoor; framed: AtDoor; hut: AtDoor; under: Under; lift: Lift; room: Changing; beats: Beats | null; made: Promise<void> | null; /** as soon as he is on his feet again it goes on where he was */ again: boolean; /** what is played, for what it says */ now: (Playing & { todo?: { text: string; at?: Vec } | null }) | null;
  things: Record<Group, THREE.Object3D[]>; solid: Partial<Record<Group, ReturnType<Game['fight']['phys']['addStatic']>>>; leaf: THREE.Object3D | null; undo(): void;
}
const all = new WeakMap<Tools, Here>();

const START = (it: Here): Readonly<Record<M7Beat, Beat>> => ({
  book, slabs: lifts, 'way-in': wayIn, 'way-down': down(false), sill: down(true), 'roll-call': rollCall, 'good-news': goodNews, faces: faces(it.lift), drone: drone(it.lift), guards: guards(it.lift), winchman: winchman(it.lift), forty, glide: glide(it.city, comesTo), frame,
});
const spot = (d: Doorway, m: { at: Vec; facing: number }): { at: Vec; facing: number } => ({ at: d.to(m.at.x, m.at.y, m.at.z), facing: m.facing + d.out });
/** he is put there, out of whatever closed place he is in */
const puts = async (it: Here, to: { at: Vec; facing: number }): Promise<void> => { await comesTo(to.at); const { room } = [it.under, it.room].find((q) => q.room.on) ?? {}; if (room) await new Promise<void>((yes) => { room.leaves(to, yes); }); else it.city.put(to); ends(it.under.at.game); };

export const parts = (t: Tools, it: Here): BeatPart[] => ROWS.map(({ id, step, place }): BeatPart => ({ id, ...(step ? { step } : {}), ...(DARK.includes(id) ? { dark: true as const } : {}), async start(fresh) {
  if (id in SCENES) t.scene(SCENES[id]!); await makes(t, it); it.now = null; const cue = (game: Game, anew = fresh): Cue => ({ game, place: game, other: () => null, tries: 0, fresh: anew }), beat = START(it)[id]; shows(t, it, id);
  const tells = async (at: AtDoor, anew = fresh): Promise<Playing> => { const p = await at.tells(beat)(cue(at.game, anew)); await Cast.ready(); return (it.now = p); };
  switch (place) {
    case 'gap': if (id === 'roll-call') { await puts(it, spot(LINE, LINE_MARKS.start!)); return tells(it.line); } if (id === 'good-news') return tells(it.line); /* (whoever opens it on the hill from somewhere else waits for its boards: they were not there yet, and he fell through it down to the paving) */ if (fresh) await puts(it, spot(HEAP, HEAP_MARKS[id === 'book' ? 'start' : 'talk']!)); return tells(it.heap);
    case 'heap': if (!it.under.room.on) await it.under.goes(id === 'sill' ? 'sill' : 'start'); return tells(it.under.at);
    case 'lift': { const p = await beat(cue(it.lift.at.game)); return (it.now = await it.lift.at.tells(() => p)(cue(it.lift.at.game))); }
    case 'room': await it.room.readies(); await it.room.goes('start'); return tells(it.room.at);
    case 'roofs': await puts(it, starts(0)); return (it.now = await beat(cue(it.city)));
    default: await puts(it, spot(FRAMED, FRAMED_MARKS.evening!)); return tells(it.framed);
  }
} }));

const far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), MID = HEAP.to(15, 0, 15.5), FOOT = spot(HEAP, HEAP_MARKS.foot!).at, CALLED = spot(LINE, LINE_MARKS.before!).at, BY_PLANK = spot(HEAP, PLANK_MARK).at, SILL = spot(DEEP, DEEP_MARKS.sill!).at, EVENING = spot(FRAMED, FRAMED_MARKS.evening!).at;
/** where that beat is waited for, or gone on with */
const waits = ({ id, place }: Row): Vec => (place === 'evening' ? EVENING : place === 'heap' || (place === 'gap' && nth(id) <= nth('way-in')) ? FOOT : place === 'gap' ? CALLED : BY_PLANK);
/** he has walked away. (On the lift and over the roofs its own beats catch him, and out of a closed place there is no other way) */
const left = (it: Here, { place }: Row): boolean => (place === 'gap' || place === 'evening') && ![it.under, it.room].some(({ room }) => room.on || room.busy) && far(it.city.hero.pos, MID) > AWAY;

/** the opening and its slabs, the screen's post, the plank, the hoist with the lamps and the hat, the door with its table */
async function furnishes(t: Tools, it: Here): Promise<void> {
  const { things, heap } = it, { phys } = it.city.fight, top = (x: number, z: number): number => floorAt(heap.game, { x, y: 5.5 + (8.75 - z) * 0.75, z }), hung = (g: THREE.Object3D, o: THREE.Object3D): THREE.Object3D => { o.visible = true; g.add(o); return o; }; phys.step();
  slabs.shown = [0, 1].map((i) => hung(heap.group, t.props.add((s) => { drawnSlab(s, i); }))); things.mouth = [t.props.add((s) => { mouth(s, top); }, HEAP.at, HEAP.out), ...slabs.shown]; things.line = [t.props.add(drawPost, LINE.at, LINE.out)]; things.plank = [t.props.add(drawPlank, HEAP.at, HEAP.out)];
  const straw = new THREE.Group(); if (typeof document !== 'undefined') straw.add(hat()); it.hut.group.add(straw); things.roofs = [t.props.add(drawHoist, RAILS.at, RAILS.out), t.props.add(drawLamps), straw]; it.leaf = hung(it.framed.group, t.props.add(drawLeaf)); it.leaf.position.set(HINGE.x, 0, HINGE.z); things.frame = [t.props.add(frameUp, FRAMED.at, FRAMED.out), it.leaf];
  for (const o of Object.values(things).flat()) o.visible = false; await it.lift.readies(); await t.props.readies();
}
const makes = (t: Tools, it: Here): Promise<void> => (it.made ??= furnishes(t, it).catch((e: unknown) => { console.warn('not made beforehand:', e); }));
const SOLID: Partial<Readonly<Record<Group, () => BoxCol[]>>> = { plank: plankSolids, roofs: hoistSolids, frame: () => STANDS.map(({ x, y, z, hx, hy, hz }) => ({ ...FRAMED.to(x, y, z), hx, hy, hz, rot: turn('y', FRAMED.out) })) };
/** What of it is there in that beat, and who. null: nothing, and the terrace has its own people again */
function shows(t: Tools, it: Here, id: M7Beat | null): void {
  const { phys } = t.o.fight; for (const g of Object.keys(THERE) as Group[]) {
    const on = !!id && isThere(g, id), make = SOLID[g]; for (const o of it.things[g]) o.visible = on; if (make && on && !it.solid[g]) it.solid[g] = phys.addStatic(make()); if (!on && it.solid[g]) { phys.removeBody(it.solid[g]!); delete it.solid[g]; }
  }
  if (!id || nth(id) > nth('way-in')) slabs.lifts(phys); if (!id || !isThere('mouth', id)) Cast.in(it.heap.game).clear(); const c = Cast.in(it.line.game); if (!id || !isThere('line', id)) { c.clear(); People.of(it.line.game, LINES).stop(); } else if (id === 'faces') for (const who of ['cook', 'father', 'company', 'cart-man']) c.away(who); if (id !== 'frame') Cast.in(it.framed.game).clear();
  if (id && nth(id) >= nth('roll-call') && nth(id) <= nth('faces')) it.lift.stands(0); else if (!id || rowOf(id).place !== 'lift') { rideIn(it.lift)?.stop(); it.lift.leaves(); } if (id !== 'forty') { Cast.in(it.room.at.game).clear(); }
  for (const who of GONE) if (id) street.gone.add(who); else street.gone.delete(who);
}
/** the lamps it lends the city: the four nearest burn */
function burns(it: Here): Lends[] | null {
  const id = it.beats?.beat as M7Beat | undefined, on = (d: Doorway, x: number, y: number, z: number, power: number, colour: Lends['colour']): Lends => { const p = d.to(x, y, z); return { at: [p.x, p.y, p.z], colour, power }; }, GOLD = [1, 0.75, 0.42] as const;
  if (it.things.frame[0]?.visible) return [on(FRAMED, FRAME.x, FRAME.high + 0.1, FRAME.z + 0.7, 34, [1, 0.6, 0.34]), on(FRAMED, TABLE.x + 0.7, TABLE.high + 0.75, TABLE.z + 0.1, 22, [1, 0.72, 0.42])]; if (!id) return null;
  if (rowOf(id).place === 'lift') { const { door } = it.lift.at; return [...[-2, 2].map((x) => on(door, x, -0.5, 0, 16, GOLD)), ...[-1, 1].map((e) => on(door, e * 2.6, 1.1, e * 3.5, 24, GOLD))]; }
  if (id === 'glide') return [...LAMPS.map(({ x, y, z }): Lends => ({ at: [x, y - 0.4, z], colour: [1, 0.34, 0.2], power: 70 })), on(HUT, 0, 2.5, 0.8, 24, GOLD)]; return null;
}

function plays(t: Tools, it: Here): void {
  const { quests, file } = t.o.visit; if (it.beats) return; if (!quests.on(ID)) t.begins(); const kept = file.mine.get(beatPart).at, { game } = t.o; let gone = false;
  /* (the steps before the beat he goes on with are behind him) */ for (const p of ROWS.slice(0, Math.max(0, nth(kept[ID])))) if (p.step && p.step !== 'forty') ticks(t.o.visit, ID, p.step); else if (p.step) chooses(t);
  const beats: Beats = new Beats(parts(t, it), { at: kept[ID], on: (id) => { kept[ID] = id; t.o.hears?.({ mission: ID, beat: id, place: rowOf(id).place }); t.o.soon(); }, done: (step) => { if (step === 'forty') chooses(t); else ticks(t.o.visit, ID, step); }, fell: () => game.hero.dead, left: () => !game.hero.dead && (gone = left(it, rowOf(kept[ID]))) });
  const over = (how: string): void => {
    it.beats = null; it.now = null; t.scene(null); t.o.hears?.(null); it.lift.lets(); if (how === 'done') { delete kept[AMID]; delete kept[ID]; chooses(t); finishes(t.o.visit, ID); t.o.soon(); return; }
    it.again = !gone; if (gone) { delete kept[AMID]; shows(t, it, null); } t.o.soon();
  };
  if (!t.o.plays(beats.playing, over)) { beats.playing.stop(); return; } it.beats = beats; kept[AMID] = 'yes';
}
/** What he told the forty is a step of the quest: the talk has kept it. (Whoever comes in later than that has told them to go on waving, as beats.ts has it) */
function chooses(t: Tools): void { const { quests } = t.o.visit; if (quests.step(ID)?.id !== 'forty') return; const said = t.o.game.chose(`${ID}/forty`); quests.choose(ID, 'forty', said === 'home' ? 'home' : 'wave'); }

/** on the lift: whoever the beat names, or its roof */ const aloft = (it: Here): Vec => { const { x, y, z } = it.now?.todo?.at ?? { x: 0, y: 1, z: 0 }; return it.lift.at.door.to(x, y, z); };
function act(t: Tools): Act {
  const it = all.get(t)!, { o } = t, beat = (): string | undefined => o.visit.file.mine.get(beatPart).at[ID], row = (): Row => rowOf(beat());
  const offer = { id: 'six hundred and eleven', get at() { return waits(row()); }, reach: 2.4, get word() { return beat() ? 'Go on: Six Hundred and Eleven' : 'Go up to Yun'; }, press: () => { void o.covered?.(() => { plays(t, it); }); } };
  return {
    says: () => (it.beats ? it.now?.todo?.text ?? null : beat() ? 'Go back to the terrace before Red Door' : 'Go to the heap before Red Door'), offers: () => (it.beats ? [] : [offer]),
    /* (under the heap the knocking leads him, and the arrow as far as the red door) */ to: () => (it.beats ? (it.beats.playing as Playing & { to?: Vec | null }).to ?? (it.under.room.on ? SILL : it.lift.on ? aloft(it) : null) : waits(row())),
    tick() {
      const { hero } = o.game; if (far(hero.pos, waits(row())) < MAKES) void makes(t, it); it.under.room.tick(); it.room.room.tick(); if (it.again && o.calm && !hero.dead) { it.again = false; void o.covered?.(() => { plays(t, it); }); }
    },
  };
}

const HIGH = (p: Vec, by: number): Vec => ({ ...p, y: p.y + by });
export const story: Story = {
  // (whole, and shut until mission 6 and all before it are in the city as well)
  quest: ID, giver: 'yun', roles: {}, before: act,
  /* (a step is over with its beat, and not for whoever strolls by: so what is only to be reached lies over his head) */ told: ['heap-bottom', 'changing-room', 'red-door-frame'], places: { 'the-heap': FOOT, 'heap-slab': HEAP.to(7.75, 6, 8.3), 'heap-bottom': HIGH(HEAP.to(0, 0, 0), 40), 'roll-call-line': CALLED, 'fei-by-the-screen': LINE.to(-2.9, 0.05, 16.6), 'glass-lift': BY_PLANK, 'changing-room': HIGH(RAILS.to(0, 207, 0), 9), 'red-door-frame': HIGH(EVENING, 14) },
  acts: { lift: act, knocking: act, missing: act, fei: act, faces: act, forty: act, glide: act, knock: act }, rests: ['red-door.patrol'],
  begin(t) {
    const { visit } = t.o, own = (scene: string): string => (scene.includes('/') ? scene : `${ID}/${scene}`), /* (its talks, its lines and what it keeps are this quest's, whatever mission the page itself was opened with) */ city = as(t.o.game, { talk: (id: string) => t.o.game.talk(own(id)), said: (scene: string, line?: string) => t.o.game.said(own(scene), line), chose: (name: string) => t.o.game.chose(own(name)), mark: (name: string, option: string) => visit.quests.mark(ID, name, option) });
    const heap = new AtDoor(city, HEAP, HEAP_MARKS, { id: 'gap' }), line = new AtDoor(city, LINE, LINE_MARKS, { id: 'gap' }), framed = new AtDoor(city, FRAMED, FRAMED_MARKS, { id: 'evening' }), hut = new AtDoor(city, HUT), under = new Under(t, city), lift = new Lift(t, city), room = new Changing(t, city);
    const it: Here = { city, heap, line, framed, hut, under, lift, room, beats: null, made: null, again: !!visit.file.mine.get(beatPart).at[AMID] && !!visit.quests.on(ID), now: null, things: { mouth: [], line: [], plank: [], roofs: [], frame: [] }, solid: {}, leaf: null, undo: () => { city.extras.delete(follows); lends(null); } }; let lit = false;
    const follows = { draw() { for (const at of [heap, line, framed, hut]) at.follow(); under.draw(); room.draw(); lift.draw(); slabs.draw(); if (it.leaf) it.leaf.rotation.y = HINGE.turn(); const l = burns(it); if (l || lit) lends(l); lit = !!l; }, stop: () => undefined }; city.extras.add(follows); all.set(t, it); leaf.open = leaf.was = 0;
  },
  sets() { /* (its people are its own) */ },
  /** the door and the three at the table stay until he is out of their sight */
  after: (t) => ({ tick() { const it = all.get(t); if (it?.things.frame[0]?.visible && far(t.o.game.hero.pos, MID) > 50) shows(t, it, null); } }),
  end(t) { const it = all.get(t); if (!it) return; shows(t, it, null); it.under.stop(); it.room.stop(); it.lift.stop(); for (const at of [it.heap, it.line, it.framed, it.hut]) { Cast.in(at.game).stop(); at.stop(); } it.undo(); all.delete(t); },
};
