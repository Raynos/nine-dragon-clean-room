// Nobody Believes a Screen, mission 13, in the city: out of the First Station's front door through the falling water and up the rock beside it; the pump pit on top; behind the giant screen
// of Station Road, where he fights in the projector's beam; tea with Uncle Shing; right across the gorge under Kang's umbrella to his door frame; Mrs Fong among the valves; and out on the
// clinic tower's street, where the next one begins. The beats are src/one/m13; here is only where they are, what of it is there when, what each step of the quest is done with, and how he
// begins and goes on.
import * as THREE from 'three/webgpu';
import type { Beat, Cue, Game, Mark, Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import { type BoxCol, turn } from '../../../core/physics';
import { Set4 } from '../../../look/hall/build';
import type { Shape } from '../../../look/hall/paints';
import { comesTo, lends } from '../../../zone/city/now';
import type { Lends } from '../../../zone/city/lent';
import beatPart from '../../../zone/parts/beat';
import { street } from '../../../zone/people';
import { as } from '../../../zone/stories/as';
import { Beats, type BeatPart, stillOf } from '../../../zone/stories/beats';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import { finishes, ticks } from '../../../zone/stories/ticks';
import { AtDoor, Doorway } from '../../m3/where';
import { Cast } from '../../m4/cast';
import { FRAME, drawLeaf, frameUp, HINGE, SHUT, STANDS } from '../../m7/set';
import { FRAMED } from '../../m7/where';
import { MARKS as RING } from '../../m14/ring';
import { within } from '../../m14/where';
import type { Closed } from '../../m19/closed';
import { M13, type M13Beat } from '../../m13/beats';
import { beam, boards, filmOff, isItOn, relay, SHOW_LIGHTS, SHOW_MARKS, ten } from '../../m13/bridge';
import { climb, fall, irons, LIGHTS, rope, shaft, shelves, stones, water } from '../../m13/falls';
import { clinics, desk, lift, oneNight, slowly, studioRoom, tea, valveRoom } from '../../m13/studio';
import { crates, DOWN_LIGHTS, farOff, FRAME_LIGHTS, glide, gone, lamps, ledge, oneWay, pack, starts, tenPast } from '../../m13/valley';
import { CLIMB, CLIMB_MARKS, FALL, FALL_MARKS, FRAME_MARKS, LANDS, SHOW_AT, STEPS, YARD, YARD_MARKS } from '../../m13/where';

const ID = 'm13', /** kept while it is played: whoever opens the page again in the middle of it is in the middle of it again */ AMID = 'm13 amid', /** m: so near he comes before anything is made for it */ MAKES = 40;
type Row = { readonly id: M13Beat; readonly place: (typeof M13)[number]['place']; readonly step?: string };
const ROWS: readonly Row[] = M13, rowOf = (id: string | undefined): Row => ROWS.find((b) => b.id === id) ?? ROWS[0]!, nth = (id: string | undefined): number => ROWS.findIndex((b) => b.id === id);
/** whose lines may be said, from that beat on */
const SCENES: Partial<Readonly<Record<M13Beat, string | null>>> = { fall: 'fall', climb: 'climb', shaft: null, beam: 'beam', 'is-it-on': 'is-it-on', lift: 'lift', tea: 'studio', glide: 'glide', 'ten-past': 'ten-past', 'one-way': null };
/** he is put somewhere else there, or things are made: nothing is to be seen until it is done */ const DARK: readonly M13Beat[] = ['fall', 'shaft', 'relay', 'lift', 'tea', 'one-night', 'glide', 'one-way', 'slowly', 'clinics'];
/** who of the terrace's own people is away while it is played there: the crew stands where they are */ const GONE = ['digs-low', 'listens', 'foreman', 'waits', 'waits-too', 'calls-top', 'carries', 'brings'].map((id) => `red-door/${id}`);

type Group = 'falls' | 'pit' | 'boards' | 'gorge' | 'frame' | 'crates';
/** what of it is there from which beat to which */
const THERE: Readonly<Record<Group, readonly [from: M13Beat, to: M13Beat]>> = { falls: ['fall', 'climb'], pit: ['shaft', 'shaft'], boards: ['relay', 'is-it-on'], gorge: ['glide', 'glide'], frame: ['glide', 'one-way'], crates: ['one-way', 'one-way'] };
const isThere = (g: Group, id: M13Beat): boolean => nth(id) >= nth(THERE[g][0]) && nth(id) <= nth(THERE[g][1]);
/** the drawings that make a group up, and where each of them lies */
type Draws = readonly [draw: (s: Set4) => void, at: Doorway];
const ZERO = new Doorway(), ARCH = new Doorway(LANDS[1]!), frameDraws = (s: Set4): void => { frameUp(s.shape); };
const SETS: Readonly<Record<Group, readonly Draws[]>> = { falls: [[stones, FALL], [shelves, CLIMB]], pit: [[rope, YARD]], boards: [[boards, SHOW_AT]], gorge: [[ledge, ARCH], [lamps, ZERO]], frame: [[frameDraws, FRAMED]], crates: [[crates, FRAMED]] };
const BURNS: Partial<Readonly<Record<M13Beat, readonly Lends[]>>> = { fall: LIGHTS, climb: LIGHTS, relay: SHOW_LIGHTS, ten: SHOW_LIGHTS, beam: SHOW_LIGHTS, 'is-it-on': SHOW_LIGHTS, glide: DOWN_LIGHTS, 'ten-past': FRAME_LIGHTS, 'one-way': FRAME_LIGHTS };
/** what is solid of a drawing, in the city */
export const solidsOf = ([draw, door]: Draws): BoxCol[] => { const s = new Set4(); draw(s); return s.solids.map((b): BoxCol => ({ ...b, ...door.to(b.x, b.y, b.z), rot: turn('y', door.out) })); };
/** and all of a group's */
export const solids = (g: Group): BoxCol[] => [...SETS[g].flatMap(solidsOf), ...(g === 'frame' ? [...STANDS, SHUT].map(({ x, y, z, hx, hy, hz }): BoxCol => ({ ...FRAMED.to(x, y, z), hx, hy, hz, rot: turn('y', FRAMED.out) })) : [])];

interface Here {
  city: Game; at: Readonly<Record<'falls' | 'rock' | 'pit' | 'boards' | 'frame', AtDoor>>; studio: Closed; valves: Closed; beats: Beats | null; made: Promise<void> | null; /** as soon as he is on his feet again it goes on where he was */ again: boolean; /** how often he was beaten at that beat */ tries: number; lost: string | null;
  now: (Playing & { todo?: { text: string; at?: Vec } | null }) | null; things: Record<Group, THREE.Object3D[]>; solid: Partial<Record<Group, ReturnType<Game['fight']['phys']['addStatic']>>>; hooks: Game['hero']['moreHooks'] | null; aboard: Game['aboard'] | undefined; runs: ReturnType<typeof water> | null; undo(): void;
}
const all = new WeakMap<Tools, Here>();
const START = (it: Here): Readonly<Record<M13Beat, Beat>> => ({ fall, climb, shaft, relay, ten, beam, 'is-it-on': isItOn, lift, tea, desk, 'one-night': oneNight, glide: glide(it.city, comesTo), 'ten-past': tenPast, 'one-way': oneWay, slowly, clinics });
const spot = (d: Doorway, m: Mark): { at: Vec; facing: number } => ({ at: d.to(m.at.x, m.at.y, m.at.z), facing: m.facing + d.out });
/** he is put there, out of whatever closed place he is in */
const puts = async (it: Here, to: { at: Vec; facing: number }): Promise<void> => { await comesTo(to.at); const room = [it.studio, it.valves].find((r) => r.room.on); if (room) await room.leaves(to); else it.city.put(to); };

export const parts = (t: Tools, it: Here): BeatPart[] => ROWS.map(({ id, step, place }): BeatPart => ({ id, ...(step ? { step } : {}), ...(DARK.includes(id) ? { dark: true as const } : {}), async start(fresh) {
  if (id in SCENES) t.scene(SCENES[id]!); await makes(t, it); it.now = null; shows(t, it, id); const cue = (game: Game): Cue => ({ game, place: game, other: () => null, tries: it.lost === id ? it.tries : 0, fresh }), beat = START(it)[id], tells = async (at: AtDoor): Promise<Playing> => { const p = await at.tells(beat)(cue(at.game)); await Cast.ready(); return (it.now = p); };
  switch (place) {
    case 'falls': await puts(it, spot(FALL, FALL_MARKS.start!)); return tells(it.at.falls);
    case 'rock': if (fresh) await puts(it, spot(CLIMB, CLIMB_MARKS.foot!)); return tells(it.at.rock);
    case 'pit': await puts(it, spot(YARD, YARD_MARKS.yard!)); return tells(it.at.pit);
    case 'boards': if (id === 'relay' || fresh) await puts(it, spot(SHOW_AT, SHOW_MARKS[id === 'relay' ? 'start' : id === 'ten' ? 'relay' : 'beam'])); return tells(it.at.boards);
    case 'studio': case 'valves': { const room = place === 'studio' ? it.studio : it.valves; await room.readies(); if (!room.room.on) await room.goes(id === 'lift' || place === 'valves' ? 'start' : 'chair'); return tells(room.at); }
    case 'gorge': await puts(it, starts(0)); return (it.now = await beat(cue(it.city)));
    case 'frame': if (fresh) await puts(it, spot(FRAMED, FRAME_MARKS.door!)); return tells(it.at.frame);
    default: await puts(it, RING.out!); return (it.now = await beat(cue(it.city)));
  }
} }));

/** the drawings, the water, the leaf of Kang's door; and their shaders */
async function furnishes(t: Tools, it: Here): Promise<void> {
  for (const g of Object.keys(SETS) as Group[]) it.things[g] = SETS[g].map(([draw, at]) => t.props.add((s: Shape) => { draw(new Set4(s)); }, at.at, at.out));
  const w = (it.runs = water()); it.at.falls.group.add(w.mesh); it.things.falls.push(w.mesh); const l = t.props.add(drawLeaf); it.at.frame.group.add(l); l.position.set(HINGE.x, 0, HINGE.z); it.things.frame.push(l);
  for (const o of Object.values(it.things).flat()) o.visible = false; pack(it.city); await t.props.readies(); await t.props.makes(it.at.falls.group);
}
const makes = (t: Tools, it: Here): Promise<void> => (it.made ??= furnishes(t, it).catch((e: unknown) => { console.warn('not made beforehand:', e); }));
/** What of it is there in that beat, and who. null: nothing, and all is the city's again */
function shows(t: Tools, it: Here, id: M13Beat | null): void {
  const { phys } = t.o.fight, { city, at } = it, { hero } = city; for (const g of Object.keys(THERE) as Group[]) {
    const on = !!id && isThere(g, id); for (const o of it.things[g]) o.visible = on; if (on && !it.solid[g]) it.solid[g] = phys.addStatic(solids(g)); if (!on && it.solid[g]) { phys.removeBody(it.solid[g]!); delete it.solid[g]; }
  }
  // (what his hook takes on the rock; and most of the way he is over ground of no district: its own beats catch him there, not the city's border)
  const rock = !!id && isThere('falls', id); if (rock && !it.hooks) { const was = hero.moreHooks, own = irons(); it.hooks = was; hero.moreHooks = (eye) => [...was(eye), ...own.filter((a) => Math.hypot(a.x - eye.x, a.y - eye.y, a.z - eye.z) < hero.hookReach)]; } else if (!rock && it.hooks) { hero.moreHooks = it.hooks; it.hooks = null; }
  const free = !!id && id !== 'clinics'; if (free && it.aboard === undefined) { it.aboard = city.aboard; city.aboard = () => true; } else if (!free && it.aboard !== undefined) { city.aboard = it.aboard; it.aboard = undefined; }
  if (!id || !isThere('boards', id)) { filmOff(city); Cast.in(at.boards.game).clear(); } if (id !== 'glide') gone(city); if (!id || nth(id) < nth('ten-past') || nth(id) > nth('one-way')) Cast.in(at.frame.game).clear(); if (!id || rowOf(id).place !== 'studio') Cast.in(it.studio.at.game).clear(); if (id !== 'slowly') Cast.in(it.valves.at.game).clear();
  const crew = !!id && isThere('frame', id); for (const who of GONE) if (crew) street.gone.add(who); else street.gone.delete(who);
}

const far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** What he asked Shing for is a mark the talk keeps. Whoever comes in later than that has asked for nothing */
const asked = (t: Tools): void => { if (!t.o.game.chose(`${ID}/gift`)) t.o.visit.quests.mark(ID, 'gift', 'nothing'); };
function plays(t: Tools, it: Here): void {
  const { quests, file } = t.o.visit; if (it.beats) return; if (!quests.on(ID)) t.begins(); const kept = file.mine.get(beatPart).at, { game } = t.o, did = (step: string): void => { if (step === 'ask') asked(t); ticks(t.o.visit, ID, step); };
  /* (the steps before the beat he goes on with are behind him) */ for (const p of ROWS.slice(0, Math.max(0, nth(kept[ID])))) if (p.step) did(p.step);
  const beats: Beats = new Beats(parts(t, it), { at: kept[ID], on: (id) => { kept[ID] = id; if (it.lost !== id) { it.lost = null; it.tries = 0; } t.o.hears?.({ mission: ID, beat: id, place: rowOf(id).place }); t.o.soon(); }, done: did, fell: () => game.hero.dead && kept[ID] !== 'shaft' && kept[ID] !== 'beam' });
  const over = (how: string): void => {
    const was = kept[ID]; it.beats = null; it.now = null; t.scene(null); t.o.hears?.(null); if (how === 'done') { delete kept[AMID]; delete kept[ID]; shows(t, it, null); finishes(t.o.visit, ID); t.o.soon(); return; }
    it.again = true; it.lost = was ?? null; it.tries++; t.o.soon();
  };
  if (!t.o.plays(beats.playing, over)) { beats.playing.stop(); return; } it.beats = beats; kept[AMID] = 'yes';
}

function act(t: Tools): Act {
  const it = all.get(t)!, { o } = t, beat = (): string | undefined => o.visit.file.mine.get(beatPart).at[ID];
  const offer = { id: 'nobody believes a screen', at: STEPS, reach: 2.4, get word() { return beat() ? 'Go on: Nobody Believes a Screen' : 'Walk out through the water'; }, press: () => { void o.covered?.(() => { plays(t, it); }); } };
  return {
    count: () => stillOf(it.beats), says: () => (it.beats ? stillOf(it.beats)?.text ?? it.now?.todo?.text ?? null : 'Go to the front door of the First Station'), offers: () => (it.beats ? [] : [offer]),
    to: () => (it.beats ? (it.beats.playing as Playing & { to?: Vec | null }).to ?? null : STEPS),
    tick() { const { hero } = o.game; if (far(hero.pos, STEPS) < MAKES) void makes(t, it); it.studio.room.tick(); it.valves.room.tick(); if (it.again && o.calm && !hero.dead) { it.again = false; void o.covered?.(() => { plays(t, it); }); } },
  };
}

const HIGH = (p: Vec, by: number): Vec => ({ ...p, y: p.y + by });
export const story: Story = {
  // (whole, and shut until mission 12 and all before it are in the city as well)
  quest: ID, giver: 'old-man', roles: {}, before: act,
  /* (a step is over with its beat, and not for whoever strolls by: so what is only to be reached lies over his head) */ told: ['relay-gantry', 'red-door-frame', 'fong-valve-hall', 'clinic-ring'], places: { 'relay-gantry': SHOW_AT.to(5.4, 0, 0), 'shing-studio': LANDS[0]!, 'red-door-frame': HIGH(FRAMED.to(FRAME.x, 0, FRAME.z), 14), 'fong-valve-hall': HIGH(FRAMED.to(FRAME.x, 0, FRAME.z), 14), 'clinic-ring': HIGH(RING.start!.at, 9) },
  acts: { front: act, guards: act, tea: act, ask: act, window: act, fong: act, clinics: act },
  begin(t) {
    const { visit } = t.o, own = (scene: string): string => (scene.includes('/') ? scene : `${ID}/${scene}`), /* (its talks, its lines and what it keeps are this quest's, whatever mission the page itself was opened with) */ city = as(t.o.game, { talk: (id: string) => t.o.game.talk(own(id)), said: (scene: string, line?: string) => t.o.game.said(own(scene), line), chose: (name: string) => t.o.game.chose(own(name)), mark: (name: string, option: string) => visit.quests.mark(ID, name, option) });
    const door = (d: Doorway, marks: Readonly<Record<string, Mark>>, id: string): AtDoor => { const a = new AtDoor(city, d, marks, { id }); within(a.game, city); return a; }, at = { falls: door(FALL, FALL_MARKS, 'falls'), rock: door(CLIMB, CLIMB_MARKS, 'rock'), pit: door(YARD, YARD_MARKS, 'pit'), boards: door(SHOW_AT, SHOW_MARKS, 'boards'), frame: door(FRAMED, FRAME_MARKS, 'frame') };
    const it: Here = { city, at, studio: studioRoom(t, city), valves: valveRoom(t, city), beats: null, made: null, again: !!visit.file.mine.get(beatPart).at[AMID] && !!visit.quests.on(ID), tries: 0, lost: null, now: null, things: { falls: [], pit: [], boards: [], gorge: [], frame: [], crates: [] }, solid: {}, hooks: null, aboard: undefined, runs: null, undo: () => { city.extras.delete(follows); lends(null); } }; let lit: unknown = null;
    const follows = { draw(dt: number) { for (const a of Object.values(at)) a.follow(); it.studio.draw(); it.valves.draw(); if (it.things.falls[0]?.visible) it.runs?.tick(dt); const l = BURNS[it.beats?.beat as M13Beat] ?? null; if (l !== lit) lends((lit = l) as readonly Lends[] | null); }, stop: () => undefined }; city.extras.add(follows); all.set(t, it);
  },
  sets() { /* (its people are its own) */ },
  end(t) { const it = all.get(t); if (!it) return; shows(t, it, null); farOff(it.at.frame.game); filmOff(it.city, true); it.studio.stop(); it.valves.stop(); for (const a of Object.values(it.at)) { Cast.in(a.game).stop(); a.stop(); } pack(it.city)?.stop(); it.runs?.mesh.geometry.dispose(); it.undo(); all.delete(t); },
};
