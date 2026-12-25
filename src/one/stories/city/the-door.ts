// The Door, mission 3, in the city: Kang on the uppermost step of the Red Door Theatre, who has to be moved one step; the hall behind him, which stands there for real
// (src/districts/red-door/doorway.ts); the old stair in the rock and the gate at its foot, a closed place of its own; and the gap where the door was. The beats, the people
// and the two fights are src/one/m3, told in the doorway's own metres (AtDoor). Here is only where they are, what each step of the quest is done with, and how he begins and goes on.
import * as THREE from 'three/webgpu';
import type { Beat, Cue, Game, Mark, Playing } from '../../../../pages/one/types';
import { film } from '../../../../pages/one/film';
import type { Vec } from '../../../core/hook';
import type { BoxCol } from '../../../core/physics';
import { RED_DOOR } from '../../../districts/red-door/doorway';
import { comesTo } from '../../../zone/city/now';
import { Shape } from '../../../look/parts/shape';
import { sign } from '../../../look/terrace/signs';
import { loaded } from '../../../look/terrace/stair';
import { looksOf, piece } from '../../../look/things/all';
import beatPart from '../../../zone/parts/beat';
import { ticks } from '../../../zone/stories/ticks';
import { Beats, type BeatPart, stillOf } from '../../../zone/stories/beats';
import { as } from '../../../zone/stories/as';
import { Inside, type Lamp } from '../../../zone/stories/inside';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import * as B from '../../m3/beats';
import { Folk, ON_TERRACE, street } from '../../m3/folk';
import { draw, GATE, gate as gatePlace, halo, lit } from '../../m3/gate';
import { kangAt } from '../../m3/kang';
import * as L from '../../m3/landing';
import { matAt } from '../../m3/mat';
import { AtDoor, Doorway, onTerrace } from '../../m3/where';

const { AMID } = L, ID = 'm3', PI = Math.PI, /** m: so far from the door he has walked away */ AWAY = 45, /** m: so near he comes before anybody is made for it */ MAKES = 60;
/** told on the stair under the terrace */ const UNDER: readonly string[] = ['one-stair', 'wardrobe', 'climb'];
/** told at the old stair's foot, and not at the door */ const BELOW: readonly string[] = ['old-stair', 'family', 'blue-door', 'slip', 'slit', 'roar'];
const mark = (x: number, z: number, facing: number, y = onTerrace(z)): Mark => ({ at: { x, y: y + 0.05, z }, facing });
/** in the doorway's metres, as the beats call them */
const MARKS: Readonly<Record<string, Mark>> = { 'before-kang': mark(0, 2.15, PI), sill: mark(0.3, 1, PI), hall: mark(0.4, -8.6, 0), mat: mark(0.55, 0.1, 0), outside: mark(0, 1.9, PI) };
/** The old stair lies in the rock under the theatre. Here it is a place by itself, high in the open air over the gorge, where nothing of the city is (tests/one/the-door-street.test.ts asks the city's own plan: homes
 *  are solid from near by only, and he stood in the middle of a block of them); it looks the way the hall does */
export const DEEP = new Doorway({ x: 116, y: 240, z: 44 }, RED_DOOR.out);
export const FAR = GATE.foot + GATE.n * GATE.run;
/** what is solid there: the old place's own floors and walls, in the city */
const deep = (all: readonly BoxCol[]): BoxCol[] => all.map((b) => ({ ...b, ...DEEP.to(b.x, b.y, b.z), rot: { x: 0, y: Math.sin(DEEP.out / 2), z: 0, w: Math.cos(DEEP.out / 2) } }));
const LAMPS: readonly { at: readonly [number, number, number]; colour: Lamp['colour']; power: number }[] = [{ at: [-1.04, GATE.high - 0.4, 1.56], colour: [1, 0.62, 0.33], power: 11 }, { at: [1, GATE.high - 0.42, 2.76], colour: [1, 0.68, 0.4], power: 13 }, { at: [0, 5.2, GATE.foot + 5], colour: [1, 0.66, 0.38], power: 9 }];

export interface Here { door: AtDoor; /** the landing under the terrace, where it begins */ stair: AtDoor; deep: AtDoor; room: Inside; /** what of the lamp far down there is seen */ lamp: { on: boolean; from: number; now: number }; beats: Beats | null; made: Promise<void> | null; again: boolean; /** he is about to go on */ comes: boolean; /** so often Kang has beaten him */ tries: number; stop(): void }
const all = new WeakMap<Tools, Here>();

/** the gate's place, made once; nothing of it is seen or solid until he is in it */
function below(t: Tools, lamp: Here['lamp']): { at: AtDoor; room: Inside; draw(dt: number): void } {
  const game = t.o.game, { marks, ground } = gatePlace({} as never) as Awaited<ReturnType<typeof gatePlace>>;
  const at = new AtDoor(game, DEEP, marks, { id: 'gate', show: (name, how) => { if (name !== 'lamp') return game.show(name, how); if (how === 'on' && !lamp.on) lamp.from = lamp.now + 0.8; lamp.on = how === 'on'; return true; } });
  const shell = t.props.add((s: Shape) => draw(s), DEEP.at, DEEP.out), glow = t.props.add((s) => s.box([-0.3, -0.38, -0.2], [0.3, 0.38, 0.2], { scan: 'plain', tint: [1, 0.74, 0.4], glow: 1 }, { bevel: 0.05 }), DEEP.to(GATE.lamp.x, GATE.lamp.y, GATE.lamp.z), DEEP.out), round = halo(), board = sign('moved', [-1.37, 1.95, 0.045]), signs = new THREE.Group();
  round.position.set(GATE.lamp.x, GATE.lamp.y, GATE.lamp.z + 0.5); signs.add(board); signs.visible = false; at.group.add(round, signs);
  const burns = (): Lamp[] => LAMPS.map((l) => { const p = DEEP.to(...l.at); return { at: [p.x, p.y, p.z], colour: l.colour, power: l.power }; });
  const room = new Inside(t, { sunless: true, burns, solids: () => deep(ground.solids), shows: [shell, signs], holds: (p) => { const q = DEEP.from(p); return Math.abs(q.x) < GATE.wide + 1 && q.z > -1 && q.z < FAR + 3 && q.y > -2 && q.y < 9; }, lamp: () => { const p = DEEP.to(0.2, 2.5, 2.2); return { at: p, power: 5, reach: 9 }; } });
  return { at, room, draw(dt) { lamp.now += dt; round.visible = glow.visible = room.on && lamp.on && lit(lamp.now - lamp.from); } };
}

/** the beats in their order. `scene`: whose lines may be said; `deep`: at the gate */
export function parts(t: Tools, it: Here): BeatPart[] {
  const city = t.o.game, cue = (fresh: boolean, tries = 0): Cue => ({ game: city, place: city, other: () => null, tries, fresh });
  type More = { step?: string; back?: string; scene?: string | null };
  const part = (id: string, beat: Beat, o: More & { tries?: true } = {}): BeatPart => ({ id, ...(o.step ? { step: o.step } : {}), ...(o.back ? { back: o.back } : {}), async start(fresh) { if (o.scene !== undefined) t.scene(o.scene); if (fresh) { await comesTo(RED_DOOR.at); await terrace(it); } return beat(cue(fresh, o.tries ? it.tries : 0)); } });
  const at = (id: string, beat: Beat, o: More = {}): BeatPart => part(id, it.door.tells(beat), o);
  /** down there. He comes in under the dark, whichever of them he begins with */
  const gate = (id: string, beat: Beat, o: More = {}): BeatPart => ({ ...part(id, beat, o), ...(id === BELOW[0] ? { dark: true as const } : {}), async start(fresh) {
    if (o.scene !== undefined) t.scene(o.scene); const comes = !it.room.on; if (comes) await new Promise<void>((yes) => { const { at: p, facing } = it.deep.marks[id === BELOW[0] ? 'start' : 'foot']!; it.room.moves({ at: DEEP.to(p.x, p.y, p.z), facing: facing + DEEP.out }, yes); }); return it.deep.tells(beat)(cue(fresh && !comes));
  } });
  const up = (id: string, beat: Beat, o: More = {}): BeatPart => ({ ...part(id, it.stair.tells(beat), o), async start(fresh) { if (o.scene !== undefined) t.scene(o.scene); return it.stair.tells(beat)(cue(fresh)); } });
  /** he stands before the steps */ const there = (): boolean => { const p = RED_DOOR.from(city.hero.pos); return p.z < 5.2 && p.z > 0 && Math.abs(p.x) < 4 && Math.abs(p.y) < 2; };
  /** (his fight speaks of the city's places, and brings his own body) */ const kang: Beat = (c) => B.alone(() => kangAt(RED_DOOR)({ ...c, game: as(city, { marks: {}, put: it.door.game.put }) }))({ ...c, game: it.door.game, place: it.door.game });
  return [
    up('one-stair', L.oneStair, { scene: null }), up('wardrobe', L.wardrobeFight(city), { scene: 'wardrobe' }), up('climb', L.climb(there, L.LANDING.from(RED_DOOR.to(0, onTerrace(2.6) + 0.9, 2.6)))),
    at('good-evening', B.goodEvening, { step: 'climb', scene: null }), part('kang', kang, { step: 'one-step', scene: it.tries ? 'again' : null, tries: true }), at('one-step', B.oneStep, { scene: null }), at('down', B.down),
    gate('old-stair', B.oldStair, { step: 'stair' }), gate('family', B.familyGoes, { scene: 'gate' }), gate('blue-door', B.blueDoor, { scene: null }), gate('slip', film('slip', B.slip), { scene: 'slip' }), gate('slit', B.slit, { step: 'slit', scene: 'lamps' }), gate('roar', B.roar, { scene: 'no-door' }),
    { ...at('to-kang', B.toKang), dark: true, async start() { if (it.room.on) await new Promise<void>((yes) => { const { at: p, facing } = MARKS.hall!; it.room.leaves({ at: RED_DOOR.to(p.x, p.y, p.z), facing: facing + RED_DOOR.out }, yes); }); return it.door.tells(B.toKang)(cue(true)); } },
    at('mat', B.mats(matAt(RED_DOOR, onTerrace, 6.6)), { step: 'back', scene: 'no-door' }), at('queue', B.queue, { scene: 'queue' }), at('uniform', B.uniform, { scene: null }), at('hang', B.hang, { step: 'door' }), at('knock', B.knock, { step: 'knock' }),
  ];
}
/** the people before the door, who wait */ const terrace = async (it: Here): Promise<void> => { await street(it.door.game, { row: ON_TERRACE, high: onTerrace }); };
/** Kang and the others, made while he is still on his way there */
const makes = (it: Here): Promise<void> => (it.made ??= (async () => { const folk = Folk.of(it.door.game, onTerrace); await folk.readies('kang'); await terrace(it); await Folk.of(it.deep.game).readies('yun', 'father', 'mother', 'boy'); await Folk.of(it.stair.game, L.onFlight).readies('yun', 'peng'); })().catch((e: unknown) => { console.warn('not made beforehand:', e); }));
/** nobody plays: Kang stands on his step before his door, and Yun waits on the stair as long as it has not begun */
const waits = (it: Here, begun: boolean): void => { const folk = Folk.of(it.door.game, onTerrace); folk.only('kang'); folk.put('kang', 0, 0.62, 0); if (!begun) L.before(it.stair.game); };
/** the door as it hangs when nobody plays */ const rests = (g: Game, hung: boolean): void => { g.show('door', hung ? 'gone' : 'rests'); if (hung) g.show('new door', '1'); };

/** m from the nearer of the two: the red door, and the landing under it */ const far = (p: Vec): number => Math.min(...[RED_DOOR.at, L.LANDING.at].map((q) => Math.hypot(p.x - q.x, p.z - q.z)));
function plays(t: Tools, it: Here): void {
  const { visit: { quests, file }, game } = t.o; if (it.beats) return; if (!quests.on(ID)) t.begins(); const kept = file.mine.get(beatPart).at; let away = false;
  /* (the steps before the beat he goes on with are behind him) */ const list = parts(t, it); for (const p of list.slice(0, Math.max(0, list.findIndex((x) => x.id === kept[ID])))) if (p.step) ticks(t.o.visit, ID, p.step);
  const beats: Beats = new Beats(list, { at: kept[ID], on: (id) => { kept[ID] = id; t.o.hears?.({ mission: ID, beat: id, place: BELOW.includes(id) ? 'gate' : 'stair' }); t.o.soon(); }, done: (step) => { ticks(t.o.visit, ID, step); }, fell: () => game.hero.dead,
    left: () => !game.hero.dead && !it.room.on && !it.room.busy && (away = far(game.hero.pos) > AWAY) });
  const over = (how: string): void => {
    const was = it.beats?.beat; it.beats = null; t.scene(null); t.o.hears?.(null);
    if (how !== 'done') { it.again = !away; if (was === 'kang' && !away) it.tries++; if (away) { delete kept[AMID]; rests(game, false); waits(it, true); t.o.soon(); } return; }
    delete kept[ID]; delete kept[AMID]; rests(game, true); Folk.of(it.door.game).only(); Folk.of(it.stair.game).only(); t.o.soon();
  };
  if (t.o.plays(beats.playing, over)) it.beats = beats; else { beats.playing.stop(); return; } kept[AMID] = 'yes';
}
/** he begins, or goes on in the middle of it: then the door and the people change in the dark */
function goes(t: Tools, it: Here): void {
  const { o } = t, kept = o.visit.file.mine.get(beatPart).at[ID]; if (it.beats || it.comes) return; if (!kept || !o.covered) { plays(t, it); return; }
  it.comes = true; void o.covered(async () => { /* (the page opened in it: Red Door did not stand yet, its door was told to lie on the floor and nobody heard it. Kang's whole talk was spoken before a shut door, 25 December 2026) */ await comesTo(RED_DOOR.at); await terrace(it); plays(t, it); }).catch((e: unknown) => { console.warn('The Door does not go on:', e); }).finally(() => { it.comes = false; });
}
function act(t: Tools): Act {
  const it = all.get(t)!, { o } = t, beat = (): string | undefined => o.visit.file.mine.get(beatPart).at[ID], door = RED_DOOR.to(0, onTerrace(2.6) + 0.9, 2.6), foot = L.LANDING.to(L.WAITS.x, 0.9 - L.FLIGHT.rise, L.WAITS.z), low = (): boolean => { const b = beat(); return !b || UNDER.includes(b); }, where = (): Vec => (low() ? foot : door);
  const offer = { id: 'the door', get at() { return where(); }, reach: 3, get word() { return beat() ? 'Go on: The Door' : 'Talk to Yun'; }, press: () => goes(t, it) }; let stands = false;
  return {
    count: () => stillOf(it.beats), says: () => (it.beats ? stillOf(it.beats)?.text ?? null : !beat() ? 'Find Yun on the stair under the red door' : low() ? 'Go back to the stair under the red door' : 'Go back to the red door'), offers: () => (it.beats ? [] : [offer]), to: () => (it.beats ? (it.beats.playing as Playing & { to?: Vec | null }).to ?? null : where()),
    tick() { if (far(o.game.hero.pos) < MAKES) { void makes(it).then(() => { if (!stands && !it.beats && all.get(t) === it) { stands = true; waits(it, !!beat()); } }); } if (it.again && o.calm && !o.game.hero.dead) { it.again = false; goes(t, it); } it.room.tick(); },
  };
}

export const story: Story = {
  quest: ID, giver: 'yun', roles: {}, before: act, places: { 'the-red-door': RED_DOOR.at, 'the-last-flight': L.LANDING.at }, /* (their ground is on his way along the terrace) */ rests: ['red-door.tower', 'red-door.patrol'],
  acts: { climb: act, 'one-step': act, stair: act, slit: act, back: act, door: act, knock: act },
  begin(t) {
    const lamp = { on: false, from: 0, now: 0 }, door = new AtDoor(t.o.game, RED_DOOR, MARKS), { at, room, draw: draws } = below(t, lamp);
    // (before the people of both places are drawn: they ask where the lens is)
    const chest = t.props.add((s) => { piece(looksOf('wardrobe')[0]!, 7, 0, s); }), cart = t.props.add((s) => { loaded(s); });
    const stair = new AtDoor(t.o.game, L.LANDING, L.MARKS, { id: 'flight', show: (name, how) => {
      const o = name === 'wardrobe' ? chest : name === 'cart' ? cart : null; if (!o) return t.o.game.show(name, how); o.visible = how !== 'none'; if (!o.visible) return true;
      const [x, y, z, yaw, dips = 0] = how.split(',').map(Number) as [number, number, number, number, number?], p = L.LANDING.to(x, y, z); o.position.set(p.x, p.y, p.z); o.rotation.set(dips, yaw + L.LANDING.out, 0, 'YXZ'); return true;
    } });
    const follows = { draw(dt: number) { door.follow(); at.follow(); stair.follow(); draws(dt); }, stop: () => undefined }; t.o.game.extras.add(follows);
    all.set(t, { door, stair, deep: at, room, lamp, beats: null, made: null, comes: false, tries: 0, again: !!t.o.visit.file.mine.get(beatPart).at[AMID] && !!t.o.visit.quests.on(ID), stop() { t.o.game.extras.delete(follows); room.stop(); Folk.of(door.game).stop(); Folk.of(at.game).stop(); Folk.of(stair.game).stop(); L.clears(stair.game); void street(door.game).then((s) => s.stop()); door.stop(); at.stop(); stair.stop(); rests(t.o.game, t.o.visit.quests.done(ID)); (t.o.game.light as { indoors?: number }).indoors = 0; } });
  },
  sets() { /* (its people are its own) */ },
  end(t) { all.get(t)?.stop(); all.delete(t); },
};
