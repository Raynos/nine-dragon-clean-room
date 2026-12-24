// The Cut, mission 17, in the city: from the foot of the footbridge, where mission 16 left him, up along a ledge in the cloud; an evening in the Four Towers' own ballroom with Miss Kwan;
// over the red bridge into Cloud Gardens, down to the cells behind the iron door, over the footbridge with eleven people behind him, and General Mok on the last lawn. The beats are
// src/one/m17; here is only where they are (m17/where.ts), what each step of the quest is done with, and how he begins and goes on.
import type * as THREE from 'three/webgpu';
import type { Beat, Cue, Extra, Game, Mark, Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import type { BoxCol } from '../../../core/physics';
import { ends } from '../../../draw/ends';
import { TONIGHT } from '../../../districts/four-towers/guests';
import { Set4 } from '../../../look/hall/build';
import { comesTo } from '../../../zone/city/now';
import beatPart from '../../../zone/parts/beat';
import { as } from '../../../zone/stories/as';
import { Beats, type BeatPart } from '../../../zone/stories/beats';
import { Inside, type Lamp } from '../../../zone/stories/inside';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import { finishes, ticks } from '../../../zone/stories/ticks';
import { cast as guests, chair, chorus, coat, ELSEWHERE, figure, HALL_MARKS, hold, KEY, tonight } from '../../m17/ballroom';
import { M17, type M17Beat } from '../../m17/beats';
import { CELL_MARKS, cells, cast as inCells, doors, longCell, type Leaf, onHerBackBeat } from '../../m17/cells';
import { before, breaks, cast as inGarden, cut, draw, footbridgeBeat, GARDEN17, GARDEN_MARKS, gardenThings, hers, ho, leaveItOff, stair, stamp, TABLE } from '../../m17/garden';
import { cloud, LEDGE, ledge, LEDGE_MARKS } from '../../m17/ledge';
import { BACK_AT, CELLS_AT, CITY, LEDGE_AT } from '../../m17/where';
import { AtDoor, type Doorway } from '../../m3/where';

const ID = 'm17', /** kept while it is played: whoever opens the page again in the middle of it is in the middle of it again */ AMID = 'm17 amid', /** m: so near he comes before anybody is made for it */ MAKES = 45;
type Place = 'ledge' | 'ballroom' | 'garden' | 'cells';
type Row = { readonly id: M17Beat; readonly place: Place; readonly step?: string };
const ROWS: readonly Row[] = M17, nth = (id: string | undefined): number => ROWS.findIndex((b) => b.id === id), rowOf = (id: string | undefined): Row => ROWS[Math.max(0, nth(id))]!;
/** where there is somebody to fight; in all the others his sword is on his back */ const DRAWN: readonly M17Beat[] = ['footbridge', 'cut', 'draw', 'hers'];
/** by beat, where that isn't its place's own: where he is put, and where he goes on with it */
const PUTS: Partial<Readonly<Record<M17Beat, string>>> = { coat: 'start', hold: 'asks', figure: 'asks', chorus: 'asks', chair: 'chair', stair: 'start', ho: 'table', doors: 'start', 'on-her-back': 'doors', 'long-cell': 'long', footbridge: 'bridge', before: 'over', cut: 'pool', draw: 'pool', break: 'pool', hers: 'pool', stamp: 'lawn', 'leave-it-off': 'lawn' };
const ON_BRIDGE = nth('footbridge'), waits = (b: Row): Vec => (b.place !== 'garden' || nth(b.id) < ON_BRIDGE ? BACK_AT[b.place] : nth(b.id) === ON_BRIDGE ? BACK_AT.bridge : BACK_AT.lawn);
/** Mission 16 leaves him on the high roof at the footbridge's end. Whoever comes back there later finds no way on foot: the roof lies 2 m under Cloud Gardens, whose balustrade holds him. So for him it
 *  begins up there, over that roof */
export const BALUSTRADE: Vec = { x: 207.2, y: 412.03, z: -137.6 }; const onRoof = (p: Vec): boolean => p.z < -140 && p.x < 205.9 && p.y > 408.5, UP_THERE = 'Go to the long balustrade in Cloud Gardens, over the footbridge\u2019s end';
/** m: so far from there he has walked away; in a room of its own he can't */ const AWAY: Readonly<Record<Place, number>> = { ledge: 1e9, ballroom: 55, garden: 62, cells: 1e9 };
const MARKS: Readonly<Record<Place, Readonly<Record<string, Mark>>>> = { ledge: LEDGE_MARKS, ballroom: HALL_MARKS, garden: GARDEN_MARKS, cells: CELL_MARKS };
const START: Readonly<Record<M17Beat, Beat>> = { cloud, coat, hold, figure, chorus, chair, stair, ho, doors, 'on-her-back': onHerBackBeat, 'long-cell': longCell, footbridge: footbridgeBeat, before, cut, draw, break: breaks, hers, stamp, 'leave-it-off': leaveItOff };
const out = (d: Doorway, m: Mark): Mark => ({ at: d.to(m.at.x, m.at.y, m.at.z), facing: m.facing + d.out }), far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const solids = (d: Doorway, s: Set4): BoxCol[] => s.solids.map((b) => ({ ...b, ...d.to(b.x, b.y, b.z) }));
/** the four of a room's lamps that are nearest to the lens: more never burn in one (city/indoors.ts) */
const nearest = (all: readonly Lamp[], eye: Vec): Lamp[] => [...all].sort((a, b) => Math.hypot(a.at[0] - eye.x, a.at[1] - eye.y, a.at[2] - eye.z) - Math.hypot(b.at[0] - eye.x, b.at[1] - eye.y, b.at[2] - eye.z)).slice(0, 4);
/** whoever is brought into the city's scene by this mission, so that all of them can go with it */
class Mine extends Set<Extra> { constructor(private readonly of: Game) { super(); } override add(e: Extra): this { this.of.extras.add(e); return super.add(e); } override delete(e: Extra): boolean { this.of.extras.delete(e); return super.delete(e); } }

interface Here {
  city: Game; mine: Mine; at: Readonly<Record<Place, AtDoor>>; rooms: Readonly<Partial<Record<Place, Inside>>>; beats: Beats | null; made: Map<Place, Promise<void>>; again: boolean; lost: string | null; tries: number;
  /** what is hung about by hand, each picture: leaves of doors, the hat on the table */ hangs: { leaf: Leaf; o: THREE.Object3D }[]; table: ReturnType<Tools['o']['fight']['phys']['addStatic']> | null; undo(): void;
}
const all = new WeakMap<Tools, Here>();
const inRoom = (it: Here): Inside | null => Object.values(it.rooms).find((r) => r.on) ?? null, busy = (it: Here): boolean => Object.values(it.rooms).some((r) => r.busy);

/** its people, made before the beat that needs them, and nobody of them to be seen before */
const makes = (t: Tools, it: Here, place: Place): Promise<void> => { let p = it.made.get(place); if (!p) it.made.set(place, (p = (async () => {
  const { game, group } = it.at[place]; if (typeof document === 'undefined') return;
  if (place === 'ballroom') { const c = guests(game); for (const s of [c.tao, c.waiter]) s.hide(true); } else if (place === 'garden') { const c = inGarden(game); for (const s of [c.mok, c.ho, c.yun, c.fei, ...c.eleven, ...c.shields, c.maid]) s.hide(true); } else if (place === 'cells') inCells(game);
  await t.props.makes(group); await t.props.readies();
})().catch((e: unknown) => { console.warn(`${place} is not made beforehand:`, e); }))); return p; };
/** what is there only while it is played: the hall's own guests make room, the garden has a table and a door that opens */
function sets(t: Tools, it: Here, place: Place | null): void {
  TONIGHT.on = place === 'ballroom'; it.at.ballroom.group.visible = place === 'ballroom'; it.at.garden.group.visible = place === 'garden'; const { phys } = t.o.fight, laid = place === 'garden';
  if (laid && !it.table) it.table = phys.addStatic([TABLE]); else if (!laid && it.table) { phys.removeBody(it.table); it.table = null; } if (!place) KEY.on = false;
}
/** he is there: into a room behind something, or out of it, or carried over the city, always in the dark */
async function comes(t: Tools, it: Here, row: Row, fresh: boolean): Promise<void> {
  const { place, id } = row, room = it.rooms[place], from = inRoom(it), name = PUTS[id] ?? 'start', to = out(it.at[place].door, MARKS[place][name]!), { game } = t.o;
  if (room) { if (!room.on) await new Promise<void>((yes) => { room.moves(to, yes); }); return; }
  if (from) { await comesTo(to.at); await new Promise<void>((yes) => { from.leaves(to, yes); }); return; }
  if (fresh || far(game.hero.pos, to.at) > 30) { await comesTo(to.at); game.put(to); }
}
export const parts = (t: Tools, it: Here): BeatPart[] => ROWS.map((row, i): BeatPart => { const { id, step, place } = row; return { id, ...(step ? { step } : {}), ...(ROWS[i - 1]?.place !== place ? { dark: true as const } : {}), async start(fresh) {
  const tries = it.lost === id ? it.tries : 0; t.scene(null); if (id === 'cloud') GARDEN17.door = 0; if (place === 'garden' && i >= ON_BRIDGE) { GARDEN17.door = 1; GARDEN17.hat = false; } sets(t, it, place); await makes(t, it, place); await comes(t, it, row, fresh); it.city.armed = DRAWN.includes(id);
  /* (a place he is through with, people and all: else the page would keep everything of ballroom, garden and cells together to the end) */ const left = ROWS[i - 1]?.place; if (left && left !== place && !ROWS.slice(i).some((r) => r.place === left)) ends(it.at[left].group);
  const cue: Cue = { game: it.at[place].game, place: it.at[place].game, other: () => null, tries, fresh: fresh || ROWS[i - 1]?.place !== place }; return it.at[place].tells(START[id])(cue);
} }; });

function plays(t: Tools, it: Here): void {
  const { quests, file } = t.o.visit; if (it.beats) return; if (!quests.on(ID)) t.begins(); const kept = file.mine.get(beatPart).at, { game } = t.o, armed = game.armed; let gone = false;
  /* (the steps before the beat he goes on with are behind him) */ for (const p of ROWS.slice(0, Math.max(0, nth(kept[ID])))) if (p.step) ticks(t.o.visit, ID, p.step);
  const beats: Beats = new Beats(parts(t, it), { at: kept[ID], on: (id) => { kept[ID] = id; if (it.lost !== id) { it.lost = null; it.tries = 0; } t.o.hears?.({ mission: ID, beat: id, place: rowOf(id).place }); t.o.soon(); }, done: (s) => { ticks(t.o.visit, ID, s); }, fell: () => game.hero.dead,
    left: () => !game.hero.dead && (gone = !inRoom(it) && !busy(it) && far(game.hero.pos, waits(rowOf(kept[ID]))) > AWAY[rowOf(kept[ID]).place]) });
  const over = (how: string): void => {
    const row = rowOf(kept[ID]); it.beats = null; game.armed = armed; t.scene(null); t.o.hears?.(null); sets(t, it, null);
    if (how === 'done') { delete kept[ID]; delete kept[AMID]; finishes(t.o.visit, ID); t.o.soon(); return; }
    it.again = !gone; if (gone) { delete kept[AMID]; inRoom(it)?.leaves({ at: waits(row), facing: 0 }); } else { it.lost = kept[ID] ?? null; it.tries++; } t.o.soon();
  };
  if (!t.o.plays(beats.playing, over)) { beats.playing.stop(); return; } it.beats = beats; kept[AMID] = 'yes';
}

const SAYS: Readonly<Record<Place, string>> = { ledge: 'Go to the foot of the towers, where the footbridge ends', ballroom: 'Go back to the ballroom\u2019s door on the red bridge', garden: 'Go back into Cloud Gardens', cells: 'Go back to the iron door in Cloud Gardens' };
function act(t: Tools): Act {
  const it = all.get(t)!, { o } = t, row = (): Row => rowOf(o.visit.file.mine.get(beatPart).at[ID]), begins = (): Vec => (row().place === 'ledge' && !onRoof(o.game.hero.pos) ? BALUSTRADE : waits(row())), goes = (): void => { void (o.covered?.(() => { plays(t, it); }) ?? plays(t, it)); };
  const offer = { id: 'the cut', get at() { return begins(); }, reach: 2.6, get word() { return row().place === 'ledge' ? 'Go up into the cloud' : 'Go on: The Cut'; }, press: goes };
  return {
    says: () => (it.beats ? null : begins() === BALUSTRADE ? UP_THERE : SAYS[row().place]), offers: () => (it.beats ? [] : [offer]), to: () => (it.beats ? (it.beats.playing as Playing & { to?: Vec | null }).to ?? null : begins()),
    tick() { const { pos, dead } = o.game.hero, b = row(); if (far(pos, waits(b)) < MAKES) void makes(t, it, b.place); for (const r of Object.values(it.rooms)) r.tick(); if (it.beats || !o.calm || dead) return; if (it.again) { it.again = false; goes(); } },
  };
}

export const story: Story = {
  // (whole, and shut until the missions before it are in the city as well)
  quest: ID, giver: 'kwan', roles: {}, before: act, /* (both are told by its beats, and lie where he never stands: he would be done with the step by being there) */ told: ['garden-ballroom'], places: { 'garden-ballroom': LEDGE_AT.to(-1.2, 0, LEDGE.window.z - 6), 'new-tower-lift': { x: 76.5, y: 250, z: 140 } }, acts: { climb: act, dance: act, cells: act, mok: act, tonight: act },
  // (they walk their round on the last lawn otherwise)
  rests: ['cloud-gardens.round'],
  begin(t) {
    const { o } = t, { visit } = o, own = (scene: string): string => (scene.includes('/') ? scene : `${ID}/${scene}`), mine = new Mine(o.game); let counted = 0; TONIGHT.without = ELSEWHERE;
    const city = as(o.game, { extras: mine, count: () => counted, click: (_line: string, by = 1) => (counted += by), talk: (id: string) => o.game.talk(own(id)), said: (scene: string, line?: string) => o.game.said(own(scene), line), chose: (name: string) => o.game.chose(own(name)), mark: (name: string, option: string) => visit.quests.mark(ID, name, option) });
    const at: Record<Place, AtDoor> = { ledge: new AtDoor(city, LEDGE_AT, LEDGE_MARKS, { id: 'ledge' }), ballroom: new AtDoor(city, CITY, HALL_MARKS, { id: 'ballroom' }), garden: new AtDoor(city, CITY, GARDEN_MARKS, { id: 'garden' }), cells: new AtDoor(city, CELLS_AT, CELL_MARKS, { id: 'cells' }) }, hangs: Here['hangs'] = [];
    const built = (d: AtDoor, draws: (s: Set4) => void): { shell: THREE.Group; s: Set4; lamps: Lamp[] } => { const s = new Set4(), shell = t.props.add((shape) => { draws(Object.assign(s, { shape })); }, d.door.at, d.door.out); return { shell, s, lamps: s.shape.lamps.map((l) => { const p = d.door.to(...l.at as [number, number, number]); return { at: [p.x, p.y, p.z], colour: l.colour as Lamp['colour'], power: l.power }; }) }; };
    const hung = (d: AtDoor, leaves: readonly Leaf[]): void => { for (const leaf of leaves) { const o3 = t.props.add((s) => { leaf.draws(s); }); o3.visible = true; d.group.add(o3); hangs.push({ leaf, o: o3 }); } };
    let cloudy!: ReturnType<typeof ledge>, leaves!: readonly Leaf[]; const high = built(at.ledge, (s) => { cloudy = ledge(s); }), deep = built(at.cells, (s) => { leaves = cells(s); }); at.ledge.group.add(...cloudy.things); hung(at.cells, leaves); hung(at.garden, gardenThings());
    { const g = t.props.add((s) => { tonight.draws(s); }); g.visible = true; at.ballroom.group.add(g, ...tonight.things()); } for (const p of Object.values(at)) p.group.visible = false;
    const eye = (): Vec => o.game.camera.position, room = (d: AtDoor, b: typeof high, holds: (p: Vec) => boolean, sky: number): Inside => new Inside(t, {
      sunless: true, shows: [d.group, b.shell], solids: () => solids(d.door, b.s), holds: (p) => holds(d.door.from(p)), lamp: () => ({ at: o.game.hero.pos, power: 0, reach: 1 }), burns: () => nearest(b.lamps, eye()), air: () => ({ sky: [sky * 0.8, sky * 0.92, sky * 1.1], ground: [sky * 0.5, sky * 0.52, sky * 0.56] }),
    });
    const rooms = { ledge: room(at.ledge, high, (p) => Math.abs(p.x) < 9 && p.y > -6 && p.y < 15 && p.z > -43 && p.z < 7, 0.09), cells: room(at.cells, deep, (p) => Math.abs(p.x) < 7 && p.y > -3 && p.y < 9 && p.z > -23 && p.z < 13, 0.02) };
    // the light on the two who dance is the one lamp every place has, set right before the picture is taken: another one would have every surface of the city made anew
    const { scene } = o.game, lamp = scene.children.find((c): c is THREE.PointLight => (c as THREE.PointLight).isPointLight === true), was = scene.onBeforeRender, reach = lamp?.distance ?? 0; let lit = false;
    if (lamp) scene.onBeforeRender = (...a) => { was.apply(scene, a); if (KEY.on) { lit = true; lamp.position.set(KEY.at.x, KEY.at.y, KEY.at.z); lamp.distance = KEY.reach; lamp.intensity = KEY.power; } else if (lit) { lit = false; lamp.distance = reach; lamp.intensity = 0; } };
    const follows: Extra = { draw(dt) { for (const p of Object.values(at)) p.follow(); if (rooms.ledge.on) cloudy.draw(dt); for (const { leaf, o: o3 } of hangs) leaf.sets(o3); }, stop: () => undefined }; mine.add(follows);
    all.set(t, { city, mine, at, rooms, beats: null, made: new Map(), again: !!visit.file.mine.get(beatPart).at[AMID] && !!visit.quests.on(ID), lost: null, tries: 0, hangs, table: null, undo() { for (const e of [...mine]) mine.delete(e); if (lamp) { scene.onBeforeRender = was; lamp.distance = reach; } } });
  },
  sets() { /* (its people are its own) */ },
  end(t) { const it = all.get(t); if (!it) return; sets(t, it, null); for (const r of Object.values(it.rooms)) r.stop(); for (const p of Object.values(it.at)) p.stop(); it.undo(); all.delete(t); },
};
