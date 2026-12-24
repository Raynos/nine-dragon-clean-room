// Goodnight, mission 9, in the city: from the burial door in Temple Street down through the rock on a coffin sledge, on to Lady Sung's street, into her room with its buttons and both bets,
// out again when every lamp of the riverside is off, to the winding gate and the nine behind it, and to the rail. The beats are src/one/m9; here is only where they are (m9/where.ts), what
// each step of the quest is done with, and how he begins and goes on.
import type * as THREE from 'three/webgpu';
import type { Beat, Cue, Game, Mark, Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import type { BoxCol } from '../../../core/physics';
import { people } from '../../../districts/riverside-street/people';
import { Set4 } from '../../../look/hall/build';
import { CARDS } from '../../../zone/city/district';
import { comesTo, lends, power } from '../../../zone/city/now';
import beatPart from '../../../zone/parts/beat';
import { planOf, street } from '../../../zone/people';
import { as } from '../../../zone/stories/as';
import { Beats, type BeatPart, stillOf } from '../../../zone/stories/beats';
import { Inside, type Lamp } from '../../../zone/stories/inside';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import { finishes, ticks } from '../../../zone/stories/ticks';
import { AtDoor, type Doorway } from '../../m3/where';
import { M9, type M9Beat, type M9Place } from '../../m9/beats';
import { bet } from '../../m9/bets';
import { GLOWS } from '../../m9/candles';
import { balcony, clears, gate, GATE_MARKS, goodnight, NIGHT, opensStreet, RAIL_MARKS, stair } from '../../m9/last';
import { FLAME, ride, rock, ROCK_MARKS, SLED, sled } from '../../m9/ride';
import { burning, CLOCK, games, haze, hung, inRoom, lights, room, ROOM_MARKS, setClock } from '../../m9/room';
import { count, stateOf, talks } from '../../m9/staged';
import { gateThings, SHUT } from '../../m9/things';
import { BURIAL_AT, GATE_AT, RAIL_AT, ROCK_AT, ROOM_AT } from '../../m9/where';

const ID = 'm9', /** kept while it is played: whoever opens the page again in the middle of it is in the middle of it again */ AMID = 'm9 amid', /** m: so near he comes before anybody is made for it, and so far from where a beat plays he has walked away */ MAKES = 60, AWAY = 45;
type Row = { readonly id: M9Beat; readonly place: M9Place; readonly step?: string };
const ROWS: readonly Row[] = M9, nth = (id: string | undefined): number => ROWS.findIndex((b) => b.id === id), rowOf = (id: string | undefined): Row => ROWS[Math.max(0, nth(id))]!;
const SCENES: Partial<Readonly<Record<M9Beat, string>>> = { handle: 'show', himself: 'show', out: 'gate' }, /** whoever was beaten there hears of it */ AGAIN: readonly M9Beat[] = ['handle', 'himself'];
/** where there is somebody to fight; in all the others his sword is on his back */ const DRAWN: readonly M9Beat[] = ['stair', 'handle', 'himself'];
/** he comes out of a room, or into one */ const DARK: readonly M9Beat[] = ['stair', 'cup', 'out'];
const out = (d: Doorway, m: Mark): Mark => ({ at: d.to(m.at.x, m.at.y, m.at.z), facing: m.facing + d.out }), far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const START = out(GATE_AT, GATE_MARKS.start), HOUSE = out(GATE_AT, GATE_MARKS.house), RAIL = out(RAIL_AT, RAIL_MARKS.rail);
/** where a beat is waited for, or gone on with */ const waits = (b: Row): Vec => (b.place === 'rock' ? BURIAL_AT.at : b.id === 'stair' ? START.at : b.place === 'rail' ? RAIL.at : HOUSE.at);
type Quat = { x: number; y: number; z: number; w: number };
const solids = (d: Doorway, all: readonly (BoxCol & { rot?: Quat })[]): BoxCol[] => { const s = Math.sin(d.out / 2), c = Math.cos(d.out / 2); return all.map((b) => { const q = b.rot ?? { x: 0, y: 0, z: 0, w: 1 }; /* (all of them stand upright) */ return { ...b, ...d.to(b.x, b.y, b.z), rot: { x: 0, y: s * q.w + c * q.y, z: 0, w: c * q.w - s * q.y } }; }); };
/** whoever of the street stands or walks where they talk at the rail, or in the lens behind them (m) */ const CLEAR = 5.5;
const AT_RAIL = planOf(people, 'riverside-street').plan.residents.filter((r) => r.role !== 'sitter' && [...r.stops.map((p): Vec => p.spot), ...r.walks.flatMap(({ pts }) => Array.from({ length: pts.length / 4 }, (_, i): Vec => ({ x: pts[i * 4]!, y: pts[i * 4 + 1]!, z: pts[i * 4 + 2]! })))].some((p) => far(p, RAIL.at) < CLEAR)).map((r) => r.id);

/** Every lamp of the riverside, from her street down: off while `NIGHT` says so. What comes near later is asked again */
class Off {
  private readonly off = new Set<string>(); private since = 9; private readonly all = CARDS.filter((c) => c.box.min.y < 112 && Math.hypot((c.box.min.x + c.box.max.x) / 2 - GATE_AT.at.x, (c.box.min.z + c.box.max.z) / 2 - GATE_AT.at.z) < 170).map((c) => c.id);
  draw(dt: number): void { if ((this.since += dt) < 0.3) return; this.since = 0; if (!NIGHT.on) { this.back(); return; } for (const id of this.all) if (!this.off.has(id) && power(id, false, 1.2)) this.off.add(id); }
  back(): void { for (const id of this.off) power(id, true, 0.5); this.off.clear(); }
}
type Body = ReturnType<Tools['o']['fight']['phys']['addStatic']>;
interface Here { city: Game; at: Readonly<Record<M9Place, AtDoor>>; rock: Inside; room: Inside; shut: Body | null; beats: Beats | null; made: Map<M9Place, Promise<void>>; again: boolean; lost: string | null; tries: number; undo(): void }
const all = new WeakMap<Tools, Here>();
const inside = (it: Here): Inside | null => [it.rock, it.room].find((r) => r.on) ?? null;

/** its people and its things, made before the beat that needs them */
const makes = (t: Tools, it: Here, place: M9Place): Promise<void> => { let p = it.made.get(place); if (!p) it.made.set(place, (p = (async () => {
  if (typeof document === 'undefined') return; const { game, group } = it.at[place];
  if (place === 'street') { await opensStreet(game, it.at.rail.game); if (!it.beats) clears(game); } else if (place === 'room') { for (const o of await games()) group.add(o); await stateOf(game).make(); }
  await t.props.makes(group); await t.props.readies();
})().catch((e: unknown) => { console.warn(`${place} is not made beforehand:`, e); }))); return p; };
/** what of it is there at that beat; null: nothing */
function sets(t: Tools, it: Here, id: M9Beat | null): void {
  const { phys } = t.o.fight, down = id === 'stair', on = id === 'stair' || id === 'out' || id === 'leave'; it.at.street.group.visible = on; it.at.rail.group.visible = id === 'leave' || id === 'out'; if (!on) { clears(it.at.street.game); NIGHT.on = id === 'take'; }
  if (down && !it.shut) it.shut = phys.addStatic(solids(GATE_AT, SHUT)); else if (!down && it.shut) { phys.removeBody(it.shut); it.shut = null; } for (const who of AT_RAIL) if (id === 'out' || id === 'leave') street.gone.add(who); else street.gone.delete(who);
}
const goes = (r: Inside, to: Mark, into: boolean): Promise<void> => new Promise((yes) => { if (into) r.moves(to, yes); else r.leaves(to, yes); });

export const parts = (t: Tools, it: Here): BeatPart[] => {
  const PLAYS: Readonly<Record<M9Beat, Beat>> = {
    ride, stair, cup: ({ game }) => count(game), handle: bet(1, it.city), himself: bet(2, it.city), dark: goodnight,
    take: ({ game }) => { NIGHT.on = true; lights(game.scene, 'candles'); setClock(game.scene.getObjectByName(CLOCK), 60); return talks(game, 'house-pays'); }, out: gate, leave: balcony(it.at.street.game),
  };
  return ROWS.map(({ id, step, place }): BeatPart => ({ id, ...(step ? { step } : {}), ...(DARK.includes(id) ? { dark: true as const } : {}), async start(fresh) {
    const tries = it.lost === id ? it.tries : 0, at = it.at[place], from = inside(it); t.scene(tries && AGAIN.includes(id) ? 'again' : SCENES[id] ?? null); await makes(t, it, place); if (place === 'rail') await makes(t, it, 'street');
    if (place === 'rock') { if (!it.rock.on) await goes(it.rock, out(ROCK_AT, ROCK_MARKS.start!), true); } else if (place === 'room') { if (!it.room.on) await goes(it.room, out(ROOM_AT, ROOM_MARKS[id === 'handle' || id === 'himself' ? 'floor' : 'start']!), true); }
    else { const to = id === 'stair' ? START : id === 'out' ? HOUSE : RAIL; if (from) { await comesTo(to.at); await goes(from, to, false); } else if (fresh && !tries) { await comesTo(to.at); it.city.put(to); } }
    sets(t, it, id); it.city.armed = DRAWN.includes(id); const cue: Cue = { game: at.game, place: at.game, other: () => null, tries, fresh }; return at.tells(PLAYS[id])(cue);
  } }));
};

function plays(t: Tools, it: Here): void {
  const { quests, file } = t.o.visit; if (it.beats) return; if (!quests.on(ID)) t.begins(); const kept = file.mine.get(beatPart).at, { game } = t.o, armed = game.armed; let gone = false;
  /* (the steps before the beat he goes on with are behind him) */ for (const p of ROWS.slice(0, Math.max(0, nth(kept[ID])))) if (p.step) ticks(t.o.visit, ID, p.step);
  const beats: Beats = new Beats(parts(t, it), { at: kept[ID], on: (id) => { kept[ID] = id; if (it.lost !== id) { it.lost = null; it.tries = 0; } t.o.hears?.({ mission: ID, beat: id, place: rowOf(id).place }); t.o.soon(); }, done: (s) => { ticks(t.o.visit, ID, s); }, fell: () => game.hero.dead,
    left: () => !game.hero.dead && (gone = !inside(it) && !it.rock.busy && !it.room.busy && far(game.hero.pos, waits(rowOf(kept[ID]))) > AWAY) });
  const over = (how: string): void => {
    const row = rowOf(kept[ID]); it.beats = null; game.armed = armed; t.scene(null); t.o.hears?.(null);
    if (how === 'done') { delete kept[ID]; delete kept[AMID]; void (t.o.covered?.(() => { sets(t, it, null); }) ?? sets(t, it, null)); finishes(t.o.visit, ID); t.o.soon(); return; }
    sets(t, it, null); it.again = !gone; if (gone) { delete kept[AMID]; inside(it)?.leaves({ at: waits(row), facing: HOUSE.facing }); } else { it.lost = kept[ID] ?? null; it.tries++; } t.o.soon();
  };
  if (!t.o.plays(beats.playing, over)) { beats.playing.stop(); return; } it.beats = beats; kept[AMID] = 'yes';
}

function act(t: Tools): Act {
  const it = all.get(t)!, { o } = t, row = (): Row => rowOf(o.visit.file.mine.get(beatPart).at[ID]), begins = (): void => { void (o.covered?.(() => { plays(t, it); }) ?? plays(t, it)); };
  const offer = { id: 'goodnight', get at() { return waits(row()); }, reach: 2.4, get word() { return row().place === 'rock' ? 'Take the coffin sledge down' : 'Go on: Goodnight'; }, press: begins };
  return {
    count: () => stillOf(it.beats), says: () => (it.beats ? stillOf(it.beats)?.text ?? null : row().place === 'rock' ? 'Go to the burial door in Temple Street' : 'Go back to Lady Sung\u2019s street in Riverside'), offers: () => (it.beats ? [] : [offer]), to: () => (it.beats ? (it.beats.playing as Playing & { to?: Vec | null }).to ?? null : waits(row())),
    tick() { const { pos, dead } = o.game.hero, b = row(); if (far(pos, waits(b)) < MAKES) void makes(t, it, b.place); it.rock.tick(); it.room.tick(); if (it.beats || !it.again || !o.calm || dead) return; it.again = false; begins(); },
  };
}

export const story: Story = {
  // (nobody has played it through by keys yet)
  quest: ID, giver: 'sung', roles: {}, before: act,
  /* (the balcony is told by its beat, and lies where he never stands: he would be done with the step by being there) */ told: ['sung-balcony'], places: { 'burial-stair': BURIAL_AT.at, 'coffin-sledge': BURIAL_AT.at, 'sung-table': ROOM_AT.at, 'sung-balcony': RAIL_AT.to(0, 40, 0) },
  acts: { ride: act, stair: act, cup: act, handle: act, himself: act, take: act, out: act, leave: act },
  begin(t) {
    const { o } = t, { visit } = o, own = (scene: string): string => (scene.includes('/') ? scene : `${ID}/${scene}`);
    const city = as(o.game, { talk: (id: string) => o.game.talk(own(id)), said: (scene: string, line?: string) => o.game.said(own(scene), line), chose: (name: string) => o.game.chose(own(name)), mark: (name: string, option: string) => visit.quests.mark(ID, name, option) });
    const at: Record<M9Place, AtDoor> = { rock: new AtDoor(city, ROCK_AT, ROCK_MARKS, { id: 'rock' }), street: new AtDoor(city, GATE_AT, GATE_MARKS, { id: 'street' }), room: new AtDoor(city, ROOM_AT, ROOM_MARKS, { id: 'room' }), rail: new AtDoor(city, RAIL_AT, RAIL_MARKS, { id: 'rail' }) };
    const built = (d: AtDoor, draws: (s: Set4) => void): { shell: THREE.Object3D; s: Set4; lamps: Lamp[] } => { const s = new Set4(), shell = t.props.add((shape) => { draws(Object.assign(s, { shape })); }, d.door.at, d.door.out); return { shell, s, lamps: s.shape.lamps.map((l) => { const p = d.door.to(l.at[0], l.at[1], l.at[2]); return { at: [p.x, p.y, p.z], colour: l.colour as Lamp['colour'], power: l.power }; }) }; };
    const shaft = built(at.rock, rock), hers = built(at.room, room), it = sled(); at.rock.group.add(it); at.room.group.add(...hung()); at.street.group.add(...gateThings()); clears(at.street.game); for (const a of Object.values(at)) a.group.visible = false;
    const eye = (): Vec => o.game.camera.position, near = (n: number): Lamp[] => [...shaft.lamps].sort((a, b) => Math.hypot(a.at[0] - eye().x, a.at[1] - eye().y, a.at[2] - eye().z) - Math.hypot(b.at[0] - eye().x, b.at[1] - eye().y, b.at[2] - eye().z)).slice(0, n), none = () => ({ at: o.game.hero.pos, power: 0, reach: 1 });
    const flame = (): Lamp => { const m = at.rock.group.getObjectByName(SLED)!, p = m.localToWorld(m.position.clone().set(FLAME.x, FLAME.y, FLAME.z)); return { at: [p.x, p.y, p.z], colour: [1, 0.7, 0.44], power: 20 }; };
    const rocky = new Inside(t, { sunless: true, shows: [at.rock.group, shaft.shell], solids: () => solids(ROCK_AT, shaft.s.solids), holds: (p) => { const q = ROCK_AT.from(p); return Math.abs(q.x) < 20 && Math.abs(q.z) < 14 && q.y < 6 && q.y > -86; }, lamp: none, burns: () => [flame(), ...near(3)], air: () => ({ sky: [0.02, 0.019, 0.018], ground: [0.012, 0.011, 0.01] }) });
    const low = new Inside(t, { sunless: true, shows: [at.room.group, hers.shell], solids: () => solids(ROOM_AT, hers.s.solids), holds: (p) => inRoom(ROOM_AT.from(p)), lamp: none, burns: () => burning(at.room.group), air: haze });
    const off = new Off(); let lent = false; const follows = { draw(dt: number) { for (const a of Object.values(at)) a.follow(); off.draw(dt); const l = GLOWS.lamps; if (l || lent) lends(l); lent = !!l; }, stop: () => undefined }; city.extras.add(follows);
    all.set(t, { city, at, rock: rocky, room: low, shut: null, beats: null, made: new Map(), again: !!visit.file.mine.get(beatPart).at[AMID] && !!visit.quests.on(ID), lost: null, tries: 0, undo: () => { city.extras.delete(follows); NIGHT.on = false; off.back(); lends(null); } });
  },
  sets() { /* (its people are its own) */ },
  end(t) { const it = all.get(t); if (!it) return; sets(t, it, null); it.rock.stop(); it.room.stop(); for (const a of Object.values(it.at)) a.stop(); it.undo(); all.delete(t); },
};
