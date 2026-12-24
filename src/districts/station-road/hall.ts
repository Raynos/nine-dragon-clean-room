// Tsang's boxing hall in the rock under Station Road, and the open stair down to it. The city cuts the room out of the hill (boxing_hall() in the
// drawing's bridges.py) and leaves it bare: floor, walls, ring, steps and rails are here.
// Its frame: x runs along the road to the south, z from the cliff to the drop, y = 0 is the hall's floor.
import * as THREE from 'three/webgpu';
import type { Solid } from '../../core/place';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { BLACK, BRASS, CARD, DARK, INOX, PALE, PLANK, RED_WOOD, RUB, WOOD, between, dye, hung, p, painted, pick, plain, soft, turned, wire, worn, type RGB } from '../../look/things/make';
import { dice } from '../../look/stand/street';
import { turned as boxTurn } from './plan';

/** the cut, as the city has it (metres, in the hall's frame) */
export const HALL = { at: [184.6, 243.8, 27.1] as V3, turn: -Math.atan2(.9236, .3834) * 180 / Math.PI, x0: -9, x1: 4, z0: -4.9, z1: 2.5, high: 4.7, /** the stair: between these, from the landing up to the road */ stair: { x0: -1.6, x1: 9.5, end: -4, z0: -7.3, z1: -5.3, top: 6.4 }, door: { x0: -3.9, x1: -1.9, high: 2.6 }, windows: [-7, -2.5, 2] } as const;
const STEPS = 38, t = HALL.turn * Math.PI / 180;
/** a place in the hall, in the city's metres */
export const inHall = (x: number, y: number, z: number): { x: number; y: number; z: number } => ({ x: HALL.at[0] + Math.cos(t) * x + Math.sin(t) * z, y: HALL.at[1] + y, z: HALL.at[2] - Math.sin(t) * x + Math.cos(t) * z });
/** the rail round the open stair, up on the verge: on both long sides and behind the landing. One goes down from the south */
export const STAIR_RAIL: readonly { at: V3; turn: number; wide: number }[] = (() => {
  const { end, x1, z0, z1, top } = HALL.stair, N = 7, wide = (x1 - end - .2) / N, piece = (x: number, z: number, turn: number, w: number) => { const q = inHall(x, top, z); return { at: [q.x, q.y, q.z] as V3, turn: HALL.turn + turn, wide: w }; };
  return [...Array.from({ length: N }, (_, i) => piece(end + wide * (i + .5), z1 + .14, 0, wide)), ...Array.from({ length: N }, (_, i) => piece(end + wide * (i + .5), z0 - .14, 180, wide)), piece(end - .14, (z0 + z1) / 2, -90, z1 - z0 + .28)];
})();
/** The board over the stair's mouth, up on the road, says what is down there: nobody would look for a district's head under it. Its posts stand on the ends of the rail, which have
 *  their bodies already, and its lower edge is higher than anybody (2.6 m). Its two faces are in signs.ts */
export const GATE = { x: HALL.stair.x1 - .1, y: HALL.stair.top + 2.93, wide: 2.08, tall: .65, thick: .07 } as const;
/** the ring: its middle, half its inside, and how high its canvas and its top rope lie */
export const RING = { x: -.49, z: -1.18, half: 2.5, up: .3, rope: 1.25 } as const;

const FLOOR: Paint = { scan: 'wood-planks', tint: [.75, .6, .48], wet: .1, grime: .9 }, PLASTER: Paint = { scan: 'plaster-mossy', tint: [1.1, 1.05, .92], wet: 0, grime: .8 }, DADO: Paint = { scan: 'plaster-teal', tint: [.42, .62, .5], wet: .1, grime: .9 }, RAW: Paint = { scan: 'concrete-stained', tint: [.6, .58, .55], wet: .3, grime: 1 };
const CANVAS = p('concrete-plain', [1.5, 1.42, 1.2], { grime: .95 }), LEATHER = plain([.17, .07, .035], { wet: .55, grime: .7 }), GLOVE = plain([.3, .03, .02], { wet: .6 }), ROPES: readonly Paint[] = [plain([.62, .56, .45], { wet: .2 }), plain([.42, .04, .03], { wet: .2 }), plain([.62, .56, .45], { wet: .2 })];

function room(s: Shape): void {
  const { x0, x1, z0, z1, door, windows } = HALL, H: number = HALL.high, e = .04, HALF = .8, LOW = 1.9, TOP = 3.6;
  const wall = (a: V3, b: V3, y0: number, y1: number, paint: Paint): void => { const u: V3 = [a[0], y0, a[2]], v: V3 = [b[0], y0, b[2]]; s.quad(u, v, [v[0], y1, v[2]], [u[0], y1, u[2]], paint, { v0: y0, u0: Math.abs(a[0] - x0) + Math.abs(a[2] - z0) }); };
  const both = (a: V3, b: V3, y0 = 0, y1 = H): void => { if (y0 < 1.3) wall(a, b, y0, Math.min(1.3, y1), DADO); if (y1 > 1.3) wall(a, b, Math.max(1.3, y0), y1, PLASTER); };
  s.quad([x0, e, z1], [x1, e, z1], [x1, e, z0], [x0, e, z0], FLOOR); s.quad([x0, H - e, z0], [x1, H - e, z0], [x1, H - e, z1], [x0, H - e, z1], RAW);
  // the cliff side with its door, the two ends, and the side to the drop with its windows
  both([x0, 0, z0 + e], [door.x0, 0, z0 + e]); both([door.x1, 0, z0 + e], [x1, 0, z0 + e]); both([door.x0, 0, z0 + e], [door.x1, 0, z0 + e], door.high); both([x0 + e, 0, z1], [x0 + e, 0, z0]); both([x1 - e, 0, z0], [x1 - e, 0, z1]);
  let from: number = x1; for (const w of [...windows].reverse()) { both([from, 0, z1 - e], [w + HALF, 0, z1 - e]); both([w + HALF, 0, z1 - e], [w - HALF, 0, z1 - e], 0, LOW); both([w + HALF, 0, z1 - e], [w - HALF, 0, z1 - e], TOP, H); from = w - HALF; } both([from, 0, z1 - e], [x0, 0, z1 - e]);
  // each window is a shaft through the rock to the open drop, with bars in it
  for (const w of windows) { const a = w - HALF + .03, b = w + HALF - .03, y0 = LOW + .03, y1 = TOP - .03, z = z1 - .05, Z = 7.9; s.quad([a, y0, Z], [b, y0, Z], [b, y0, z], [a, y0, z], RAW); s.quad([a, y1, z], [b, y1, z], [b, y1, Z], [a, y1, Z], RAW); s.quad([a, y0, Z], [a, y0, z], [a, y1, z], [a, y1, Z], RAW); s.quad([b, y0, z], [b, y0, Z], [b, y1, Z], [b, y1, z], RAW); for (let i = 1; i < 7; i++) s.tube([[a + (b - a) * i / 7, y0, z + .15], [a + (b - a) * i / 7, y1, z + .15]], .012, RUB, 5); for (const y of [y0 + .5, y1 - .5]) s.tube([[a, y, z + .15], [b, y, z + .15]], .012, RUB, 5); s.box([w - HALF - .06, LOW - .08, z1 - .16], [w + HALF + .06, LOW, z1 - .02], WOOD, { bevel: .01 }); }
  // the door's frame, two steel beams and the pipes that run under the road
  for (const x of [door.x0 - .04, door.x1 + .04]) s.box([x - .07, 0, z0 - .45], [x + .07, door.high + .1, z0 + .1], RED_WOOD, { bevel: .012 }); s.box([door.x0 - .11, door.high, z0 - .45], [door.x1 + .11, door.high + .14, z0 + .1], RED_WOOD, { bevel: .012 });
  for (const x of [-5.6, 3.1]) { s.box([x - .11, H - .34, z0 + .02], [x + .11, H - .3, z1 - .02], RUB); s.box([x - .02, H - .3, z0 + .02], [x + .02, H - .06, z1 - .02], RUB); s.box([x - .11, H - .08, z0 + .02], [x + .11, H - .04, z1 - .02], RUB); }
  for (const [z, q] of [[2.2, .07], [2.02, .04], [-4.6, .05]] as const) s.tube([[x0 + .05, H - .25, z], [x1 - .05, H - .25, z]], q, DARK, 8);
}

function ring(s: Shape): void {
  const { x, z, half: h, up, rope } = RING, o = h + .32; s.box([x - o, .05, z - o], [x + o, up - .05, z + o], dye(PLANK, .6)); s.box([x - o - .02, up - .06, z - o - .02], [x + o + .02, up, z + o + .02], CANVAS, { bevel: .02 }); s.box([x - o - .55, .04, z - .7], [x - o, .15, z + .7], PLANK, { bevel: .01 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const X = x + a * (h + .16), Z = z + b * (h + .16); turned(s, [X, up, Z], [[.07, 0], [.07, .04], [.045, .06], [.045, rope + .12], [.055, rope + .14], [0, rope + .18]], a === b ? painted([.3, .04, .03]) : painted([.04, .08, .2]), 10); soft(s, [X - a * .1, up + .45, Z - b * .1], [.17, .85, .17], a === b ? GLOVE : plain([.03, .06, .2], { wet: .5 }), a * 3 + b, 8, 3); }
  for (let i = 0; i < 3; i++) { const y = up + rope - (2 - i) * .4 - .0, q = h + .04; for (const b of [-1, 1]) { wire(s, [x - q, y, z + b * q], [x + q, y, z + b * q], .03, .016, ROPES[i], 8); wire(s, [x + b * q, y, z - q], [x + b * q, y, z + q], .03, .016, ROPES[i], 8); } }
}

function goods(s: Shape): void {
  const r = dice(2424), { x0, z0, z1, high: H } = HALL;
  // the heavy bags at the north end, patched with tape
  for (const [x, z, k] of [[-7.7, .9, 1], [-6.4, 1.1, .85], [-7.6, -.9, 1.1]] as const) { const y = 1.15, l = 1.15 * k; for (const a of [0, 2.1, 4.2]) s.tube([[x + Math.cos(a) * .13, y + l, z + Math.sin(a) * .13], [x, y + l + .38, z]], .006, INOX, 4); s.tube([[x, y + l + .38, z], [x, H - .06, z]], .009, INOX, 5); turned(s, [x, y, z], [[0, 0], [.15, .01], [.18, .06], [.185, l * .5], [.175, l - .05], [.14, l], [0, l]], k > 1 ? dye(LEATHER, 1.5) : LEATHER, 16); turned(s, [x, y + l * .42, z], [[.19, 0], [.19, .13]], plain([.4, .37, .3], { grime: .6 }), 16); }
  // lockers and a bench along the end, gloves and wraps over them
  s.at([x0 + .3, 0, 0], 90, () => { for (let i = 0; i < 6; i++) { const x = -2 + i * .62 + .3, c = painted(pick(r, [[.05, .1, .09], [.06, .09, .1], [.05, .09, .06]] as RGB[]), { grime: .9 }); worn(s, [x - .3, .05, -.22], [x + .3, 1.8, .2], c, RUB, .01); for (let k = 0; k < 4; k++) s.box([x - .16, 1.5 + k * .05, .201], [x + .16, 1.515 + k * .05, .206], BLACK); s.box([x + .19, .95, .2], [x + .22, 1.07, .225], INOX, { bevel: .004 }); } worn(s, [-1.9, .42, .45], [1.5, .47, .78], PALE, WOOD, .01); for (const x of [-1.7, 1.3]) s.box([x - .03, 0, .5], [x + .03, .42, .74], RUB); });
  const glove = (at: V3, turn: number): void => s.at(at, turn, () => { soft(s, [0, -.27, 0], [.15, .24, .13], GLOVE, r() * 9, 10, 2.4); soft(s, [.08, -.2, .03], [.06, .12, .06], GLOVE, 1, 8); s.tube([[0, -.03, 0], [0, .1, 0]], .045, LEATHER, 8, true); s.tube([[0, .08, 0], [0, .2, -.02]], .004, plain([.6, .55, .45]), 3); });
  for (let i = 0; i < 5; i++) { const x = -.6 + i * .5; s.tube([[x, 1.72, z0 + .05], [x, 1.7, z0 + .14]], .01, BRASS, 5, true); if (i !== 3) { glove([x - .06, 1.5, z0 + .16], 10); glove([x + .07, 1.46, z0 + .19], -14); } else hung(s, [x - .1, x + .1], 1.7, .75, z0 + .15, plain([.55, .5, .4]), { folds: 2, seed: 4 }); }
  // the betting board in a cupboard's door: shut it is a cupboard
  s.at([-5.4, 1.05, z0 + .05], 0, () => { worn(s, [-.5, 0, 0], [.5, 1.2, .16], RED_WOOD, WOOD, .012); s.at([-.5, 0, .17], -112, () => { worn(s, [0, .02, 0], [.98, 1.18, .025], RED_WOOD, WOOD, .008); s.box([.06, .1, -.008], [.92, 1.1, 0], plain([.02, .035, .03], { grime: .8 })); for (let i = 0; i < 7; i++) for (let k = 0; k < 3; k++) s.box([.12 + k * .27, .98 - i * .125, -.0095], [.12 + k * .27 + between(r, .1, .2), 1 - i * .125, -.008], plain([.5, .5, .46])); }); for (let i = 0; i < 3; i++) s.box([-.44, .1 + i * .36, .02], [.44, .12 + i * .36, .165], WOOD); for (let i = 0; i < 7; i++) s.box([-.4 + i * .11, .12 + (i % 3) * .36, .05], [-.33 + i * .11, .3 + (i % 3) * .36, .15], CARD); });
  // a bench for the old men by the ring, with a flask, and buckets in the corners
  s.at([-4.2, 0, 1.9], 180, () => { worn(s, [-1, .4, -.17], [1, .45, .17], PLANK, PALE, .01); for (const x of [-.8, .8]) s.box([x - .04, 0, -.14], [x + .04, .4, .14], PLANK); turned(s, [.55, .45, 0], [[.05, 0], [.055, .02], [.055, .2], [.03, .25], [.03, .28], [0, .28]], painted([.3, .04, .03]), 12); });
  for (const [x, z] of [[2.7, 1.6], [-3.4, 1.7]] as const) turned(s, [x, .04, z], [[.12, 0], [.16, .28], [.15, .28], [.115, .02], [0, .02]], INOX, 14);
}

function stair(s: Shape): Solid[] {
  const { x0, x1, end, z0, z1, top } = HALL.stair, up = top / STEPS, deep = (x1 - x0) / STEPS, all: Solid[] = [], TREAD: Paint = { scan: 'paving-granite', tint: [.7, .7, .7], wet: .6, grime: .9 };
  s.quad([end, .04, z1], [x0, .04, z1], [x0, .04, z0], [end, .04, z0], TREAD);
  for (let i = 0; i < STEPS; i++) { const a = x0 + deep * i, y = up * (i + 1), more = i === STEPS - 1 ? .12 : 0; /* (the city's cut ends 0.1 m further on) */ s.quad([a, y - up, z0], [a, y - up, z1], [a, y, z1], [a, y, z0], RAW, { normal: [-1, 0, 0] }); s.box([a - .02, y - .04, z0], [a + deep + more, y, z1], TREAD, { skip: 'yXzZ' }); const c = inHall(a + (deep + more) / 2, y - .5, (z0 + z1) / 2); all.push({ ...c, hx: (deep + more) / 2, hy: .5, hz: (z1 - z0) / 2, rot: boxTurn(HALL.turn), tone: 'floor' }); }
  // its walls, and a handrail on each
  s.quad([end, 0, z0 + .03], [x1, 0, z0 + .03], [x1, top, z0 + .03], [end, top, z0 + .03], RAW); s.quad([x1, 0, z1 - .03], [HALL.door.x1, 0, z1 - .03], [HALL.door.x1, top, z1 - .03], [x1, top, z1 - .03], RAW); s.quad([HALL.door.x1, HALL.door.high, z1 - .03], [end, HALL.door.high, z1 - .03], [end, top, z1 - .03], [HALL.door.x1, top, z1 - .03], RAW); s.quad([end + .03, 0, z1], [end + .03, 0, z0], [end + .03, top, z0], [end + .03, top, z1], RAW);
  for (const z of [z0 + .1, z1 - .1]) { s.tube([[x0 - .1, .95, z], [x1 - .1, top + .95, z]], .024, BRASS, 7, true); for (let i = 0; i <= 5; i++) { const k = i / 5, x = x0 + (x1 - x0 - .3) * k; s.tube([[x, .93 + top * k, z], [x, .86 + top * k, z + (z < (z0 + z1) / 2 ? -.06 : .06)]], .01, RUB, 4); } }
  const { x: gx, y: gy, wide, tall, thick } = GATE, mid = (z0 + z1) / 2; for (const z of [z0 - .14, z1 + .14]) { s.tube([[gx, top, z], [gx, gy + tall / 2 + .12, z]], .04, RUB, 8, true); s.tube([[gx, gy + tall / 2 + .1, z], [gx, gy + tall / 2 + .17, z]], .055, BRASS, 8, true); }
  for (const y of [gy - tall / 2 + .06, gy + tall / 2 - .06]) s.tube([[gx, y, z0 - .14], [gx, y, z1 + .14]], .02, RUB, 6); s.box([gx - thick / 2, gy - tall / 2, mid - wide / 2], [gx + thick / 2, gy + tall / 2, mid + wide / 2], RED_WOOD, { bevel: .012 });
  return all;
}

export function hall(s: Shape): Solid[] {
  const all: Solid[] = []; s.at(HALL.at, HALL.turn, () => {
    room(s); ring(s); goods(s); all.push(...stair(s));
    s.lamp({ at: [RING.x, 3.2, RING.z], colour: [1, .78, .5], power: 95, reach: 9, kind: 'lamp' }); s.lamp({ at: [-6.8, 3.4, -.6], colour: [1, .7, .42], power: 26, reach: 6, kind: 'lamp' });
    // a bulb over the bags, one over the door outside, one on the stair
    for (const [x, y, z] of [[-6.8, 3.5, -.6], [-2.9, 3, -5.5], [4, 5.2, -7.1]] as V3[]) { s.tube([[x, y + .1, z], [x, y + .28, z]], .02, BLACK, 6); turned(s, [x, y - .04, z], [[0, 0], [.03, .01], [.045, .05], [.03, .1], [.018, .15]], plain([1, .74, .42], { glow: .7 }), 8); }
    s.lamp({ at: [-2.9, 2.9, -5.9], colour: [1, .72, .42], power: 24, reach: 6, kind: 'lamp' }); s.lamp({ at: [4, 5.1, -6.8], colour: [1, .72, .42], power: 20, reach: 6, kind: 'lamp' });
  });
  const put = (x0: number, x1: number, y1: number, z0: number, z1: number, y0 = 0): void => { all.push({ ...inHall((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, rot: boxTurn(HALL.turn), tone: 'floor' }); }, o = RING.half + .32;
  put(RING.x - o, RING.x + o, RING.up, RING.z - o, RING.z + o); put(RING.x - o - .55, RING.x - o, .15, RING.z - .7, RING.z + .7); put(HALL.x0, HALL.x0 + .52, 1.8, -2, 1.8); put(HALL.x0 + .72, HALL.x0 + 1.1, .47, -1.5, 1.9); put(-5.2, -3.2, .45, 1.73, 2.07);
  // (the bars of its windows: open, they let the lens out over the drop, and in a fight it looked in through them)
  for (const w of HALL.windows) put(w - .8, w + .8, 3.6, HALL.z1 - .05, HALL.z1 + .1, 1.9);
  return all;
}

/** The big lamp over the ring. `push` sets it swinging, 0 to 1: a lorry on the road above, somebody thrown on the canvas */
export function bigLamp(): { thing: THREE.Object3D; push(by: number): void; tick(dt: number): void } {
  const hang = new THREE.Group(), long = HALL.high - 3.15, at = inHall(RING.x, HALL.high - .05, RING.z), mat = (c: number, o: { emissive?: number; k?: number } = {}): THREE.MeshStandardNodeMaterial => { const m = new THREE.MeshStandardNodeMaterial({ color: c, roughness: .45, metalness: .1, side: THREE.DoubleSide }); if (o.emissive) { m.emissive.set(o.emissive); m.emissiveIntensity = o.k ?? 1; } return m; };
  const lathe = (line: readonly (readonly [number, number])[], m: THREE.Material): void => { const q = new THREE.Mesh(new THREE.LatheGeometry(line.map(([a, b]) => new THREE.Vector2(a, b)), 24), m); q.position.y = -long; hang.add(q); };
  lathe([[.55, 0], [.56, .015], [.44, .13], [.16, .27], [.08, .36], [.07, .46], [0, .47]], mat(0x123324)); lathe([[0, .25], [.15, .24], [.43, .115], [.535, .01]], mat(0xf4e6c8, { emissive: 0xffc987, k: 1.6 })); lathe([[0, -.02], [.05, 0], [.07, .06], [.05, .13], [.025, .18]], mat(0xffe2b0, { emissive: 0xffd9a0, k: 9 }));
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, long - .4, 6), mat(0x111111)); cord.position.y = -(long - .4) / 2; hang.add(cord); hang.position.set(at.x, at.y, at.z); hang.name = 'the lamp over the ring';
  let a = 0, v = 0; return { thing: hang, push(by) { v += by * .9; }, tick(dt) { const d = Math.min(dt, .05); v += (-a * 9.81 / long - v * .22) * d; a += v * d; hang.rotation.z = a; hang.rotation.x = a * .35; } };
}
