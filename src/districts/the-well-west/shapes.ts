// What the Long Line draws and reckons, in a worker while he is still somewhere else: the deck, the trestles with their two wires, what is solid.
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import { hang } from '../../look/green/washing';
import { COLD, WARM, lantern, rail } from '../../look/parts/parts';
import type { V3 } from '../../look/parts/shape';
import { P, type Paint } from '../../look/hall/paints';
import type { Drawn, Shapes } from '../../zone/city/shapes';
import { Set4 } from '../the-well/own';
import { canvas } from '../../look/green/canvas';
import { shade } from '../the-well/street';
import { AT, RAD } from '../the-well/where';
import { HARD, STOOD } from './stands';
import { BEND, DECK, LEGS, LONG, MITRE, STAIR, TRESTLES, along, onLeg, wireAt } from './where';

const turned = (deg: number): Solid['rot'] => ({ x: 0, y: Math.sin((deg * RAD) / 2), z: 0, w: Math.cos((deg * RAD) / 2) });
/** a railing: solid, and over it an unseen edge that holds him, but no rope and no umbrella. `half` long to each side, the drop on the side `yaw` looks to */
const held = (s: Set4, [x, , z]: V3, yaw: number, half: number): void => { const rot = turned(yaw); s.solids.push({ x, y: 0.6, z, hx: half, hy: 0.6, hz: 0.08, rot, tone: 'wall' } as Solid, { x, y: 3.8, z, hx: half, hy: 2.7, hz: 0.06, rot, tone: 'wall', edge: 1 } as Solid); };
/** `way`: 1 on the right of whoever walks west, -1 on the left */
function side(s: Set4, leg: 0 | 1, from: number, to: number, way: 1 | -1): void {
  const l = LEGS[leg]!, by = way * (DECK.half - 0.12), a = onLeg(l, from, by), b = onLeg(l, to, by); rail(s.shape, way > 0 ? [a, b] : [b, a]); held(s, onLeg(l, (from + to) / 2, by), l.turn - way * 90, (to - from) / 2);
}
/** by the trestle's number: where two lanterns hang */ const LIT = [0, 3, 6, 11, 14];
/** bays with canvas over them, by the trestle before them, and its colour */ const CANVAS: readonly (readonly [number, readonly [number, number, number]])[] = [[0, [0.85, 0.3, 0.12]], [2, [0.16, 0.42, 0.4]], [4, [0.8, 0.5, 0.2]], [8, [0.72, 0.2, 0.12]], [10, [0.8, 0.52, 0.22]], [13, [0.2, 0.44, 0.4]]];
/** cloths on the railings: how far along, on which side, how dyed */ const CLOTHS: readonly (readonly [number, 1 | -1, readonly [number, number, number]])[] = [[8.6, 1, [0.55, 0.075, 0.068]], [9.5, 1, [0.8, 0.72, 0.58]], [16.4, -1, [0.075, 0.24, 0.27]], [17.4, -1, [0.7, 0.36, 0.08]], [30.6, 1, [0.8, 0.72, 0.58]], [38.2, -1, [0.55, 0.075, 0.068]], [BEND + 9, 1, [0.7, 0.36, 0.08]], [BEND + 17, -1, [0.8, 0.72, 0.58]], [BEND + 23, 1, [0.075, 0.24, 0.27]], [BEND + 31, -1, [0.55, 0.075, 0.068]], [BEND + 41, 1, [0.8, 0.72, 0.58]]];
/** m from the bend that the city's piece of the second half is long; a pillar's platform carries the rest */ const BODY = 48.5;
export const shapes: Shapes = () => {
  const s = new Set4(), { shape } = s, w = DECK.half, rope: Paint = { ...P.wood, tint: [0.75, 0.55, 0.32] }, mitre = (w - 0.12) * MITRE, boards: Paint = { ...P.planks, tint: [1.25, 1, 0.76] }, posts: Paint = { ...P.wood, tint: [1.5, 1.15, 0.8] }, beams: Paint = { ...P.red, tint: [2.6, 0.72, 0.42] };
  shape.at([0, 0, 0], 0, () => {
    for (const [i, l] of LEGS.entries()) shape.at(along(l.from + l.long / 2), l.turn, () => {
      const e = w * MITRE, f = i ? 0 : e, b = i ? e : 0, h = l.long / 2; /* (`shape.at` turns `shape` alone: the paving is put in its place by itself) */ s.wet.at(along(l.from + l.long / 2), l.turn, () => s.wet.quad([-w, 0.024, h - f], [w, 0.024, h + f], [w, 0.024, -h - b], [-w, 0.024, -h + b], { ...P.wetPaving, tint: [0.66, 0.64, 0.6] }, { normal: [0, 1, 0] }));
      for (let z = -l.long / 2 + 0.4; z < l.long / 2 - 2; z += 2.05) shape.box([-1.2 + (hash2(z, 1) - 0.5) * 0.1, 0.02, z], [1.2, 0.06, z + 1.95], boards, { bevel: 0.01 });
      // Under the second half lie two slabs of the city with one and the same top, which shimmered through the paving. The card takes their look away, and this is the deck's body:
      // its slab, and on both sides a truss, for whoever sees it from below or from the side
      if (i) {
        const lead: Paint = { ...P.iron, tint: [0.66, 0.42, 0.34] }, a = -h - 0.3, b = -h + BODY, low = -4.4, n = Math.round((b - a) / 3.2), at = (k: number): number => a + ((b - a) * k) / n; shape.box([-w, -0.9, a], [w, -0.012, b], P.cast, { skip: 'Y' });
        for (const q of [-w + 0.14, w - 0.14]) { shape.box([q - 0.13, low, a], [q + 0.13, low + 0.26, b], lead); for (let k = 0; k <= n; k++) { shape.box([q - 0.09, low, at(k) - 0.09], [q + 0.09, -0.9, at(k) + 0.09], lead); if (k < n) shape.tube([[q, k % 2 ? low + 0.2 : -0.95, at(k)], [q, k % 2 ? -0.95 : low + 0.2, at(k + 1)]], 0.08, lead, 5); } }
        for (let k = 0; k <= n; k += 2) shape.box([-w + 0.14, low, at(k) - 0.1], [w - 0.14, low + 0.22, at(k) + 0.1], lead);
      }
    });
    side(s, 0, 0.1, BEND - mitre, 1); side(s, 0, 0.1, BEND + mitre, -1); side(s, 1, BEND + mitre, STAIR.m - STAIR.half, 1); side(s, 1, STAIR.m + STAIR.half, LONG, 1); side(s, 1, BEND - mitre, LONG, -1);
    // The city's two pieces of the deck meet in the middle only: on the left a wedge of 1.7 m lies open between them. Its floor
    { const turn = (LEGS[0]!.turn + LEGS[1]!.turn) / 2, a = turn * RAD, [bx, , bz] = along(BEND), at: V3 = [bx + Math.cos(a) * 2.2, 0, bz - Math.sin(a) * 2.2]; shape.at(at, turn, () => shape.box([-1.9, -1.2, -0.95], [1.88, -0.004, 0.95], P.cast, { bevel: 0.01 })); s.solids.push({ x: at[0], y: -0.3, z: at[2], hx: 1.9, hy: 0.3, hz: 0.95, rot: turned(turn), tone: 'wall' } as Solid); }
    rail(shape, [along(LONG - 0.1, -w), along(LONG - 0.1, w)]); held(s, along(LONG - 0.1), LEGS[1]!.turn, w);
    for (const [i, t] of TRESTLES.entries()) shape.at(along(t.m), t.turn, () => {
      const h = DECK.wire;
      for (const q of [-1, 1]) { shape.tube([[q * 3.45, 0, 0], [q * 2.9, h + 0.55, 0]], 0.085, posts, 7); shape.tube([[q * 2.98, h - 0.7, 0], [q * 1.9, h + 0.34, 0]], 0.05, posts, 6); shape.box([q * DECK.aside - 0.05, h, -0.12], [q * DECK.aside + 0.05, h + 0.3, 0.12], P.iron); shape.tube([[q * DECK.aside - 0.05, h + 0.04, 0], [q * DECK.aside + 0.05, h + 0.04, 0]], 0.1, P.iron, 12, true); }
      shape.box([-3.1, h + 0.3, -0.08], [3.1, h + 0.48, 0.08], beams, { bevel: 0.015 });
      // a lamp under every beam, by turns on this side and on that, and lanterns where people stop
      const q = i % 2 ? 0.7 : -0.7; shape.tube([[q, h - 0.45, 0], [q, h + 0.32, 0]], 0.008, P.black, 4); shape.at([q, h - 0.5, 0], 0, () => shade(s, i % 5 === 3 ? COLD : WARM, 30));
      if (LIT.includes(i)) for (const k of [-1, 1]) shape.at([k * 2.55, h - 0.42, 0], 0, () => lantern(shape, { size: 0.27, colour: i % 2 ? [1, 0.42, 0.1] : [1, 0.2, 0.08] }));
    });
    for (const t of TRESTLES) for (const q of [-1, 1]) { const [x, , z] = along(t.m, q * 3.4); s.solids.push({ x, y: 1.5, z, hx: 0.12, hy: 1.5, hz: 0.12, tone: 'wall' } as Solid); }
    // canvas over some of the bays, tied to the trestles' heads: there the baskets run in the dry, and the lamps have something to shine on
    for (const [i, tint] of CANVAS) { const a = TRESTLES[i]!, b = TRESTLES[i + 1]!, y = DECK.wire + 0.62; canvas(s.sails, shape, [along(a.m + 0.1, -3, y), along(b.m - 0.1, -3, y + 0.1), along(b.m - 0.1, 3, y + 0.45), along(a.m + 0.1, 3, y + 0.35)], { seed: 80 + i, sag: 0.5, tint, fine: 0.27 }); }
    // cloths over the railings, and at the far end boards from side to side, for what the thieves have there nobody is to see from the cliff
    for (const [m, way, dye] of CLOTHS) { const l = LEGS[m < BEND ? 0 : 1]!, [x, , z] = along(m, way * (DECK.half - 0.2)); s.wash.at([x, 1.1, z], l.turn - way * 90 + 180, () => hang(s.dyed(dye), 'towel', [-0.3, 0, 0], { seed: Math.round(m), near: 1, size: 0.9 })); }
    { const [x, , z] = along(LONG - 0.22); shape.at([x, 0, z], LEGS[1]!.turn, () => { for (let k = 0; k < 26; k++) { const u = -w + 0.05 + k * 0.304, tall = 3.1 + hash2(k, 5) * 0.5; shape.box([u, 0.02 + hash2(k, 6) * 0.06, -0.03], [u + 0.285, tall, 0.02], { ...P.planks, tint: hash2(k, 7) < 0.25 ? [0.5, 0.9, 0.8] : [1.1, 0.85, 0.62] }); } for (const y of [0.7, 2.5]) shape.box([-w + 0.05, y, -0.09], [w - 0.05, y + 0.12, -0.03], posts); }); s.solids.push({ x, y: 1.8, z, hx: w, hy: 1.8, hz: 0.06, rot: turned(LEGS[1]!.turn), tone: 'wall' } as Solid); }
    // both wires, and at the two ends and the bend the wheels they run round
    for (const q of [-1, 1]) { const line: V3[] = []; for (let m = 1; m <= LONG - 1; m += 1.85) line.push(along(m, q * DECK.aside, wireAt(m) + 0.12)); shape.tube(line, 0.014, P.black, 5); }
    for (const m of [1, LONG - 1]) { const [x, , z] = along(m); shape.at([x, DECK.wire + 0.12, z], 0, () => shape.tube([[0, -0.05, 0], [0, 0.05, 0]], DECK.aside, { ...P.red, tint: [0.7, 0.3, 0.2] }, 28, true)); }
    for (const q of [-1, 1]) { const [x, , z] = along(BEND, q * DECK.aside); shape.tube([[x, DECK.wire + 0.06, z], [x, DECK.wire + 0.18, z]], 0.22, P.iron, 16, true); shape.tube([[x, DECK.wire + 0.1, z], [x, DECK.wire + 0.44, z]], 0.02, rope, 5); }
  });
  for (const [name, m, by, turn, y = 0] of STOOD) { const h = HARD[name]; if (!h || y) continue; const [x, , z] = along(m, by), l = LEGS[m <= BEND ? 0 : 1]!; s.solids.push({ x, y: h[1] / 2, z, hx: h[0], hy: h[1] / 2, hz: h[2], rot: turned(l.turn + turn), tone: 'wall' } as Solid); }
  return { look: { shapes: { 'the-well-west': shape }, wet: s.wet, green: s.leaves, cloth: s.wash, sails: s.sails, lens: [] }, lamps: shape.lamps, prints: [], solids: s.light as Drawn['solids'], at: AT, ground: { solids: s.solids } };
};
