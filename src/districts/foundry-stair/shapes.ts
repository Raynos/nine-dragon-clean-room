// The shapes of the porters' stair's last piece, for a worker (src/zone/city/shapes.ts): the stair with a lamp over every landing; at its foot fences of tin, scrap, new iron and fires, and a gate.
import { lanterns } from '../../look/doors/fronts';
import type { Block } from '../../look/kit/block';
import { Shape, type Paint } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import type { Shapes } from '../../zone/city/shapes';
import { quarter } from '../quarter';
import { yardLamp } from '../station-road/along';
import { lampOver } from '../station-road/road';
import { stair } from '../station-road/stair';
import { drum, heap } from '../the-arches/scrap';
import { BARS, DRUMS, FENCE, FENCES, FLIGHTS, HEAPS, LAMPS, PIERS, POSTS, QUARTER, solids } from './plan';
import { fireScreen } from './screen';
import { GATE, LEVELS, on, Y } from './where';

const TIN: Paint = { scan: 'roof-tin', tint: [.62, .66, .66], metal: .4, wet: .6, grime: .8, turn: true }, RUST: Paint = { scan: 'metal-flaking', tint: [.82, .42, .24], metal: .2, wet: .6, grime: .8, turn: true }, TEAL: Paint = { scan: 'plaster-teal', tint: [.5, 1.05, .95], wet: .6, grime: .7 }, IRON: Paint = { scan: 'metal-flaking', tint: [.4, .4, .42], metal: .5, wet: .7, grime: .7 }, BRICK: Paint = { scan: 'tile-worn', tint: [.9, .45, .32], wet: .5, grime: .9 }, WARM: Paint = { scan: 'metal-sheet', tint: [.7, .34, .2], metal: .7, wet: .3 }, HOT: Paint = { scan: 'plain', tint: [1, .3, .06], glow: .5 };
function fence(s: Shape, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], [ix, iz]: readonly [number, number], seed: number): void {
  const r = dice(seed * 17 + 3), long = Math.hypot(bx - ax, bz - az), a = Math.atan2(-(bz - az), bx - ax), flip = Math.sin(a) * (ix - ax) + Math.cos(a) * (iz - az) < 0; s.at([(ax + bx) / 2, Y - .08, (az + bz) / 2], a * 180 / Math.PI + (flip ? 180 : 0), () => {
    for (let x = -long / 2; x < long / 2 - .02;) { const w = Math.min(.85 + r() * .4, long / 2 - x), q = r(); s.box([x, .03 + q * .06, -.03 - q * .03], [x + w - .01, FENCE - r() * .3, .02], q < .3 ? RUST : q < .5 ? TEAL : TIN, { skip: 'y' }); x += w; }
    for (const h of [.5, FENCE - .5]) s.box([-long / 2, h, .02], [long / 2, h + .07, .07], IRON); for (let k = 0, n = Math.max(1, Math.round(long / 2.4)); k <= n; k++) s.box([-long / 2 + long * k / n - .05, 0, .01], [-long / 2 + long * k / n + .05, FENCE + .08, .1], IRON, { skip: 'y' });
  });
}
/** bundles of bars on two sleepers, the newest still glowing at its ends */
const bars = (s: Shape, [x, z, turn]: (typeof BARS)[number], seed: number): void => { const d = dice(seed + 77); s.at([x, Y, z], turn, () => { for (const q of [-1, 1]) s.box([q - .08, 0, -.45], [q + .08, .14, .45], BRICK); for (let i = 0; i < 26; i++) { const row = Math.floor(i / 9), k = i % 9, l = 1.45 + d() * .2, y = .18 + row * .085, w = -.36 + k * .09 + (row % 2) * .04; s.tube([[-l, y, w], [l, y, w]], .036, WARM, 6, true); if (row === 2) s.tube([[l, y, w], [l + .03, y, w]], .036, HOT, 6, true); } for (const q of [-.7, .7]) s.box([q - .02, .13, -.42], [q + .02, .42, .42], IRON); }); };
function gate(b: Block): void {
  const s = b.walls; for (const [x, z] of PIERS) { s.box([x - .28, Y - .1, z - .28], [x + .28, Y + 3.2, z + .28], BRICK, { bevel: .03 }); s.box([x - .34, Y + 3.2, z - .34], [x + .34, Y + 3.36, z + .34], IRON, { bevel: .02 }); }
  s.box([GATE.x - .12, Y + 2.9, GATE.z0], [GATE.x + .12, Y + 3.16, GATE.z1], RUST, { bevel: .02 }); const m = (GATE.z0 + GATE.z1) / 2; b.draw('board', [GATE.x - .16, Y + 3.2, m], -90, { seed: 61, wide: 2.8, high: .8, sign: 'hardware', open: true }); b.draw('board', [GATE.x + .16, Y + 3.2, m], 90, { seed: 62, wide: 2.8, high: .8, sign: 'store', open: true });
  // over the stair's foot, for whoever comes from the Foundry
  const [x, z] = on(13.6, .4); b.draw('board', [x, Y + 3.3, z], 85, { seed: 63, wide: 2.8, high: .8, sign: 'store', open: true }); for (const q of [-1.5, 1.5]) { const [px, pz] = on(13.5, .4 + q); s.box([px - .06, Y - .05, pz - .06], [px + .06, Y + 4.1, pz + .06], RUST); }
}
const more = (b: Block): void => { gate(b); FENCES.forEach(([p, q, inside], i) => { fence(b.walls, p, q, inside, i); }); for (const q of HEAPS) heap(b.walls, q, Y); DRUMS.forEach((q, i) => { drum(b.walls, q, i + 9, Y); }); BARS.forEach((q, i) => { bars(b.walls, q, i); }); };
const made = quarter({ ...QUARTER, more });
export const { edge, stood } = made, ground = () => [...made.ground(), ...solids()];
export const shapes: Shapes = (asked) => {
  const q = made.shapes(asked), climb = new Shape(); stair(climb, FLIGHTS); for (const [x, y, z, top] of LAMPS) lampOver(climb, [x, y, z], top); for (const [l, a, b, turn] of POSTS) { const [x, z] = on(a, b); climb.at([x, LEVELS[l], z], turn, () => yardLamp(climb)); }
  for (const l of [0, 1] as const) { const y = LEVELS[l], [ax, az] = on(13.2, -5.8), [bx, bz] = on(13.2, 4.6), [mx, mz] = on(11, -.8); lanterns(climb, [ax, y + 4.2, az], [bx, y + 4.4, bz], { seed: 190 + l, count: 7 }); climb.lamp({ at: [mx, y + 3.4, mz], colour: [1, .56, .26], power: 90, reach: 10, kind: 'lamp' }); }
  fireScreen(climb, asked.phone);
  q.look.shapes['the stair to the foundry'] = climb; return { ...q, lamps: [...q.lamps, ...climb.lamps], ground: { solids: [...q.ground.solids, ...solids()] } };
};
