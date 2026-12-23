// Complaint Number One. The company is gone, and Miss Ngan still sits at its complaints desk: forty thousand, one hundred and eight, and she has read them all. Number one is a tap that has dripped for
// thirty-one years, and whoever wrote it would like it left alone. So she draws her first line through a complaint, and Tao says where she starts: with the oldest, or with the worst. Then they hang the
// other half of the market's sign. It opens when all is over, and never closes. The rooms, the sign and what is on the stair: src/districts/dragon-gate/complaints.ts.
import * as THREE from 'three/webgpu';
import type { Extra, Lens, Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import * as C from '../../../districts/dragon-gate/complaints';
import type { Outfit, RGB } from '../../../hero/garments';
import type { HeroState } from '../../../hero/state';
import { Sounds } from '../../../side/sounds';
import type { Offer } from '../../../zone/open';
import { Within } from '../../../zone/open/rooms';
import { comesIn, goesOut, holds, placeIn, type RoomCard } from '../../../zone/rooms/card';
import { RoomLens } from '../../../zone/rooms/lens';
import { Props } from '../../../zone/stories/props';
import type { Act, Role, Story, Tools } from '../../../zone/stories/story';
import { bears, type Bearing } from '../../bearing';

const ID = 'complaint-number-one', PI = Math.PI, RAD = PI / 180, SHE = 'miss-ngan', HE = 'orchid-man', RAIL = 'rail-woman', FAN = 'fan-man', SITS = ['on-the-steps-1', 'on-the-steps-2'] as const;

// ---------------------------------------------------------------- who
const INK: RGB = [.028, .03, .036], SHOE: RGB = [.03, .024, .018], BLACK: RGB = [.016, .013, .013], GREY: RGB = [.32, .31, .3];
const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * .6) as RGB, hem, flare: .04, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: SHOE, top: 1.1, sole: .012 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
const ROLES: Readonly<Record<string, Role>> = {
  // (a brown coat over the company's blue: its collar is what one sees of that)
  [SHE]: { seed: 10007, params: { sex: 1, age: 52, height: 1.59, build: -.1, muscle: -.05, skin: .41, face: { cheek: .05, jawWidth: -.1, brow: -.1, fat: -.05 } }, outfit: wears([.2, .13, .075], .78, 1.85, { col: [.07, .065, .062], style: 'bun' }, { scarf: { col: [.05, .09, .17], tail: 0 } }) },
  [HE]: { seed: 10013, params: { sex: 0, age: 71, height: 1.63, build: -.2, muscle: -.1, skin: .44, face: { fat: -.2, noseLen: .15, brow: .1 } }, outfit: wears([.27, .29, .22], .5, .5, { col: GREY, style: 'short' }) },
  [RAIL]: { seed: 10019, params: { sex: 1, age: 74, height: 1.5, build: .05, muscle: -.2, skin: .43, headScale: 1.04 }, outfit: wears([.13, .07, .1], .62, 1.7, { col: [.42, .41, .4], style: 'bun' }) },
  [FAN]: { seed: 10029, params: { sex: 0, age: 57, height: 1.67, build: .4, muscle: .05, skin: .43, face: { fat: .3 } }, outfit: wears([.34, .33, .29], .4, .32, { col: GREY, style: 'short' }) },
  [SITS[0]]: { seed: 10033, params: { sex: 1, age: 36, height: 1.58, build: 0, muscle: 0, skin: .4 }, outfit: wears([.1, .17, .16], .6, 1.4, { col: BLACK, style: 'bun' }) }, [SITS[1]]: { seed: 10037, params: { sex: 0, age: 29, height: 1.71, build: -.15, muscle: .1, skin: .42 }, outfit: wears([.19, .08, .06], .42, .7, { col: BLACK, style: 'short' }) },
};

// ---------------------------------------------------------------- what is there
type Where = 'hall' | 'green'; const CARDS: Readonly<Record<Where, RoomCard>> = { hall: C.HALL, green: C.ORCHIDS };
type Name = 'frame' | 'dark' | 'lit' | 'market' | 'own' | 'rope' | 'rail' | 'holes' | 'tin' | 'cage' | 'blades' | 'strips' | 'bag' | 'emptied' | 'drop';
interface Things {
  all: Record<Name, THREE.Group>; plate: THREE.Group; lists: readonly THREE.Group[]; lens: RoomLens; extra: Extra; sounds: Sounds | null; room: { at: Where; is: Within } | null; busy: boolean;
  /** m the other half still has to go up, and how far it hangs from its place to the right; null: it leans on the rail, or hangs there */ up: number | null; aside: number; /** the rail: 1 hangs down, 0 is fast */ loose: number; /** the fan: turns a second */ runs: number; angle: number; /** s since the last drop left the tap */ falls: number; soon: { s: number; does(): void }[];
}
const things = new WeakMap<Tools, Things>(), over = (t: Tools): boolean => t.o.visit.quests.done(ID), chose = (t: Tools): string | null => t.o.visit.quests.chose(ID, 'first') ?? null, past = (t: Tools, step: string): boolean => over(t) || t.o.visit.quests.past(ID, step);
const lays = (g: THREE.Object3D, q: Vec, yaw = 0): void => { g.visible = true; g.position.set(q.x, q.y, q.z); g.rotation.set(0, yaw, 0); };
const inside = (w: Where, x: number, z: number, up = 0): Vec => placeIn(CARDS[w], x, z, up), way = (w: Where, turn: number): number => CARDS[w].door.out + turn * RAD, stood = (w: Where, x: number, z: number, turn: number): Vec & { facing: number } => ({ ...inside(w, x, z), facing: way(w, turn) });
const soon = (t: Tools, s: number, does: () => void): void => { things.get(t)!.soon.push({ s, does }); };
const sound = (t: Tools, name: string, from: Vec, loud = 1): void => { const { hero, cam } = t.o.game; things.get(t)?.sounds?.play(name, from, loud, { ...hero.pos, y: hero.pos.y + 1.6 }, cam.yaw); };
/** outside before each door */ const DOOR: Readonly<Record<Where, Vec>> = { hall: goesOut(C.HALL).at, green: goesOut(C.ORCHIDS).at };
/** how many lines on the list are crossed out: none, the tap, the second as well, and a week later */ const CROSSED = [1, 2, 17] as const;

/** who is there now, and what stands how */
function sets(t: Tools, step: string | null): void {
  const it = things.get(t)!, { all } = it, { cast } = t, done = over(t); cast.hide(...Object.keys(ROLES)); for (const g of [...Object.values(all), it.plate, ...it.lists]) g.visible = false;
  lays(it.plate, C.HALL_NAME, PI);
  // the sign: one half burns
  const foot = (z: number): Vec => ({ x: C.SIGN.x, y: C.SIGN.y, z }); lays(all.frame, { x: C.SIGN.x, y: C.SIGN.y - C.SIGN.legs, z: (C.SIGN.left + C.SIGN.right) / 2 }, C.SIGN.turn); lays(all.market, foot(C.SIGN.right), C.SIGN.turn);
  if (done) { lays(all.lit, foot(C.SIGN.left), C.SIGN.turn); lays(all.own, C.NAME_AT, C.SIGN.turn); } else if (step === 'sign') leans(t);
  if (past(t, 'first')) { const n = done ? 2 : step === 'sign' ? 1 : 0; lays(it.lists[n]!, C.LIST, PI); }
  // the stair: what he has mended stays so
  const way = chose(t), mended = done || step === 'sign'; it.loose = mended && way === 'oldest' ? 0 : 1; it.runs = mended && way === 'worst' ? 1 : 0; lays(all.rail, C.RAIL.at); if (it.loose) lays(all.holes, C.RAIL.at); lays(all.cage, C.FAN.at, C.FAN.turn); lays(all.blades, C.FAN.at, C.FAN.turn); lays(all.strips, C.FAN.at, C.FAN.turn);
  if (step === 'rail') { const s = cast.put(RAIL, { ...C.SCREWS, facing: -PI / 2 - .5 }); s.bears = 'shows'; }
  if (step === 'fan' || (done && way === 'worst')) { const [a, b] = C.SITTERS as [Vec, Vec]; cast.put(FAN, { ...(done ? C.NECK.to : C.NECK.from), facing: done ? PI / 2 : PI / 2 + .9 }).bears = done ? 'behind' : 'folded'; cast.put(SITS[0], { ...a, facing: PI / 2, sits: .34 }); cast.put(SITS[1], { ...b, facing: PI / 2 + .3, sits: .34 }); }
  if (step === 'sign') cast.put(SHE, { ...C.SAYS.at, facing: C.SAYS.facing }).bears = 'behind';
  if (done && !it.room) { cast.put(SHE, { ...C.READS, facing: .25 }).bears = 'writes'; if (way === 'oldest') cast.put(RAIL, { x: C.READS.x - 1, y: C.READS.y, z: C.READS.z - .1, facing: .7 }).bears = 'before'; }
  if (it.room) rooms(t, step);
}
function leans(t: Tools): void { const { all } = things.get(t)!; lays(all.dark, C.LEANS, C.SIGN.turn); all.dark.rotation.set(0, C.SIGN.turn, 0); all.dark.rotateX(-.12); }
/** and in the two rooms */
function rooms(t: Tools, step: string | null): void {
  const it = things.get(t)!, { cast } = t, { all } = it, w = it.room!.at;
  if (w === 'green') { cast.put(HE, stood('green', C.GROWS.his.x, C.GROWS.his.z, -100)).bears = 'behind'; return; }
  if (step === null && !over(t) || step === 'desk' || step === 'tap' || step === 'back' || step === 'first') { const s = cast.put(SHE, stood('hall', C.DESK.hers.x, C.DESK.hers.z, 0)); s.bears = 'before'; if (step === null || step === 'desk') lays(all.bag, inside('hall', -.42, C.COUNTER.z + .16, C.COUNTER.high), way('hall', 8)); }
  if (past(t, 'first')) lays(all.emptied, inside('hall', 0, 0), way('hall', 0));
}

// ---------------------------------------------------------------- in and out
function enters(t: Tools, w: Where): void {
  const it = things.get(t)!, { o } = t; if (it.busy || it.room) return; it.busy = true;
  const work = async (): Promise<void> => { const props = new Props(o.game); try { it.room = { at: w, is: new Within(o, 'dragon-gate', CARDS[w], props) }; } catch (e) { props.stop(); throw e; } it.falls = 0; sets(t, t.o.visit.quests.step(ID)?.id ?? null); o.game.put(comesIn(CARDS[w])); await Promise.race([props.readies(), new Promise((r) => { setTimeout(r, 4000); })]); };
  void (o.covered?.(work) ?? work()).catch((e: unknown) => { console.warn('the front hall:', e); leaves(t); }).finally(() => { it.busy = false; o.input.consume('interact', 9); });
}
/** the room is gone, whoever took him out of it */
function leaves(t: Tools): void { const it = things.get(t)!; if (!it.room) return; it.room.is.end(); it.room = null; it.lens.update(0, null); sets(t, t.o.visit.quests.step(ID)?.id ?? null); }
function goes(t: Tools): void { const it = things.get(t)!, { o } = t; if (it.busy || !it.room) return; it.busy = true; const w = it.room.at, work = (): void => { leaves(t); o.game.put(goesOut(CARDS[w])); }; void (o.covered?.(work) ?? Promise.resolve(work())).finally(() => { it.busy = false; o.input.consume('interact', 9); }); }
/** what he can press at the doors: in at `w`, or out of wherever he is */
function doors(t: Tools, w: Where | null): () => readonly Offer[] {
  const it = things.get(t)!, out = (x: Where): Offer => ({ id: `${ID} out of ${x}`, at: inside(x, 0, CARDS[x].size[1] / 2 - .3), reach: 1.2, word: 'Go out', press: () => { goes(t); } }), outs = { hall: out('hall'), green: out('green') };
  const into: Offer | null = w && { id: `${ID} into ${w}`, at: DOOR[w], reach: 1.6, word: w === 'hall' ? 'Go in' : 'Knock', press() { if (w === 'hall') { enters(t, w); return; } [0, .24, .85].forEach((s) => { soon(t, s, () => { sound(t, 'knock', { ...DOOR.green, y: DOOR.green.y + 1.3 }, 1.4); }); }); soon(t, 1.2, () => { enters(t, w); }); } };
  return () => (it.busy ? [] : it.room ? [outs[it.room.at]] : into ? [into] : []);
}
const isIn = (t: Tools): Where | null => things.get(t)!.room?.at ?? null;
/** the way to `w`, or first out of the other one */ const leads = (t: Tools, w: Where, to: Vec): Vec => { const at = isIn(t); return at === w ? to : at ? inside(at, 0, CARDS[at].size[1] / 2) : DOOR[w]; };
/** and to a place out of doors */ const leadsOut = (t: Tools, to: Vec): Vec => { const at = isIn(t); return at ? inside(at, 0, CARDS[at].size[1] / 2) : to; };

// ---------------------------------------------------------------- the lens
const from = (eye: Vec, to: Vec, fov = 46): Lens => ({ eye, look: { yaw: Math.atan2(eye.x - to.x, eye.z - to.z), pitch: Math.atan2(to.y - eye.y, Math.hypot(eye.x - to.x, eye.z - to.z)) }, fov });
const cut = (w: Where, x: number, y: number, z: number, u: number, v: number, q: number, fov: number): Lens => from(inside(w, x, z, y), inside(w, u, q, v), fov);
/** the whole hall from beside the door; her, over the counter; him; the drawers behind her; her hands with the pen */
const WIDE = cut('hall', 2.35, 2.05, 1.95, -.35, 1.15, -1.1, 58), HER = cut('hall', -.62, 1.52, .2, .12, 1.4, -1.2, 40), HIM = cut('hall', .8, 1.6, -1.5, 0, 1.45, .45, 40), WALLS = cut('hall', -1.7, 1.35, 1.5, .5, 1.75, -1.9, 64), PEN = cut('hall', .75, 1.6, -.1, .1, 1.18, -1.05, 42);
/** the tap with all that grows under it, and he beside it */ const UNDER = cut('green', -1.0, 1.5, .95, .22, 1.2, -1.35, 58), GROWER = cut('green', -.28, 1.5, -.05, .98, 1.42, -.72, 40);
/** the sign, from over the red gate, which hides it from below; and her, with the square behind her */ const LOOKS_UP: Lens = from({ x: 4.6, y: 258.4, z: 92.4 }, { x: 13.3, y: 256.6, z: 88.9 }, 50), /** and with his name beside it */ WHOLE: Lens = from({ x: 4.6, y: 258.4, z: 92.8 }, { x: 13.3, y: 256.7, z: 89.55 }, 50), DIRECTS: Lens = from({ x: 11.5, y: 251.55, z: 89.6 }, { x: 9.9, y: 251.42, z: 90.7 }, 42);
const CUTS: Readonly<Record<string, Readonly<Record<string, Lens>>>> = {
  desk: { '': WIDE, theres: HER, those: HIM, thousand: WALLS, received: HER, number: PEN }, withdrawn: { '': WIDE, withdrawn: HER, thousand: PEN, havent: HER }, hanging: { '': LOOKS_UP, thousand: DIRECTS, somebody: LOOKS_UP },
};
const upright = (t: Tools): boolean => t.o.game.camera.aspect < 1, shown = (t: Tools, l: Lens): Lens => (upright(t) ? { ...l, fov: Math.min(76, l.fov + 15) } : l);
/** Tao as he stands there */
function him(place: Vec & { facing: number }, how: Bearing | null): () => HeroState { const st: HeroState = { pos: { x: place.x, y: place.y, z: place.z }, facing: place.facing, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: false }; return () => { bears(st, how, 3); return st; }; }
const ASKS = him(stood('hall', C.DESK.his.x, C.DESK.his.z, 180), null), TOUCHES = him(stood('green', C.GROWS.tao.x, C.GROWS.tao.z, 180), 'reaches'), PULLS = him({ ...C.HAULS.at, facing: C.HAULS.facing }, 'reaches');
/** one of the talks, told by cuts of its own */
function says(t: Tools, talk: string, body: () => HeroState, then: () => void, tick?: (line: string | null, dt: number) => void): boolean {
  const { o, cast } = t, id = `${ID}/${talk}`, said = o.game.talk(id), { armed } = o.game, cuts = CUTS[talk]!; let last = cuts['']!;
  const play: Playing = { hands: 'none', body, tick: (dt) => { tick?.(o.game.line, dt); return said.tick(dt); }, stop: () => { said.stop(); }, lens: () => { const { line } = o.game; last = cuts[line ?? ''] ?? last; return shown(t, last); } };
  if (!o.plays(play, (how) => { cast.talks(null); o.game.armed = armed; if (how === 'done') then(); })) { said.stop(); return false; } cast.talks(id); o.game.armed = false; return true;
}
const next = (t: Tools, step: string) => (): void => { if (t.o.visit.quests.step(ID)?.id === step) t.done(); };

// ---------------------------------------------------------------- step by step
/** she is there, and there is nobody in front of him */
function before(t: Tools): Act {
  const door = doors(t, 'hall'), talk: Offer = { id: `${ID} asks`, at: inside('hall', C.DESK.his.x, C.DESK.his.z), reach: 1.5, word: 'Talk', press: () => { t.begins(); } }; return { offers: () => (isIn(t) === 'hall' ? [talk, ...door()] : door()), to: () => leads(t, 'hall', inside('hall', C.DESK.hers.x, C.DESK.hers.z)) };
}
/** in the hall one of them begins by itself; after a reload he is before the door again */
function there(t: Tools, step: string, talk: string): Act {
  const it = things.get(t)!, door = doors(t, 'hall'); let begun = false, wait = .5;
  return { tick(dt) { if (isIn(t) !== 'hall' || it.busy) { begun = false; wait = .5; return; } if (!begun && t.o.calm && (wait -= dt) < 0) begun = says(t, talk, ASKS, next(t, step)); }, offers: () => (isIn(t) === 'hall' ? [] : door()), to: () => leads(t, 'hall', inside('hall', C.DESK.hers.x, C.DESK.hers.z)) };
}
/** he puts out his hand to the tap, and takes it back */
function tap(t: Tools): Act {
  const door = doors(t, 'green'), { o } = t, AT = inside('green', C.GROWS.tao.x, C.GROWS.tao.z), reach: Offer = { id: `${ID} tap`, at: AT, reach: 1.3, word: 'Mend the tap', press: () => {
    let s = 0; const { armed } = o.game, play: Playing = { speaks: true, hands: 'none', body: () => (s < 3.2 ? TOUCHES : LETS)(), lens: () => shown(t, s < 1.1 || (s > 3.4 && s < 5.8) ? UNDER : GROWER), stop() { o.game.armed = armed; }, tick(dt) { s += dt; if (s - dt < .7 && s >= .7) { t.scene('tap'); t.cue('reaches-for-the-tap'); t.cast.get(HE).bears = 'reaches'; } if (s - dt < 3.2 && s >= 3.2) t.cast.get(HE).bears = 'behind'; return s > 6 && (t.quiet || s > 18) ? 'done' : 'on'; } };
    if (o.plays(play, (how) => { if (how === 'done') { o.game.put({ at: AT, facing: way('green', 180) }); o.visit.quests.came(ID, 'tap'); } })) { o.game.armed = false; t.cast.get(HE).feels = null; }
  } };
  return { offers: () => (isIn(t) === 'green' ? [reach, ...door()] : door()), to: () => leads(t, 'green', inside('green', C.DROPS[0]![0], C.DROPS[0]![2], 0)) };
}
const LETS = him(stood('green', C.GROWS.tao.x, C.GROWS.tao.z, 140), null);
function back(t: Tools): Act { const it = things.get(t)!, door = doors(t, 'hall'); return { tick() { if (isIn(t) === 'hall' && !it.busy) t.o.visit.quests.came(ID, 'back'); }, offers: door, to: () => leads(t, 'hall', inside('hall', C.DESK.hers.x, C.DESK.hers.z)) }; }
/** Something on the stair that he mends with one long press; then it is said what it was for */
function mends(t: Tools, step: 'rail' | 'fan', word: string, hold: number, at: { at: Vec; facing: number }, does: () => void, cue: string): Act {
  const door = doors(t, null); let s = -1; const offer: Offer = { id: `${ID} ${step}`, at: at.at, reach: 1.5, word, hold, press() { s = 0; does(); t.scene(step); soon(t, .9, () => { t.cue(cue); }); } };
  return { tick(dt) { if (s >= 0 && (s += dt) > 4 && (t.quiet || s > 14)) { s = -1; next(t, step)(); } }, offers: () => (isIn(t) ? door() : s < 0 ? [offer] : []), to: () => (s < 0 ? leadsOut(t, at.at) : null) };
}
const rail = (t: Tools): Act => mends(t, 'rail', 'Screw it back', 4, C.RAIL_AT, () => { things.get(t)!.loose = .999; [0, .5, 1].forEach((s) => { soon(t, s, () => { sound(t, 'click', C.RAIL.at, 1.2); }); }); }, 'last-screw');
const fan = (t: Tools): Act => mends(t, 'fan', 'Wind it round', 6, C.FAN_AT, () => { things.get(t)!.runs = .02; sound(t, 'creak', C.FAN.at, 1); const s = t.cast.get(FAN), { to } = C.NECK; soon(t, 1.4, () => { sound(t, 'wind', C.FAN.at, .8); s.bears = null; s.goes(to.x, to.z, -PI / 2 - .4, 1.2); }); }, 'fan-turns');
/** The other half goes up on its rope, she says where, and it burns */
function sign(t: Tools): Act {
  const it = things.get(t)!, { o } = t, door = doors(t, null); let hung = false, waits = .4; const HIGH = C.SIGN.y - C.LEANS.y, SECS = 3.6;
  const talk = (): void => { hung = says(t, 'hanging', PULLS, () => { burns(t); let s = 0; const { armed } = o.game, looks: Playing = { hands: 'none', body: PULLS, lens: () => shown(t, WHOLE), stop() { o.game.armed = armed; }, tick: (dt) => ((s += dt) > 3.6 ? 'done' : 'on') }; if (o.plays(looks, next(t, 'sign'))) o.game.armed = false; else soon(t, 2.4, next(t, 'sign')); }, (line, dt) => { const to = line === 'somebody' ? 0 : line === 'thousand' ? .14 : .42; it.aside += (to - it.aside) * Math.min(1, dt * 1.3); }); if (!hung) it.up = null; };
  const hauls: Offer = { id: `${ID} hauls`, at: C.HAULS.at, reach: 1.6, word: 'Haul it up', hold: 4, press() {
    let s = 0; const { armed } = o.game, play: Playing = { hands: 'none', body: PULLS, lens: () => shown(t, LOOKS_UP), stop() { o.game.armed = armed; }, tick(dt) { s += dt; const k = Math.min(1, s / SECS), u = k * k * (3 - 2 * k); it.up = HIGH * (1 - u); it.aside = .42 * u + Math.sin(s * 2.1) * .06 * (1 - k); if (Math.floor(s / .6) !== Math.floor((s - dt) / .6)) sound(t, 'creak', C.WHEEL, .7); return k >= 1 ? 'done' : 'on'; } };
    if (o.plays(play, (how) => { if (how === 'done') talk(); else it.up = null; })) { o.game.armed = false; it.up = HIGH; }
  } };
  return { tick(dt) { /* (cut short between the two: she says it all the same) */ if (it.up === 0 && !hung && o.calm && (waits -= dt) < 0) { waits = 1; talk(); } }, offers: () => (isIn(t) ? door() : it.up === null ? [hauls] : []), to: () => (it.up === null ? leadsOut(t, C.HAULS.at) : null) };
}
function burns(t: Tools): void {
  const it = things.get(t)!, { all } = it, on = (yes: boolean): void => { all.lit.visible = yes; all.dark.visible = !yes; }; it.up = null; it.aside = 0; all.rope.visible = false; lays(all.dark, { x: C.SIGN.x, y: C.SIGN.y, z: C.SIGN.left }, C.SIGN.turn); lays(all.lit, { x: C.SIGN.x, y: C.SIGN.y, z: C.SIGN.left }, C.SIGN.turn); on(false);
  // (it thinks about it first)
  [[.3, true], [.38, false], [.8, true], [.86, false], [1.02, true]].forEach(([s, yes]) => { soon(t, s as number, () => { on(yes as boolean); if (yes) sound(t, 'click', C.WHEEL, 1); }); }); soon(t, 1.7, () => { lays(all.own, C.NAME_AT, C.SIGN.turn); sound(t, 'click', C.NAME_AT, .8); });
}
/** she is by her list, and he comes by */
function week(t: Tools, fresh: boolean): Act { const door = doors(t, 'hall'); let away = !fresh, said = false; return { tick() { const near = t.o.near(C.READS, 6); if (!t.o.near(C.READS, 25)) away = true; if (said || !away || isIn(t) || !near || !t.o.calm) return; said = true; t.scene('week-later'); t.cue('passing-by'); }, offers: door }; }

// ---------------------------------------------------------------- always
const A = new THREE.Vector3(), B = new THREE.Vector3(), LAST = C.DROPS.length - 1, FALL = .19, REST = 2.1;
function ticks(t: Tools, dt: number): void {
  const it = things.get(t)!, { pos } = t.o.game.hero; for (const x of it.soon) x.s -= dt; const now = it.soon.filter((x) => x.s <= 0); it.soon = it.soon.filter((x) => x.s > 0); for (const x of now) x.does();
  const card = it.room && CARDS[it.room.at]; if (card && !it.busy && !holds(card, pos, .6)) leaves(t); it.room?.is.tick(dt); it.lens.update(dt, it.room && holds(CARDS[it.room.at], pos, .6) ? { card: CARDS[it.room.at], him: pos } : null);
  if (it.room?.at === 'green') { const was = it.falls; it.falls = (it.falls + dt) % (LAST * FALL + REST); if (Math.floor(was / FALL) !== Math.floor(it.falls / FALL) && it.falls < LAST * FALL + .01 && it.falls > FALL * .5) sound(t, 'drip', inside('green', C.DROPS[0]![0], C.DROPS[0]![2], 1), .9); }
  if (it.loose > 0 && it.loose < 1) it.loose = Math.max(0, it.loose - dt * 1.4); if (it.runs > 0 && it.runs < 1) it.runs = Math.min(1, it.runs + dt * .3); it.angle += it.runs * it.runs * dt * 15;
}
function draws(t: Tools, dt: number): void {
  const it = things.get(t)!, { all } = it, { cast } = t; it.room?.is.draw(dt); all.rail.rotation.x = -C.RAIL.falls * it.loose * it.loose; if (it.loose === 0) all.holes.visible = false; all.blades.rotation.set(0, C.FAN.turn, 0); all.blades.rotateZ(it.angle);
  // (the strips hang from the bars until the air takes them)
  const flat = it.runs * it.runs; all.strips.children.forEach((c) => { c.rotation.x = 0; }); all.strips.scale.set(1, 1, .3 + flat * .7 + Math.sin(it.angle * .7) * .06 * flat); all.strips.rotation.set(0, C.FAN.turn, 0); all.strips.rotateX((1 - flat) * .5);
  if (it.up !== null) {
    // it swings on its rope, comes over the edge of the roof at the top, and goes to the left as she says
    const over = Math.max(0, 1 - it.up / .5), x = C.WHEEL.x + (C.SIGN.x - C.WHEEL.x) * over, y = C.SIGN.y - it.up; lays(all.dark, { x, y, z: C.SIGN.left + it.aside }, C.SIGN.turn + Math.sin(it.up * 2.3) * .07 * (1 - over)); all.dark.rotateZ(-it.aside * .12);
    const top = y + C.SIGN.wide, high = Math.max(.02, C.WHEEL.y - top); lays(all.rope, { x, y: top, z: C.SIGN.left + it.aside }); all.rope.scale.set(1, high, 1); all.rope.visible = it.up > .02;
  } else if (!all.lit.visible) all.rope.visible = false;
  const s = cast.has(RAIL) ? cast.get(RAIL) : null, k = s?.body.sockets as Record<string, THREE.Object3D> | undefined, l = k?.gripL, r = k?.gripR; all.tin.visible = !!(s && l && r && s.bears === 'shows'); if (all.tin.visible) { l!.updateWorldMatrix(true, false); r!.updateWorldMatrix(true, false); l!.getWorldPosition(A); r!.getWorldPosition(B); all.tin.position.set((A.x + B.x) / 2, (A.y + B.y) / 2 + .02, (A.z + B.z) / 2); }
  const d = all.drop, on = it.room?.at === 'green' && it.falls < LAST * FALL; d.visible = on; if (on) { const n = Math.floor(it.falls / FALL), u = it.falls / FALL - n, a = C.DROPS[n]!, b = C.DROPS[n + 1]!, q = inside('green', a[0] + (b[0] - a[0]) * u, a[2] + (b[2] - a[2]) * u, a[1] + (b[1] - a[1]) * u * u); d.position.set(q.x, q.y, q.z); }
}

/** The two steps that only say "go there" end when he has been in the room, and not six metres before its door, as such a goal does by itself: so its place lies on the house's next floor but one */
const over2 = (p: Vec): Vec => ({ ...p, y: p.y + 7 });
export const story: Story = {
  untried: true, quest: ID, giver: SHE, roles: ROLES, places: { 'company-front-hall': over2(DOOR.hall), 'orchid-room': over2(DOOR.green), 'stair-rail': C.RAIL_AT.at, 'dead-stair-fan': C.FAN_AT.at, 'market-half-sign': C.HAULS.at, 'list-square': C.READS, 'market-sign-top': C.HAULS.at },
  acts: { desk: (t) => there(t, 'desk', 'desk'), tap, back, first: (t) => there(t, 'first', 'withdrawn'), rail, fan, sign },
  shot: (t) => { const it = things.get(t); return it?.room ? it.lens.shot(t.o.game.camera.aspect) : undefined; },
  begin(t) {
    const { props, o } = t, e = o.audio?.into('sfx'), add = (g: THREE.Group): THREE.Group => { props.group.add(g); return g; };
    const all: Things['all'] = { frame: props.add(C.frame), dark: props.add(C.half('夜', false)), lit: props.add(C.half('夜', true)), market: props.add(C.half('市', true)), own: props.add(C.ownName), rope: props.add(C.line), rail: props.add(C.rail), holes: props.add(C.holes), tin: props.add(C.tin), cage: props.add(C.cage), blades: props.add(C.blades), strips: props.add(C.strips), bag: props.add(C.bag), emptied: props.add(C.emptied), drop: props.add(C.drop) };
    const extra: Extra = { tick: (dt) => { ticks(t, dt); }, draw: (dt) => { draws(t, dt); }, stop() {} };
    things.set(t, { all, plate: add(C.nameplate()), lists: CROSSED.map((n) => add(C.list(n))), lens: new RoomLens(o.game.cam), extra, sounds: e ? new Sounds(e.ctx, e.to) : null, room: null, busy: false, up: null, aside: 0, loose: 1, runs: 0, angle: 0, falls: 0, soon: [] }); o.game.extras.add(extra);
  },
  sets, before,
  after: week,
  end(t) { const it = things.get(t); if (!it) return; it.room?.is.end(); it.room = null; it.lens.update(0, null); t.o.game.extras.delete(it.extra); things.delete(t); },
};
