// What only the dyers' lift has: the boards at the hall's edge, the gallows over the shaft and the ropes in it with lanterns all the way down, the wall behind the cage, and the cage itself.
import type { Solid } from '../../core/place';
import { lanterns } from '../../look/doors/fronts';
import type { Block } from '../../look/kit/block';
import { Shape, type Paint } from '../../look/parts/shape';
import { GOLD, RED, WARM } from '../quarter';
import { CAGE, DOOR, FOOT, GAP, GATE, HEAD, HIGH, LOW, QUAY, SILL, Y } from './where';

const IRON: Paint = { scan: 'metal-green', tint: [.3, .42, .38], wet: .7, grime: .7 }, BOARDS: Paint = { scan: 'wood-planks', tint: [.8, .64, .46], wet: .5, grime: .6 }, WALL: Paint = { scan: 'concrete-stained', tint: [.66, .6, .54], wet: .6, grime: 1 }, ROOF: Paint = { scan: 'roof-tiles', tint: [.4, .46, .44], wet: .6, grime: .8 };
/** the houses' ends where the cage goes down between them */ export const NICHE = [106.2, 111.2] as const;
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tone: Solid['tone'] = 'wall'): Solid => ({ tone, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
/** what stands behind the quay's western houses and its southern end: seen from the cage, from above */
const BACK = [box(-43.1, QUAY.west - .06, Y, QUAY.top, 112.4, 129.6), box(QUAY.west - .06, QUAY.east + .5, Y, QUAY.top, QUAY.z1 + .06, 129.6)] as const, BEHIND = box(QUAY.east, QUAY.east + .4, Y, QUAY.top, NICHE[0], NICHE[1]);
export function more(b: Block): void {
  const s = b.walls, { x, z } = FOOT, w = CAGE.half + .45, [a, c] = GAP;
  for (const q of [...BACK, BEHIND]) s.box([q.x - q.hx, q.y - q.hy, q.z - q.hz], [q.x + q.hx, q.y + q.hy, q.z + q.hz], WALL, { skip: 'y' }); for (const q of BACK) s.box([q.x - q.hx - .15, QUAY.top, q.z - q.hz - .15], [q.x + q.hx + .15, QUAY.top + .22, q.z + q.hz + .15], ROOF, { bevel: .03 });
  // above: boards from the hall's edge to the cage, a rail on both sides, and what holds them
  s.box([SILL.x0, HIGH - .18, a], [SILL.x1, HIGH - .01, c], BOARDS, { bevel: .01 }); for (const e of [a + .06, c - .06]) { for (const y of [.55, 1.08]) s.tube([[SILL.x0, HIGH + y, e], [SILL.x1, HIGH + y, e]], .03, RED, 6, true); for (const p of [SILL.x0 + .05, SILL.x1 - .1]) s.tube([[p, HIGH - .1, e], [p, HIGH + 1.08, e]], .03, RED, 6); s.tube([[SILL.x0 + .1, HIGH - .15, e], [SILL.x1, HIGH - 2, e]], .06, IRON, 6); }
  // the gallows: two posts at the hall's edge, two arms out over the shaft, the beam with the wheel, and struts under the arms
  const top = HIGH + CAGE.cable + .5; for (const e of [-w, w]) { s.box([-30.62, HIGH - .3, z + e - .16], [-30.3, top + .2, z + e + .16], RED, { bevel: .03 }); s.box([x - .3, top - .1, z + e - .13], [-30.3, top + .16, z + e + .13], RED, { bevel: .03 }); s.tube([[-30.5, HIGH + 2.6, z + e], [x + 1, top - .1, z + e]], .07, IRON, 6); }
  s.box([x - .16, top - .12, z - w - .3], [x + .16, top + .18, z + w + .3], RED, { bevel: .03 }); s.tube([[x - .1, top - .5, z], [x + .1, top - .5, z]], .36, IRON, 16, true); lanterns(s, [-30.9, top - .3, z - w], [-30.9, top - .3, z + w], { seed: 71, count: 4 });
  s.lamp({ at: [-31.4, HIGH + 3.3, z], colour: WARM, power: 30, reach: 10, kind: 'lamp' });
  // the ropes it hangs and runs on, held to the city every 15 m by an iron with lanterns
  for (const e of [-w, w]) s.tube([[x, Y, z + e], [x, top, z + e]], .035, IRON, 5); s.tube([[x + .3, Y, z - w], [x + .3, top - .5, z - w]], .025, IRON, 4);
  for (let y = 82, i = 0; y < HIGH - 8; y += 15, i++) { for (const e of [-w, w]) s.tube([[x, y, z + e], [-30.4, y, z + e]], .05, IRON, 6); lanterns(s, [-31.4, y - .1, z - w], [-31.4, y - .1, z + w], { seed: 80 + i, count: 3 }); if (i % 2) s.lamp({ at: [-32, y - .8, z], colour: WARM, power: 18, reach: 9, kind: 'lamp' }); }
  // below: two posts and a beam with lanterns before the cage, and stops of timber under it
  for (const e of [-w, w]) { s.box([x - GATE - .16, Y, z + e - .16], [x - GATE + .16, Y + 3.9, z + e + .16], RED, { bevel: .03 }); s.box([x - GATE - .24, Y, z + e - .24], [x - GATE + .24, Y + .5, z + e + .24], GOLD, { bevel: .03 }); }
  s.box([x - GATE - .13, Y + 3.7, z - w - .5], [x - GATE + .13, Y + 3.95, z + w + .5], RED, { bevel: .03 }); lanterns(s, [x - GATE - .2, Y + 3.6, z - w], [x - GATE - .2, Y + 3.6, z + w], { seed: 73, count: 4 }); s.lamp({ at: [x - GATE - .6, Y + 3.2, z], colour: WARM, power: 26, reach: 9, kind: 'lamp' });
  // the gate to the river bank: two posts, a beam, to the bank the board of the market, and to the quay where one gets to
  const [[gx, g0], [hx, g1]] = DOOR; for (const [q, r] of [[gx, g0], [hx, g1]] as const) s.box([q - .13, Y - .05, r - .13], [q + .13, Y + 3.3, r + .13], RED, { bevel: .03 }); s.box([gx - .12, Y + 3.1, g0 - .3], [hx + .12, Y + 3.34, g1 + .3], RED, { bevel: .03 }); s.lamp({ at: [gx - .7, Y + 3, (g0 + g1) / 2], colour: WARM, power: 24, reach: 8, kind: 'lamp' });
  s.at([gx - .16, 0, (g0 + g1) / 2], -90, () => { b.draw('board', [0, Y + 2.72, 0], 0, { seed: 76, wide: 2.3, high: .6, sign: 'night-market', open: true }); });
  s.at([gx + .2, 0, (g0 + g1) / 2], 90, () => { b.draw('board', [-.66, Y + 2.74, 0], 0, { seed: 78, wide: 1.25, high: .5, sign: 'riverside', open: true }); b.draw('board', [.66, Y + 2.74, 0], 0, { seed: 79, wide: 1.25, high: .5, sign: 'foundry', open: true }); });
  // the boards that say where it goes: above to the river and the Foundry, below to the market
  s.at([-30.2, 0, z], 90, () => { b.draw('board', [-1.05, HIGH + 3.2, 0], 0, { seed: 74, wide: 1.95, high: .7, sign: 'riverside', open: true }); b.draw('board', [1.05, HIGH + 3.2, 0], 0, { seed: 77, wide: 1.95, high: .7, sign: 'foundry', open: true }); }); s.at([x - GATE - .16, 0, z], -90, () => { b.draw('board', [0, Y + 3.25, 0], 0, { seed: 75, wide: 2.8, high: .7, sign: 'night-market', open: true }); });
}
export const also = (): Solid[] => {
  const { x, z } = FOOT, w = CAGE.half + .45, [a, c] = GAP;
  return [...BACK, BEHIND, box(SILL.x0, SILL.x1, HIGH - .22, HIGH - .02, a, c, 'floor'),
    // (as high as they are drawn: whoever leaps over them has his umbrella)
    ...[a + .03, c - .03].map((e) => box(SILL.x0, SILL.x1, HIGH, HIGH + 1.1, e - .04, e + .04)), ...[-w, w].flatMap((e) => [box(x - GATE - .2, x - GATE + .2, Y, Y + 3.9, z + e - .2, z + e + .2), /* the cage's sides below: nobody gets behind it */ box(x - GATE, QUAY.east, Y, Y + 3, z + e - .05, z + e + .05)])];
};
/** the cage, its floor's middle at zero: boards, bars, a roof one sees through, a lamp's hook. Open towards +x (the hall) and -x (the quay), where its doors are */
export function cage(): Shape {
  const s = new Shape(), h = CAGE.half, top = CAGE.high; s.box([-h, -.12, -h], [h, 0, h], BOARDS, { bevel: .01 }); s.box([-h - .03, -.2, -h - .03], [h + .03, -.12, h + .03], IRON);
  for (const x of [-h, h]) for (const z of [-h, h]) s.tube([[x, -.1, z], [x, top, z]], .05, RED, 6, true); for (const z of [-h, h]) for (const y of [1.05, top]) s.tube([[-h, y, z], [h, y, z]], .035, RED, 6); for (const x of [-h, h]) s.tube([[x, top, -h], [x, top, h]], .035, RED, 6);
  for (let i = 1; i < 8; i++) { const k = -h + i * h / 4; for (const z of [-h, h]) s.tube([[k, 0, z], [k, top, z]], .014, IRON, 4); if (i % 2) s.tube([[k, top, -h], [k, top, h]], .018, IRON, 4); }
  s.tube([[-h, top, -h], [0, CAGE.cable, 0], [h, top, h]], .04, IRON, 6); s.tube([[h, top, -h], [0, CAGE.cable, 0], [-h, top, h]], .04, IRON, 6); s.tube([[0, CAGE.cable - .15, 0], [0, CAGE.cable + .3, 0]], .09, GOLD, 8, true); return s;
}
/** one of its doors, bars again; its middle at the floor, along x. It goes up out of the way */
export function door(): Shape { const s = new Shape(), h = CAGE.half - .08; for (const y of [.06, 1.05, 2.2]) s.tube([[-h, y, 0], [h, y, 0]], .028, GOLD, 6); for (let i = 0; i <= 8; i++) { const x = -h + i * h / 4; s.tube([[x, .06, 0], [x, 2.2, 0]], .014, IRON, 4); } return s; }
/** the gates of its two landings: their middle, half their size */
export const GATES = [{ x: FOOT.x - GATE, y: LOW + 1.35, z: FOOT.z, hx: .04, hy: 1.35, hz: CAGE.half + .3 }, { x: HEAD.x + GATE, y: HIGH + 1.35, z: HEAD.z, hx: .04, hy: 1.35, hz: (GAP[1] - GAP[0]) / 2 }] as const;
