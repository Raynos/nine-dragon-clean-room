// The Red Scarf. An old man has bought a scarf and a sword, and stands in the road before nine guards. From behind the barrels a man is brought down each time
// he swings, and nobody may see why (the rules: src/side/games/swing.ts). He knows, of course. The street needed to see one of its own do it.
// It is played on the ledge north of Temple Street: they come through the narrow way beside the rock, he waits in the court behind the barrels.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../../core/hook';
import { barrel } from '../../../districts/temple-street/ledge';
import { TURN, toCity } from '../../../districts/temple-street/where';
import { ACTIONS } from '../../../hero/anim/clips';
import type { GangRole } from '../../../hero/gang';
import type { Outfit, RGB } from '../../../hero/garments';
import type { Shape } from '../../../look/parts/shape';
import { dyed, INOX, plain, WOOD } from '../../../look/things/make';
import { Side } from '../../../zone/stories/side';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import { chair } from '../../../zone/stories/things';

const ID = 'the-red-scarf', RAD = Math.PI / 180, YAW = TURN * RAD, PI = Math.PI;
/** The rules' own metres: x across the way, z back to where he hides, the row of barrels at 0.6 and Mr Chor at -1.5. Their zero in the hollow's metres */
const ZERO = { q: 2, s: -3.2 } as const, on = (x: number, z: number, y = 0): Vec => toCity(ZERO.q + x, 0.03 + y, ZERO.s + z);
const NORTH = YAW + PI, SOUTH = YAW, EAST = YAW + PI / 2, WEST = YAW - PI / 2;
const ROW = 4.6, CHOR = on(0, -1.5), SEAT = on(1.75, -1.35), HIDES = on(0.4, 1.75), DOOR = on(-4.3, 1.5), CANVAS = { x: 0.1, z: -5.1 } as const;
/** the chairs a week later, across the way with room to pass; he has the end one */
const SIX = Array.from({ length: 6 }, (_, i) => on(-1.6 + i * 0.78, -1.5));

const INK: RGB = [0.028, 0.03, 0.036], SHOE: RGB = [0.02, 0.017, 0.015], RED: RGB = [0.5, 0.02, 0.018];
const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem, flare: 0.05, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: SHOE, top: 1.1, sole: 0.014 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
/** those off the steps. The first is the one who shouts */
const LANE: readonly GangRole[] = [
  { seed: 6121, params: { sex: 0, age: 51, height: 1.71, build: 0.45, muscle: 0.15, skin: 0.45 }, outfit: wears([0.1, 0.075, 0.03], 0.5, 1.4, { col: [0.09, 0.085, 0.08], style: 'short' }) },
  { seed: 6142, params: { sex: 1, age: 46, height: 1.58, build: 0.3, muscle: -0.2, skin: 0.4 }, outfit: wears([0.05, 0.1, 0.085], 0.7, 1.7, { col: [0.03, 0.027, 0.026], style: 'bun' }) },
  { seed: 6163, params: { sex: 0, age: 24, height: 1.76, build: -0.35, muscle: 0.1, skin: 0.36 }, outfit: wears([0.14, 0.13, 0.12], 0.3, 1, { col: [0.014, 0.012, 0.012], style: 'short', cut: 'brushed' }) },
];
const NEIGHBOURS = ['lane-neighbour', 'lane-woman', 'lane-boy'] as const, ALL = ['mr-chor', 'chor-daughter', ...NEIGHBOURS] as const;
/** the nine who come for the lane: grey coats, a red band, nobody looks twice at them */
const guard = (id: string): GangRole => { const n = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7); return { seed: 6200 + n, params: { sex: 0, age: 26 + (n % 17), height: 1.72 + (n % 5) * 0.025, build: 0.1 + (n % 4) * 0.12, muscle: 0.35, skin: 0.36 + (n % 6) * 0.03 }, outfit: wears([0.055, 0.058, 0.066], 0.55, 1.85, { col: [0.02, 0.018, 0.018], style: 'short' }, { cap: { col: [0.04, 0.042, 0.048], band: RED } }) }; };

// ---------------------------------------------------------------- things
/** his sword: cheap, straight, 0.72 m of blade; the grip at the origin, the blade to +y */
function sword(s: Shape): void { s.box([-0.016, 0.06, -0.003], [0.016, 0.78, 0.003], INOX, { bevel: 0.002 }); s.box([-0.055, 0.045, -0.012], [0.055, 0.062, 0.012], plain([0.28, 0.17, 0.05]), { bevel: 0.004 }); s.tube([[0, -0.09, 0], [0, 0.045, 0]], 0.014, dyed([0.09, 0.03, 0.02]), 8, true); }
/** a broom or a washing pole, 1.6 m, standing on its end */
const pole = (broom: boolean) => (s: Shape): void => { s.tube([[0, 0.02, 0], [0, 1.6, 0]], 0.014, WOOD, 7, true); if (broom) for (let k = 0; k < 14; k++) { const a = k * 0.449, r = 0.02 + (k % 3) * 0.012; s.tube([[Math.cos(a) * r, 0.42, Math.sin(a) * r], [Math.cos(a) * r * 3.4, 0.02, Math.sin(a) * r * 2]], 0.007, dyed([0.3, 0.21, 0.09]), 4); } };
/** a loose tile, 0.3 by 0.2 */
function tile(s: Shape): void { s.box([-0.15, 0, -0.1], [0.15, 0.022, 0.1], { scan: 'roof-tin', tint: [0.42, 0.26, 0.2], grime: 0.6, wet: 0.3 }, { bevel: 0.006 }); s.box([-0.15, 0.02, -0.1], [-0.12, 0.045, 0.1], { scan: 'roof-tin', tint: [0.4, 0.25, 0.2], grime: 0.6, wet: 0.3 }, { bevel: 0.006 }); }
/** wet canvas on four lines over the road, sagging: 4 by 2.4 m, its middle at the origin */
function canvas(s: Shape): void {
  const y = (u: number, v: number): number => -0.24 * (1 - u * u) * (1 - v * v), n = 8, m = 5; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = (a: number, b: number): [number, number, number] => { const u = (a / n) * 2 - 1, v = (b / m) * 2 - 1; return [u * 2, y(u, v), v * 1.2]; }, c = dyed(i % 2 ? [0.42, 0.05, 0.03] : [0.3, 0.2, 0.1], { grime: 0.5 }); s.quad(p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j), c); s.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), c); }
}
/** the poles that hold it, and the rope that runs back to the barrels */
function frame(s: Shape): void { for (const x of [CANVAS.x - 2, CANVAS.x + 2]) for (const z of [CANVAS.z - 1.2, CANVAS.z + 1.2]) s.tube([[x, 0, z], [x, 3.12, z]], 0.035, WOOD, 7, true); s.tube([[CANVAS.x - 2, 3.05, CANVAS.z + 1.2], [-1, 1.25, 1.2]], 0.012, dyed([0.32, 0.26, 0.16]), 5); }

interface Things { side: Side | null; row: THREE.Group; chair: THREE.Group; six: THREE.Group[]; sword: THREE.Group; scarf: THREE.Group; tile: THREE.Group; canvas: THREE.Group; frame: THREE.Group; poles: THREE.Group[]; spare: THREE.Group; /** how long he has been swinging (s); null: he isn't */ cut: number | null }
const things = new WeakMap<Tools, Things>();
const at = (g: THREE.Object3D, p: Vec, yaw = 0): void => { g.visible = true; g.position.set(p.x, p.y, p.z); g.rotation.set(0, yaw, 0); };
const hides = (it: Things): void => { for (const g of [it.row, it.chair, ...it.six, it.sword, it.scarf, it.tile, it.canvas, it.frame, ...it.poles, it.spare]) g.visible = false; };
/** in his right hand, the blade up and forward */
function armed(t: Tools): void { const it = things.get(t)!; if (!t.cast.made('mr-chor')) return; const grip = t.cast.get('mr-chor').body.sockets.gripR; if (it.sword.parent !== grip) grip.add(it.sword); it.sword.visible = true; it.sword.position.set(0, 0, 0); it.sword.rotation.set(0, 0, 0); }
/** he is seventy, and it is his first sword: half as quick as somebody who can do it */
const OLD = 0.5;
/** he really swings when the rules say so (their line is his stick: it goes to the left with the blow), so that one sees the second and does not only hear it */
function swings(t: Tools, stick: { to: { x: number } } | undefined, dt: number): void {
  const it = things.get(t)!; if (!t.cast.made('mr-chor')) return; const { st } = t.cast.get('mr-chor'), now = !!stick && stick.to.x < 0.24, { dur } = ACTIONS.slash1;
  it.cut = it.cut === null ? (now ? 0 : null) : it.cut + dt * OLD; if (it.cut !== null && it.cut > dur && !now) it.cut = null; st.action = it.cut === null ? null : { name: 'slash1', t: Math.min(it.cut, dur) };
}
/** they stand round him with whatever was behind the door */
function lane(t: Tools, spots: readonly (readonly [x: number, z: number, facing: number])[]): void { const it = things.get(t)!; for (const [i, [x, z, facing]] of spots.entries()) { const p = on(x, z), s = t.cast.put(NEIGHBOURS[i]!, { ...p, facing }), side = facing - PI / 2; s.bears = 'before'; at(it.poles[i]!, { x: p.x + Math.sin(side) * 0.3 + Math.sin(facing) * 0.2, y: p.y, z: p.z + Math.cos(side) * 0.3 + Math.cos(facing) * 0.2 }); } }
/** the barrels, and the canvas over the road: there from the hour the lane is shut until it is open again */
function shut(it: Things, hung: boolean): void { it.row.visible = it.frame.visible = it.canvas.visible = true; at(it.tile, on(-3.5, 0.62, 0.97), YAW + 0.2); at(it.canvas, on(CANVAS.x, CANVAS.z, hung ? 3 : 0.32), YAW); }

// ---------------------------------------------------------------- what is left of it
function later(t: Tools): void {
  const it = things.get(t)!, looks = t.o.visit.streets.at('chair-lane'); hides(it); t.cast.hide(...ALL);
  if (looks.includes('empty-chair')) at(it.chair, CHOR, NORTH);
  if (looks.includes('shut-doors')) { const s = t.cast.put('chor-daughter', { ...DOOR, facing: EAST }); s.bears = 'before'; }
  if (looks.includes('six-chairs-in-a-row')) for (const [i, p] of SIX.entries()) at(it.six[i]!, p, NORTH);
  if (looks.includes('chor-with-poles')) { t.cast.put('mr-chor', { ...SIX[5]!, facing: NORTH, sits: 0.46 }); at(it.spare, on(2.85, -1.2), NORTH); t.cast.put('chor-daughter', { ...DOOR, facing: EAST }); }
}
function after(t: Tools, fresh: boolean): Act {
  const { cast, o } = t, { game, visit: { quests, streets } } = o, looks = (): string => streets.at('chair-lane').join(), was = looks(); let now = fresh, clock = 0;
  // A moment ago: they are coming back with brooms, and he looks after the glass. Or he has gone in, and has left the chair. (The street changes only when nobody looks.)
  if (!fresh) { later(t); t.scene('week-later'); } else if (quests.chose(ID, 'chor') === 'hidden') { chairs(t); t.scene('hidden'); } else { const it = things.get(t)!; hides(it); cast.hide(...ALL); shut(it, false); at(it.chair, CHOR, NORTH); t.scene(null); }
  return {
    offers: () => [],
    tick(dt) {
      clock += dt; const { hero } = game, far = Math.hypot(hero.pos.x - CHOR.x, hero.pos.z - CHOR.z);
      if (now) { if (clock > 1.2) t.cue('they-bring-brooms'); if (looks() !== was) { now = false; later(t); t.scene('week-later'); } return; }
      if ((cast.has('mr-chor') || cast.has('chor-daughter')) && far < 6) t.cue('passing-by');
    },
  };
}
/** the chair again, everybody round it */
function chairs(t: Tools): void { const it = things.get(t)!; hides(it); t.cast.hide(...ALL); shut(it, false); at(it.chair, CHOR, NORTH); t.cast.put('mr-chor', { ...CHOR, facing: NORTH, sits: 0.46 }); t.cast.put('chor-daughter', { ...on(-3.4, -1.1), facing: EAST }); lane(t, [[2.2, -2.7, WEST], [-1.9, -3, EAST], [1.3, -4.2, SOUTH]]); }

export const story: Story = {
  untried: true, rests: ['temple-street.papers'], quest: ID, giver: 'chor-daughter',
  roles: {
    'mr-chor': { seed: 6101, params: { sex: 0, age: 70, height: 1.63, build: -0.45, muscle: -0.35, skin: 0.44, face: { cheek: -0.4, jawWidth: 0.1, fat: -0.3, brow: 0.35, noseLen: 0.2 } }, outfit: wears([0.045, 0.055, 0.075], 0.6, 1.6, { col: [0.5, 0.49, 0.47], style: 'short' }, { scarf: { col: RED, tail: 0.3 } }) },
    'chor-daughter': { seed: 6110, params: { sex: 1, age: 40, height: 1.57, build: -0.1, muscle: -0.4, skin: 0.4 }, outfit: wears([0.085, 0.05, 0.075], 0.75, 1.8, { col: [0.022, 0.019, 0.018], style: 'bun' }) },
    ...Object.fromEntries(NEIGHBOURS.map((id, i) => [id, LANE[i]!])),
  },
  places: { 'chair-lane': CHOR, 'rain-barrel': HIDES, 'chair-in-the-road': on(0, -2.6), 'three-swings': HIDES },
  stands: {
    [`${ID}/barrel`]: { at: on(-2.2, 2.1), facing: WEST }, [`${ID}/chair`]: { at: HIDES, facing: NORTH }, [`${ID}/told`]: { at: on(0.5, -2.95), facing: SOUTH },
  },
  follows: ['chor', 'told'],
  async begin(t) {
    const { props, o } = t, scarf = (s: Shape): void => { s.box([-0.12, 0, -0.07], [0.12, 0.05, 0.07], dyed(RED), { bevel: 0.02 }); };
    const it: Things = {
      side: null, cut: null, row: props.add((s) => { for (let i = 0; i < 13; i++) { const x = -ROW + 0.32 + i * ((ROW * 2 - 0.64) / 12); barrel(s, x, 0.6 + (i % 3 === 1 ? 0.06 : 0), i + 20); } for (const [x, w] of [[-3, 1.3], [0.3, 1.5], [3.3, 1.2]] as const) s.box([x - w, 0.955, 0.42], [x + w, 0.985, 0.78], WOOD, { bevel: 0.006 }); }, on(0, 0), YAW),
      chair: props.add(chair), six: SIX.map(() => props.add(chair)), sword: props.add(sword), scarf: props.add(scarf), tile: props.add(tile), canvas: props.add(canvas), frame: props.add(frame, on(0, 0), YAW), poles: NEIGHBOURS.map((_, i) => props.add(pole(i !== 1))), spare: props.add((s) => { for (let i = 0; i < 5; i++) s.at([i * 0.11, 0, (i % 2) * 0.08], 0, () => pole(false)(s)); }),
    };
    things.set(t, it);
    if (!o.visit.quests.past(ID, 'swings')) it.side = await Side.make(t, {
      game: 'three-swings', data: { row: ROW, abreast: 2 }, at: on(0, 0), turn: YAW, near: 3, wears: ({ id }) => guard(id),
      shows(show, side, dt) { armed(t); swings(t, show.lines[0], dt); const c = show.things.find((x) => x.size[0] === 4); if (c) { const p = side.world({ x: CANVAS.x, y: 0, z: CANVAS.z }); it.canvas.position.set(p.x, p.y + Math.max(0.32, c.at.y), p.z); } },
    });
  },
  sets(t, step) {
    const it = things.get(t)!, { cast, o } = t, { quests } = o.visit, waits = step === null && quests.open(t.quest); hides(it); cast.hide(...ALL); if (step === null || step === 'swings') t.scene(null);
    // before: he sits in the middle of the road, and she is behind the barrels
    if (waits || step === 'barrel') { shut(it, true); at(it.chair, CHOR, NORTH); cast.put('mr-chor', { ...CHOR, facing: NORTH, sits: 0.46 }); cast.put('chor-daughter', { ...on(-3.4, 2), facing: EAST }); armed(t); return; }
    if (step === 'swings') { shut(it, true); at(it.chair, SEAT, WEST); cast.put('mr-chor', { ...CHOR, facing: NORTH }); cast.put('chor-daughter', { ...on(-4, 2.9), facing: NORTH }); armed(t); return; }
    if (t.cast.made('mr-chor')) t.cast.get('mr-chor').st.action = null; it.cut = null;
    if (step === 'chor') { chairs(t); return; }
    if (step === 'told') { chairs(t); lane(t, [[3, -2.4, WEST], [-2.6, -2.6, EAST], [2.4, -4.4, SOUTH]]); cast.put('mr-chor', { ...CHOR, facing: NORTH }); return; }
    if (quests.done(ID) || quests.late(ID)) later(t);
  },
  acts: { swings: (t) => things.get(t)!.side!.act() }, after,
  end(t) { things.get(t)?.side?.stop?.(); },
};
