// One Bed, Two Men. For nine years Shum had a bed by day and somebody he never saw had it by night. Now everybody has a bed of his own, and he can't sleep in it.
// The other one is Kau, who quarrels with him over the warm seat every evening. Nobody fights. Three places: the seat against the wheel's housing, the end of
// a table three metres before it, and the wall of bunks, where three blankets are folded in three.
import * as THREE from 'three/webgpu';
import type { BoxCol } from '../../../core/physics';
import type { Vec } from '../../../core/hook';
import { hash2 } from '../../../core/rng';
import type { Outfit, RGB } from '../../../hero/garments';
import type { Shape } from '../../../look/parts/shape';
import { BRASS, dyed, INOX, PALE, PAPER, plain, RED_WOOD, WOOD, worn, BARE, CHINA, DARK, turned } from '../../../look/things/make';
import type { Standing } from '../../standing';
import { bed } from '../../../zone/stories/bed';
import jobsPart from '../../../zone/parts/jobs';
import { Side } from '../../../zone/stories/side';
import type { Act, Role, Story, Tools } from '../../../zone/stories/story';

const ID = 'one-bed-two-men', PI = Math.PI, F = 7.2, on = (x: number, z: number): Vec => ({ x, y: F + 0.03, z });
/** he has it to give only to somebody who has done so many other things down here: contracts of the hall, each once, and the other story */
const JOBS = 2, OTHER = 'put-out-that-light';

// ---------------------------------------------------------------- where (the hall's builder has kept both places free: src/districts/first-station/where.ts)
/** the seat for one, its back to the wheels' wall; how high one sits; the clock over it */
const SEAT = on(-53.5, -57.8), HIGH = 0.44, /* (the planks end at -58.3, with the rail) */ CLOCK: Vec = { x: -53.5, y: F + 3.25, z: -58.18 };
/** the table for four, along x, and whoever stands at its eastern end with his cup */
const TABLE = on(-53.9, -54.7), END: Vec = on(-52.55, -55), WAITS: Vec = on(-53.95, -56.55);
const FRONT: Vec = on(SEAT.x, SEAT.z + 0.36);
/** the wall of bunks: its beds are 2 m long along z, their open side looks to +x. `z`: the middle of one; `row` from the floor */
const WALL = -78.8, EDGE = WALL + 0.95, floorOf = (row: number): number => F + 0.3 + row * 1.02;
/** the top of a mattress, by the hall's own sum (hall.ts, `bunks`) */
const top = (row: number, z: number): number => floorOf(row) + 0.14 + 0.1 * hash2(row, Math.round(z - 1));
const GUARDS = -18, CHILDS = -14, KAUS = -10, /** the one they share afterwards, down where one can sit on its edge */ THEIRS = -12, NEXT = -8;
/** how far his feet lie from the bed's middle, towards its foot */ const LIES = 0.5;
/** From the end of the table to the foot of the bunks: round the pier by the wheels' doors, along the head of the long tables, down between them and the piers, and
 *  through the first gap to the wall's side. The same way back; and from the hall's own stop up its middle */
const TO_BUNKS = [on(-52.6, -53.6), on(-56.5, -48.2), on(-67.5, -44.2), on(-71, -43.4), on(-71, -37), on(-76.2, -37), on(-76.3, -22)] as const, UP_THE_HALL = [on(-67.5, -7.6), on(-67.5, -44.2), on(-56.5, -48.2)] as const;
const before = (z: number, out = 1): Vec => on(EDGE + out, z);

// ---------------------------------------------------------------- who
const SHOE: RGB = [0.02, 0.017, 0.015], INK: RGB = [0.028, 0.03, 0.036];
const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem, flare: 0.05, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: SHOE, top: 1.05, sole: 0.014 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
const ROLES: Readonly<Record<string, Role>> = {
  // small and light: Kau has thought for nine years that he must be big
  shum: { seed: 6101, params: { sex: 0, age: 57, height: 1.6, build: -0.45, muscle: -0.2, skin: 0.44, face: { cheek: -0.2, jawWidth: -0.25, fat: -0.2, eyeSize: 0.1 } }, outfit: wears([0.05, 0.06, 0.075], 0.55, 1.8, { col: [0.2, 0.19, 0.18], style: 'short', cut: 'parted' }) },
  kau: { seed: 6127, params: { sex: 0, age: 60, height: 1.7, build: 0.35, muscle: 0.3, skin: 0.5, face: { jawWidth: 0.3, brow: 0.35, fat: 0.2 } }, outfit: wears([0.17, 0.16, 0.13], 0.35, 0.9, { col: [0.06, 0.058, 0.055], style: 'short', cut: 'brushed' }, { towel: { col: [0.42, 0.4, 0.36], stripe: [0.05, 0.12, 0.24] } }) },
  'bunk-woman': { seed: 6143, params: { sex: 1, age: 51, height: 1.57, build: 0.15, muscle: -0.2, skin: 0.42 }, outfit: wears([0.11, 0.045, 0.05], 0.6, 1.5, { col: [0.05, 0.046, 0.043], style: 'bun' }) },
};

// ---------------------------------------------------------------- what stands and lies there
/** A wooden seat for one with arms, before the iron housing it leans on; its middle on the floor, its back to -z */
function seat(s: Shape): void {
  s.box([-0.95, 0, -0.72], [0.95, 1.7, -0.36], DARK, { bevel: 0.04 }); for (const y of [0.12, 0.85, 1.58]) for (let x = -0.85; x < 0.9; x += 0.34) s.box([x - 0.022, y - 0.022, -0.365], [x + 0.022, y + 0.022, -0.345], INOX, { bevel: 0.01 });
  s.tube([[0.72, 1.7, -0.52], [0.72, 2.2, -0.52], [0.72, 2.2, -0.75]], 0.06, DARK, 10);
  worn(s, [-0.36, HIGH - 0.05, -0.3], [0.36, HIGH, 0.2], RED_WOOD, BARE, 0.012); for (const y of [0.6, 0.76, 0.92]) s.box([-0.34, y, -0.33], [0.34, y + 0.1, -0.3], RED_WOOD, { bevel: 0.006 });
  for (const x of [-0.38, 0.38]) { for (const z of [-0.29, 0.17]) s.box([x - 0.025, 0, z - 0.025], [x + 0.025, 0.66, z + 0.025], WOOD, { bevel: 0.005 }); worn(s, [x - 0.06, 0.66, -0.32], [x + 0.06, 0.69, 0.22], RED_WOOD, BARE, 0.006); }
}
/** for four: 1.5 m along x, a bench on each long side */
function table(s: Shape): void {
  worn(s, [-0.75, 0.71, -0.36], [0.75, 0.75, 0.36], WOOD, BARE, 0.012); for (const x of [-0.66, 0.66]) { for (const z of [-0.28, 0.28]) s.box([x - 0.03, 0, z - 0.03], [x + 0.03, 0.71, z + 0.03], WOOD, { bevel: 0.005 }); s.box([x - 0.015, 0.6, -0.28], [x + 0.015, 0.7, 0.28], WOOD); }
  for (const z of [-0.64, 0.64]) { worn(s, [-0.7, 0.4, z - 0.14], [0.7, 0.44, z + 0.14], WOOD, BARE, 0.01); for (const x of [-0.55, 0.55]) s.box([x - 0.03, 0, z - 0.11], [x + 0.03, 0.4, z + 0.11], WOOD, { bevel: 0.005 }); }
  // (tin plates, stacked: supper is over)
  for (let i = 0; i < 7; i++) turned(s, [-0.42 + (i % 3) * 0.006, 0.75 + i * 0.012, 0.05], [[0.06, 0], [0.115, 0.014], [0.11, 0.016], [0.055, 0.004], [0, 0.004]], INOX, 18);
}
const face = (s: Shape): void => { s.tube([[0, 0, -0.12], [0, 0, 0.02]], 0.3, BRASS, 26, true); s.tube([[0, 0, 0.02], [0, 0, 0.026]], 0.265, plain([0.8, 0.7, 0.5], { glow: 0.05 }), 26, true); for (let i = 0; i < 12; i++) { const a = (i * PI) / 6, x = Math.sin(a) * 0.225, y = Math.cos(a) * 0.225, h = i % 3 ? 0.008 : 0.016; s.box([x - h, y - h, 0.026], [x + h, y + h, 0.029], plain([0.02, 0.02, 0.02])); } };
const hand = (long: number, wide: number, out: number) => (s: Shape): void => s.box([-wide, -0.04, out], [wide, long, out + 0.004], plain([0.015, 0.015, 0.015]));
const mug = (s: Shape): void => { turned(s, [0, -0.045, 0], [[0.034, 0], [0.038, 0.09], [0.034, 0.09], [0.031, 0.006], [0, 0.006]], INOX, 18); s.tube([[0.037, 0.025, 0], [0.062, 0.015, 0], [0.062, -0.02, 0], [0.036, -0.028, 0]], 0.005, INOX, 6); };
const paper = (s: Shape): void => s.box([-0.055, 0, -0.07], [0.055, 0.003, 0.07], PAPER), biscuit = (s: Shape): void => s.box([-0.032, 0.003, -0.02], [0.032, 0.014, 0.025], plain([0.36, 0.2, 0.08]), { bevel: 0.004 });
/** A blanket folded so often, across the foot of a bed: in two it is thick and soft, in three it has edges like paper */
const folded = (n: number, tint: RGB) => (s: Shape): void => { const c = dyed(tint, { grime: 0.2 }), high = n === 3 ? 0.05 : 0.07; for (let i = 0; i < n; i++) s.box([-0.31 + (n - 3) * -0.02 * i, i * high, -0.21], [0.31, (i + 1) * high - 0.004, 0.21], c, { bevel: n === 3 ? 0.007 : 0.026 }); };
const band = (s: Shape): void => { s.box([-0.045, -0.002, -0.216], [0.045, 0.152, 0.216], PAPER, { bevel: 0.003 }); s.box([-0.022, 0.152, -0.03], [0.022, 0.1535, 0.03], plain([0.4, 0.03, 0.02])); };
const cap = (s: Shape): void => { s.tube([[0, 0.012, 0], [0, 0.055, 0]], 0.1, dyed([0.03, 0.05, 0.045]), 18); s.tube([[0, 0.05, 0], [0, 0.075, 0]], 0.12, dyed([0.03, 0.05, 0.045]), 18); s.box([0.05, 0.008, -0.075], [0.16, 0.018, 0.075], plain([0.012, 0.012, 0.012], { wet: 0.95 }), { bevel: 0.006 }); s.box([0.098, 0.028, -0.015], [0.106, 0.055, 0.015], BRASS); };
/** a paper bag of striped sweets, held by its neck: that is the origin */
const sweets = (s: Shape): void => {
  const bag = plain([0.72, 0.56, 0.36]), red = plain([0.6, 0.05, 0.05], { wet: 0.6 }); s.box([-0.058, -0.165, -0.036], [0.058, -0.045, 0.036], bag, { bevel: 0.022 }); s.box([-0.034, -0.055, -0.02], [0.034, -0.012, 0.02], bag, { bevel: 0.012 }); s.box([-0.02, -0.02, -0.012], [0.02, 0.022, 0.012], bag, { bevel: 0.005 });
  for (const z of [-0.0365, 0.0365]) for (const x of [-0.034, 0, 0.034]) s.box([x - 0.006, -0.145, z - 0.001], [x + 0.006, -0.066, z + 0.001], red);
};
/** a child's arm that hangs over the edge of the bed above: the edge is the origin, the fist REACH under it. A loose sleeve to the elbow, which is a little to one
 *  side; then the forearm, and four fingers round the bag's neck. `upper` lies on that bed (-x) and never turns */
const REACH = 0.62, upper = (s: Shape): void => s.tube([[-0.5, 0.012, 0], [-0.07, 0.008, 0], [0.012, 0, 0]], 0.05, dyed([0.3, 0.12, 0.05]), 12, true), arm = (s: Shape): void => {
  const skin = plain([0.5, 0.31, 0.2]), sleeve = dyed([0.3, 0.12, 0.05]), low = -REACH, side = 0.05;
  s.tube([[-0.004, 0.036, 0], [0, -0.03, 0.004], [0.004, -0.12, 0.018]], 0.052, sleeve, 12, true); s.tube([[0.004, -0.1, 0.016], [0.012, -0.21, 0.037], [0.014, -0.29, side]], 0.047, sleeve, 12, true); s.tube([[0.014, -0.275, side - 0.002], [0.014, -0.3, side]], 0.051, sleeve, 12, true);
  s.tube([[0.014, -0.27, side], [0.014, -0.35, side - 0.004], [0.01, -0.43, 0.024]], 0.031, skin, 12, true); s.tube([[0.011, -0.41, 0.03], [0.006, low + 0.1, 0.009], [0.004, low + 0.055, 0.002]], 0.0245, skin, 12, true);
  s.box([-0.014, low + 0.008, -0.031], [0.014, low + 0.078, 0.031], skin, { bevel: 0.012 }); for (const z of [-0.023, -0.008, 0.008, 0.023]) s.tube([[0.012, low + 0.03, z], [0.024, low + 0.012, z], [0.021, low - 0.008, z], [0.01, low - 0.014, z]], 0.0085, skin, 7, true);
  s.tube([[0.004, low + 0.05, 0.03], [0.018, low + 0.026, 0.041], [0.022, low + 0.004, 0.03]], 0.0095, skin, 7, true);
};
const board = (s: Shape): void => { s.box([-0.11, -0.016, -0.24], [0.11, 0, 0.24], PALE, { bevel: 0.004 }); for (const z of [-0.18, 0.18]) s.box([-0.11, -0.07, z - 0.008], [0.05, -0.016, z + 0.008], WOOD); };
const saucer = (s: Shape): void => turned(s, [0, 0, 0], [[0.03, 0], [0.065, 0.014], [0.062, 0.016], [0.026, 0.004], [0, 0.004]], CHINA, 22), tin = (s: Shape): void => { s.tube([[0, 0, 0], [0, 0.024, 0]], 0.042, plain([0.03, 0.14, 0.08], { metal: 1, wet: 0.7 }), 22); s.tube([[0, 0.024, 0], [0, 0.032, 0]], 0.044, BRASS, 22); };

interface Things {
  bench: THREE.Group; table: THREE.Group; face: THREE.Group; hour: THREE.Group; minute: THREE.Group; mug: THREE.Group; paper: THREE.Group; biscuit: THREE.Group; beds: THREE.Group[]; band: THREE.Group; cap: THREE.Group; sweets: THREE.Group; arm: THREE.Group; upper: THREE.Group; shelf: THREE.Group; saucer: THREE.Group; tin: THREE.Group; more: THREE.Group; /** the blanket over whoever sleeps */ cover: THREE.Group;
  /** the tin's place on the shelf, and who has it in his hand meanwhile */ ledge: Vec; has: 'his' | 'kaus' | null; /** he has found the cap */ seen: boolean; /** s since the small hand was wanted */ takes: number | null; side: Side | null;
  /** minutes since twelve */ time: number; solid: ReturnType<Tools['o']['fight']['phys']['addStatic']> | null;
}
const things = new WeakMap<Tools, Things>();
const box = (x0: number, x1: number, y1: number, z0: number, z1: number): BoxCol => ({ x: (x0 + x1) / 2, y: F + y1 / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: y1 / 2, hz: (z1 - z0) / 2 });
const SOLID = (): BoxCol[] => [box(SEAT.x - 0.95, SEAT.x + 0.95, 1.7, SEAT.z - 0.75, SEAT.z - 0.34), box(SEAT.x - 0.44, SEAT.x + 0.44, 0.66, SEAT.z - 0.34, SEAT.z + 0.22), box(TABLE.x - 0.75, TABLE.x + 0.75, 0.75, TABLE.z - 0.78, TABLE.z + 0.78)];
const shows = (g: THREE.Group, at: Vec, yaw = 0): void => { g.visible = true; g.position.set(at.x, at.y, at.z); g.rotation.set(0, yaw, 0); };
const ARM: Vec = { x: SEAT.x + 0.38, y: F + 0.725, z: SEAT.z - 0.02 };
function clock(it: Things, time: number): void { it.time = time; it.minute.rotation.z = -(time / 60) * 2 * PI; it.hour.rotation.z = -(time / 720) * 2 * PI; }

// ---------------------------------------------------------------- how they move
/** one after the other: each says once a tick whether it is over */
type Beat = (dt: number, t: number) => boolean;
function goes(all: readonly Beat[]): { tick(dt: number): void; readonly over: boolean } { let i = 0, t = 0; return { tick(dt) { if (i >= all.length) return; t += dt; if (all[i]!(dt, t)) { i++; t = 0; } }, get over() { return i >= all.length; } }; }
const walks = (s: () => Standing, to: Vec, facing: number, pace = 0.9): Beat => { let off = false; return () => { if (!off) { off = true; s().goes(to.x, to.z, facing, pace); return false; } return !s().walking; }; };
/** down on a seat or up from it, in the 0.45 s the body takes for it: `at` is the floor under his hips, his feet stand 0.36 m before it */
const sits = (s: () => Standing, at: Vec, facing: number, high: number, down = true): Beat => (_, t) => {
  const { pos, st } = s(), k = Math.min(1, t / 0.45), out = 0.36 * (down ? 1 - k : k); st.mode = down ? 'sit' : 'move'; if (down) st.seat = high; pos.x = at.x + Math.sin(facing) * out; pos.z = at.z + Math.cos(facing) * out; return k >= 1;
};
const waits = (secs: number): Beat => (_, t) => t >= secs, does = (f: () => void): Beat => () => { f(); return true; };

// ---------------------------------------------------------------- the seat
const jobs = ({ o: { visit } }: Tools): number => Object.keys(visit.file.hero.get(jobsPart).paid).filter((id) => id.startsWith('first-station.')).length + (visit.quests.done(OTHER) ? 1 : 0);
/** Kau in the seat, Shum at the end of the table with his cup */
function evening(t: Tools, /** half a biscuit lies on the arm */ half = false): void {
  const it = things.get(t)!, { cast } = t; cast.put('kau', { ...SEAT, facing: 0, sits: HIGH }).bears = null; cast.put('shum', { ...END, facing: 0.75 }).bears = 'before'; shows(it.paper, ARM); it.biscuit.visible = false; if (half) shows(it.biscuit, ARM); it.mug.visible = true;
}
/** until it is his: the two of them at the seat, a quarter of an hour before nine as they see it, and then on the stroke */
function quarrel(t: Tools): Act {
  const it = things.get(t)!, { cast, o } = t, shum = (): Standing => cast.get('shum'), kau = (): Standing => cast.get('kau'); let there = false, heard = false, all: ReturnType<typeof goes> | null = null;
  const comes = (): void => { there = true; clock(it, 8 * 60 + 47); cast.put('shum', { ...SEAT, facing: 0, sits: HIGH }).bears = null; const k = cast.put('kau', { ...WAITS, facing: PI + 0.35 }); k.bears = 'folded'; k.looks = () => CLOCK; shows(it.paper, ARM); shows(it.biscuit, ARM); it.mug.visible = false; };
  const turn = (): ReturnType<typeof goes> => goes([
    (dt) => { clock(it, Math.min(9 * 60, it.time + dt * 5)); return it.time >= 9 * 60; }, does(() => { kau().looks = shum().looks = null; }), waits(0.5),
    sits(shum, SEAT, 0, HIGH, false), walks(shum, on(SEAT.x + 0.75, SEAT.z + 0.75), 0.6), does(() => { shum().goes(END.x, END.z, 0.75, 0.9); }), walks(kau, FRONT, 0), sits(kau, SEAT, 0, HIGH), (_, s) => s > 0.6 && !shum().walking,
    does(() => { shum().bears = 'before'; it.mug.visible = true; shum().looks = kau().looks = () => (cast.far('shum') < 7 ? o.game.hero.pos : null); }), waits(1.2), does(() => { it.biscuit.visible = false; }),
  ]);
  const talk = `${ID}/shum`, offer = { id: `${ID} asks`, at: END, reach: 2.3, word: 'Talk', press: () => { t.begins(); t.talks(talk, () => t.done()); } };
  return {
    tick(dt) {
      if (!there) { if (jobs(t) < JOBS) return; comes(); } if (!heard && o.calm && o.near(SEAT, 6.5)) { heard = true; t.scene('bench'); t.cue('coming-near'); }
      if (heard && !all && t.quiet) all = turn(); all?.tick(dt);
    },
    offers: () => (all?.over ? [offer] : []), to: () => (there ? END : null), draw: () => holds(t),
  };
}
/** the cup between his two hands, upright however he moves them */
const L = new THREE.Vector3(), R = new THREE.Vector3();
function holds(t: Tools): void { const { mug: m } = things.get(t)!; if (!m.visible || !t.cast.has('shum')) return; const { sockets } = t.cast.get('shum').body; sockets.gripL.getWorldPosition(L); sockets.gripR.getWorldPosition(R); m.position.copy(L.add(R).multiplyScalar(0.5)); }

// ---------------------------------------------------------------- the bunks
/** The beds he can look at, from the end he comes from: how often each blanket is folded, and what happens as he looks. Only Kau's is the one he is after; the two
 *  others in three are somebody else's, and he passes both on his way to it */
const BEDS: readonly { z: number; folds: number; cue?: string; sound?: string; right?: true }[] = [
  { z: -20, folds: 0 }, { z: GUARDS, folds: 3, cue: 'guards-cap', sound: 'rustle' }, { z: -16, folds: 0 }, { z: CHILDS, folds: 3, cue: 'small-hand', sound: 'slipper' }, { z: THEIRS, folds: 2 }, { z: KAUS, folds: 3, cue: 'looks-at-the-third', sound: 'lid', right: true },
];
/** the rules' zero: the floor before the middle of the wall; their way ahead (-z) goes into it (-x), so their x runs against the city's z */
const ZERO = before(CHILDS, 0.7), across = (z: number): number => ZERO.z - z;
const search = (t: Tools): Promise<Side> => Side.make(t, {
  game: `${ID}/bunks`, at: ZERO, turn: PI / 2, near: 9.5, data: { start: [across(-20.5), 0.3], spots: BEDS.map(({ z, ...b }) => ({ at: [across(z), 0], is: 'bunk', ...b })) },
  cue(name) { const it = things.get(t)!; if (name === 'guards-cap') it.cap.visible = it.seen = true; if (name === 'small-hand') it.takes = 0; if (name === 'looks-at-the-third') it.has = 'his'; },
});
function looks(t: Tools): Act {
  const it = things.get(t)!, act = it.side!.act(); return {
    tick: (dt) => act.tick?.(dt), offers: () => act.offers!(), to: () => act.to?.() ?? before(CHILDS, 1.4), end: () => act.end?.(),
    draw(dt) { act.draw?.(dt); holds(t); held(t); reaches(it, dt); },
  };
}
/** He pulls the bag out of the blanket; a small hand comes over the edge of the bed above and down, takes it, and goes the same way back */
function reaches(it: Things, dt: number): void {
  if (it.takes === null) return; const t = (it.takes += dt), z = CHILDS + 0.35, high = top(2, CHILDS) + 0.06, bag = high - REACH, soft = (k: number): number => { const q = Math.min(1, Math.max(0, k)); return q * q * (3 - 2 * q); };
  // (the hand comes out flat over the edge, then the arm drops round it: `lies` is how far it is turned up from hanging)
  const over = soft((t - 0.9) / 0.4) - soft((t - 3) / 0.4), down = soft((t - 1.25) / 0.6) - soft((t - 2.3) / 0.65), lies = 1.62 * (1 - down), x = EDGE + 0.045 - 0.24 * (1 - down) - 0.7 * (1 - over); it.arm.visible = it.upper.visible = it.sweets.visible = false;
  if (t > 0.9 && t < 3.4) { shows(it.upper, { x, y: high, z }); shows(it.arm, { x, y: high, z }); it.arm.rotation.z = lies; }
  if (t < 3.4) shows(it.sweets, t < 2.25 ? { x: WALL + 0.55 + (EDGE + 0.045 - WALL - 0.55) * soft(t / 0.7), y: bag, z } : { x: x + Math.sin(lies) * REACH, y: high - Math.cos(lies) * REACH, z }, PI / 2); if (t > 3.5) it.takes = null;
}
/** the tin, in the hand of whoever has it */
function held(t: Tools): void {
  const it = things.get(t)!; if (!it.has) return; const { him } = t.o.game, body = it.has === 'his' ? him?.body && him : t.cast.has('kau') ? t.cast.get('kau').body : null; it.tin.visible = !!body; if (!body) return; body.sockets.gripR.getWorldPosition(R); it.tin.position.set(R.x, R.y - 0.015, R.z);
}
function lies(t: Tools): void {
  const it = things.get(t)!, { cast } = t; for (const g of it.beds) g.visible = true; it.band.visible = it.shelf.visible = it.saucer.visible = true; shows(it.tin, it.ledge); it.cap.visible = it.seen;
  const w = cast.put('bunk-woman', { x: EDGE - 0.12, y: F + 0.03, z: NEXT, facing: PI / 2, sits: top(0, NEXT) - F }); w.bears = null;
}
/** Kau, down the row in his towel, up to him; takes the tin from him, and then he speaks */
function wrong(t: Tools): Act {
  const it = things.get(t)!, { cast, o } = t, kau = (): Standing => cast.get('kau'), at = before(KAUS - 0.55, 0.75), talk = `${ID}/kau`; let said = false; const all = goes([walks(kau, at, 0.5, 1.25), does(() => { it.has = 'kaus'; kau().looks = () => o.game.hero.pos; }), waits(0.4)]);
  const speaks = (): void => { if (!said && t.talks(talk, () => t.done())) said = true; };
  return { tick(dt) { all.tick(dt); if (all.over && !said && o.near(at, 4.5)) speaks(); }, to: () => at, offers: () => [], draw() { holds(t); held(t); }, end() { it.has = null; } };
}

/** "He's sitting in your seat": Shum turns round, Kau has heard, and for five seconds nobody says anything */
function silence(t: Tools): Act {
  const { cast, o } = t, talk = `${ID}/told`; let time = 0, said = false; const s = cast.get('shum'); s.looks = () => cast.get('kau').pos; cast.get('kau').looks = () => s.pos; s.goes(END.x, END.z, Math.atan2(SEAT.x - END.x, SEAT.z - END.z), 0.5);
  return { tick(dt) { if (said || (time += dt) < 5 || !o.near(END, 4.5)) return; said = t.talks(talk, () => t.done()); }, to: () => END, offers: () => [], draw: () => holds(t) };
}
// ---------------------------------------------------------------- afterwards
/** told: Shum sits down on the end of the seat; there is no room, and Kau moves over. Not told: he leaves half a biscuit, and when he has gone a hand comes round for it */
function atOnce(t: Tools, told: boolean): Act {
  const it = things.get(t)!, { cast } = t, shum = (): Standing => cast.get('shum'), kau = (): Standing => cast.get('kau'); let gone = false;
  const all = told ? goes([
    does(() => { shum().bears = null; it.mug.visible = false; shum().looks = null; }), walks(shum, on(SEAT.x + 0.75, SEAT.z + 0.75), PI, 0.7), walks(shum, on(SEAT.x + 0.2, FRONT.z), 0, 0.6), sits(shum, on(SEAT.x + 0.2, SEAT.z), 0, HIGH), waits(0.8),
    (dt, s) => { const { pos } = kau(); pos.x = Math.max(SEAT.x - 0.21, pos.x - dt * 0.18); return s > 1.6; },
  ]) : goes([
    does(() => { shum().looks = null; it.mug.visible = false; shum().bears = null; }), walks(shum, on(SEAT.x + 0.85, SEAT.z + 0.3), PI + 1.2, 0.7), waits(0.7), does(() => shows(it.biscuit, ARM)), waits(0.8), walks(shum, on(-50.6, -52.8), 0, 0.9), walks(shum, on(-50.6, -47.5), 0, 0.9), does(() => { cast.hide('shum'); gone = true; }), waits(1.4), does(() => { it.biscuit.visible = false; }),
  ]);
  return { tick: (dt) => all.tick(dt), offers: () => [], draw: () => { if (!gone) holds(t); } };
}
const STRAIGHT = new THREE.Quaternion();
const BUNK_GANG = 'first-station.tags';
/** a week later. Told: eight in the morning at the one bed they have again. Not told: as ever, and he may be asked as one goes by */
function week(t: Tools, told: boolean): Act {
  const { cast, o } = t, shum = (): Standing => cast.get('shum'), kau = (): Standing => cast.get('kau'), high = top(0, THEIRS) - F, edge = on(EDGE - 0.12, THEIRS + 0.35), it = things.get(t)!, bunk = bed(o, 'own-bunk', before(KAUS, 0.6)); let on_ = false, all: ReturnType<typeof goes> | null = null;
  // (whoever walks along the bunks stays away until Shum sleeps: nobody fights beside that)
  const { rests } = o.fight.dens; if (told) { rests.add(BUNK_GANG); cast.put('kau', { ...edge, facing: PI / 2, sits: high }).looks = null; const s = cast.put('shum', { ...before(THEIRS - 1.1, 0.7), facing: PI + 2.4 }); s.bears = 'before'; it.more.visible = true; it.tin.visible = false; }
  else evening(t);
  // (Kau has only one shoe tied yet: he goes on with the other on the next bed's edge, and by then Shum is asleep)
  const lace = on(EDGE - 0.12, CHILDS + 0.1); let ties = false, asleep: number | null = null; const change = (): ReturnType<typeof goes> => goes([
    sits(kau, edge, PI / 2, high, false), walks(kau, before(CHILDS + 0.1, 0.24), PI / 2, 0.8), sits(kau, lace, PI / 2, top(0, CHILDS) - F), does(() => { ties = true; }), walks(shum, before(THEIRS, 0.24), PI / 2, 0.8), sits(shum, on(EDGE - 0.12, THEIRS), PI / 2, high), waits(0.6), does(() => { cast.hide('shum'); asleep = 0; }),
  ]);
  /** on his back along the bed, his head on the pillow; nobody else moves him now, for the floor under him is the bunk's own box */
  const sleeps = (dt: number): void => {
    if (asleep === null) return; const s = shum(); asleep += dt; if (asleep > 15) rests.delete(BUNK_GANG); s.body.group.visible = true; s.looks = null; s.bears = null; s.st.mode = 'down'; s.st.down = { t: 30 + asleep, up: Infinity, lies: 0 }; s.pos.x = WALL + 0.46; s.pos.y = top(0, THEIRS) + 0.02; s.pos.z = THEIRS + LIES; s.facing = 0; s.draw(dt); it.cover.visible = true;
    // (whoever is thrown on his back draws his knees up; under a blanket he lies straight)
    const { bones, rig: { id } } = s.body; for (const bone of [id.thighL, id.thighR, id.shinL, id.shinR]) { bones[bone].quaternion.slerp(STRAIGHT, 0.9); bones[bone].updateMatrixWorld(true); }
  };
  const bends = (): void => { if (!ties || !cast.has('kau')) return; const { bones, rig: { id } } = kau().body; for (const [bone, by] of [[id.spine, 0.45], [id.chest, 0.4], [id.neck, 0.2]] as const) { bones[bone].quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), by)); bones[bone].updateMatrixWorld(true); } };
  return {
    tick(dt) {
      if (!on_ && o.calm && (told ? o.near(before(THEIRS), 5) : o.near(END, 5))) { on_ = true; t.scene('week-later'); t.cue(told ? 'eight-in-the-morning' : 'passing-by'); }
      if (told && on_ && !all && t.quiet) all = change(); all?.tick(dt);
    },
    offers: () => bunk(), draw(dt) { holds(t); sleeps(dt); bends(); }, end() { rests.delete(BUNK_GANG); if (asleep !== null) { const { st, body } = shum(); st.mode = 'move'; st.down = null; body.group.visible = false; } },
  };
}

export const story: Story = {
  untried: true, quest: ID, /** (two gangs near the seat and the bunks: nobody fights beside them) */ rests: ['first-station.wire', BUNK_GANG], giver: 'shum', roles: ROLES,
  places: { 'wheel-bench': SEAT, 'shum-table': END, 'kau-bench': SEAT, 'three-folds-bunk': before(CHILDS, 1.4), 'kau-bunk': before(KAUS), 'bunk-rows': before(KAUS) },
  stands: { [`${ID}/shum`]: { at: on(-51.45, -53.9), facing: PI + 0.78 }, [`${ID}/table`]: { at: on(-51.45, -53.9), facing: PI + 0.78 }, [`${ID}/told`]: { at: on(-51.45, -53.9), facing: PI + 0.5 }, [`${ID}/kau`]: { at: before(KAUS + 0.35, 0.85), facing: PI } },
  ways: { giver: UP_THE_HALL, bunks: TO_BUNKS, men: [...TO_BUNKS].reverse() },
  before: quarrel, acts: { bunks: looks, kau: wrong, told: silence },
  async begin(t) {
    const { props } = t, bedAt = (row: number, z: number, n: number, tint: RGB): THREE.Group => props.add(folded(n, tint), { x: WALL + 0.45, y: top(row, z), z: z + 0.62 }), third: Vec = { x: WALL + 0.45, y: top(1, KAUS), z: KAUS + 0.62 }, ledge: Vec = { x: WALL + 0.14, y: floorOf(1) + 0.52, z: KAUS - 0.55 };
    const it: Things = {
      bench: props.add(seat, SEAT), table: props.add(table, TABLE), face: props.add(face, CLOCK), hour: props.add(hand(0.13, 0.012, 0.03), CLOCK), minute: props.add(hand(0.21, 0.008, 0.036), CLOCK), mug: props.add(mug), paper: props.add(paper, ARM), biscuit: props.add(biscuit, ARM),
      beds: [/* (all of the same light stuff, so that they stand out from any mattress and only the folds tell them apart) */ bedAt(1, GUARDS, 3, [0.36, 0.36, 0.31]), bedAt(1, CHILDS, 3, [0.37, 0.34, 0.27]), bedAt(1, KAUS, 3, [0.31, 0.35, 0.38]), bedAt(0, CHILDS, 2, [0.35, 0.33, 0.29]), bedAt(0, THEIRS, 2, [0.33, 0.34, 0.33])], band: props.add(band, third),
      cap: props.add(cap, { x: WALL + 0.52, y: floorOf(1) + 0.26, z: GUARDS - 0.66 }), sweets: props.add(sweets), arm: props.add(arm), upper: props.add(upper), shelf: props.add(board, ledge), saucer: props.add(saucer, { ...ledge, z: ledge.z + 0.12 }), tin: props.add(tin, { ...ledge, z: ledge.z - 0.1 }), more: props.add((s) => { tin(s); s.at([0, 0, 0.13], 0, () => tin(s)); }, { x: WALL + 0.14, y: floorOf(0) + 0.52, z: THEIRS - 0.55 }),
      cover: props.add((s) => { const c = dyed([0.2, 0.22, 0.24], { grime: 0.2 }); s.box([-0.34, 0, -0.62], [0.34, 0.2, 0.75], c, { bevel: 0.09 }); s.box([-0.2, 0.1, -0.55], [0.2, 0.29, 0.2], c, { bevel: 0.09 }); }, { x: WALL + 0.46, y: top(0, THEIRS), z: THEIRS + 0.1 }),
      ledge: { ...ledge, z: ledge.z - 0.1 }, has: null, seen: false, takes: null, side: null, time: 0, solid: null,
    };
    things.set(t, it); clock(it, 9 * 60); it.solid = t.o.fight.phys.addStatic(SOLID()); it.side = await search(t);
  },
  sets(t, step) {
    const it = things.get(t)!, { cast, o: { visit: { quests } } } = t; for (const g of t.props.group.children) g.visible = false; for (const g of [it.bench, it.table, it.face, it.hour, it.minute]) g.visible = true; cast.hide('shum', 'kau', 'bunk-woman'); lies(t);
    if (step === null) return; const told = quests.chose(ID, 'men') === 'told'; if (step !== 'kau') evening(t); else { evening(t); it.has ??= 'his'; const k = cast.put('kau', { ...before(KAUS + 6.5, 1.1), facing: PI }); k.looks = null; }
    if (told || step === 'men') clock(it, 9 * 60 + 12);
  },
  after: (t, fresh) => { const told = t.o.visit.quests.chose(ID, 'men') === 'told'; if (!fresh) return week(t, told); evening(t); clock(things.get(t)!, 9 * 60 + 12); return atOnce(t, told); },
  end(t) { const it = things.get(t); if (!it) return; things.delete(t); it.side?.stop(); if (it.solid) t.o.fight.phys.world.removeRigidBody(it.solid); it.solid = null; },
};
