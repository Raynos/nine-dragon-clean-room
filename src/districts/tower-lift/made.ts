// What stands of the two ways: the winding stair with its posts, the rim's paving and the gate in the tower's wall; the frames, wheels and cable of the lift, and the cage.
import type { Solid } from '../../core/place';
import { lanterns } from '../../look/doors/fronts';
import type { Block } from '../../look/kit/block';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { GOLD, KERB, RED, STONE, WARM } from '../quarter';
import { Y as HALL } from '../round-hall/where';
import { BARS, BRIDGE, CAGE, DOOR, FOOT, GANGWAY, GATE, GRATE, HEAD, HOLE, KNEE, LEAN, LOOKS, MID, NOOK, OUTSIDE, BESIDE, PLATE, RAD, RIM, RISE, STAIR, STREET, TURN, WALL, WAY, heightAt, on, out } from './where';

const IRON: Paint = { scan: 'metal-green', tint: [.3, .42, .38], wet: .7, grime: .7 }, TREAD: Paint = { scan: 'metal-green', tint: [.62, .7, .62], wet: .5, grime: .6 }, BOARDS: Paint = { scan: 'wood-planks', tint: [.8, .64, .46], wet: .4, grime: .6 }, PAVED: Paint = { scan: 'paving-slabs', tint: [.84, .8, .74], wet: .4, grime: .6 }, WALLS: Paint = { scan: 'concrete-stained', tint: [.62, .6, .58], wet: .4, grime: 1 }, BULB: Paint = { ...GOLD, tint: [3, 2.1, 1] };
const mid = (a: number, b: number): number => (a + b) / 2, p3 = (deg: number, r: number, y: number): V3 => { const [x, z] = on(deg, r); return [x, y, z]; };
/** the posts the stair hangs on: outside it, from the hall's floor to its head */ const POSTS = [20, 65, 110, 155, 200, 245, 290, 335] as const, POST = STAIR.r1 + .35;
/** the bare ground outside the gate */ const GROUND = 64;
/** the rail beside the stair, in stretches of so many steps */ const RUN = 6;
function stair(s: Shape): void {
  const { r0, r1, steps, from } = STAIR, wide = (r1 - r0) / 2, r = mid(r0, r1), deep = r1 * TURN * Math.PI / 180;
  for (let i = 0; i < steps; i++) s.at([MID.x, 0, MID.z], from - (i + .5) * TURN, () => { const y = HALL + (i + 1) * RISE; s.box([-deep / 2 - .03, y - .07, r - wide], [deep / 2 + .03, y, r + wide], TREAD, { skip: '' }); });
  // the two beams it lies on, and its rails: gold where the hand goes
  const line = (at: number, up: number): V3[] => Array.from({ length: steps / 3 + 1 }, (_, i) => p3(from - i * 3 * TURN, at, HALL + i * 3 * RISE + up));
  for (const at of [r0, r1]) { s.tube(line(at, -.12), .11, RED, 6, true); s.tube(line(at, 1.08), .035, GOLD, 6, true); s.tube(line(at, .58), .02, IRON, 4); for (let i = 0; i <= steps; i += 5) s.tube([p3(from - i * TURN, at, HALL + i * RISE - .1), p3(from - i * TURN, at, HALL + i * RISE + 1.08)], .024, IRON, 5); }
  for (const a of POSTS) { s.tube([p3(a, POST, HALL), p3(a, POST, RIM + 1.4)], .13, RED, 8, true); const [x, z] = on(a, POST); s.box([x - .28, HALL, z - .28], [x + .28, HALL + .35, z + .28], KERB, { skip: 'y', bevel: .03 }); for (let y = HALL + 9; y < 50; y += 12) s.tube([p3(a, POST, y), p3(Math.round((a - 11.25) / 22.5) * 22.5 + 11.25, 17.5, y - 1.2)], .05, IRON, 5); }
  // a lamp every so many steps, over the outer rail
  for (let i = 14; i < steps; i += 26) { const a = from - i * TURN, y = HALL + i * RISE, [x, z] = on(a, r1); s.tube([[x, y, z], [x, y + 2.5, z]], .03, IRON, 5); s.box([x - .12, y + 2.3, z - .12], [x + .12, y + 2.62, z + .12], BULB, { bevel: .03 }); s.lamp({ at: p3(a, r1 - .5, y + 2.4), colour: WARM, power: 24, reach: 9, kind: 'lamp' }); }
}
/** a floor along a line from the middle: from r to r */
const strip = (s: Shape, deg: number, r0: number, r1: number, half: number, top: number, thick: number, paint: Paint): void => s.at([MID.x, 0, MID.z], deg, () => s.box([-half, top - thick, r0], [half, top, r1], paint, { bevel: .015 }));
function head(s: Shape): void {
  const { a, b } = PLATE, n = 6; for (let i = 0; i < n; i++) { const from = a + (b - a) * i / n, to = a + (b - a) * (i + 1) / n; s.quad(p3(from, STAIR.r1, RIM), p3(to, STAIR.r1, RIM), p3(to, STAIR.r0, RIM), p3(from, STAIR.r0, RIM), TREAD, { normal: [0, 1, 0] }); s.quad(p3(from, STAIR.r1, RIM - .16), p3(to, STAIR.r1, RIM - .16), p3(to, STAIR.r0, RIM - .16), p3(from, STAIR.r0, RIM - .16), IRON, { normal: [0, -1, 0] }); }
  strip(s, BRIDGE.deg, BRIDGE.from, BRIDGE.to, BRIDGE.half, RIM + .004, .2, TREAD);
  const arc = (r: number, from: number, to: number, up: number): V3[] => Array.from({ length: 9 }, (_, i) => p3(from + (to - from) * i / 8, r, RIM + up));
  for (const up of [.58, 1.08]) { s.tube([...arc(STAIR.r0, a, b, up), p3(b, STAIR.r1, RIM + up)], up > 1 ? .035 : .02, up > 1 ? GOLD : IRON, 6, true); s.at([MID.x, 0, MID.z], BRIDGE.deg, () => { for (const v of [-1, 1]) s.tube([[v * BRIDGE.half, RIM + up, BRIDGE.from], [v * BRIDGE.half, RIM + up, BRIDGE.to]], up > 1 ? .035 : .02, up > 1 ? GOLD : IRON, 6, true); }); }
  // round the hole: a rail with a gap at the bridge, for whoever comes in from the river
  for (const up of [.58, 1.08]) s.tube(Array.from({ length: 41 }, (_, i) => p3(BRIDGE.deg + 9 + i * 342 / 40, 15, RIM + up)), up > 1 ? .035 : .02, up > 1 ? GOLD : IRON, 6, true); for (let i = 0; i <= 40; i++) s.tube([p3(BRIDGE.deg + 9 + i * 342 / 40, 15, 63.9), p3(BRIDGE.deg + 9 + i * 342 / 40, 15, RIM + 1.08)], .03, IRON, 5);
  for (const { deg, r0, r1, half } of WAY) strip(s, deg, r0, r1, half, RIM + (deg === BRIDGE.deg ? 0 : .003), .3, PAVED);
  strip(s, NOOK.deg, NOOK.r0, NOOK.r1, NOOK.half, RIM + .006, .3, PAVED);
  // (flat on the ground, which carries him: nothing of it is solid but the posts of the lamps, and those stand beside the way)
  OUTSIDE.slice(1).forEach(([x, z], i) => { const [x0, z0] = OUTSIDE[i]!, long = Math.hypot(x - x0, z - z0), n = Math.round(long / 1.25), turn = Math.atan2(x - x0, z - z0) / RAD; for (let k = 0; k < n; k++) for (const v of [-1, 1]) { const r = ((i * 7 + k * 3 + (v > 0 ? 5 : 0)) * 37 % 17) / 17, t = (k + .5) / n; s.at([x0 + (x - x0) * t, GROUND, z0 + (z - z0) * t], turn, () => s.box([v * .72 - .66, -.06, -long / n / 2 + .03], [v * .72 + .66 - r * .2, .035 + r * .02, long / n / 2 - .03 - r * .12], PAVED, { bevel: .015 })); } });
  for (const [x, z] of BESIDE) { s.box([x - .2, GROUND - .3, z - .2], [x + .2, GROUND + .3, z + .2], KERB, { bevel: .03 }); s.tube([[x, GROUND, z], [x, GROUND + 3, z]], .05, RED, 6); s.box([x - .17, GROUND + 2.8, z - .17], [x + .17, GROUND + 3.2, z + .17], BULB, { bevel: .04 }); s.lamp({ at: [x, GROUND + 2.6, z], colour: WARM, power: 36, reach: 11, kind: 'lamp' }); }
  const LIGHTS = [[-129.5, 16.4], [-128, 25], [-147, 24.4], [-137.6, 33], [-143.8, 41]] as const, high = (i: number): V3 => p3(LIGHTS[i]![0], LIGHTS[i]![1], RIM + 3.22); for (const [i, [a, c, many]] of ([[0, 2, 4], [2, 1, 4], [1, 3, 4], [2, 3, 5], [3, 4, 4]] as const).entries()) lanterns(s, high(a), high(c), { seed: 1410 + i, count: many });
  for (const [d, r] of LIGHTS) { const [x, z] = on(d, r); s.box([x - .2, RIM - .1, z - .2], [x + .2, RIM + .3, z + .2], KERB, { bevel: .03 }); s.tube([[x, RIM, z], [x, RIM + 3, z]], .05, RED, 6); s.box([x - .17, RIM + 2.8, z - .17], [x + .17, RIM + 3.2, z + .17], BULB, { bevel: .04 }); s.lamp({ at: [x, RIM + 2.6, z], colour: WARM, power: 36, reach: 12, kind: 'lamp' }); }
}
function gate(b: Block): void {
  const s = b.walls, { deg, r0, r1, half, top } = WALL, { half: d, high } = DOOR, y = RIM - .2; s.at([MID.x, 0, MID.z], deg, () => {
    s.box([-half, y, r0], [-d, top, r1], WALLS, { skip: 'y' }); s.box([d, y, r0], [half, top, r1], WALLS, { skip: 'y' }); s.box([-d, RIM + high, r0], [d, top, r1], WALLS, {});
    for (const [z, v] of [[r0, -1], [r1, 1]] as const) { for (const x of [-1, 1]) s.box([x * d - .3, y, z - .16], [x * d + .3, RIM + high + .2, z + .16], RED, { bevel: .03 }); s.box([-d - .7, RIM + high + .1, z - .3], [d + .7, RIM + high + .5, z + .3], GOLD, { bevel: .04 }); s.box([-d - .3, RIM + high + .5, z - .14], [d + .3, RIM + high + 1.7, z + .14], RED, { bevel: .03 }); s.lamp({ at: [0, RIM + high - .4, z + v * 1.4], colour: WARM, power: 38, reach: 11, kind: 'lamp' }); }
    s.lamp({ at: [0, RIM + high - .6, mid(r0, r1)], colour: WARM, power: 26, reach: 8, kind: 'lamp' });
  });
  const [x, z] = on(deg, r1 + .15), [ix, iz] = on(deg, r0 - .15); b.draw('board', [x, RIM + high + .62, z], deg, { seed: 1401, wide: 3.4, high: .95, sign: 'kowloon-wide', open: true }); b.draw('board', [ix, RIM + high + .62, iz], deg + 180, { seed: 1402, wide: 3.4, high: .95, sign: 'freight', open: true });
}
/** the two bars of the grating on both sides of the cage's opening: [x0, z0, x1, z1] each */
const stubs = BARS.flatMap(({ along, at, from, to }) => (along === 'x' ? [[from, HOLE.x0], [HOLE.x1, to]] : [[from, HOLE.z0], [HOLE.z1, to]]).map(([a, b]) => (along === 'x' ? [a!, at - GRATE.half, b!, at + GRATE.half] : [at - GRATE.half, a!, at + GRATE.half, b!]) as readonly [number, number, number, number]));
/** and the frame round it, which hangs in the bars beside it */ const { x0: hx0, x1: hx1, z0: hz0, z1: hz1 } = HOLE, FRAME = [[hx0 - .2, hz0 - .2, hx1 + .2, hz0], [hx0 - .2, hz1, hx1 + .2, hz1 + .2], [hx0 - .2, hz0, hx0, hz1], [hx1, hz0, hx1 + .2, hz1]] as const;
function grate(s: Shape): void { const { y, high } = GRATE; for (const [a, b, c, d] of stubs) s.box([a, y - high, b], [c, y + high, d], IRON); for (const [a, b, c, d] of FRAME) s.box([a, y - high - .1, b], [c, y + high + .1, d], RED, { bevel: .03 }); s.lamp({ at: [FOOT.x + 1.6, y - 1, FOOT.z + 1.6], colour: WARM, power: 24, reach: 9, kind: 'lamp' }); }
/** what holds the cable: a frame over each stop, and a wheel where it bends, each on an arm to what stands there */
function cable(s: Shape): void {
  const c = CAGE.cable, up = ({ x, y, z }: { x: number; y: number; z: number }, more = 0): V3 => [x, y + c + .34 + more, z], [ox, oz] = out(LOOKS), side: V3 = [oz * .3, 0, -ox * .3];
  for (const v of [-1, 1]) s.tube([FOOT, KNEE, LEAN, HEAD].map((p) => { const [x, y, z] = up(p, v * .02); return [x + side[0] * v, y, z + side[2] * v] as V3; }), .032, IRON, 5);
  for (const [p, deg, r] of [[KNEE, -63, 15], [LEAN, LOOKS, 36.5]] as const) { const [x, y, z] = up(p), [wx, wz] = on(deg, r); s.tube([[x, y, z], [wx, y + .8, wz]], .12, RED, 6, true); s.tube([[x, y, z], [wx, y - 3, wz]], .09, RED, 6, true); s.at([x, y, z], LOOKS + 90, () => s.tube([[0, 0, -.42], [0, 0, .42]], .36, IRON, 12, true)); }
  // above, a frame of two legs that stand on the gangway's beams
  const top = STREET + c + .5; s.at([HEAD.x, 0, HEAD.z], LOOKS, () => {
    for (const v of [-1, 1]) { s.tube([[v * 2.1, STREET - 2.4, 2.2], [v * 2.1, top, 2.2], [v * 1.2, top, 0]], .11, RED, 8, true); s.tube([[v * 2.1, top, 2.2], [v * 2.1, STREET + .4, 7.2]], .07, IRON, 6); } s.tube([[-2.1, top, 2.2], [2.1, top, 2.2]], .1, RED, 8, true); s.tube([[-1.2, top, 0], [1.2, top, 0]], .12, RED, 8, true); s.tube([[-.5, top - .15, 0], [.5, top - .15, 0]], .36, IRON, 12, true);
    s.lamp({ at: [0, STREET + 3.4, 2.6], colour: WARM, power: 34, reach: 10, kind: 'lamp' });
  });
  // the gangway, its rails and beams, and the lamp over the gate below
  const { from, to, half } = GANGWAY; s.at([MID.x, 0, MID.z], LOOKS, () => {
    s.box([-half, STREET - .16, from - .3], [half, STREET, to], BOARDS, { bevel: .01 }); for (const v of [-1, 1]) { s.box([v * half - .1, STREET - .5, from - .3], [v * half + .1, STREET - .16, to], IRON); for (const y of [.55, 1.08]) s.tube([[v * (half - .05), STREET + y, from], [v * (half - .05), STREET + y, to]], .03, RED, 6, true); for (const z of [from, mid(from, to), to]) s.tube([[v * (half - .05), STREET - .1, z], [v * (half - .05), STREET + 1.08, z]], .03, RED, 6); s.tube([[v * half, STREET - .4, from + .4], [v * half, STREET - 4.6, to + .6]], .08, IRON, 6); }
  });
  s.at([FOOT.x, 0, FOOT.z], LOOKS, () => { for (const v of [-1, 1]) s.tube([[v * 1.85, HALL, 1.9], [v * 1.85, HALL + 3.4, 1.9]], .1, RED, 8, true); s.box([-2.1, HALL + 3.2, 1.72], [2.1, HALL + 3.9, 2.02], GOLD, { bevel: .03 }); s.lamp({ at: [0, HALL + 3, 2.9], colour: WARM, power: 34, reach: 10, kind: 'lamp' }); });
}
export const more = (b: Block): void => { stair(b.walls); head(b.walls); gate(b); grate(b.walls); cable(b.walls); };

const turned = (deg: number) => ({ x: 0, y: Math.sin(deg * Math.PI / 360), z: 0, w: Math.cos(deg * Math.PI / 360) });
/** a block that lies along a line from the middle: from r to r, from side to side, from height to height */
const lies = (deg: number, r0: number, r1: number, a: number, b: number, y0: number, y1: number, tone: Solid['tone'] = 'wall'): Solid => { const [ox, oz] = out(deg), r = mid(r0, r1), v = mid(a, b); return { tone, x: MID.x + ox * r + oz * v, y: mid(y0, y1), z: MID.z + oz * r - ox * v, hx: (b - a) / 2, hy: (y1 - y0) / 2, hz: (r1 - r0) / 2, rot: turned(deg) }; };
export function also(): Solid[] {
  const { r0, r1, steps, from } = STAIR, deep = r1 * TURN * Math.PI / 360 + .02, rail = (deg: number, r: number, wide: number, y0: number, y1: number): Solid => lies(deg, r - .05, r + .05, -wide / 2, wide / 2, y0, y1), arc = 2 * Math.PI / 360;
  return [
    ...Array.from({ length: steps }, (_, i) => lies(from - (i + .5) * TURN, r0, r1, -deep, deep, HALL + (i + 1) * RISE - .2, HALL + (i + 1) * RISE, 'floor')),
    ...[r0, r1].flatMap((r) => Array.from({ length: steps / RUN }, (_, k) => rail(from - (k + .5) * RUN * TURN, r, r * RUN * TURN * arc + .06, HALL + k * RUN * RISE - .1, HALL + (k + 1) * RUN * RISE + .95))),
    ...[0, 1, 2].map((i) => { const a = PLATE.a + (PLATE.b - PLATE.a) * (i + .5) / 3; return lies(a, r0, r1, -.75, .75, RIM - .2, RIM, 'floor'); }), ...[0, 1, 2].map((i) => rail(PLATE.a + (PLATE.b - PLATE.a) * (i + .5) / 3, r0, 1, RIM, RIM + 1.08)),
    // (the plate's far end; the bridge and its two rails)
    { ...lies(PLATE.b, r0, r1, -.05, .05, RIM, RIM + 1.08) }, lies(BRIDGE.deg, BRIDGE.from, BRIDGE.to, -BRIDGE.half, BRIDGE.half, RIM - .2, RIM, 'floor'), ...[-1, 1].map((v) => lies(BRIDGE.deg, BRIDGE.from + .2, BRIDGE.to, v * BRIDGE.half - .05, v * BRIDGE.half + .05, RIM, RIM + 1.08)),
    ...Array.from({ length: 20 }, (_, i) => rail(BRIDGE.deg + 9 + (i + .5) * 342 / 20, 15, 15 * 342 / 20 * arc + .05, 63.9, RIM + 1.08)),
    ...[...stubs.map((b) => [...b, 0] as const), ...FRAME.map((b) => [...b, .1] as const)].map(([a, b, c, d, more]): Solid => ({ tone: 'wall', x: mid(a, c), y: GRATE.y, z: mid(b, d), hx: (c - a) / 2, hy: GRATE.high + more, hz: (d - b) / 2 })),
    ...[...WAY, NOOK].map(({ deg, r0: a, r1: b, half }) => lies(deg, a, b, -half, half, RIM - .3, RIM, 'floor')),
    lies(WALL.deg, WALL.r0, WALL.r1, -WALL.half, -DOOR.half, RIM - .2, WALL.top), lies(WALL.deg, WALL.r0, WALL.r1, DOOR.half, WALL.half, RIM - .2, WALL.top), lies(WALL.deg, WALL.r0, WALL.r1, -DOOR.half, DOOR.half, RIM + DOOR.high, WALL.top),
    ...POSTS.map((a): Solid => { const [x, z] = on(a, POST); return { tone: 'wall', x, y: mid(HALL, RIM + 1.4), z, hx: .16, hy: (RIM + 1.4 - HALL) / 2, hz: .16 }; }),
    lies(LOOKS, GANGWAY.from - .3, GANGWAY.to, -GANGWAY.half, GANGWAY.half, STREET - .3, STREET, 'floor'), ...[-1, 1].map((v) => lies(LOOKS, GANGWAY.from, GANGWAY.to, v * GANGWAY.half - .04, v * GANGWAY.half + .04, STREET, STREET + 1.35)),
  ];
}
/** the cage, its floor's middle at zero, its door towards +x: boards, bars, a roof one sees through */
export function cage(): Shape {
  const s = new Shape(), h = CAGE.half, top = CAGE.high; s.box([-h, -.14, -h], [h, 0, h], BOARDS, { bevel: .01 }); s.box([-h - .03, -.24, -h - .03], [h + .03, -.14, h + .03], IRON);
  for (const x of [-h, h]) for (const z of [-h, h]) s.tube([[x, -.1, z], [x, top, z]], .05, RED, 6, true); for (const y of [1.05, top]) s.tube([[h, y, -h], [-h, y, -h], [-h, y, h], [h, y, h]], .035, RED, 6); s.tube([[h, top, -h], [h, top, h]], .035, RED, 6);
  for (let i = 1; i < 8; i++) { const k = -h + i * h / 4; s.tube([[-h, 0, k], [-h, top, k]], .014, IRON, 4); for (const z of [-h, h]) s.tube([[k, 0, z], [k, top, z]], .014, IRON, 4); if (i % 2) s.tube([[k, top, -h], [k, top, h]], .018, IRON, 4); }
  s.tube([[-h, top, -h], [0, CAGE.cable, 0], [h, top, h]], .04, IRON, 6); s.tube([[h, top, -h], [0, CAGE.cable, 0], [-h, top, h]], .04, IRON, 6); s.tube([[0, CAGE.cable - .15, 0], [0, CAGE.cable + .3, 0]], .09, GOLD, 8, true); s.box([-.16, top - .5, -.16], [.16, top - .1, .16], BULB, { bevel: .04 }); return s;
}
/** a door of bars, its middle at the floor, along x. It goes up out of the way */
export function door(): Shape { const s = new Shape(), h = CAGE.half - .08; for (const y of [.06, 1.05, 2.2]) s.tube([[-h, y, 0], [h, y, 0]], .028, GOLD, 6); for (let i = 0; i <= 8; i++) { const x = -h + i * h / 4; s.tube([[x, .06, 0], [x, 2.2, 0]], .014, IRON, 4); } return s; }
/** the gates of its two landings: the middle at the floor, and what stops him there */
const [gx, gz] = out(LOOKS); export const GATES = [FOOT, HEAD].map((p) => ({ x: p.x + gx * GATE, y: p.y, z: p.z + gz * GATE })), BARRIERS = GATES.map((g) => ({ x: g.x, y: g.y + 1.35, z: g.z, hx: GATE, hy: 1.35, hz: .04, rot: turned(LOOKS) }));
export { STONE, heightAt };
