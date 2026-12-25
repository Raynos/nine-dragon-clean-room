// The Tenth Family. Madam Yim gets nine families a week out of the city in water cars, and hands over the tenth, or none would get through. Tao clears the yard for her,
// from car to car as they roll, and nobody may shout; sees through a window what stands on the guards' slate; and has the brake in his hands. Either all ten climb out
// and look at the sky over the gate, or nine go and he holds the lamp while she writes down the tenth.
// (The yard, its cars and its train are the district's: src/districts/edge-gate-yard. How they stand just now is said in its now.ts. The rules: src/side/games/unseen.ts.)
import * as THREE from 'three/webgpu';
import type { Extra, Lens, Playing } from '../../../../pages/one/types';
import type { AudioEngine } from '../../../audio/engine';
import type { Vec } from '../../../core/hook';
import { HATCH, SLOT } from '../../../districts/edge-gate-yard/cars';
import { NOW, restsYard } from '../../../districts/edge-gate-yard/now';
import * as T from '../../../districts/edge-gate-yard/things';
import { BANG, ROLL, WHEN, car, rolling } from '../../../districts/edge-gate-yard/train';
import { BOX, BRAKE, CARS, DESK, HOUSE, LINE, PILES, RIM, ROLLS, SEATS, SIDING, SLATE, STAIR, START, TABLE, TRACKS, YARD, ZERO, carZ } from '../../../districts/edge-gate-yard/where';
import type { Outfit, RGB } from '../../../hero/garments';
import type { Unseen } from '../../../side/games/unseen';
import type { Offer } from '../../../zone/open';
import { GetsUp } from '../../../zone/stories/gets-up';
import { Side } from '../../../zone/stories/side';
import type { Act, Role, Story, Tools } from '../../../zone/stories/story';

const ID = 'the-tenth-family', PI = Math.PI, WEST = -PI / 2, EAST = PI / 2, SOUTH = 0, NORTH = PI, F = BOX.floor, YIM = 'madam-yim', FOUR = 'car-four-man', BOY = 'car-seven-boy', DAD = 'car-seven-dad', PUSHER = 'pushes-the-car';
const p3 = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** She stands at the south end of her desk, so that whoever comes up the stair sees her face, with the bay behind her; the book lies before her. He on the other side of its corner; and before the brake */
const TOP = F + DESK.high, BOOK = p3(DESK.x + .06, TOP, DESK.z + .66), HERS = { x: BOOK.x, y: F, z: BOOK.z + .5, facing: NORTH }, HIS = p3(HERS.x + 1.2, F, HERS.z - 1.15), HIS_WAY = Math.atan2(HERS.x - HIS.x, HERS.z - HIS.z), PULLS = p3(BRAKE.x, F, BRAKE.z - .62), FOOT = p3((STAIR.west + STAIR.east) / 2, YARD, STAIR.foot - .9), HEAD = p3(FOOT.x, F, STAIR.head + .5);
/** where the lamp stands (its bow) */ const STANDS = p3(DESK.x - .28, TOP + .36, DESK.z + .22);
/** the sky over the gate */ const SKY = (): Vec => p3(LINE.x, YARD + 9, LINE.gate);

// ---------------------------------------------------------------- who
const SHOE: RGB = [.02, .017, .015], INK: RGB = [.03, .032, .036], NAVY: RGB = [.03, .045, .07], DARK: Outfit['hair'] = { col: [.016, .014, .014], style: 'short' }, BUN: Outfit['hair'] = { col: [.02, .017, .015], style: 'bun' };
const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * .6) as RGB, hem, flare: .05, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: SHOE, top: 1.05, sole: .014 }, bracers: null, scarf: null, pads: null, hat: null, hair, sword: false, ...more } as Outfit);
const guard = (n: number, more: Partial<Outfit> = {}): Role => ({ seed: 8810 + n * 17, params: { sex: 0, age: 27 + (n * 7) % 24, height: 1.71 + ((n * 3) % 5) * .02, build: -.05 + (n % 4) * .14, muscle: .25, skin: .4 + (n % 3) * .03, face: { jawWidth: (n % 3) * .12 } }, outfit: wears(NAVY, .3, 1.75, DARK, { cap: { col: NAVY, band: INK, peak: SHOE }, buttons: [.32, .33, .34], ...more }) });
const PLAYERS = [0, 1, 2, 3].map((n) => `plays-dominoes ${n}`), OUT = [1, 2, 3, 5, 6].map((n) => `car ${n}`), COATS: readonly RGB[] = [[.16, .06, .05], [.05, .1, .14], [.17, .14, .07], [.08, .13, .09], [.13, .08, .15]];
const ROLES: Readonly<Record<string, Role>> = {
  [YIM]: { seed: 8801, params: { sex: 1, age: 60, height: 1.57, build: -.1, muscle: -.2, skin: .4, face: { cheek: .15, jawWidth: -.1, brow: .1 } }, outfit: wears([.055, .07, .085], .5, 1.75, { col: [.2, .205, .215], style: 'bun' }) },
  [FOUR]: { seed: 8871, params: { sex: 0, age: 36, height: 1.72, build: -.1, muscle: .1, skin: .42, face: { fat: -.1 } }, outfit: wears([.17, .13, .09], .4, 1.7, DARK) },
  [DAD]: { seed: 8879, params: { sex: 0, age: 38, height: 1.7, build: -.3, muscle: 0, skin: .43, face: { fat: -.25, cheek: .2 } }, outfit: wears([.07, .11, .1], .45, 1.7, DARK) },
  [BOY]: { seed: 8887, params: { sex: 0, age: 8, neck: .008, height: 1.23, build: -.6, muscle: 0, skin: .41, legRatio: .08, headScale: 1.15 }, outfit: wears([.42, .3, .1], .5, 1.8, DARK) },
  [PUSHER]: guard(9, { cap: null, coat: { col: [.11, .085, .05], trim: INK, hem: .3, flare: .05, sleeve: 1.6, sash: null, belt: null } } as Partial<Outfit>),
  ...Object.fromEntries(PLAYERS.map((who, n) => [who, guard(n, { cap: null })])),
  ...Object.fromEntries(OUT.map((who, i) => [who, { seed: 8900 + i * 31, params: { sex: i % 2 ? 0 : 1, age: 29 + (i * 13) % 34, height: (i % 2 ? 1.7 : 1.57) + (i % 3) * .02, build: -.2 + (i % 3) * .15, muscle: 0, skin: .4 + (i % 3) * .025 }, outfit: wears(COATS[i]!, .5, 1.7, i % 2 ? DARK : BUN) } satisfies Role])),
};
/** which car they are in */ const IN: Readonly<Record<string, number>> = { [FOUR]: 4, [BOY]: 7, [DAD]: 8, ...Object.fromEntries(OUT.map((who) => [who, Number(who.slice(4))])) };

// ---------------------------------------------------------------- the yard's numbers for the game, by its zero
const HOOK = { reach: 12, secs: 1.3, say: 'Hook his whistle' } as const, MEN = [[[-7.8, -8.4], [-7.8, 3]], [[-4.8, 8.2], [-4.8, -8]], [[.6, 4], [.6, -8.4]], [[3.9, -8.4], [3.9, 8.2]], [[8.3, 3], [8.3, -8.2]], [[9.4, 1.6], [16, 1.6]]] as const;
export const NUMBERS = {
  boxes: [...PILES, [(HOUSE.west + HOUSE.east) / 2 - ZERO.x, (HOUSE.north + HOUSE.south) / 2 - ZERO.z, (HOUSE.east - HOUSE.west) / 2, (HOUSE.south - HOUSE.north) / 2, HOUSE.high]],
  cars: { x: TRACKS.map((x) => x - ZERO.x), long: ROLL.long, pace: ROLL.pace, apart: ROLL.apart, half: ROLL.half }, men: MEN.map((walk) => ({ dress: 'baton', walk, stands: 1.8 })), start: START, cue: undefined, hook: HOOK,
} as const;
/** s after which the cars stand where they stood */ const ROUND = (ROLL.half * 2 + ROLL.long) / ROLL.pace;

// ---------------------------------------------------------------- what stands how
type Name = 'covers' | 'left' | 'right' | 'tonight' | 'written' | 'ruled' | 'ruler' | 'pen' | 'lantern' | 'cake' | 'postcard' | 'hand' | 'rope';
/** how many of the thirty-one pages are drawn: after them the same come again */ const PAGES = 31, DRAWN = 5;
interface Things {
  all: Record<Name, THREE.Group>; bundles: THREE.Group[]; cases: THREE.Group[]; rights: THREE.Group[]; lefts: THREE.Group[]; leaves: THREE.Group[]; side: Side | null; extra: Extra; hum: Hum | null; last: string | null;
  /** the cars go on after the game, until they stand where they stood */ rests: boolean; /** s until he has written the line, 0 to 1; and until it is ruled */ writes: number; rules: number; /** the page he is at when he comes too late, and how far it is turned; null: nobody turns one */ page: number; turns: number | null; /** the train is on its way, or its cars run into one another */ goes: boolean; hits: number; /** the lamp is in his hand */ held: boolean; /** the hand waves */ waves: boolean; /** a hook has just been thrown there */ line: { to: Vec; t: number } | null; time: number; squeals: number;
}
const things = new WeakMap<Tools, Things>();
const lays = (g: THREE.Object3D, at: Vec, yaw = 0, roll = 0): void => { g.visible = true; g.position.set(at.x, at.y, at.z); g.rotation.set(0, yaw, roll, 'YXZ'); };
/** a point of the book (its own metres) in the city */ const onBook = (x: number, z: number, y = .019): Vec => p3(BOOK.x + x, BOOK.y + y, BOOK.z + z);
const chose = (t: Tools): string | null => t.o.visit.quests.chose(ID, 'train') ?? null, morning = (t: Tools): boolean => t.o.visit.quests.done('m20');

/** One low note out of the fourth car, that somebody hums and lets go of again */
class Hum {
  private readonly gain: GainNode; private readonly low: OscillatorNode; private readonly high: OscillatorNode; private readonly pan: StereoPannerNode;
  constructor(private readonly ctx: AudioContext, to: AudioNode) {
    this.gain = ctx.createGain(); this.gain.gain.value = 0; this.pan = ctx.createStereoPanner(); const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 340; this.low = ctx.createOscillator(); this.low.type = 'triangle'; this.low.frequency.value = 110; this.high = ctx.createOscillator(); this.high.type = 'sine'; this.high.frequency.value = 220.6;
    const less = ctx.createGain(); less.gain.value = .22; this.low.connect(soft); this.high.connect(less).connect(soft); soft.connect(this.gain).connect(this.pan).connect(to); this.low.start(); this.high.start();
  }
  /** `loud` 0 to 1 at his ear, `side` -1 left to 1 right */ set(loud: number, side: number, time: number): void { const breath = Math.min(1, Math.max(0, Math.sin(time * 1.05) * 2.4 + .9)); this.gain.gain.setTargetAtTime(loud * breath * .1, this.ctx.currentTime, .16); this.pan.pan.setTargetAtTime(side, this.ctx.currentTime, .1); this.low.frequency.setTargetAtTime(110 + Math.sin(time * 4.4) * .7, this.ctx.currentTime, .1); }
  stop(): void { this.low.stop(); this.high.stop(); this.pan.disconnect(); }
}
const hums = (audio: AudioEngine | undefined): Hum | null => { const e = audio?.into('sfx'); return e ? new Hum(e.ctx, e.to) : null; };

/** what each step finds there */
function sets(t: Tools, step: string | null): void {
  const it = things.get(t)!, { cast, o: { visit: { quests } } } = t, over = step === null && quests.done(ID), late = step === null && quests.late(ID), after = morning(t), stop = chose(t) === 'stop', was = it.last; it.last = step;
  // (his answer, and the end of it, change nothing that stands there: it goes on from there)
  const on = (step === 'lamp' && was === 'train') || (over && (was === 'train' || was === 'lamp')); if (on) return;
  cast.hide(...Object.keys(ROLES)); for (const g of [...Object.values(it.all), ...it.bundles, ...it.cases, ...it.rights, ...it.lefts, ...it.leaves]) g.visible = false; it.writes = it.rules = 0; it.goes = it.held = false; it.line = null; it.waves = step === 'box' || step === 'yard' || step === 'back' || step === 'train' || (step === null && quests.open(t.quest)); if (step !== 'back' && step !== 'train') { it.rests = false; NOW.rolls = null; }
  NOW.gate = null; NOW.out = false; NOW.brake = over && stop && !after ? 1 : 0; NOW.train = { how: late ? 'none' : after ? (stop ? 'none' : 'there') : over ? (stop ? 'none' : 'gone') : 'there', t: 0 };
  lays(it.all.covers, BOOK); lays(it.all.left, onBook(0, 0));
  if (late) { it.page = 0; it.turns = null; it.all.left.visible = false; pages(it); return; }
  if (after) {
    NOW.gate = 1; const seven = [...OUT, FOUR, BOY];
    if (stop) { seven.forEach((who, i) => { const s = cast.put(who, { x: RIM.west + .9 + (i % 3) * 1.05, y: YARD, z: 230.7 + Math.floor(i / 3) * 1.25 + (i % 2) * .3, facing: who === FOUR ? EAST : WEST + .5 }); s.looks = who === FOUR ? s.looks : SKY; if (i < 5) lays(it.bundles[i]!, p3(RIM.west + 1.25 + (i % 3) * 1.05, YARD, 230.95 + Math.floor(i / 3) * 1.25 + (i % 2) * .3), i); }); }
    // (nine come home with better luggage, and the tenth has been here all the time: thinner, by the foot of the stair)
    else { [...OUT, FOUR].forEach((who, i) => { cast.put(who, { x: RIM.west + .9 + (i % 3) * 1.1, y: YARD, z: 230.6 + Math.floor(i / 3) * 1.5 + (i % 2) * .3, facing: SOUTH + .3 }).bears = i % 2 ? 'hip' : 'loose'; if (i < 3) lays(it.cases[i]!, p3(RIM.west + 1.35 + i * 1.1, YARD, 230.95 + (i % 2) * .3), i * .6); }); cast.put(DAD, { x: -200.1, y: YARD, z: 236.2, facing: NORTH + .3 }).bears = 'before'; cast.put(BOY, { x: -199.5, y: YARD, z: 235.7, facing: NORTH + .4 }); }
    return;
  }
  const yim = cast.put(YIM, HERS); yim.bears = over ? 'before' : 'covers'; lays(it.all.right, onBook(0, 0)); it.all.right.visible = over && !stop; it.all.tonight.visible = !it.all.right.visible; if (it.all.tonight.visible) lays(it.all.tonight, onBook(0, 0)); lays(it.all.ruler, onBook(.02, -.2, 0), .1); lays(it.all.pen, onBook(.225, .06, 0), .5);
  if (over) { if (stop) lays(it.all.cake, p3(DESK.x - .02, TOP, DESK.z + .1), 2.2); else lays(it.all.postcard, p3(DESK.x + .05, TOP, DESK.z + .12), EAST + .5); return; }
  lays(it.all.lantern, STANDS);
  // four of them at their game: one looks at the clock
  PLAYERS.forEach((who, n) => { const [u, v] = SEATS[n]!, s = cast.put(who, { x: TABLE.x + u, y: YARD + .03, z: TABLE.z + v, facing: Math.atan2(-u, -v), sits: .42 }); s.looks = n === 1 ? () => p3(HOUSE.east, YARD + .7, HOUSE.north + 1.2) : () => p3(TABLE.x, YARD - .8, TABLE.z); });
}
/** the pages as they lie when he has turned so many, for whoever comes too late */
function pages(it: Things): void { const k = it.page; it.lefts.forEach((g, i) => { g.visible = k > 0 && i === k % DRAWN; }); it.rights.forEach((g, i) => { const shown = it.turns === null ? k : k + 1; g.visible = shown < PAGES && i === shown % DRAWN; }); it.leaves.forEach((g, i) => { g.visible = it.turns !== null && i === k % DRAWN; if (g.visible) g.rotation.set(0, 0, Math.min(1, it.turns!) * PI * .985 + .008, 'YXZ'); }); }

/** once a tick, whatever the step is */
function ticks(t: Tools, dt: number): void {
  const it = things.get(t)!, { game } = t.o, { pos } = game.hero; it.time += dt; if (it.line && (it.line.t += dt) > .35) it.line = null;
  if (it.goes) NOW.train.t += dt;
  // each car that runs into the one before it is heard
  if (it.goes && NOW.train.how === 'bangs') while (it.hits < CARS.n && NOW.train.t > BANG * (it.hits + 1)) { it.hits++; game.sound('hit_metal', p3(LINE.x, YARD + 1, car(it.hits, NOW.train).z)); game.sound('block_fall', p3(LINE.x, YARD, car(it.hits, NOW.train).z)); if (it.hits < 3) game.cam.kick(0, .012); }
  if (it.goes && NOW.train.how === 'goes' && NOW.train.t > WHEN.out) { NOW.train = { how: 'gone', t: 0 }; it.goes = false; }
  if (it.rests && NOW.rolls !== null) {
    // (they roll on, slower and slower, till they stand where they stood when he came; and still push whoever is in their way)
    const left = Math.ceil(NOW.rolls / ROUND - 1e-6) * ROUND - NOW.rolls; if (left < .012) { it.rests = false; NOW.rolls = null; game.sound('hit_metal', p3(ZERO.x, YARD + 1, ZERO.z)); } else NOW.rolls += Math.min(left, dt * Math.min(1, Math.max(.1, left / 1.1)));
    if (NOW.rolls !== null && Math.abs(pos.y - YARD) < 1.5) for (const c of rolling(NOW.rolls)) if (Math.abs(pos.x - c.x) < ROLLS.half + .3 && Math.abs(pos.z - c.z) < ROLLS.long + .2) { game.put({ at: { x: c.x + Math.sign(pos.x - c.x || 1) * (ROLLS.half + .45), y: pos.y, z: pos.z }, facing: game.hero.facing }); break; }
  }
  if (NOW.rolls !== null && (it.squeals -= dt) < 0) { it.squeals = 2.6; const near = rolling(NOW.rolls).sort((a, b) => Math.hypot(a.x - pos.x, a.z - pos.z) - Math.hypot(b.x - pos.x, b.z - pos.z))[0]!; if (Math.hypot(near.x - pos.x, near.z - pos.z) < 16) game.sound('cart', p3(near.x, YARD + .5, near.z)); }
  if (it.turns !== null && (it.turns += dt / .55) >= 1) { it.page++; it.turns = null; }
}
/** and once a picture */
function draws(t: Tools): void {
  const it = things.get(t)!, { game } = t.o, { pos } = game.hero, seven = car(7, NOW.train), four = car(4, NOW.train), in4 = NOW.train.how === 'there';
  const h = it.all.hand, out = it.waves && seven.on; h.visible = out; if (out) lays(h, p3(seven.x + Math.cos(seven.yaw) * (SLOT.x + .1) + Math.sin(seven.yaw) * SLOT.z, YARD - .02 + SLOT.y, seven.z + Math.cos(seven.yaw) * SLOT.z - Math.sin(seven.yaw) * (SLOT.x + .1)), EAST + seven.yaw, Math.sin(it.time * 1.1) > -.35 ? Math.sin(it.time * 8.5) * .38 : 0);
  if (it.hum) { const d = Math.hypot(pos.x - four.x, pos.z - four.z), a = Math.atan2(four.x - pos.x, four.z - pos.z) - game.cam.yaw - PI; it.hum.set(in4 && !!t.o.visit.quests.on(ID) ? 1 / (1 + (d / 4.5) ** 2) : 0, -Math.sin(a) * .7, it.time); }
  const l = it.all.lantern, him = game.him as unknown as { body?: { sockets?: { gripL?: THREE.Object3D } } } | undefined; if (it.held) { const f = game.hero.facing, g = him?.body?.sockets?.gripL; if (g) { g.updateWorldMatrix(true, false); g.getWorldPosition(l.position); } else l.position.set(pos.x + Math.sin(f) * .3, pos.y + 1.2, pos.z + Math.cos(f) * .3); }
  const w = it.all.written, r = it.all.ruled; w.visible = it.writes > 0; if (w.visible) { lays(w, onBook(.02, T.BOOK.row + 9 * T.BOOK.by)); w.scale.set(Math.max(.02, it.writes), 1, 1); } r.visible = it.rules > 0; if (r.visible) { lays(r, onBook(.016, T.BOOK.row + 9 * T.BOOK.by + .0095)); r.scale.set(Math.min(1, Math.max(.01, it.rules)), 1, 1); lays(it.all.ruler, onBook(.1, T.BOOK.row + 9 * T.BOOK.by + .024)); }
  if (t.o.visit.quests.late(ID)) pages(it);
  const k = it.all.rope; k.visible = !!it.line; if (it.line) { const from = p3(pos.x, pos.y + 1.25, pos.z), { to } = it.line, dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z; k.position.set(from.x, from.y, from.z); k.lookAt(to.x, to.y, to.z); k.scale.set(1, 1, Math.hypot(dx, dy, dz)); }
}

// ---------------------------------------------------------------- a look at something, that ends by itself
const from = (eye: Vec, to: Vec, fov = 46): Lens => ({ eye, look: { yaw: Math.atan2(eye.x - to.x, eye.z - to.z), pitch: Math.atan2(to.y - eye.y, Math.hypot(eye.x - to.x, eye.z - to.z)) }, fov });
function looks(t: Tools, lens: (s: number) => Lens, tick: (s: number) => boolean, then?: () => void): boolean { let s = 0; const armed = t.o.game.armed, p: Playing = { speaks: true, hands: 'none', lens: () => lens(s), tick(dt) { s += dt; return tick(s) ? 'done' : 'on'; }, stop() { t.o.game.armed = armed; } }; if (!t.o.plays(p, () => then?.())) return false; t.o.game.armed = false; return true; }
/** in at the gate house's window: their game, and the slate behind it */
const WINDOW = from(p3(HOUSE.west - .75, YARD + 1.72, 242.75), p3(SLATE.x, YARD + 1.32, SLATE.z + .35), 44), upright = (t: Tools): boolean => t.o.game.camera.aspect < 1;
/** the brake in his hands; and the line with its cars, over the yard */
const AT_BRAKE = from(p3(BRAKE.x - 1.75, F + 1.75, BRAKE.z - 1.75), p3(BRAKE.x, F + 1, BRAKE.z - .25), 50), BANGS = from(p3(LINE.x + 3.1, YARD + 4.6, 254.5), p3(LINE.x - .2, YARD + 2.3, 240), 50), LOOK_UP = from(p3(LINE.x + .9, YARD + 4.2, carZ(4) + 3.7), p3(LINE.x - .05, YARD + 3.75, carZ(4) - 1), 40), SKYWARD = from(p3(LINE.x - 2.1, YARD + 4.7, 223.2), p3(LINE.x + .5, YARD + 4.7, 240), 50);
/** the bangs from the front, their faces, and over their heads the sky at the gate */ const SEEN = (s: number): Lens => (s < 1.5 ? AT_BRAKE : s < 5.4 ? BANGS : s < 9.4 ? LOOK_UP : SKYWARD);

// ---------------------------------------------------------------- step by step
/** He clears the yard. The hand comes out of the seventh car as he passes it, or at the latest when the yard is quiet */
function yard(t: Tools): Act {
  const it = things.get(t)!, side = it.side!, act = side.act(), game = (): Unseen => side.game as Unseen; let heard = false; it.rests = false;
  const boy = (): void => { if (heard) return; heard = true; t.cue('hand-in-the-slot'); };
  return { ...act, tick(dt) { const { pos } = t.o.game.hero; if (game().secs > 0 && ((pos.x < TRACKS[0] - 1 && Math.abs(pos.z - carNear) < 5) || game().over)) boy(); act.tick?.(dt); NOW.rolls = game().secs > 0 ? game().secs : null; }, end() { act.end?.(); it.rests = NOW.rolls !== null; } };
}
const carNear = CARS.first - 6 * CARS.every;
/** a hook goes out at the man whose whistle is at his mouth */
function hooked(t: Tools): void { const it = things.get(t)!, side = it.side!, m = side.game.show().men.filter((x) => x.bears === 'calls').sort((a, b) => dist(t, side.world(a.at)) - dist(t, side.world(b.at)))[0]; if (m) { const w = side.world(m.at); it.line = { to: p3(w.x, YARD + 1.5, w.z), t: 0 }; t.o.game.sound('grapple_fire'); } }
const dist = (t: Tools, p: Vec): number => Math.hypot(p.x - t.o.game.hero.pos.x, p.z - t.o.game.hero.pos.z);
/** what stands on the slate; and up again to her */
function back(t: Tools): Act {
  const { o } = t; let seen = o.game.hero.pos.y > F - 1; return {
    tick() { if (!seen) { if (!o.calm) return; seen = looks(t, () => (upright(t) ? { ...WINDOW, fov: 62 } : WINDOW), (s) => s > 4.4); if (seen) t.scene('slate'); return; } if (o.calm && o.game.hero.pos.y > F - .3 && o.near(HIS, 2.6)) { t.scene(null); o.knows({ 'signal-box': HERS }); } },
    offers: () => [], to: () => ({ ...HERS }),
  };
}
/** she takes her sleeve off the book, and he has to say it. (His answer moves the story on in the middle of the talk: its end is not the next step's) */
function train(t: Tools): Act {
  const { o } = t, says = (): boolean => t.talks(`${ID}/brake`, () => { if (o.visit.quests.step(ID)?.id === 'train') t.done(); }), again: Offer = { id: `${ID} brake`, at: HERS, reach: 2.6, word: 'Talk', press: () => { says(); } }; let begun = false;
  return { tick() { if (!begun && o.calm && o.game.hero.pos.y > F - .3 && o.near(HERS, 3.4)) begun = says(); if (o.game.line === 'manage') t.cast.get(YIM).bears = 'before'; }, offers: () => [again], to: () => HERS };
}
/** "Stop the train." One bang after the next, then ten hatches, and they look up */
function stops(t: Tools): Act {
  const it = things.get(t)!, { cast, o } = t; let phase = 0, up = 0; const who = Object.keys(IN);
  const climbs = (dt: number): void => { up += dt; who.forEach((id, i) => { const n = IN[id]!, c = car(n, NOW.train), k = Math.min(1, Math.max(0, (up - n * .22) / 1.7)), e = k * k * (3 - 2 * k), small = id === BOY ? .36 : 0, s = cast.has(id) ? cast.get(id) : cast.put(id, { x: c.x, y: YARD + 1.1, z: c.z, facing: SOUTH + (i % 2 ? .25 : -.2), hangs: true }); s.pos.x = c.x; s.pos.z = c.z; s.pos.y = YARD + 1.1 + e * (1.08 + small); s.looks = k > .8 ? SKY : null; const b = it.bundles[i]; if (b) { b.visible = e > .75; if (b.visible) lays(b, p3(c.x + .15, YARD + HATCH.y + .06, c.z - .66), i * 1.3); } }); };
  return {
    tick(dt) {
      if (phase === 0 && o.calm) {
        o.game.put({ at: PULLS, facing: SOUTH }); it.waves = false; phase = 1; t.scene('stopped'); let rung = false, cued = false;
        if (!looks(t, (s) => { const l = SEEN(s); return upright(t) ? { ...l, fov: l.fov + 14 } : l; }, (s) => { NOW.brake = Math.min(1, Math.max(0, (s - .35) / .75)); if (!rung && s > .5) { rung = true; o.game.sound('lever', p3(BRAKE.x, F, BRAKE.z)); cast.get(YIM).bears = 'writes'; } if (!it.goes && s > 1.1) { NOW.train = { how: 'bangs', t: 0 }; NOW.out = true; it.hits = 0; it.goes = true; } if (up > 3.6 && !cued) { cued = true; t.cue('hatches-open'); } return (cued && s > 12.6 && t.quiet) || s > 22; }, () => { cast.get(YIM).bears = 'before'; })) phase = 0;
      }
      if (it.goes && NOW.train.how === 'bangs' && NOW.train.t > BANG * CARS.n + 1.5) climbs(dt);
    }, offers: () => [],
  };
}
/** it sets off; at the points the seventh is uncoupled and pushed aside; and there it stands, with the hand out of its slot. Each cut: from where on the train's clock, s long, seen from, looking at */
const CUTS = [[0, 3.4, from(p3(-202.6, YARD + 4.2, 264), p3(LINE.x, YARD + 1.9, 247), 48)], [WHEN.rolls - 1.4, 5.6, from(p3(-197.8, YARD + 3.6, 254.2), p3(-205.4, YARD + 1, 261.4), 54)], [WHEN.aside - .9, 4.6, from(p3(SIDING.x + 3.4, YARD + 3, SIDING.to - .3), p3(SIDING.x + SLOT.x, YARD + 2.42, SIDING.to + 2.3), 36)]] as const;
/** "Let it go." It takes its time; the seventh is pushed aside; and then he holds the lamp, four seconds long */
function lamp(t: Tools): Act {
  const it = things.get(t)!, { cast, o } = t; let begun = false, asked = false; it.writes = 0;
  const hold: Offer = { id: `${ID} lamp`, at: p3(HERS.x, F, HERS.z), reach: 2.6, word: 'Hold the lamp', hold: 4, press() { it.writes = 1; it.held = false; t.done(); } };
  return {
    tick(dt) {
      if (!begun) { if (!o.calm) return; NOW.train = { how: 'goes', t: 0 }; NOW.out = true; it.waves = true; let n = -1; begun = looks(t, () => { const cut = CUTS[Math.max(0, n)]![2]; return upright(t) ? { ...cut, fov: cut.fov + 16 } : cut; }, (s) => { let end = 0, k = 0; for (; k < CUTS.length && s >= (end += CUTS[k]![1]); k++); if (k >= CUTS.length) return true; if (k !== n) { n = k; NOW.train.t = CUTS[k]![0]; } return false; }); if (!begun) return; it.goes = true; o.game.sound('monorail_chime', p3(LINE.x, YARD + 1, CARS.first)); o.game.cam.yaw = Math.atan2(o.game.hero.pos.x - SIDING.x, o.game.hero.pos.z - SIDING.to); cast.get(YIM).bears = 'before'; }
      const s = NOW.train.how === 'gone' ? 99 : NOW.train.t, c = car(7, NOW.train);
      // he comes along the line, lifts the coupling off, and pushes: nobody is in a hurry
      if (s > WHEN.rolls - 6 && s < WHEN.closes + 6) { const push = Math.min(1, Math.max(0, (s - WHEN.rolls + 6) / 5)), behind = CARS.long / 2 + .72, goes = s > WHEN.aside ? s - WHEN.aside : 0, p = cast.has(PUSHER) ? cast.get(PUSHER) : cast.put(PUSHER, { x: c.x, y: YARD, z: c.z, facing: SOUTH, hangs: true }); p.pos.x = c.x - Math.sin(c.yaw) * behind + (1 - push) * 1.6; p.pos.y = YARD; p.pos.z = c.z - Math.cos(c.yaw) * behind - goes * .8; p.facing = goes ? NORTH : c.yaw; p.bears = s > WHEN.stands && !goes ? 'reaches' : null; } else if (cast.has(PUSHER)) cast.hide(PUSHER);
      if (!asked && o.calm && s > WHEN.aside + 2) { asked = true; t.scene('lamp'); t.cue('picks-up-the-pen'); const y = cast.get(YIM); y.bears = 'writes'; it.all.pen.visible = false; }
      const holds = asked && o.near(HERS, 2.7) && o.game.hand.isHeld('interact'); it.held = holds; if (holds) it.writes = Math.min(1, it.writes + dt / 4); else if (asked && !holds) { it.writes = 0; lays(it.all.lantern, STANDS); }
    },
    offers: () => (asked ? [hold] : []), to: () => HERS, end() { it.held = false; },
  };
}
/** too late: the gate is shut, and the book lies there. All its pages can be turned */
function reads(t: Tools): Offer[] {
  const it = things.get(t)!, { o } = t; if (!o.visit.quests.late(ID)) return [];
  const eye = (): Lens => { const tall = upright(t); return from(p3(BOOK.x, BOOK.y + (tall ? 1.16 : .52), BOOK.z + (tall ? .36 : .22)), p3(BOOK.x, BOOK.y, BOOK.z + .015), 46); };
  return [{ id: `${ID} book`, at: p3(HERS.x, F, HERS.z), reach: 1.6, word: 'Open the book', press() {
    let rest = 0; const turn = (): void => { if (it.turns === null && it.page < PAGES) { it.turns = 0; o.game.sound('ui_piece', BOOK); } }, armed = o.game.armed, p: Playing = {
      hands: 'none', lens: eye, get count() { return `${Math.min(PAGES, it.page + 1)} / ${PAGES}`; }, use: () => ({ at: o.game.hero.pos, word: it.page < PAGES ? 'Turn the page' : 'Close the book', press: turn }), get prompt() { return it.page < PAGES ? { press: 'interact' as const, text: 'Turn the page' } : null; },
      tick(dt) { if (up.tick(dt)) return 'lost'; return it.page >= PAGES && (rest += dt) > 1.6 ? 'done' : 'on'; }, stop() { up.stop(); it.page = 0; it.turns = null; o.game.armed = armed; },
    }, up = new GetsUp(o.input, 'Leave it'); if (!o.plays(p, () => undefined)) up.stop(); else o.game.armed = false; } }];
}

export const story: Story = {
  quest: ID, giver: YIM, roles: ROLES,
  starts: HERS, places: {}, stands: { [`${ID}/box`]: { at: HIS, facing: HIS_WAY }, [`${ID}/brake`]: { at: HIS, facing: HIS_WAY } },
  ways: { giver: [FOOT, HEAD], back: [FOOT, HEAD], train: [FOOT, HEAD], lamp: [FOOT, HEAD] },
  acts: { yard, back, train, lamp },
  /** under the low roof of the signal box the lens stays inside */ shot: (t) => (t.o.game.hero.pos.y > F - .6 && t.o.near(p3((BOX.west + BOX.east) / 2, F, (BOX.north + BOX.south) / 2), 3.4) ? { boom: .38 } : undefined),
  async begin(t) {
    const { props, o } = t, { quests } = o.visit, all: Things['all'] = {
      covers: props.add(T.covers), left: props.add(T.page(-1, 3, 4)), right: props.add(T.page(1, 9, 9)), tonight: props.add(T.page(1, 9, -1, 9)), written: props.add(T.written), ruled: props.add(T.ruled), ruler: props.add(T.ruler), pen: props.add(T.pen), lantern: props.add(T.lantern), cake: props.add(T.cake), postcard: props.add(T.postcard), hand: props.add(T.hand),
      rope: props.add((s) => s.tube([[0, 0, 0], [0, 0, 1]], .008, { scan: 'plain', tint: [.5, .48, .42] }, 5)),
    }, late = quests.late(ID), n = Array.from({ length: late ? DRAWN : 0 }, (_, i) => i), under = (i: number): number => (i * 7 + 3) % 10;
    const extra: Extra = { tick: (dt) => { ticks(t, dt); }, draw: () => { draws(t); }, stop() {} };
    const it: Things = { all, bundles: [0, 1, 2, 3, 4, 5].map((i) => props.add(T.bundle(i))), cases: [0, 1, 2].map((i) => props.add(T.suitcase(i))), rights: n.map((i) => props.add(T.page(1, 20 + i * 5, under(i)))), lefts: n.map((i) => props.add(T.page(-1, 20 + ((i + DRAWN - 1) % DRAWN) * 5 + 2, under(i + 2)))), leaves: n.map((i) => props.add(T.leaf(20 + i * 5, under(i), 22 + i * 5, under(i + 3)))), side: null, extra, hum: hums(o.audio), last: null, rests: false, writes: 0, rules: 0, page: 0, turns: null, goes: false, hits: 0, held: false, waves: false, line: null, time: 0, squeals: 0 };
    for (const g of [...it.rights, ...it.lefts, ...it.leaves]) { const at = onBook(0, 0, .0195); g.position.set(at.x, at.y, at.z); } things.set(t, it); o.game.extras.add(extra);
    if (quests.done(ID) || quests.past(ID, 'yard') || late) return;
    it.side = await Side.make(t, { game: 'unseen-between-the-cars', at: p3(ZERO.x, YARD, ZERO.z), data: NUMBERS, near: 5.5, wears: (m) => guard(20 + (Number(m.id.split(' ')[1]) || 0)), struck(id, side) { (side.game as Unseen).blind(id); } });
    const own = it.side.act.bind(it.side); it.side.act = () => { const a = own(); return { ...a, offers: () => (a.offers?.() ?? []).map((x) => (x.word === HOOK.say ? { ...x, press() { hooked(t); x.press(); } } : x)) }; };
  },
  sets,
  beside: reads,
  after(t, fresh) {
    const it = things.get(t)!, { cast, o } = t, stop = chose(t) === 'stop'; if (fresh && stop) return stops(t);
    if (fresh) { let s = 0; return { tick(dt) { s += dt; if (s > 1.2) it.rules = Math.min(1, it.rules + dt / 1.6); if (s > 4) cast.get(YIM).bears = 'before'; if (s > 1.2 && !it.all.lantern.visible) lays(it.all.lantern, STANDS); }, offers: () => [] }; }
    if (!morning(t)) return { tick() { if (o.near(HERS, 4.5)) { t.scene('week-later'); t.cue('passing-by'); } }, offers: () => [] };
    let said = false; return { tick() { if (!said && o.near(cast.get(FOUR).pos, 7)) { said = true; t.scene('after-the-ending'); t.cue(stop ? 'open-gate' : 'on-the-platform'); } }, offers: () => [] };
  },
  end(t) { const it = things.get(t); if (!it) return; it.side?.stop(); it.hum?.stop(); t.o.game.extras.delete(it.extra); restsYard(); things.delete(t); },
};
