// Nine O'Clock, mission 5, in the city: the envelopes on the table on the roof, the switch hall behind Hum Street's south door with Foreman Wu and her live rows, out of a hole in the
// cliff and down over the valley to the red door's step; and in the evening the low wall of the roof homes, where the New Tower goes dark from its top to its foot, and one window
// comes back. The beats are src/one/m5-*.ts; here is only where they are, what each step of the quest is done with, and how he begins and goes on.
import * as THREE from 'three/webgpu';
import { film } from '../../../../pages/one/film';
import type { Beat, Cue, Game, Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import { RED_DOOR } from '../../../districts/red-door/doorway';
import beatPart from '../../../zone/parts/beat';
import { comesTo } from '../../../zone/city/now';
import { as } from '../../../zone/stories/as';
import { Beats, type BeatPart } from '../../../zone/stories/beats';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import { AtDoor } from '../../m3/where';
import { Cast } from '../../m4/cast';
import { TOP } from '../../m4/table';
import { M5, type M5Beat, type Stretch, type Where5 } from '../../m5';
import { gallery, gate, goodnight, hall, house, housemates, lights, seated, step, strip, unopened, waitsBelow } from '../../m5-beats';
import { KANG } from '../../m5-folk';
import { collar, fighterOf, rowsOf, wu } from '../../m5-hall';
import { nine, nineOf } from '../../m5-nine';
import { coping, copingSolid, flight, fronts, hole, holeSolids, lift, stamped, unopened as envelopes } from '../../m5-roof';
import { Switch } from '../../m5-switch';
import { HOLE, HOLE_MARKS, HOME, HOME_MARKS, PARAPET, ROOF_MARKS5, STEP_MARKS, STREET_DOOR, SWITCH, UP } from '../../m5-where';
import type { Hung } from '../../../look/hall/station-signs';
import { finishes, ticks } from '../../../zone/stories/ticks';

const ID = 'm5', /** kept while it is played: whoever opens the page again in the middle of it is in the middle of it again */ AMID = 'm5 amid', /** m: so near he comes before anybody is made for it, and so far he goes before they are gone */ MAKES = 60, GOES = 32;
/** whose lines may be said, from that beat on */
const SCENES: Partial<Readonly<Record<M5Beat, string | null>>> = { gate: 'bridge', hall: null, wu: 'wu-fight', collar: null, house: 'house', goodnight: 'nine', nine: null };
/** he is put somewhere else there, or things are made: nothing is to be seen until it is done */ const DARK: readonly M5Beat[] = ['unopened', 'gallery', 'strip', 'glide'];
/** where there is somebody to fight; in all the others his sword is on his back */ const DRAWN: readonly M5Beat[] = ['gate', 'hall', 'wu'];
type Row = { readonly id: M5Beat; readonly place: Where5; readonly in: Stretch; readonly step?: string };
const ROWS: readonly Row[] = M5, rowOf = (id: string | undefined): Row => ROWS.find((b) => b.id === id) ?? ROWS[0]!, nth = (id: string | undefined): number => ROWS.findIndex((b) => b.id === id);
const NEXT: Readonly<Record<Stretch, M5Beat | null>> = { table: 'gallery', hall: 'house', roof: null };

interface Made { table: THREE.Object3D[]; hole: THREE.Object3D | null; roof: THREE.Object3D[]; lift: ReturnType<typeof lift> | null }
type Body = ReturnType<Game['fight']['phys']['addStatic']>;
interface Here { city: Game; home: AtDoor; steps: AtDoor; roof: AtDoor; hall: Switch; beats: Beats | null; made: Promise<void> | null; things: Made; solid: { table: Body | null; hole: Body | null; roof: Body | null }; again: boolean; /** he goes out by the hall's door */ out: boolean; tries: number; undo(): void }
const all = new WeakMap<Tools, Here>();
const dark = (t: Tools, work: () => unknown): void => { const does = (): void => { work(); }; void (t.o.covered?.(does) ?? does()); };
const START = (t: Tools, it: Here): Readonly<Record<M5Beat, Beat>> => ({
  unopened, gallery: gallery((work) => { dark(t, work); }), gate: gate(it.city, (work) => { dark(t, work); }), hall, wu: wu(it.city), collar: film('collar', collar), strip: strip(it.city), lights, glide: () => flight(it.city, comesTo, (work) => { dark(t, work); })(), step, house, goodnight, nine: film('nine', nine),
});
/** by the door he came in by he may go out again, until she has seen him */
const withDoor = (it: Here, p: Playing): Playing => { const at = SWITCH.to(0, 1.1, 33.4); return Object.create(p, { use: { value: () => (it.city.hero.pos.y > SWITCH.at.y - 1 && SWITCH.from(it.city.hero.pos).z > 29.6 ? { at, word: 'Back out to Hum Street', press() { it.out = true; } } : p.use?.() ?? null) } }) as Playing; };

/** the beats of one of its three stretches */
export const parts = (t: Tools, it: Here, stretch: Stretch): BeatPart[] => ROWS.filter((b) => b.in === stretch).map(({ id, step: over, place }): BeatPart => ({ id, ...(over ? { step: over } : {}), ...(DARK.includes(id) ? { dark: true as const } : {}), async start(fresh) {
  if (id in SCENES) t.scene(SCENES[id]!); await makes(t, it); it.city.armed = DRAWN.includes(id); const cue = (game: Game): Cue => ({ game, place: game, other: () => null, tries: id === 'wu' ? it.tries : 0, fresh }), beat = START(t, it)[id], { room, at } = it.hall; shows(t, it, place);
  /* (the city by the hole comes while he sits with her in a shut room: else he stands in the dark for ten seconds) */ if (id === 'collar' || id === 'strip' || id === 'lights') void comesTo(HOLE.at);
  if (place === 'switch') { await it.hall.readies(); if (!room.on) await it.hall.goes('start'); if (id === 'hall' || id === 'gate' || id === 'gallery') fighterOf(it.city); const p = await at.tells(beat)(cue(at.game)); await Cast.ready(); return id === 'gallery' || id === 'gate' ? withDoor(it, p) : p; }
  if (id === 'glide') { const m = HOLE_MARKS.start!, to = { at: HOLE.to(m.at.x, m.at.y, m.at.z), facing: HOLE.out }; await comesTo(HOLE.at); if (room.on) await new Promise<void>((yes) => { room.leaves(to, yes); }); else await (t.o.covered?.(() => { it.city.put(to); }) ?? Promise.resolve(it.city.put(to))); waitsBelow(it.steps.game, 'kang', KANG, 'kang'); const p = await beat(cue(it.city)); await Cast.ready(); return p; }
  const there = place === 'home' ? it.home : place === 'steps' ? it.steps : it.roof, p = await there.tells(beat)(cue(there.game)); await Cast.ready(); return p;
} }));

const far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), TALK = PARAPET.to(-3, 0.05, -7.6), STEP = RED_DOOR.to(0, 0.05, 1), START_AT = HOME.to(0.1, 0.05, 0.9);
/** where that beat is waited for, or gone on with */
const waits = (b: Row): Vec => (b.in === 'table' ? START_AT : b.in === 'roof' ? UP : b.id === 'step' ? STEP : STREET_DOOR);
/** m: so far from where a beat plays he has walked away */
const away = (it: Here, b: Row): boolean => { const p = it.city.hero.pos; if (it.out) return true; if (it.hall.room.on || it.hall.room.busy) return false; return b.id === 'glide' ? p.y < 150 : far(p, waits(b)) > (b.in === 'roof' ? 42 : 45); };

/** the envelopes and the boots; the hole over Hum Street; the planks on the low wall and the tower's fronts; the lift */
async function furnishes(t: Tools, it: Here): Promise<void> {
  const { things } = it; let stamps: Hung[] = []; const table = t.props.add((s) => { stamps = envelopes(s); }, HOME.at, HOME.out), papers = new THREE.Group(); papers.visible = false; it.home.group.add(papers); things.table = [table, papers];
  things.hole = t.props.add(hole, HOLE.at, HOLE.out); things.roof = [t.props.add(coping, PARAPET.at, PARAPET.out), t.props.add(fronts, { x: 0, y: 0, z: 0 }, 0)]; const l = (things.lift = lift()); l.group.visible = false; it.steps.group.add(l.group); for (const o of [...things.table, things.hole, ...things.roof]) o.visible = false;
  await t.props.readies(); if (typeof document !== 'undefined') papers.add(stamped(stamps));
}
const makes = (t: Tools, it: Here): Promise<void> => (it.made ??= furnishes(t, it).catch((e: unknown) => { console.warn('not made beforehand:', e); }));
/** What of it is there now. The table stands until he is out of its sight; the tower is lit from the moment he comes out of the cliff */
function shows(t: Tools, it: Here, what: Where5 | null): void {
  const { things, solid } = it, { phys } = t.o.fight, turn = (y: number): { x: number; y: number; z: number; w: number } => ({ x: 0, y: Math.sin(y / 2), z: 0, w: Math.cos(y / 2) }), set = (k: keyof Here['solid'], on: boolean, make: () => Parameters<typeof phys.addStatic>[0]): void => { if (on === !!solid[k]) return; if (on) solid[k] = phys.addStatic(make()); else { phys.removeBody(solid[k]!); solid[k] = null; } };
  const table = what === 'home', over = what === 'steps', roof = over || what === 'roof'; for (const o of things.table) o.visible = table; if (things.hole) things.hole.visible = over; for (const o of things.roof) o.visible = roof; if (things.lift) things.lift.group.visible = roof;
  set('table', table, () => [{ ...HOME.to(0, TOP.high / 2, -1.3), hx: TOP.x, hy: TOP.high / 2, hz: TOP.z, rot: turn(HOME.out) }]); set('hole', over, holeSolids); set('roof', roof, () => [copingSolid()]);
  if (roof) { nineOf(it.roof.game, it.city); housemates(it.roof.game); } else Cast.in(it.roof.game).clear(); if (!table) Cast.in(it.home.game).clear(); if (!roof) { Cast.in(it.steps.game).clear(); nineOf(it.roof.game, it.city).stop(); }
}

function plays(t: Tools, it: Here): void {
  const { quests, file } = t.o.visit; if (it.beats) return; if (!quests.on(ID)) t.begins(); const kept = file.mine.get(beatPart).at, { game } = t.o, stretch = rowOf(kept[ID]).in, armed = game.armed; it.out = false; let gone = false;
  /* (the steps before the beat he goes on with are behind him) */ for (const p of ROWS.slice(0, Math.max(0, nth(kept[ID])))) if (p.step) ticks(t.o.visit, ID, p.step);
  const beats: Beats = new Beats(parts(t, it, stretch), { at: kept[ID], on: (id) => { if (kept[ID] !== id) it.tries = 0; kept[ID] = id; t.o.hears?.({ mission: ID, beat: id, place: rowOf(id).place }); t.o.soon(); }, done: (s) => { ticks(t.o.visit, ID, s); }, fell: () => game.hero.dead, left: () => !game.hero.dead && (gone = away(it, rowOf(kept[ID]))) });
  const over = (how: string): void => {
    it.beats = null; game.armed = armed; t.scene(null); t.o.hears?.(null); const { room } = it.hall; if (room.on) Cast.in(it.hall.at.game).clear();
    if (how === 'done') { delete kept[AMID]; const next = NEXT[stretch]; if (next) kept[ID] = next; else { delete kept[ID]; finishes(t.o.visit, ID); } t.o.soon(); return; }
    it.tries++; it.again = !gone; if (gone) { delete kept[AMID]; if (room.on) room.leaves({ at: STREET_DOOR, facing: Math.atan2(HUM.x - STREET_DOOR.x, HUM.z - STREET_DOOR.z) }); shows(t, it, null); } t.o.soon();
  };
  if (!t.o.plays(beats.playing, over)) { beats.playing.stop(); return; } it.beats = beats; kept[AMID] = 'yes';
}
/** the middle of the street before that door: whoever comes out looks there */ const HUM = { x: STREET_DOOR.x, z: STREET_DOOR.z + 8 };

function act(t: Tools): Act {
  const it = all.get(t)!, { o } = t, beat = (): string | undefined => o.visit.file.mine.get(beatPart).at[ID], row = (): Row => rowOf(beat()), first = (): boolean => { const b = row(); return beat() === undefined || b.id === 'gallery' || b.id === 'house'; };
  const offer = { id: 'nine o\u2019clock', get at() { return waits(row()); }, reach: 2.4, get word() { return beat() === undefined ? 'Sit in on it' : beat() === 'gallery' ? 'Into the switch hall' : 'Go on: Nine O\u2019Clock'; }, press: () => { void o.covered?.(() => { plays(t, it); }); } };
  return {
    says: () => { if (it.beats) return null; const b = row(); return b.in === 'table' ? 'Go up to the table on the roof beside the theatre' : b.in === 'roof' ? null : first() ? 'Go in by the hall\u2019s door, at the south end of Hum Street' : b.id === 'step' ? 'Go back to the red door' : 'Go back to the switch hall, at the south end of Hum Street'; },
    offers: () => (it.beats || row().in === 'roof' ? [] : [offer]), to: () => (it.beats ? (it.beats.playing as Playing & { to?: Vec | null }).to ?? null : row().in === 'roof' ? TALK : waits(row())),
    tick() {
      const { pos, dead } = o.game.hero, b = row(), near = far(pos, waits(b)) < MAKES; if (near) void makes(t, it).then(() => { if (b.in === 'hall') void it.hall.readies(); }); it.hall.room.tick();
      if (it.beats || !it.made) return; if (it.again) { if (o.calm && !dead) { it.again = false; void o.covered?.(() => { plays(t, it); }); } return; }
      const table = Cast.in(it.home.game), sits = !!table.has('fong'); if (b.in === 'table') { if (near && !sits) { shows(t, it, 'home'); seated(it.home.game); } else if (!near && sits) shows(t, it, null); }
      else if (b.in === 'hall') { if (sits && far(pos, HOME.at) > GOES) shows(t, it, null); }
      /* (nobody calls him up there: it goes on as he steps out on to the roof) */ else { if (near && !it.things.roof[0]?.visible) shows(t, it, 'roof'); if (o.calm && !dead && pos.y > UP.y - 1.5 && Math.min(far(pos, UP), far(pos, TALK)) < 7) plays(t, it); }
    },
  };
}

export const story: Story = {
  // (whole, and shut until the missions before it are in the city as well)
  untried: true, quest: ID, giver: 'fong', roles: {}, before: act, places: { 'theatre-table': HOME.at, 'switch-gallery': STREET_DOOR, 'switch-gate': STREET_DOOR, 'red-door-steps': STEP, 'yun-parapet': PARAPET.to(-0.45, 0.05, -9) }, acts: { meter: act, gate: act, strip: act, tunnel: act, roof: act }, rests: ['red-door.patrol'],
  begin(t) {
    const { visit } = t.o, own = (scene: string): string => (scene.includes('/') ? scene : `${ID}/${scene}`), /* (its talks, its lines and what it keeps are this quest's, whatever mission the page itself was opened with) */ city = as(t.o.game, { talk: (id: string) => t.o.game.talk(own(id)), said: (scene: string, line?: string) => t.o.game.said(own(scene), line), chose: (name: string) => t.o.game.chose(own(name)), mark: (name: string, option: string) => visit.quests.mark(ID, name, option) });
    const home = new AtDoor(city, HOME, HOME_MARKS, { id: 'home' }), steps = new AtDoor(city, RED_DOOR, STEP_MARKS, { id: 'steps' }), roof = new AtDoor(city, PARAPET, ROOF_MARKS5, { id: 'roof' }), rooms = new Switch(t, city), things: Made = { table: [], hole: null, roof: [], lift: null }; rowsOf(rooms.at.game, city);
    const follows = { draw(dt: number) { for (const at of [home, steps, roof, rooms.at]) at.follow(); if (things.lift?.group.visible) things.lift.draw(dt); }, stop: () => undefined }; city.extras.add(follows);
    all.set(t, { city, home, steps, roof, hall: rooms, beats: null, made: null, things, solid: { table: null, hole: null, roof: null }, again: !!visit.file.mine.get(beatPart).at[AMID] && !!visit.quests.on(ID), out: false, tries: 0, undo: () => { city.extras.delete(follows); } });
  },
  sets() { /* (its people are its own) */ },
  /** the three stay where they are, and the tower as it is, until he is out of their sight */
  after: (t) => ({ tick() { const it = all.get(t); if (it?.things.roof[0]?.visible && far(t.o.game.hero.pos, PARAPET.at) > 55) shows(t, it, null); } }),
  end(t) { const it = all.get(t); if (!it) return; shows(t, it, null); it.hall.stop(); for (const at of [it.home, it.steps, it.roof]) { Cast.in(at.game).stop(); at.stop(); } it.undo(); all.delete(t); },
};
