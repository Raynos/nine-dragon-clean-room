// Supper, mission 15, in the city: a card on Dragon Gate Square; the path of planks on the cliff over the Hanging Village with Old Sze on it, the boards under the houses and the
// anchor on the lip; and then, down on the ledge, the red door of the old palace, a whole fish, and the way out along the cliff. The beats are src/one/m15; here is only where they
// are (m15/where.ts), what each step of the quest is done with, and how he begins and goes on. Between the three stretches he walks about freely.
import type * as THREE from 'three/webgpu';
import type { Beat, Cue, Extra, Game, Mark, Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import type { BoxCol } from '../../../core/physics';
import type { GridNav } from '../../../foes/nav';
import { Set4 } from '../../../look/hall/build';
import { comesTo } from '../../../zone/city/now';
import beatPart from '../../../zone/parts/beat';
import { as } from '../../../zone/stories/as';
import { Beats, type BeatPart, stillOf } from '../../../zone/stories/beats';
import { Inside, type Lamp } from '../../../zone/stories/inside';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import { finishes, ticks } from '../../../zone/stories/ticks';
import { M15, type M15Beat, type Place15, type Stretch15 } from '../../m15/beats';
import { dining, litter } from '../../m15/dining';
import { along, kitchen } from '../../m15/out';
import { cast, chopsticks, count, drawDoor, drawLedge, drawPalace, drawWire, LEDGE_MARKS, lets, lift, PALACE, PALACE_MARKS, palaceThings, RAIL_MARKS, supper, table } from '../../m15/palace';
import { drawPath, PATH, PATH_MARKS, pathThings, planks, rope, sits, sze, walk, WAY } from '../../m15/path';
import { card, drawTables, folk, SQUARE_MARKS } from '../../m15/square';
import { anchor, ANCHOR, ANCHOR_MARKS, anchorThings, beams, drawAnchor, saws, TOP } from '../../m15/under';
import { ANCHOR_AT, BACK_AT, CITY, DOOR_AT, Laid, LEDGE_AT, PALACE_AT, PATH_AT, RAIL_AT, SQUARE_AT, standsIn, ways } from '../../m15/where';
import { AtDoor, type Doorway } from '../../m3/where';

const ID = 'm15', /** kept while it is played: whoever opens the page again in the middle of it is in the middle of it again */ AMID = 'm15 amid', /** m: so near he comes before anybody is made for it, and so far he goes before they are gone */ MAKES = 45, GOES = 60;
type Row = { readonly id: M15Beat; readonly place: Place15; readonly in: Stretch15; readonly step?: string };
const ROWS: readonly Row[] = M15, nth = (id: string | undefined): number => ROWS.findIndex((b) => b.id === id), rowOf = (id: string | undefined): Row => ROWS[Math.max(0, nth(id))]!;
const NEXT: Readonly<Record<Stretch15, M15Beat | null>> = { square: 'path', path: 'supper', supper: null };
/** what each beat is */ export const START: Readonly<Record<M15Beat, Beat>> = { square: card, path: walk, sze, rope, under: beams, anchor, supper, table, chopsticks, 'dining-room': dining, kitchen, ledge: along, count };
/** whose lines may be said, from that beat on */
const SCENES: Partial<Readonly<Record<M15Beat, string | null>>> = { square: 'square', path: null, sze: 'sze-fight', rope: null, anchor: 'anchor', supper: 'door', table: null, chopsticks: 'bites', 'dining-room': 'dining-room', kitchen: null, ledge: null, count: null };
/** where there is somebody to fight; in all the others his sword is on his back */ const DRAWN: readonly M15Beat[] = ['sze', 'rope', 'dining-room', 'kitchen', 'ledge'];
export const MARKS: Readonly<Record<Place15, Readonly<Record<string, Mark>>>> = { square: SQUARE_MARKS, path: PATH_MARKS, under: {}, anchor: ANCHOR_MARKS, palace: PALACE_MARKS, ledge: LEDGE_MARKS, rail: RAIL_MARKS };
const DOORS: Readonly<Record<Place15, Doorway>> = { square: SQUARE_AT, path: PATH_AT, under: CITY, anchor: ANCHOR_AT, palace: PALACE_AT, ledge: LEDGE_AT, rail: RAIL_AT };
/** where that beat is waited for, or gone on with */
const waits = (b: Row): Vec => (b.in === 'square' ? BACK_AT.square : b.in === 'supper' ? BACK_AT.supper : nth(b.id) >= nth('under') ? BACK_AT.under : BACK_AT.path);
const far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), out = (d: Doorway, m: Mark): Mark => ({ at: d.to(m.at.x, m.at.y, m.at.z), facing: m.facing + d.out });
/** m: so far from the middle of its place he has walked away; in the palace he can't */ const AWAY: Readonly<Record<Place15, number>> = { square: 45, path: 60, under: 45, anchor: 60, palace: 1e9, ledge: 90, rail: 40 };
const MIDDLE: Readonly<Record<Place15, Vec>> = { square: SQUARE_AT.at, path: PATH_AT.at, under: BACK_AT.under, anchor: ANCHOR_AT.to(ANCHOR.x, TOP, ANCHOR.tail.z), palace: PALACE_AT.at, ledge: LEDGE_AT.to(-8.8, 0, -60), rail: RAIL_AT.at };
/** What the city has to bring for a later scene is asked for while this one plays: up at the anchor it took 25 s, and he sat in the dark for them */
const AHEAD: Partial<Readonly<Record<M15Beat, Place15>>> = { sze: 'anchor', rope: 'anchor', under: 'anchor', table: 'ledge', chopsticks: 'ledge', 'dining-room': 'ledge', kitchen: 'ledge', ledge: 'rail' };
const nearest = (all: readonly Lamp[], eye: Vec): Lamp[] => [...all].sort((a, b) => Math.hypot(a.at[0] - eye.x, a.at[1] - eye.y, a.at[2] - eye.z) - Math.hypot(b.at[0] - eye.x, b.at[1] - eye.y, b.at[2] - eye.z)).slice(0, 4);
/** whoever is brought into the city's scene by this mission, so that all of them can go with it */
class Mine extends Set<Extra> { constructor(private readonly of: Game) { super(); } override add(e: Extra): this { this.of.extras.add(e); return super.add(e); } override delete(e: Extra): boolean { this.of.extras.delete(e); return super.delete(e); } }
type Built = { readonly shell: THREE.Group; readonly s: Set4 };
interface Here {
  city: Game; mine: Mine; at: Readonly<Record<Place15, AtDoor>>; built: Readonly<Partial<Record<Place15, Built>>>; door: THREE.Group; hall: Inside; laid: Readonly<Record<'path' | 'palace', Laid>>; navs: Partial<Record<Place15, GridNav>>;
  beats: Beats | null; made: Map<Place15, Promise<void>>; body: Map<Place15, ReturnType<Tools['o']['fight']['phys']['addStatic']>>; now: Place15 | null; again: boolean; lost: string | null; tries: number; undo(): void;
}
const all = new WeakMap<Tools, Here>();

/** its people, made before the beat that needs them, and nobody of them to be seen before */
const makes = (t: Tools, it: Here, place: Place15): Promise<void> => { let p = it.made.get(place); if (!p) it.made.set(place, (p = (async () => {
  const { game, group } = it.at[place]; if (typeof document === 'undefined') return;
  if (place === 'square') await folk.ahead(game); else if (place === 'path') sits(game); else if (place === 'anchor') { sits(game).hide(true); saws(game); } else if (place === 'palace') { await cast.ahead(game); litter(game); }
  await t.props.makes(group); await t.props.readies();
})().catch((e: unknown) => { console.warn(`${place} is not made beforehand:`, e); }))); return p; };
/** The crowds of the square and of the hall, 80 bodies, stood there unseen until the mission was over, and three drew up its lists with them (25 December 2026). Once no beat that is still to come has their place, they go */
function empties(it: Here, place: Place15, from: string | undefined): void {
  if (from === undefined || ROWS.slice(Math.max(0, nth(from))).some((b) => b.place === place)) return; const many = place === 'square' ? folk : place === 'palace' ? cast : null; if (!many) return;
  it.made.delete(place); void many.goes(it.at[place].game);
}
/** what is drawn and solid now: one place of it at a time. The palace is a room, and is so by itself */
function shows(t: Tools, it: Here, place: Place15 | null): void {
  if (place === it.now) return; const { phys } = t.o.fight, was = it.now; it.now = place;
  for (const [id, a] of Object.entries(it.at) as [Place15, AtDoor][]) a.group.visible = id === place; for (const [id, b] of Object.entries(it.built) as [Place15, Built][]) if (id !== 'palace') b.shell.visible = id === place;
  if (was) { const b = it.body.get(was); if (b) { phys.removeBody(b); it.body.delete(was); } if (was === 'path') it.laid.path.clears(); if (was === 'palace') it.laid.palace.clears(); empties(it, was, t.o.visit.file.mine.get(beatPart).at[ID]); }
  const b = place && place !== 'palace' ? it.built[place] : undefined; if (place && b?.s.solids.length) it.body.set(place, phys.addStatic(solids(DOORS[place], b.s))); if (place === 'path') for (const p of planks) it.laid.path.puts(p.of, [p]);
}
const solids = (d: Doorway, s: Set4): BoxCol[] => s.solids.map((b) => ({ ...b, ...d.to(b.x, b.y, b.z), rot: { x: 0, y: Math.sin(d.out / 2), z: 0, w: Math.cos(d.out / 2) } }));
/** the ways of whoever fights there: read once its floor is laid */
function walks(t: Tools, it: Here, place: Place15): void {
  const { phys } = t.o.fight, { half, wide } = PATH, { kitchen: k, ledge, hx, front } = PALACE, v = (x: number, y: number, z: number): Vec => ({ x, y, z });
  const box = place === 'path' ? [v(-0.2, -0.6, -half - 1), v(wide + 0.2, 1.9, half + 1)] : place === 'palace' ? [v(-hx - 0.2, -0.6, k.far - 1), v(hx + 0.2, 2.4, front)] : place === 'ledge' ? [v(ledge.x0 - 0.4, -0.6, ledge.end - 0.5), v(ledge.x1 + 0.2, 2.2, k.far + 0.4)] : null;
  if (!box || it.navs[place]) return; const nav = ways(phys, DOORS[place], box[0]!, box[1]!), on = Object.values(MARKS[place]).map((m) => nav.nearest(out(DOORS[place], m).at, 2));
  /* (read before its floor lay there it would be empty, and all who fight there would count as lost and be gone in four seconds: then it is read again at the next beat) */ if (place === 'palace' ? !on.every((q) => q && nav.path(on[0]!, q)) : !on.some((q) => q)) { /* (the planks have gaps) */ console.warn(`no ways yet: ${place}`); return; }
  it.navs[place] = nav;
}
/** the mark he comes to for that beat; none on the city's own ground */
const comesAt = ({ id, place }: Pick<Row, 'id' | 'place'>): Mark | undefined => { const own = MARKS[place]; return own[id === 'kitchen' ? 'kitchen' : id === 'dining-room' ? 'fight' : place === 'anchor' ? 'lip' : id === 'sze' || id === 'rope' ? 'fight' : 'start'] ?? own.start; };
/** he is there: into the palace, or out of it, or carried over the city, always in the dark */
async function comes(t: Tools, it: Here, row: Row, fresh: boolean): Promise<void> {
  const { place } = row, { game } = t.o, m = comesAt(row), { hall } = it;
  if (place === 'palace') { if (!hall.on) await new Promise<void>((yes) => { hall.moves(out(PALACE_AT, m!), yes); }); return; }
  if (!m) { await comesTo(MIDDLE[place]); if (hall.on) await new Promise<void>((yes) => { hall.leaves({ at: MIDDLE[place], facing: 0 }, yes); }); return; }
  const to = out(DOORS[place], m); if (hall.on) { await comesTo(to.at); await new Promise<void>((yes) => { hall.leaves(to, yes); }); return; } if (fresh || far(game.hero.pos, to.at) > 6) { await comesTo(to.at); game.put(to); }
}
/** the beats of one of its three stretches */
export const parts = (t: Tools, it: Here, stretch: Stretch15): BeatPart[] => ROWS.filter((b) => b.in === stretch).map((row, i, own): BeatPart => { const { id, step, place } = row; return { id, ...(step ? { step } : {}), ...(own[i - 1]?.place !== place ? { dark: true as const } : {}), async start(fresh) {
  const tries = it.lost === id ? it.tries : 0; if (id in SCENES) t.scene(SCENES[id]!); await makes(t, it, place); const anew = fresh || own[i - 1]?.place !== place; shows(t, it, place); if (anew) await comes(t, it, row, fresh); walks(t, it, place);
  it.city.armed = DRAWN.includes(id); const { game } = it.at[place]; stand(it, place, game); if (place === 'palace') lets(game, false); const next = AHEAD[id]; if (next) { void makes(t, it, next); void comesTo(out(DOORS[next], comesAt({ id, place: next }) ?? MARKS[next].start!).at); } return it.at[place].tells(START[id])({ game, place: game, other: () => null, tries, fresh: anew } satisfies Cue);
} }; });
const stand = (it: Here, place: Place15, game: Game): void => { standsIn(game, { door: DOORS[place], loose: place === 'palace' ? it.laid.palace : it.laid.path, city: it.city, nav: it.navs[place] }); };

function plays(t: Tools, it: Here): void {
  const { quests, file } = t.o.visit; if (it.beats) return; if (!quests.on(ID)) t.begins(); const kept = file.mine.get(beatPart).at, { game } = t.o, stretch = rowOf(kept[ID]).in, armed = game.armed; let gone = false;
  /* (the steps before the beat he goes on with are behind him) */ for (const p of ROWS.slice(0, Math.max(0, nth(kept[ID])))) if (p.step) ticks(t.o.visit, ID, p.step);
  const beats: Beats = new Beats(parts(t, it, stretch), { at: kept[ID], on: (id) => { kept[ID] = id; if (it.lost !== id) { it.lost = null; it.tries = 0; } t.o.hears?.({ mission: ID, beat: id, place: rowOf(id).place }); t.o.soon(); }, done: (s) => { ticks(t.o.visit, ID, s); }, fell: () => game.hero.dead,
    left: () => { const { place } = rowOf(kept[ID]); return !game.hero.dead && !it.hall.busy && (gone = far(game.hero.pos, MIDDLE[place]) > AWAY[place]); } });
  const over = (how: string): void => {
    const row = rowOf(kept[ID]); it.beats = null; game.armed = armed; t.scene(null); t.o.hears?.(null);
    if (how === 'done') { delete kept[AMID]; const next = NEXT[stretch]; if (next) kept[ID] = next; else { delete kept[ID]; finishes(t.o.visit, ID); } if (stretch !== 'square') shows(t, it, null); t.o.soon(); return; }
    it.again = !gone; if (gone) { delete kept[AMID]; if (it.hall.on) it.hall.leaves({ at: waits(row), facing: 0 }); shows(t, it, null); } else { it.lost = kept[ID] ?? null; it.tries++; } t.o.soon();
  };
  if (!t.o.plays(beats.playing, over)) { beats.playing.stop(); return; } it.beats = beats; kept[AMID] = 'yes';
}

const SAYS: Readonly<Record<Stretch15, string>> = { square: 'Go to Dragon Gate Square', path: 'Go up to the topmost gallery of the Hanging Village', supper: 'Go down to the red door on the ledge under the Hanging Village' };
function act(t: Tools): Act {
  const it = all.get(t)!, { o } = t, kept = (): string | undefined => o.visit.file.mine.get(beatPart).at[ID], row = (): Row => rowOf(kept()), goes = (): void => { void (o.covered?.(() => { plays(t, it); }) ?? plays(t, it)); };
  const offer = { id: 'supper', get at() { return waits(row()); }, reach: 2.6, get word() { const { id } = row(); return id === 'path' ? 'Out on to the path of planks' : id === 'supper' ? 'Go in to supper' : 'Go on: Supper'; }, press: goes };
  return {
    count: () => stillOf(it.beats), says: () => (it.beats ? stillOf(it.beats)?.text ?? null : nth(row().id) >= nth('under') && row().in === 'path' ? 'Go back under the houses of the Hanging Village' : SAYS[row().in]),
    offers: () => (it.beats || row().id === 'square' ? [] : [offer]), to: () => (it.beats ? (it.beats.playing as Playing & { to?: Vec | null }).to ?? null : waits(row())),
    tick() {
      const { pos, dead } = o.game.hero, b = row(), near = far(pos, waits(b)) < MAKES; it.hall.tick(); it.door.visible = b.in === 'supper' && !it.hall.on; if (near) void makes(t, it, b.place); if (it.beats || !o.calm || dead) return;
      if (it.again) { it.again = false; goes(); return; }
      // (the square is full before he comes into it, and stays so until he is out of its sight; nobody asks him anything there: it begins as he walks in)
      if (b.id === 'square') { if (near && it.now !== 'square') { void makes(t, it, 'square').then(() => { if (!it.now) shows(t, it, 'square'); }); } if (it.now === 'square' && far(pos, waits(b)) < 7) plays(t, it); } else if (it.now === 'square' && far(pos, SQUARE_AT.at) > GOES) shows(t, it, null);
    },
  };
}

export const story: Story = {
  // (shut until it has been walked whole by keys)
  quest: ID, giver: 'sze', roles: {}, before: act, places: { 'start-square': BACK_AT.square, 'plank-path': PATH_AT.to(0.8, 0, WAY.sits), 'rope-anchor': ANCHOR_AT.to(ANCHOR.his.x, TOP, ANCHOR.his.z), 'fong-round-table': PALACE_AT.to(PALACE.seat.x, 0, PALACE.seat.z) },
  acts: { ropes: act, sze: act, saw: act, supper: act, chopsticks: act, out: act }, rests: ['hanging-village.patrol'],
  begin(t) {
    const { o } = t, { visit } = o, own = (scene: string): string => (scene.includes('/') ? scene : `${ID}/${scene}`), mine = new Mine(o.game); let counted = 0;
    const city = as(o.game, { extras: mine, count: () => counted, click: (_line: string, by = 1) => (counted += by), enter: (scene: string | null) => { t.scene(scene); }, talk: (id: string) => o.game.talk(own(id)), said: (scene: string, line?: string) => o.game.said(own(scene), line), chose: (name: string) => o.game.chose(own(name)), mark: (name: string, option: string) => visit.quests.mark(ID, name, option) });
    const at = Object.fromEntries((Object.keys(DOORS) as Place15[]).map((id) => [id, new AtDoor(city, DOORS[id], MARKS[id], { id })])) as Record<Place15, AtDoor>;
    const build = (id: Place15, draws: (s: Set4) => void): Built => { const s = new Set4(), d = DOORS[id]; return { shell: t.props.add((shape) => { draws(Object.assign(s, { shape })); }, d.at, d.out), s }; };
    const built = { square: build('square', drawTables), path: build('path', drawPath), anchor: build('anchor', drawAnchor), palace: build('palace', drawPalace), ledge: build('ledge', drawLedge), rail: build('rail', drawWire) }, door = t.props.add((shape) => { drawDoor(Object.assign(new Set4(), { shape })); }, DOOR_AT.at, DOOR_AT.out);
    for (const b of [...Object.values(built), { shell: door }]) b.shell.visible = false; for (const p of Object.values(at)) p.group.visible = false;
    if (typeof document !== 'undefined') { at.path.group.add(...pathThings()); at.anchor.group.add(...anchorThings()); at.palace.group.add(...palaceThings()); at.rail.group.add(lift()); }
    const lamps: Lamp[] = built.palace.s.shape.lamps.map((l) => { const p = PALACE_AT.to(...l.at as [number, number, number]); return { at: [p.x, p.y, p.z], colour: l.colour as Lamp['colour'], power: l.power }; });
    const hall = new Inside(t, {
      sunless: true, shows: [at.palace.group, built.palace.shell], solids: () => solids(PALACE_AT, built.palace.s), holds: (p) => { const q = PALACE_AT.from(p); return Math.abs(q.x) < 14 && q.y > -3 && q.y < 8 && q.z > PALACE.kitchen.far - 4 && q.z < PALACE.front + 4; },
      lamp: () => ({ at: o.game.hero.pos, power: 0, reach: 1 }), burns: () => nearest(lamps, o.game.camera.position), air: () => ({ sky: [0.13, 0.1, 0.075], ground: [0.1, 0.06, 0.04] }),
    });
    const follows: Extra = { draw() { for (const p of Object.values(at)) p.follow(); }, stop: () => undefined }; mine.add(follows); const { phys } = o.fight ?? {};
    all.set(t, { city, mine, at, built, door, hall, laid: { path: new Laid(phys, PATH_AT), palace: new Laid(phys, PALACE_AT) }, navs: {}, beats: null, made: new Map(), body: new Map(), now: null, again: !!visit.file.mine.get(beatPart).at[AMID] && !!visit.quests.on(ID), lost: null, tries: 0, undo() { for (const e of [...mine]) mine.delete(e); } });
  },
  sets() { /* (its people are its own) */ },
  end(t) { const it = all.get(t); if (!it) return; shows(t, it, null); it.hall.stop(); it.door.visible = false; void folk.goes(it.at.square.game); void cast.goes(it.at.palace.game); for (const p of Object.values(it.at)) p.stop(); it.undo(); all.delete(t); },
};
