// The Gauge's bridge, 47 m from Hum Street's landing to the arch in the tower. The carts run over it on a track of worn planks, and beside them, between yellow
// lines, the thick cables that feed the street. In its middle the contractors are putting up a gate: one leaf hangs, the other lies on trestles.
// Its own metres: x away from the landing, z to the side, y up from the city's deck, which had neither rail nor lamp.
import * as THREE from 'three/webgpu';
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { cloth } from '../../look/things/make';
import { edge } from '../../zone/city/edges';
import { BRIDGE, CART, CRATES, GATE, LONG, TROLLEY, TURNED, UP, over } from './bridge-where';
import { BLACK, COLD, GREY, INOX, IRON, PLANK, RUBBER, RUST, STEEL, WARM, WORN_INOX, YELLOW, can, coil, edgeRail, live, liveRow, p, plain, wire, workLamp } from './made';
import { teaCart } from './tea';

const { from, to, half } = BRIDGE, MESH: Paint = plain([.2, .21, .21], { metal: .8, wet: .4 }), BAG: Paint = plain([.34, .31, .25], { grime: .9 }), CARD: Paint = plain([.62, .58, .46], { grime: .6, wet: .3 }), RED: Paint = plain([.5, .045, .025], { grime: .5, wet: .4 });
/** from here on the tower's own walls stand to both sides */
const ARCH = 20.2, PORTALS = [-11, 13] as const, LAMPS = [[-15.5, 1], [-5.5, -1], [7.5, 1], [17.5, -1], [25.8, 1]] as const;

/** one leaf of the gate, from its hinge along +x: a frame of pipe, bars, and mesh behind them */
function leaf(s: Shape, wide: number, high: number): void {
  for (const y of [.1, high * .52, high]) s.tube([[0, y, 0], [wide, y, 0]], .028, STEEL, 7); for (const x of [0, wide]) s.tube([[x, .1, 0], [x, high, 0]], .032, STEEL, 7); s.tube([[0, .1, 0], [wide, high * .52, 0]], .018, STEEL, 6);
  for (let x = .13; x < wide - .05; x += .13) s.tube([[x, .1, 0], [x, high, 0]], .009, INOX, 4); for (let y = .24; y < high; y += .14) s.tube([[0, y, -.012], [wide, y, -.012]], .004, MESH, 3);
}
/** a number as they paint it on everything: 14, in strokes */
const fourteen = (s: Shape, q: number, paint: Paint): void => { const bar = (x0: number, y0: number, x1: number, y1: number): void => s.box([x0 * q, y0 * q, 0], [x1 * q, y1 * q, .004], paint, { skip: 'z' }); bar(0, 0, .16, 1); bar(-.14, .74, 0, .9); bar(.62, 0, .78, 1); bar(.3, .3, .92, .45); bar(.3, .45, .44, 1); };

function gate(s: Shape): void {
  const r = dice(614), z = half - .1;
  for (const k of [-1, 1]) { s.box([-.09, 0, k * z - .09], [.09, k < 0 ? 3.5 : 2.7, k * z + .09], STEEL, { bevel: .01 }); s.box([-.2, 0, k * z - .2], [.2, .03, k * z + .2], IRON); for (const q of [-1, 1]) s.tube([[q * .75, .02, k * z], [0, 1.5, k * z]], .024, IRON, 6); }
  // (the beam over it is half there)
  s.box([-.08, 3.36, -z], [.08, 3.5, .35], STEEL, { bevel: .01 }); s.tube([[0, 3.4, .3], [0, 2.95, .34], [.05, 2.5, .3]], .012, RUBBER, 5);
  s.at([.02, 3.52, -1.5], -90, () => { s.box([-.02, 0, -.02], [1, .56, 0], CARD, { bevel: .006 }); /* (from behind one sees the planks it is nailed to) */ s.box([-.02, .005, -.026], [1, .555, -.021], PLANK); for (const x of [.12, .82]) s.box([x, -.14, -.06], [x + .07, .54, -.026], PLANK, { bevel: .006 }); s.at([.22, .08, 0], 0, () => fourteen(s, .42, RED)); });
  s.at([0, .02, -z + .12], 18, () => leaf(s, 2.05, 2.75));
  // the other leaf lies on two trestles, a tin of paint and a brush on it
  s.at([3.1, .78, -1.7], 0, () => { s.at([0, 0, 0], 4, () => { for (const x of [.35, 1.75]) { s.box([x - .04, -.08, -.62], [x + .04, 0, .74], PLANK); for (const q of [-.5, .62]) for (const k of [-1, 1]) s.tube([[x, -.04, q], [x + k * .2, -.77, q]], .02, PLANK, 5); } for (const q of [-.5, .1, .66]) s.tube([[.05, .03, q], [2.1, .03, q]], .028, STEEL, 7); for (const x of [.05, 2.1]) s.tube([[x, .03, -.5], [x, .03, .66]], .032, STEEL, 7); for (let x = .18; x < 2.05; x += .13) s.tube([[x, .03, -.5], [x, .03, .66]], .009, INOX, 4); can(s, [1.2, .06, .2], .075, .16, RED, 12, plain([.5, .05, .03], { wet: .9 })); }); });
  // what they brought: posts in a stack, mesh in rolls, cement, a drum, a box of locks, a chair
  for (let i = 0; i < 9; i++) s.tube([[-6.4 + r() * .16, .04 + Math.floor(i / 4) * .07, 1.42 + (i % 4) * .08], [-3.7 + r() * .16, .04 + Math.floor(i / 4) * .07, 1.4 + (i % 4) * .08]], .032, i % 3 ? STEEL : RUST, 6, true);
  for (const [x, o, q] of [[5.9, 1.75, .3], [6.6, 1.9, .26]] as const) { can(s, [x, 0, o], q, 1.25, MESH, 16, BLACK); for (let y = .1; y < 1.25; y += .13) s.tube(Array.from({ length: 13 }, (_, i): V3 => [x + Math.cos(i / 12 * 6.2832) * (q + .006), y, o + Math.sin(i / 12 * 6.2832) * (q + .006)]), .006, INOX, 3); }
  for (const [x, y, o, turn] of [[-2.4, 0, -1.9, 6], [-2.95, 0, -1.86, -8], [-2.65, .15, -1.9, 2]] as const) s.at([x, y, o], turn, () => s.box([-.27, 0, -.19], [.27, .15, .19], BAG, { bevel: .05 }));
  s.box([1.1, 0, 1.75], [1.7, .34, 2.15], RED, { bevel: .015 }); s.box([1.08, .3, 1.73], [1.72, .36, 2.17], RED, { bevel: .01 }); for (let i = 0; i < 5; i++) { can(s, [1.18 + i * .1, .36, 1.9 + (i % 2) * .08], .03, .045, i % 2 ? INOX : WORN_INOX, 8); }
  coil(s, [-1.4, .03, 1.85], .26, RUBBER);
  // a plank on two tins across the way, striped, and the cold lamp they work by at night
  s.at([-1.6, 0, -.2], -90, () => { for (const x of [-.7, .7]) can(s, [x, 0, 0], .16, .62, GREY, 12); for (let i = 0; i < 9; i++) s.box([-.9 + i * .2, .62, -.09], [-.7 + i * .2, .68, .09], i % 2 ? YELLOW : BLACK); });
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.2832; s.tube([[4.6, 1.9, 2.05], [4.6 + Math.cos(a) * .42, .02, 2.05 + Math.sin(a) * .3]], .016, IRON, 5); } s.box([4.42, 1.88, 1.93], [4.78, 2.12, 2.08], BLACK, { bevel: .01 }); s.box([4.45, 1.91, 1.92], [4.75, 2.09, 1.931], plain([.75, .92, 1], { glow: 1 })); s.lamp({ at: [4.4, 2, 1.5], colour: [1, .82, .58], power: 17, reach: 8, kind: 'lamp' });
}
/** oilcloth over whatever stands `long` by `deep` by `high`, roped down: it hangs in folds at the sides and is drawn in at the foot */
function tarpaulin(s: Shape, long: number, deep: number, high: number, paint: Paint): void {
  const side = high * .86, all = side * 2 + deep + .06; cloth(s, (u, v): V3 => {
    const x = (u - .5) * (long + .08), q = v * all, fold = Math.sin(u * 31 + Math.sin(v * 7) * 2) * .5 + Math.sin(u * 13 + 1) * .5; if (q < side) { const down = 1 - q / side; return [x, high - down * side, deep / 2 + .03 + down * (.03 + fold * .045)]; }
    if (q > all - side) { const down = 1 - (all - q) / side; return [x, high - down * side, -deep / 2 - .03 - down * (.03 + fold * .045)]; }
    const t = (q - side) / (all - 2 * side); return [x, high + .012 - Math.sin(t * Math.PI) * .03 + fold * .008, (deep / 2 + .03) * (1 - 2 * t)];
  }, 34, 22, paint, { wide: long, tall: all });
  for (const x of [-long * .28, long * .26]) s.tube([[x, .06, deep / 2 + .1], [x, high * .5, deep / 2 + .085], [x, high + .02, deep / 2 + .02], [x, high + .012, 0], [x, high + .02, -deep / 2 - .02], [x, high * .5, -deep / 2 - .085], [x, .06, -deep / 2 - .1]], .009, plain([.42, .34, .2], { grime: .5 }), 5);
}
/** what is on its way over: a flat trolley on the track with motors under red oilcloth, crates and a drum of cable at the rail under teal */
function freight(s: Shape): void {
  const wood = p('wood-planks', [1.2, 1, .8], { grime: .6 }), [a, b, near, far] = TROLLEY, mid = (near + far) / 2, [c0, c1, d0, d1] = CRATES;
  for (const x of [a + .3, b - .3]) { for (const z of [-.78, .42]) s.at([x, .2, z], 0, () => { const wheel = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2); s.at([0, 0, -.025], 0, () => can(s, [0, 0, 0], .12, .05, IRON, 16, WORN_INOX), wheel); }); s.tube([[x, .2, -.78], [x, .2, .42]], .022, IRON, 6); }
  s.box([a, .29, near], [b, .35, far], RUST, { bevel: .01 }); for (let i = 0; i < 6; i++) s.box([a + .02, .35, near + .02 + i * .222], [b - .02, .39, near + .235 + i * .222], wood, { bevel: .006 }); s.tube([[a, .36, near + .12], [a - .16, .95, near + .12], [a - .16, .95, far - .12], [a, .36, far - .12]], .02, STEEL, 6);
  s.at([(a + b) / 2 + .1, .39, mid], 0, () => { s.box([-.6, 0, -.45], [.55, .5, .42], wood); tarpaulin(s, 1.25, .95, .56, plain([.56, .04, .022], { grime: .3, wet: .5 })); }); s.at([a + .22, .39, mid + .2], 0, () => coil(s, [0, .01, 0], .17, RUBBER));
  s.at([(c0 + c1) / 2 - .1, UP, (d0 + d1) / 2], 3, () => { for (const [x, w, h] of [[-.62, .6, .62], [.02, .62, .7]] as const) s.box([x, 0, -.36], [x + w, h, .36], wood, { bevel: .008 }); tarpaulin(s, 1.36, .76, .74, plain([.03, .3, .27], { grime: .3, wet: .5 })); });
  s.at([c1 + .62, UP, (d0 + d1) / 2 - .02], 0, () => { can(s, [0, 0, 0], .4, .05, wood, 20); can(s, [0, .05, 0], .27, .5, RUBBER, 18); can(s, [0, .55, 0], .4, .05, wood, 20); for (let i = 0; i < 6; i++) s.tube(Array.from({ length: 15 }, (_, j): V3 => [Math.cos(j / 14 * 6.2832) * .285, .1 + i * .08, Math.sin(j / 14 * 6.2832) * .285]), .034, RUBBER, 5); });
}


export function bridge(b: Block, wet: Shape): void {
  const s = b.walls, r = dice(47), long = to - from;
  // the deck: slabs along both sides, planks with the track between them, and the row that is live
  for (const [a, c, wide] of [[-half - .1, -1.28, 1.1], [.92, half + .1, 1.24]] as const) for (let x = c > 0 ? from - 1.7 : from; x < to; x += wide) { const k = .74 + r() * .26, e = Math.min(to, x + wide) - .012; wet.quad([x, UP, c], [e, UP, c], [e, UP, a], [x, UP, a], { ...p(r() < .5 ? 'concrete-stained' : 'concrete-cast', [1.5 * k, 1.36 * k, 1.16 * k]), wet: .12 + r() * .3, grime: .35 + r() * .4 }, { u0: r() * 3, v0: r() * 3 }); }
  for (let x = from; x < to; x += .27) { const k = .85 + r() * .55, z0 = -1.27 - r() * .05, z1 = .9 + r() * .06; s.box([x, -.01, z0], [x + .255, UP + .003 + r() * .012, z1], p('wood-planks', [1.15 * k, .98 * k, .82 * k], { grime: .7, wet: .3 }), { bevel: .006, skip: 'y' }); }
  for (const z of [-.78, .42]) { s.box([from, .02, z - .03], [to, .075, z + .03], RUST); s.box([from, .075, z - .018], [to, .082, z + .018], INOX); for (let x = from + .4; x < to; x += 1.08) for (const k of [-1, 1]) s.box([x - .05, .03, z + k * .055 - .025], [x + .05, .052, z + k * .055 + .025], IRON); }
  s.at([from, UP - .008, 1.52], 0, () => wet.at([from, UP - .008, 1.52], 0, () => liveRow(wet, s, long, .42)));
  // (it comes in at a slant: a tread plate lies over the joint with the landing, and on the long side the rail goes on to the landing's own)
  const slant = (o: number): number => -20.64 - .421 * o; wet.quad([slant(2.5), UP + .012, 2.5], [slant(2.5) + 1.3, UP + .012, 2.5], [slant(-2.5) + 1.3, UP + .012, -2.5], [slant(-2.5), UP + .012, -2.5], p('metal-sheet', [.8, .8, .84], { wet: .6, grime: .7 })); s.at([LONG, 0, half], 0, () => edgeRail(s, from - LONG, 4));
  // the rails, in lengths, each with other sheets of tin; under them the thick cables on brackets
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) s.at([from + i * (ARCH - from) / 4, 0, k * half], 0, () => edgeRail(s, (ARCH - from) / 4, 3 + i * 2 + k)); for (let i = 0; i < 3; i++) for (let j = 0; j < 9; j++) { const x = from + j * long / 9; wire(s, [x, -.12 - i * .13, half + .16], [x + long / 9, -.12 - i * .13, half + .16], .05 + r() * .05, .045, RUBBER, 5); if (!i) s.box([x - .03, -.5, half + .06], [x + .03, 0, half + .24], IRON); }
  // over his head the feeders go from the tower to the landing's frame, over two portals
  for (const x of PORTALS) { for (const k of [-1, 1]) { s.box([x - .09, -.3, k * (half + .16) - .09], [x + .09, 5.3, k * (half + .16) + .09], RUST, { bevel: .015 }); s.tube([[x, 4.3, k * (half + .1)], [x, 5.2, k * (half - .9)]], .035, IRON, 6); } s.box([x - .1, 5.16, -half - .3], [x + .1, 5.36, half + .3], RUST, { bevel: .015 }); for (const z of [-1.5, 0, 1.5]) live(s, [x, 5.36, z], z === 0); }
  const hangs = [from - .4, ...PORTALS, to + .6]; for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) { const q = i % 3 ? .03 : .05, z = -1.6 + i * .53; wire(s, [hangs[j]!, j ? 5.46 : 5.3, z], [hangs[j + 1]!, j < 2 ? 5.46 : 6.1, z], .5 + (i * 5 % 4) * .16, q, RUBBER, 14); }
  for (const [x, k] of LAMPS) { const z = k * (half - .06); s.tube([[x, 0, z], [x, 3.2, z], [x, 3.42, z - k * .16], [x, 3.46, z - k * .85]], .034, IRON, 7); s.box([x - .08, .9, z - .1], [x + .08, 1.2, z + .02], GREY, { bevel: .01 }); workLamp(s, [x, 3.46, z - k * .85], .3, { power: 36, reach: 9, q: .24, colour: WARM }); }
  s.at([GATE, .02, 0], 0, () => gate(s)); freight(s); teaCart(s);
}

const solid = (t0: number, t1: number, high: number, o0: number, o1: number): Solid => { const [x, y, z] = over((t0 + t1) / 2, (o0 + o1) / 2, high / 2); return { tone: 'wall', x, y, z, hx: (t1 - t0) / 2, hy: high / 2, hz: (o1 - o0) / 2, rot: TURNED }; };
/** the rails, what stands round the gate, and over the rails the unseen edges. (The hung leaf stands open along the rail) */
export const bridgeSolids = (): Solid[] => {
  const g = GATE, side = (k: 1 | -1): Solid => { const t0 = k > 0 ? LONG : from, [x, y, z] = over((t0 + to) / 2, k * half, 1.12); return edge([x, y, z, (to - t0) / 2, 8, BRIDGE.turn + (k > 0 ? 0 : 180)]); };
  return [{ ...solid(from, to, UP, -half, half), y: BRIDGE.at[1] + UP - .1, hy: .1 }, solid(LONG, to, 1.12, half - .04, half + .06), solid(from, to, 1.12, -half - .06, -half + .04), solid(g - .1, g + .1, 3.5, half - .25, half), solid(g - .1, g + .1, 3.5, -half, -half + .25), solid(g + 3.1, g + 5.3, .84, -2.3, -1),
    solid(g + 5.6, g + 6.9, 1.25, 1.45, half), solid(g - 3.25, g - 2.1, .3, -2.1, -1.65), solid(g + 1.1, g + 1.7, .36, 1.7, half), solid(g - 1.75, g - 1.45, .68, -1.15, .75), solid(TROLLEY[0], TROLLEY[1], .95, TROLLEY[2], TROLLEY[3]), solid(CRATES[0], CRATES[1] + 1.02, .72, CRATES[2], CRATES[3]), solid(CART.from, CART.to, .95, CART.near, CART.far), side(1), side(-1)];
};
