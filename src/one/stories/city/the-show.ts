// The Show, mission 4, in the city: from the table on the roof beside the theatre down the gorge under the umbrella, past the queue on the stair of the Drowned Market into its
// flooded hall, and to Madam Rain, who is only in the water. Then home on his own feet, and in the evening the red door, which he minds for Kang: eighty-eight in, eighty-eight
// out. The beats are src/one/m4; here is only where they are, what each step of the quest is done with, and how he begins and goes on.
import * as THREE from 'three/webgpu';
import { film } from '../../../../pages/one/film';
import type { Beat, Cue, Game, Mark, Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import { zone as market } from '../../../districts/drowned-market/zone';
import { RED_DOOR } from '../../../districts/red-door/doorway';
import type { Shape } from '../../../look/hall/paints';
import { LIFT, prints } from '../../../look/hall/prints';
import { stock, TAKEN } from '../../../look/hall/stock';
import { dice } from '../../../look/stand/street';
import { door as leaf, DOORWAY } from '../../../look/terrace/leaves';
import beatPart from '../../../zone/parts/beat';
import { comesTo, lends } from '../../../zone/city/now';
import { as } from '../../../zone/stories/as';
import { Beats, type BeatPart, stillOf } from '../../../zone/stories/beats';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import { AtDoor } from '../../m3/where';
import { finishes, ticks } from '../../../zone/stories/ticks';
import { backstage } from '../../m4/backstage';
import { M4, type M4Beat, type Where } from '../../m4/beats';
import { Cast } from '../../m4/cast';
import * as red from '../../m4/door';
import { leaves, leftBoot, theList } from '../../m4/hall';
import { rain } from '../../m4/rain';
import { Behind } from '../../m4/rooms';
import { boards, boardSolids, glide, noQueueThere, stairs, table, talkAtTable } from '../../m4/roofs';
import { about, FLAME, FLAME_LIGHT, laid, TOP } from '../../m4/table';
import { DOOR, DOOR_MARKS, DOWN, HALL_DOOR, HALL_MARKS, LOW, ROOF_MARKS, SEATS, STAIR, TABLE } from '../../m4/where';

const ID = 'm4', /** kept while it is played: whoever opens the page again in the middle of it is in the middle of it again */ AMID = 'm4 amid', /** m: so near he comes before anybody is made for it */ MAKES = 60;
/** whose lines may be said, from that beat on */
const SCENES: Partial<Readonly<Record<M4Beat, string | null>>> = { glide: 'landing', queue: 'queue', 'left-boot': null, rain: 'hall-fight', list: null, home: null, 'coat-off': 'coat-off', regulars: 'regulars', stream: 'lift', late: null, squad: 'squad', backstage: null, coat: null, knock: 'coat', seat: 'coat', last: null };
/** he is put somewhere else there, or things are made: nothing is to be seen until it is done */ const DARK: readonly M4Beat[] = ['addresses', 'left-boot', 'list', 'backstage', 'coat', 'seat', 'eighty-eight'];
/** come back to, it begins at that earlier one */ const BACK: Partial<Readonly<Record<M4Beat, M4Beat>>> = { leaves: 'list', knock: 'coat' };
type Row = { readonly id: M4Beat; readonly place: Where; readonly step?: string; readonly night?: true };
const ROWS: readonly Row[] = M4, rowOf = (id: string | undefined): Row => ROWS.find((b) => b.id === id) ?? ROWS[0]!, nth = (id: string | undefined): number => ROWS.findIndex((b) => b.id === id);
/** by day it ends as he turns away from her; then the way home is his own, until he knocks */ const NIGHT: M4Beat = 'home';
/** the door stands open from the favour on, until all of them are out */ const OPEN = (id: string): boolean => nth(id) >= nth('favour');

interface Things { roof: THREE.Object3D[]; door: THREE.Object3D[]; open: THREE.Object3D | null; solid: ReturnType<Game['fight']['phys']['addStatic']> | null }
interface Here { city: Game; roof: AtDoor; hall: AtDoor; door: AtDoor; house: Behind; store: Behind; beats: Beats | null; made: Promise<void> | null; /** as soon as he is on his feet again it goes on where he was */ again: boolean; things: Things; /** they sit round the table and wait for him */ waits: boolean; undo(): void }
const all = new WeakMap<Tools, Here>();

const START = (it: Here): Readonly<Record<M4Beat, Beat>> => ({
  addresses: talkAtTable, glide: glide(it.city), queue: stairs, 'left-boot': leftBoot(it.city), rain: rain(it.hall.game), list: theList(it.city), leaves: leaves(it.city), /* (he has knocked: that is how the night begins) */ home: () => ({ hands: 'walk', tick: () => 'done', stop() {} }) as Playing,
  favour: red.theFavour, 'coat-off': red.coatOff, regulars: red.regulars, stream: red.stream, late: red.late, squad: red.squad, passage: red.passage, backstage: backstage(it.city), coat: film('coat', red.theCoat), knock: film('knock', red.knock), 'count-out': red.countOut, seat: red.seat, 'eighty-eight': red.talk88, last: red.last,
});
/** the red leaves, open or as they were hung */ const opens = (it: Here, yes: boolean): void => { it.city.show('door', 'gone'); it.city.show('new door', yes ? 'none' : '1'); if (it.things.open) it.things.open.visible = yes; };

/** the beats in their order: those of the day, or those of the night */
export const parts = (t: Tools, it: Here, night: boolean): BeatPart[] => ROWS.filter((b) => !!b.night === night).map(({ id, step, place }): BeatPart => ({ id, ...(step ? { step } : {}), ...(BACK[id] ? { back: BACK[id] } : {}), ...(DARK.includes(id) ? { dark: true as const } : {}), async start(fresh) {
  if (id in SCENES) t.scene(SCENES[id]!); await makes(t, it); const cue = (game: Game): Cue => ({ game, place: game, other: () => null, tries: 0, fresh }), beat = START(it)[id];
  if (place === 'roof') it.waits = false; if (place === 'house' || place === 'store') { const room = it[place]; await room.readies(); await room.goes(place === 'house' ? 'aisle' : 'start'); const p = await room.at.tells(beat)(cue(room.at.game)); await Cast.ready(); return p; }
  for (const { room } of [it.house, it.store]) if (room.on) { await comesTo(RED_DOOR.at); await new Promise<void>((yes) => { const m = DOOR_MARKS.beside!; room.leaves({ at: RED_DOOR.to(m.at.x, m.at.y, m.at.z), facing: m.facing + RED_DOOR.out }, yes); }); }
  if (place === 'door') { /* (the page opened in it: before Red Door stands nobody hears that its leaves are open, 25 December 2026) */ await comesTo(RED_DOOR.at); opens(it, OPEN(id)); } if (night) shows(t, it, 'door'); /* (whoever opens the page again in the middle of it: the boards to the rim were only put up while nobody played, and he stood on the roof for good) */ else if (place === 'roof') shows(t, it, 'roof');
  /* (in the glide and in her fight he is in the city's own metres: those two are not told in a place's) */ const p = id === 'glide' ? await beat(cue(it.roof.game)) : id === 'rain' ? await beat(cue(it.city)) : await (place === 'roof' ? it.roof : place === 'door' ? it.door : it.hall).tells(beat)(cue((place === 'roof' ? it.roof : place === 'door' ? it.door : it.hall).game)); await Cast.ready(); return p;
} }));

const far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** m: so far from where a beat plays he has walked away. The way down is long, and whoever misses the bridge still has the stairs */
const AWAY: Readonly<Record<Where, number>> = { roof: 150, ring: 75, hall: 75, door: 45, house: 45, store: 45 };
const off = (p: Vec, at: Where): number => (at === 'roof' ? Math.min(far(p, TABLE.at), ...DOWN.map((d) => far(p, d.at))) : at === 'ring' || at === 'hall' ? far(p, HALL_DOOR.to(0, STAIR.head.y / 2, 0)) : far(p, RED_DOOR.at));

/** what the mission brings along: the table with its food and the boards to the roof's rim; the coats, the screen over the gorge and the open leaves at the red door */
async function furnishes(t: Tools, it: Here): Promise<void> {
  const { things } = it, roof = new THREE.Group(), door = new THREE.Group(); roof.visible = door.visible = false; it.roof.group.add(roof); it.door.group.add(door);
  things.roof = [roof, t.props.add((s) => { boards(s); laid(s); }, TABLE.at, TABLE.out)]; things.door = [door, t.props.add(frame, RED_DOOR.at, RED_DOOR.out)]; things.open = t.props.add((s) => { const w = DOORWAY.half - 0.03; for (const a of [-1, 1]) s.at([a * w, 0, -0.06], -a * 84, () => { s.at([-a * w, 0, 0], 0, () => { leaf(false, s, [a]); }); }); }, RED_DOOR.at, RED_DOOR.out);
  roof.add(...await about(Object.values(SEATS)));
  const { rack } = DOOR, r = dice(88); door.add(...await stock((put, apart) => {
    for (const x of [-0.765, 0.765]) put('coat-rail', [rack.x + x, LOW, rack.z]); put('umbrella-stand', [rack.x - 1.85, LOW, rack.z - 0.1], 30);
    // (dark ones close together, and one of another brown: that is the one he takes)
    for (let i = 0; i < 17; i++) { const at = [rack.x - 1.38 + i * 0.17, LOW + 1.82, rack.z] as const, lie = 90 + 14 * (r() - 0.5); if (i === 13) apart(TAKEN, (one) => one('coat', at, 90, 'grey-brown')); else if (r() < 0.3) put('jacket', at, lie); else put('coat', at, lie, ['own', 'blue', 'own', 'brown'][i % 4]!); }
  }), ...(typeof document === 'undefined' ? [] : await prints([{ name: LIFT, at: [DOOR.screen.x, DOOR.screen.y, DOOR.screen.z - 0.12], turn: 180, wide: 6.4, high: 3.6, glow: { by: 0.9 } }, { name: 'm3-cloakroom', at: [rack.x, LOW + 2.2, 0.06], turn: 0, wide: 1.1, high: 0.4 }])));
}
/** the screen's frame: it stands on two posts at the rail, and hangs over it. And the grille in the theatre's side wall, its bars pushed aside a little, with the store's light behind them */
function frame(s: Shape): void { const { x, y, z } = DOOR.screen, IRON = { scan: 'metal-flaking', tint: [0.2, 0.2, 0.22], wet: 0.4, grime: 0.7 } as const; s.box([x - 3.36, y - 1.96, z - 0.1], [x + 3.36, y + 1.96, z + 0.12], { scan: 'plain', tint: [0.05, 0.05, 0.055] }, { bevel: 0.03 }); for (const a of [-1, 1]) { s.box([x + a * 2.6 - 0.07, LOW - 0.9, z + 0.12], [x + a * 2.6 + 0.07, y + 1.7, z + 0.26], IRON, { bevel: 0.01 }); s.tube([[x + a * 2.6, LOW - 0.8, z + 0.2], [x + a * 2.6, LOW - 0.05, z - 0.8]], 0.04, IRON, 6); }
  const g = DOOR.grille; s.at([g.x, g.y, g.z], 90, () => {
    s.box([-0.72, 0, 0.005], [0.72, 2.02, 0.03], { scan: 'plain', tint: [0.012, 0.011, 0.01] }); s.box([-0.6, 0.02, 0.03], [-0.42, 1.9, 0.034], { scan: 'plain', tint: [1, 0.6, 0.28], glow: 0.55 }); for (const [a, b, c, d] of [[-0.82, 0, -0.72, 2.12], [0.72, 0, 0.82, 2.12], [-0.82, 2.02, 0.82, 2.12]] as const) s.box([a, b, 0], [c, d, 0.12], IRON, { bevel: 0.01 });
    for (let i = 0; i < 9; i++) s.tube([[-0.36 + i * 0.13, 0.03, 0.07], [-0.36 + i * 0.13, 1.98, 0.07]], 0.014, IRON, 6); for (const h of [0.35, 1.05, 1.75]) s.box([-0.38, h, 0.055], [0.7, h + 0.05, 0.085], IRON);
  }); }
/** the open leaves are solid too, as they are drawn in `furnishes`: the lens went through one into the hall, and upright nothing but its boards was to be seen */
const LEAVES = [-1, 1].map((a) => { const hx = (DOORWAY.half - 0.03) / 2, turn = (-a * 84 * Math.PI) / 180; return { x: a * (2 * hx - hx * Math.cos(turn)), y: DOORWAY.high / 2, z: -0.06 - hx * Math.abs(Math.sin(turn)), hx, turn }; });
/** what of it is there now: by day the roof's, in the evening the door's */
function shows(t: Tools, it: Here, what: 'roof' | 'door' | null): void {
  const { things } = it, { phys } = t.o.fight, was = things.door[0]?.visible ? 'door' : things.roof[0]?.visible ? 'roof' : null; if (was === what || !things.roof.length) return; for (const o of things.roof) o.visible = what === 'roof'; for (const o of things.door) o.visible = what === 'door';
  if (things.solid) phys.removeBody(things.solid); const { rack } = DOOR, turn = (y: number): { x: number; y: number; z: number; w: number } => ({ x: 0, y: Math.sin(y / 2), z: 0, w: Math.cos(y / 2) });
  things.solid = what === 'roof' ? phys.addStatic([...boardSolids(), { ...TABLE.to(0, TOP.high / 2, 0), hx: TOP.x, hy: TOP.high / 2, hz: TOP.z, rot: turn(TABLE.out) }]) : what === 'door' ? phys.addStatic([{ ...RED_DOOR.to(rack.x, LOW + 0.8, rack.z), hx: 1.5, hy: 0.8, hz: 0.2, rot: turn(RED_DOOR.out) }, ...LEAVES.map((l) => ({ ...RED_DOOR.to(l.x, l.y, l.z), hx: l.hx, hy: l.y, hz: 0.04, rot: turn(RED_DOOR.out + l.turn) }))]) : null; if (what === 'door') red.hangs(it.door.game, true);
}
/** the things and the two rooms, made while he is still on his way there */
const makes = (t: Tools, it: Here): Promise<void> => (it.made ??= (async () => { await furnishes(t, it); await t.props.readies(); })().catch((e: unknown) => { console.warn('not made beforehand:', e); }));
/** nobody of the mission stands about while it isn't played */
const hides = (it: Here, /** she sits there until he is out of sight */ hall = true): void => { for (const at of [it.roof, it.door, it.house.at, it.store.at, ...(hall ? [it.hall] : [])]) Cast.in(at.game).clear(); it.waits = false; };

function plays(t: Tools, it: Here): void {
  const { quests, file } = t.o.visit; if (it.beats) return; if (!quests.on(ID)) t.begins(); const kept = file.mine.get(beatPart).at, { game } = t.o, night = !!rowOf(kept[ID]).night; let away = false;
  /* (the steps before the beat he goes on with are behind him) */ for (const p of ROWS.slice(0, Math.max(0, nth(kept[ID])))) if (p.step) ticks(t.o.visit, ID, p.step);
  const beats: Beats = new Beats(parts(t, it, night), { at: kept[ID], on: (id) => { kept[ID] = id; t.o.hears?.({ mission: ID, beat: id, place: rowOf(id).place }); t.o.soon(); }, done: (step) => { ticks(t.o.visit, ID, step); }, fell: () => game.hero.dead,
    left: () => !game.hero.dead && ![it.house, it.store].some(({ room }) => room.on || room.busy) && (away = off(game.hero.pos, rowOf(kept[ID]).place) > AWAY[rowOf(kept[ID]).place]) });
  const over = (how: string): void => {
    it.beats = null; t.scene(null); t.o.hears?.(null); hides(it, how !== 'done' || night);
    if (how !== 'done') { it.again = !away; if (away) { delete kept[AMID]; noQueueThere(it.hall.game); if (night) { opens(it, false); shows(t, it, null); } t.o.soon(); } return; }
    delete kept[AMID]; if (!night) { /* (home is a long way up, and how he goes is his own) */ kept[ID] = NIGHT; t.o.soon(); return; }
    delete kept[ID]; finishes(t.o.visit, ID); opens(it, false); shows(t, it, null); t.o.soon();
  };
  if (!t.o.plays(beats.playing, over)) { beats.playing.stop(); return; } it.beats = beats; kept[AMID] = 'yes';
}

function act(t: Tools): Act {
  const it = all.get(t)!, { o } = t, beat = (): string | undefined => o.visit.file.mine.get(beatPart).at[ID], place = (): Where => rowOf(beat()).place;
  const TALK = TABLE.to(0, 0.05, -1.4), HEAD = HALL_DOOR.to(-7.4, STAIR.head.y + 0.05, 26.4), FOOT = HALL_DOOR.to(STAIR.foot.x, 0.05, STAIR.foot.z), STEPS = RED_DOOR.to(0, 0.05, 1);
  const where = (): Vec => { switch (place()) { case 'roof': return TALK; case 'ring': return HEAD; case 'hall': return FOOT; default: return STEPS; } };
  const offer = { id: 'the show', get at() { return where(); }, reach: 2.4, get word() { return !beat() ? 'Sit down with them' : beat() === NIGHT ? 'Knock' : 'Go on: The Show'; }, press: () => { void o.covered?.(() => { plays(t, it); }); } };
  return {
    count: () => stillOf(it.beats), says: () => (it.beats ? stillOf(it.beats)?.text ?? null : !beat() ? 'Go up to the table on the roof beside the theatre' : beat() === NIGHT ? 'Go home, and knock at the red door' : place() === 'roof' ? 'Go back to the table on the roof beside the theatre' : place() === 'ring' ? 'Go back to the head of the market’s stair' : place() === 'hall' ? 'Go back down into the flooded hall' : 'Go back to the red door'),
    offers: () => (it.beats ? [] : [offer]), to: () => (it.beats ? (it.beats.playing as Playing & { to?: Vec | null }).to ?? null : where()),
    tick() {
      const { hero } = o.game, w = place(), near = far(hero.pos, where()) < MAKES; if (near) void makes(t, it); const day = !rowOf(beat()).night;
      if (it.made && !it.beats) { if (day) shows(t, it, w === 'roof' && near ? 'roof' : null); if (w === 'roof' && near && !beat() && !it.waits) { it.waits = true; table(it.roof.game, true); } if (!near && it.waits) { it.waits = false; Cast.in(it.roof.game).clear(); } if (!day && off(hero.pos, 'hall') > 60) { noQueueThere(it.hall.game); Cast.in(it.hall.game).clear(); } }
      if (it.again && o.calm && !hero.dead) { it.again = false; void o.covered?.(() => { plays(t, it); }); } it.house.room.tick(); it.store.room.tick();
    },
  };
}

const HIGH = (p: Vec, by: number): Vec => ({ ...p, y: p.y + by });
export const story: Story = {
  // (whole, and shut until missions 2 and 3 are in the city as well)
  quest: ID, giver: 'fong', roles: {}, before: act,
  /* (the first two are over with a beat, and not for whoever strolls by there: so they lie over his head) */ told: ['old-ward', 'rain-hall'], places: { 'theatre-table': TABLE.at, 'old-ward': HIGH(DOWN[1]!.at, 9), 'rain-hall': HIGH(HALL_DOOR.at, 14), 'red-door-steps': RED_DOOR.to(0, 0.05, 1) },
  acts: { glide: act, hall: act, rain: act, home: act, in: act, stage: act, out: act },
  // (the thieves stand where she does, and the patrol walks by the stair's head)
  rests: [...market.camps.map((c) => c.id), 'red-door.patrol'],
  begin(t) {
    const { visit } = t.o, own = (scene: string): string => (scene.includes('/') ? scene : `${ID}/${scene}`), /* (its talks, its lines and what it keeps are this quest's, whatever mission the page itself was opened with) */ g = as(t.o.game, { talk: (id: string) => t.o.game.talk(own(id)), said: (scene: string, line?: string) => t.o.game.said(own(scene), line), chose: (name: string) => t.o.game.chose(own(name)), mark: (name: string, option: string) => visit.quests.mark(ID, name, option) }), inCity = (d: typeof HALL_DOOR, m: Mark): Mark => ({ at: d.to(m.at.x, m.at.y, m.at.z), facing: m.facing + d.out }), marks = Object.fromEntries(Object.entries(HALL_MARKS).map(([k, m]) => [k, inCity(HALL_DOOR, m)]));
    const city = as(g, { id: 'market', marks: { ...g.marks, ...marks }, put: (m: string | Mark) => g.put(typeof m === 'string' ? marks[m] ?? m : m) }), roof = new AtDoor(g, TABLE, ROOF_MARKS, { id: 'roof' }), hall = new AtDoor(g, HALL_DOOR, HALL_MARKS, { id: 'hall' }), door = new AtDoor(g, RED_DOOR, DOOR_MARKS), house = new Behind(t, 'house'), store = new Behind(t, 'store');
    const f = TABLE.to(FLAME.x, FLAME.y, FLAME.z), flame = [{ at: [f.x, f.y, f.z] as const, ...FLAME_LIGHT }]; let burns = false;
    const follows = { draw() { for (const at of [roof, hall, door, house.at, store.at]) at.follow(); /* (the lamp on their table burns as long as it stands there: said in each picture, for another story that is put away takes back all that was lent) */ const on = !!all.get(t)?.things.roof[0]?.visible; if (on || burns) lends(on ? flame : null); burns = on; }, stop: () => undefined }; g.extras.add(follows); const { quests, file } = visit;
    all.set(t, { city, roof, hall, door, house, store, beats: null, made: null, again: !!file.mine.get(beatPart).at[AMID] && !!quests.on(ID), things: { roof: [], door: [], open: null, solid: null }, waits: false, undo: () => { g.extras.delete(follows); if (burns) lends(null); } });
  },
  sets() { /* (its people are its own) */ },
  end(t) { const it = all.get(t); if (!it) return; hides(it); noQueueThere(it.hall.game); shows(t, it, null); if (it.things.open?.visible) opens(it, false); it.house.stop(); it.store.stop(); for (const at of [it.roof, it.hall, it.door]) { Cast.in(at.game).stop(); at.stop(); } it.undo(); all.delete(t); },
};
