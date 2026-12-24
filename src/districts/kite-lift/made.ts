// What only the washers' lift has: its landing at the road, the two frames and the cable between them, washing in rows on the terrace, and the cage itself.
import type { Solid } from '../../core/place';
import { lanterns } from '../../look/doors/fronts';
import type { Block } from '../../look/kit/block';
import { Shape, type Paint } from '../../look/parts/shape';
import { GOLD, RED, WARM } from '../quarter';
import { CAGE, FOOT, GATE, HEAD, LOW, SILL, TERRACE } from './where';

const IRON: Paint = { scan: 'metal-green', tint: [.3, .42, .38], wet: .7, grime: .7 }, BOARDS: Paint = { scan: 'wood-planks', tint: [.8, .64, .46], wet: .4, grime: .6 }, UNDER: Paint = { scan: 'concrete-stained', tint: [.62, .58, .54], wet: .6, grime: 1 };
/** the washing on the terrace: rows from post to post, with ways of 2 m and more between them */
export const ROWS = [[165.6, -95.2, 172.6, -95.2], [165.6, -92.4, 172.6, -92.4], [178.8, -89.4, 184.4, -89.4]] as const, POST = 2.3;
/** a frame over a stop: two legs, a beam, and the wheel the cable runs over */
function frame(s: Shape, { x, y, z }: { x: number; y: number; z: number }, along: 'x' | 'z'): void {
  const top = y + CAGE.cable + .5, w = CAGE.half + .45, legs = along === 'z' ? [[x - w, z], [x + w, z]] as const : [[x, z - w], [x, z + w]] as const;
  for (const [a, b] of legs) { s.tube([[a, y - 1.6, b], [a, top, b]], .11, RED, 8, true); s.box([a - .17, y - .1, b - .17], [a + .17, y + .5, b + .17], GOLD, { bevel: .02 }); }
  s.tube([[legs[0][0], top, legs[0][1]], [legs[1][0], top, legs[1][1]]], .1, RED, 8, true); s.tube(along === 'z' ? [[x, y + CAGE.cable, z - .09], [x, y + CAGE.cable, z + .09]] : [[x - .09, y + CAGE.cable, z], [x + .09, y + CAGE.cable, z]], .34, IRON, 14, true);
  lanterns(s, [legs[0][0], top - .15, legs[0][1]], [legs[1][0], top - .15, legs[1][1]], { seed: 77, count: 3 });
}
export function more(b: Block): void {
  const s = b.walls, { x0, x1, z0, z1 } = SILL, t = TERRACE;
  // below: boards from the road's railing out to the cage, a rail on both sides, a post with a lamp
  s.box([x0, LOW - .16, z0], [x1, LOW, z1], BOARDS, { bevel: .01 }); for (const z of [z0 + .06, z1 - .06]) { for (const y of [.55, 1.08]) s.tube([[x0, LOW + y, z], [x1 - .6, LOW + y, z]], .03, RED, 6, true); for (const x of [x0 + .05, (x0 + x1) / 2, x1 - .6]) s.tube([[x, LOW - .1, z], [x, LOW + 1.08, z]], .03, RED, 6); s.tube([[x0 + .3, LOW - .1, z], [x1, LOW - 2.6, z]], .06, IRON, 6); }
  s.lamp({ at: [x1 - .4, LOW + 3.2, z0 + .1], colour: WARM, power: 30, reach: 9, kind: 'lamp' }); frame(s, { ...FOOT, z: FOOT.z + CAGE.half + .25 }, 'z'); s.lamp({ at: [FOOT.x, LOW + 3.3, FOOT.z + 1.7], colour: WARM, power: 22, reach: 8, kind: 'lamp' });
  // above: its frame, the terrace's beams, and the ties that hold it to the cliff
  frame(s, { ...HEAD, z: HEAD.z - CAGE.half - .3 }, 'z'); s.lamp({ at: [HEAD.x, HEAD.y + 3.2, HEAD.z - 2.2], colour: WARM, power: 30, reach: 10, kind: 'lamp' });
  s.box([t.x0 + .1, HEAD.y - .7, t.z0], [t.x1 - .1, HEAD.y - .06, t.z1 - .1], UNDER, { skip: 'Y' }); for (let x = t.x0 + 2; x < t.x1; x += 4.75) { s.box([x - .22, HEAD.y - 1.4, t.z0], [x + .22, HEAD.y - .7, t.z1 - .2], IRON, { skip: 'Y' }); s.tube([[x, HEAD.y - 1.2, t.z1 - .6], [x, HEAD.y - 9, t.z0 - .4]], .12, IRON, 6); }
  // the cable
  s.tube([[FOOT.x, FOOT.y + CAGE.cable + .34, FOOT.z + CAGE.half + .25], [HEAD.x, HEAD.y + CAGE.cable + .34, HEAD.z - CAGE.half - .3]], .035, IRON, 5); s.tube([[FOOT.x + .3, FOOT.y + CAGE.cable, FOOT.z + CAGE.half + .25], [HEAD.x + .3, HEAD.y + CAGE.cable, HEAD.z - CAGE.half - .3]], .02, IRON, 4);
  for (const [i, [ax, az, bx, bz]] of ROWS.entries()) { for (const [x, z] of [[ax, az], [bx, bz]] as const) s.tube([[x, HEAD.y, z], [x, HEAD.y + POST + .1, z]], .045, BOARDS, 6, true); for (const k of [0, 1]) b.draw('line', [ax, HEAD.y + POST - k * .02, az + k * .02], 0, { seed: 510 + i * 11 + k, to: [bx - ax, 0, bz - az] }); }
}
export const also = (): Solid[] => [
  { tone: 'floor', x: (SILL.x0 + SILL.x1) / 2, y: LOW - .1, z: (SILL.z0 + SILL.z1) / 2, hx: (SILL.x1 - SILL.x0) / 2, hy: .1, hz: (SILL.z1 - SILL.z0) / 2 },
  // (as high as a cage's side: over them there is nothing but the gorge)
  ...[SILL.z0 + .03, SILL.z1 - .03].map((z): Solid => ({ tone: 'wall', x: (SILL.x0 + SILL.x1) / 2 - .3, y: LOW + 1.35, z, hx: (SILL.x1 - SILL.x0) / 2 - .3, hy: 1.35, hz: .04 })),
  ...ROWS.flatMap(([ax, az, bx, bz]) => [[ax, az], [bx, bz]].map(([x, z]): Solid => ({ tone: 'wall', x: x!, y: HEAD.y + POST / 2, z: z!, hx: .07, hy: POST / 2, hz: .07 }))),
];
/** the cage, its floor's middle at zero: boards, bars, a roof one sees through, a lamp. Open towards +x (the road) and -z (the terrace), where its doors are */
export function cage(): Shape {
  const s = new Shape(), h = CAGE.half, top = CAGE.high; s.box([-h, -.14, -h], [h, 0, h], BOARDS, { bevel: .01 }); s.box([-h - .03, -.24, -h - .03], [h + .03, -.14, h + .03], IRON);
  for (const x of [-h, h]) for (const z of [-h, h]) s.tube([[x, -.1, z], [x, top, z]], .05, RED, 6, true); for (const y of [1.05, top]) { s.tube([[-h, y, -h], [-h, y, h], [h, y, h]], .035, RED, 6); if (y === top) s.tube([[-h, y, -h], [h, y, -h], [h, y, h]], .035, RED, 6); }
  for (let i = 1; i < 8; i++) { const k = -h + i * h / 4; s.tube([[-h, 0, k], [-h, top, k]], .014, IRON, 4); s.tube([[k, 0, h], [k, top, h]], .014, IRON, 4); if (i % 2) s.tube([[k, top, -h], [k, top, h]], .018, IRON, 4); }
  s.tube([[-h, top, -h], [0, CAGE.cable, 0], [h, top, h]], .04, IRON, 6); s.tube([[h, top, -h], [0, CAGE.cable, 0], [-h, top, h]], .04, IRON, 6); s.tube([[0, CAGE.cable - .15, 0], [0, CAGE.cable + .3, 0]], .09, GOLD, 8, true); return s;
}
/** one of its doors, bars again; its middle at the floor, as wide as the cage, along x. It goes up out of the way */
export function door(): Shape { const s = new Shape(), h = CAGE.half - .08; for (const y of [.06, 1.05, 2.2]) s.tube([[-h, y, 0], [h, y, 0]], .028, GOLD, 6); for (let i = 0; i <= 8; i++) { const x = -h + i * h / 4; s.tube([[x, .06, 0], [x, 2.2, 0]], .014, IRON, 4); } return s; }
/** the gates of its two landings: their middle, half their size, and which stop */
export const GATES = [{ x: FOOT.x + GATE, y: LOW + 1.35, z: FOOT.z, hx: .04, hy: 1.35, hz: 1 }, { x: HEAD.x, y: HEAD.y + 1.35, z: HEAD.z - GATE, hx: GATE + .1, hy: 1.35, hz: .04 }] as const;
