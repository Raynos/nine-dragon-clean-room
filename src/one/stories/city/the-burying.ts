// The Burying, mission 8, in the city: Kang is carried along Temple Street's ledge to the burial door, and there one says goodbye; noon where the theatre stood, before an empty stage
// and with his red door shut behind the street; and back in Temple Street the men who will have no hats, the roofs over it, and Brother Shek in the temple's yard. The beats are
// src/one/m8; here is only where they are, what each step of the quest is done with, and how he begins and goes on. The burying and the show are staged as the script has them (DECISIONS.md).
import type { Beat, Cue, Game, Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import type { BoxCol } from '../../../core/physics';
import { people as terrace } from '../../../districts/red-door/people';
import { people } from '../../../districts/temple-street/people';
import { AT } from '../../../districts/temple-street/where';
import { comesTo } from '../../../zone/city/now';
import beatPart from '../../../zone/parts/beat';
import { planOf, street } from '../../../zone/people';
import { as } from '../../../zone/stories/as';
import { Beats, type BeatPart, stillOf } from '../../../zone/stories/beats';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import { finishes, ticks } from '../../../zone/stories/ticks';
import { AtDoor, type Doorway } from '../../m3/where';
import { Cast } from '../../m4/cast';
import { M8, shek, type M8Beat, type Stretch, type Where } from '../../m8/beats';
import { empties, gathers, noon, noonSolids, noonThings, scatters, sit, SHUT, wall } from '../../m8/bury';
import { carry } from '../../m8/carry';
import { Closed } from '../../m8/closed';
import { hats } from '../../m8/hats';
import { lane, laneSolids, steps, stepSolids } from '../../m8/lane';
import * as roof from '../../m8/roofs';
import { keeper, lamp, temple } from '../../m8/staged';
import { doors, hatsAt } from '../../m8/street';
import { AFTER, BACK, BESIDE, GATE, GATHERS, HATS, LEG, LEG_MARKS, NOON, NOON_MARKS, inTheWay, ROOFS_AT, WALL, YARD_AT } from '../../m8/where';
import * as yard from '../../m8/yard';

const ID = 'm8', /** kept while it is played: whoever opens the page again in the middle of it is in the middle of it again */ AMID = 'm8 amid', /** m: so near he comes before anything is made for it */ MAKES = 60;
/** whose lines may be said in it, and when he has lost there before */ const SCENES: Partial<Readonly<Record<M8Beat, readonly [string | null, string | null]>>> = { shek: ['entrance', 'again'], lamp: [null, null] };
/** where there is somebody to fight; in all the others his sword is on his back */ const DRAWN: readonly M8Beat[] = ['hats', 'roofs', 'shek'];
/** he is put somewhere else there, or things are made: nothing is to be seen until it is done */ const DARK: readonly M8Beat[] = ['carry', 'flowers', 'sit', 'hats', 'roofs', 'temple'];
type Row = { readonly id: M8Beat; readonly place: Where; readonly in: Stretch; readonly step?: string };
const ROWS: readonly Row[] = M8, rowOf = (id: string | undefined): Row => ROWS.find((b) => b.id === id) ?? ROWS[0]!, nth = (id: string | undefined): number => ROWS.findIndex((b) => b.id === id);
const NEXT: Readonly<Record<Stretch, M8Beat | null>> = { burial: 'sit', noon: 'hats', street: null };
/** where he comes to it, and what it says there */
const COMES: Readonly<Record<Stretch, { at: Vec; word: string; says: string }>> = {
  burial: { at: GATHERS.at, word: 'Carry Kang', says: 'Go to the head of Temple Street' }, noon: { at: NOON.to(-2.7, 0.05, 1.6), word: 'Sit down with them', says: 'Go to where the theatre stood' }, street: { at: BESIDE.at, word: 'Go on', says: 'Go back to Temple Street' },
};
/** the temple is shut from the street: he goes on from before its gate */ const INNER: readonly M8Beat[] = ['roofs', 'temple', 'shek', 'lamp'];
const waits = (b: Row): Vec => (INNER.includes(b.id) ? BACK.at : COMES[b.in].at), far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

type Body = ReturnType<Game['fight']['phys']['addStatic']>; type Set = 'way' | 'noon';
interface Here { city: Game; leg: AtDoor; wall: AtDoor; noon: AtDoor; hats: Game; tops: Closed; yard: Closed; beats: Beats | null; made: Promise<void> | null; things: Record<Set | 'doors', { visible: boolean }[]>; helmet: { visible: boolean }; solid: Record<Set | 'shut', Body | null>; again: boolean; tries: number; undo(): void }
const all = new WeakMap<Tools, Here>();
const dark = (t: Tools, work: () => unknown): Promise<void> => { const does = async (): Promise<void> => { await work(); }; return t.o.covered?.(does) ?? does(); };
/** solids told in a place's own metres, in the city */
const inCity = (door: Doorway, all: readonly { x: number; y: number; z: number; hx: number; hy: number; hz: number }[]): BoxCol[] => { const h = door.out / 2, rot = { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }; return all.map((b) => ({ ...b, ...door.to(b.x, b.y, b.z), rot })); };

/** the beam, the poles and the steps on the ledge; the stage and the door on the terrace; the two doors of the street, with a hat over each */
async function furnishes(t: Tools, it: Here): Promise<void> {
  const { things, city } = it, { hats: cut, helmet } = hatsAt({ q: 3.7, s: -1.2 }); things.way = [t.props.add(lane, LEG.at, LEG.out), t.props.add(steps, WALL.at, WALL.out)]; things.noon = [t.props.add(noon, NOON.at, NOON.out), ...noonThings().map((o) => { it.noon.group.add(o); return o; })];
  things.doors = [t.props.add(doors, AT, 0), ...cut]; it.helmet = helmet; for (const o of [...cut, helmet]) city.scene.add(o); for (const o of [...things.way, ...things.noon, ...things.doors, helmet]) o.visible = false;
  await t.props.readies(); await Promise.all([it.tops.readies(), it.yard.readies()]);
}
const makes = (t: Tools, it: Here): Promise<void> => (it.made ??= furnishes(t, it).catch((e: unknown) => { console.warn('not made beforehand:', e); }));
/** What of it is there now; whoever of the street stands in its way is not. Only under the dark, or out of his sight */
function shows(t: Tools, it: Here, id: M8Beat | null): void {
  const { things, solid } = it, { phys } = t.o.fight, set = (k: keyof Here['solid'], on: boolean, make: () => BoxCol[]): void => { if (on === !!solid[k]) return; if (on) solid[k] = phys.addStatic(make()); else { phys.world.removeRigidBody(solid[k]!); solid[k] = null; } };
  const way = id === 'carry' || id === 'flowers', noon = id === 'sit', street_ = id === 'hats'; for (const o of things.way) o.visible = way; for (const o of things.noon) o.visible = noon; for (const o of things.doors) o.visible = street_; if (!street_) it.helmet.visible = false;
  set('way', way, () => [...inCity(LEG, laneSolids()), ...inCity(WALL, stepSolids())]); set('shut', id === 'flowers', () => inCity(WALL, SHUT)); set('noon', noon, () => inCity(NOON, noonSolids())); for (const who of ON_THE_WAY) if (way || street_) street.gone.add(who); else street.gone.delete(who); if (noon) for (const who of onTheTerrace()) { street.gone.add(who); SENT.add(who); } else { for (const who of SENT) street.gone.delete(who); SENT.clear(); }
  if (!way) { Cast.in(it.wall.game).clear(); if (it.made) scatters(it.wall.game); } if (!noon) { Cast.in(it.noon.game).clear(); if (it.made) empties(it.noon.game); }
}
/** whoever of the two streets stands or walks where it is played */
const goes = (of: typeof people, id: string, where: (p: Vec) => boolean): string[] => planOf(of, id).plan.residents.filter((r) => [...r.stops.map((p): Vec => p.spot), ...r.walks.flatMap(({ pts }) => Array.from({ length: pts.length / 4 }, (_, i): Vec => ({ x: pts[i * 4]!, y: pts[i * 4 + 1]!, z: pts[i * 4 + 2]! })))].some(where)).map((r) => r.id);
/** (who lives on the terrace now hangs on what has happened there: asked each time) */ const SENT = new Set<string>(), onTheTerrace = (): string[] => goes(terrace, 'red-door', (p) => { const q = NOON.from(p); return Math.abs(q.y) < 2.5 && Math.abs(q.x) < 5 && q.z > -6 && q.z < 5.6; });
const ON_THE_WAY = goes(people, 'temple-street', inTheWay);

const START = (it: Here): Readonly<Record<M8Beat, Beat>> => ({ carry: carry(it.city), flowers: wall, sit, hats, roofs: roof.roofs(ROOFS_AT, it.tops.nav), temple, shek: shek(it.city, YARD_AT, it.yard.nav), lamp });
const parts = (t: Tools, it: Here, stretch: Stretch): BeatPart[] => ROWS.filter((b) => b.in === stretch).map(({ id, step: over, place }): BeatPart => ({ id, ...(over ? { step: over } : {}), ...(DARK.includes(id) ? { dark: true as const } : {}), async start(fresh) {
  await makes(t, it); const { city } = it, tries = DRAWN.includes(id) ? it.tries : 0, says = SCENES[id]; t.scene(says ? says[tries ? 1 : 0] : null); city.armed = DRAWN.includes(id); const cue = (game: Game): Cue => ({ game, place: game, other: () => null, tries, fresh }), beat = START(it)[id];
  if (place === 'tops' || place === 'yard') { const room = place === 'tops' ? it.tops : it.yard; await room.readies(); if (!room.room.on) await room.goes('start'); shows(t, it, id); const { game } = room.at; if (place === 'yard') await keeper(game).head; const p = await room.at.tells(beat)(cue(game)); await Cast.ready(); return p; }
  if (it.yard.room.on || it.tops.room.on) await new Promise<void>((yes) => { (it.yard.room.on ? it.yard : it.tops).room.leaves(BACK, yes); });
  await dark(t, async () => { const at = COMES[stretch].at; await comesTo(at); shows(t, it, id); if (id === 'carry') gathers(it.wall.game); });
  const p = place === 'street' ? await beat(cue(it.hats)) : await (place === 'ledge' ? it.leg : place === 'wall' ? it.wall : it.noon).tells(beat)(cue((place === 'ledge' ? it.leg : place === 'wall' ? it.wall : it.noon).game)); await Cast.ready(); return p;
} }));
/** m: so far from where a beat plays he has walked away */
const away = (it: Here, b: Row): boolean => { for (const { room } of [it.tops, it.yard]) if (room.on || room.busy) return false; return !INNER.includes(b.id) && far(it.city.hero.pos, waits(b)) > (b.id === 'carry' || b.id === 'hats' ? 75 : 45); };
/** That step is behind him. What he said about the flowers the talk has kept; whoever comes in later than that has put them back */
export const past = (t: Pick<Tools, 'o'>, step: string): void => { const { visit } = t.o; if (step === 'flowers') { if (visit.quests.step(ID)?.id === step) visit.quests.choose(ID, step, (t.o.game as Game | undefined)?.chose(`${ID}/flowers`) === 'thrown' ? 'thrown' : 'kept'); return; } ticks(visit, ID, step); };

function plays(t: Tools, it: Here): void {
  const { quests, file } = t.o.visit; if (it.beats) return; if (!quests.on(ID)) t.begins(); const kept = file.mine.get(beatPart).at, { game } = t.o, stretch = rowOf(kept[ID]).in, armed = game.armed; let gone = false; for (const p of ROWS.slice(0, Math.max(0, nth(kept[ID])))) if (p.step) past(t, p.step);
  const beats: Beats = new Beats(parts(t, it, stretch), { at: kept[ID], on: (id) => { if (kept[ID] !== id) it.tries = 0; kept[ID] = id; t.o.hears?.({ mission: ID, beat: id, place: rowOf(id).place }); t.o.soon(); }, done: (s) => { past(t, s); }, fell: () => game.hero.dead, left: () => !game.hero.dead && (gone = away(it, rowOf(kept[ID]))) });
  const out = (to = BACK): void => { for (const c of [it.tops, it.yard]) if (c.room.on) c.leaves(to); };
  const over = (how: string): void => {
    it.beats = null; game.armed = armed; t.scene(null); t.o.hears?.(null);
    if (how === 'done') { delete kept[AMID]; const next = NEXT[stretch]; if (next) kept[ID] = next; else { delete kept[ID]; finishes(t.o.visit, ID); } void dark(t, () => { out(next ? BACK : AFTER); shows(t, it, null); }); t.o.soon(); return; }
    it.tries++; it.again = !gone; if (gone) { delete kept[AMID]; out(); void dark(t, () => { shows(t, it, null); }); } t.o.soon();
  };
  if (!t.o.plays(beats.playing, over)) { beats.playing.stop(); return; } it.beats = beats; kept[AMID] = 'yes';
}
function act(t: Tools): Act {
  const it = all.get(t)!, { o } = t, beat = (): string | undefined => o.visit.file.mine.get(beatPart).at[ID], row = (): Row => rowOf(beat()), inner = (): boolean => INNER.includes(row().id);
  const offer = { id: 'the burying', get at() { return waits(row()); }, reach: 2.4, get word() { return inner() ? 'Go on: The Burying' : COMES[row().in].word; }, press: () => { void o.covered?.(() => { plays(t, it); }); } };
  return {
    count: () => stillOf(it.beats), says: () => (it.beats ? stillOf(it.beats)?.text ?? null : inner() ? 'Go back to the temple\u2019s gate in Temple Street' : COMES[row().in].says), offers: () => (it.beats ? [] : [offer]), to: () => (it.beats ? (it.beats.playing as Playing & { to?: Vec | null }).to ?? null : waits(row())),
    tick() { const { pos, dead } = o.game.hero; for (const c of [it.tops, it.yard]) c.room.tick(); if (far(pos, waits(row())) < MAKES) void makes(t, it); if (it.beats || !it.again || !o.calm || dead) return; it.again = false; void o.covered?.(() => { plays(t, it); }); },
  };
}

export const story: Story = {
  quest: ID, giver: 'shek', roles: {}, before: act, places: { 'burial-wall': GATHERS.at, 'white-flowers': GATHERS.at, 'temple-courtyard': GATE.at, 'shek-stair-wall': GATE.at }, acts: { carry: act, flowers: act, sit: act, hats: act, temple: act, shek: act, lamp: act }, rests: ['temple-street.robbers', 'temple-street.coffins', 'temple-street.papers'],
  begin(t) {
    const { visit } = t.o, own = (scene: string): string => (scene.includes('/') ? scene : `${ID}/${scene}`), city = as(t.o.game, { talk: (id: string) => t.o.game.talk(own(id)), said: (scene: string, line?: string) => t.o.game.said(own(scene), line), chose: (name: string) => t.o.game.chose(own(name)), mark: (name: string, option: string) => visit.quests.mark(ID, name, option) });
    const leg = new AtDoor(city, LEG, LEG_MARKS, { id: 'ledge' }), at = new AtDoor(city, WALL, {}, { id: 'wall' }), front = new AtDoor(city, NOON, NOON_MARKS, { id: 'noon' }), helmet = { visible: false };
    const tops = new Closed(t, { id: 'tops', door: ROOFS_AT, told: BACK.at, marks: roof.MARKS, build: roof.tops, box: roof.BOX, ways: roof.WAYS, air: roof.AIR, sky: roof.SKY }, city), inside = new Closed(t, { id: 'yard', door: YARD_AT, told: BACK.at, marks: yard.MARKS, build: yard.yard, box: yard.BOX, ways: yard.WAYS, air: yard.AIR, sky: yard.SKY }, city);
    const it: Here = { city, leg, wall: at, noon: front, hats: as(city, { marks: HATS, id: 'street', show: (what: string) => { if (what === 'hats helmet') it.helmet.visible = true; } }), tops, yard: inside, beats: null, made: null, things: { way: [], noon: [], doors: [] }, helmet, solid: { way: null, noon: null, shut: null }, again: !!visit.file.mine.get(beatPart).at[AMID] && !!visit.quests.on(ID), tries: 0, undo: () => { city.extras.delete(follows); } };
    const follows = { draw(dt: number) { for (const a of [leg, at, front]) a.follow(); tops.draw(dt); inside.draw(dt); }, stop: () => undefined }; city.extras.add(follows); all.set(t, it);
  },
  sets() { /* (its people are its own) */ },
  end(t) { const it = all.get(t); if (!it) return; shows(t, it, null); for (const c of [it.tops, it.yard]) { Cast.in(c.at.game).stop(); c.stop(); } for (const a of [it.leg, it.wall, it.noon]) { Cast.in(a.game).stop(); a.stop(); } for (const o of [...it.things.doors.slice(1), it.helmet]) (o as { removeFromParent?(): void }).removeFromParent?.(); it.undo(); all.delete(t); },
};
