// Kitchen Line's shapes: the street kit's fronts on the city's own blocks (plan.ts), the homes over the gate, a cooks' yard where the walk is widest, and
// what is solid of it. No picture is needed for it, so a worker draws it while he is still elsewhere (src/zone/city/shapes.ts); the rest is in look.ts.
import type { Block } from '../../look/kit/block';
import type { Paint } from '../../look/parts/shape';
import { facade } from '../../look/street/dress';
import { streetShapes } from '../../look/street/look';
import { edge } from '../../zone/city/edges';
import type { Shapes } from '../../zone/city/shapes';
import { stool } from '../../zone/stories/things';
import { again, Paving, railSolid, ROOF, RUST, STAINED, WALL } from './again';
import { cliffStair } from '../cliff-stair/open';
import { stairs } from '../cliff-stair/theirs';
import bodies from './bodies.json';
import { arrows, booth, boothSolids, edgeLine, lineMap, mapSolid } from './booth';
import { FOOT } from './card';
import { PLAN, TOPS } from './plan';
import { station, stationSolids } from './station';
import { tap, tapSolid } from './tap';
import { at, NORTH, PIER, ROOFS, STALLS, STANDS, stoolsOf, TABLES } from './where';

const RAD = Math.PI / 180;
const BODIES = bodies.rows as unknown as number[][];

/** the city's great arcade behind the yard, and the pier by the gate, in the street's concrete */
function walls(b: Block): void {
  again(b, cliffStair() ? BODIES.filter((q) => !stairs(q)) : BODIES, (x, y) => (y < 249 || y > 300 ? [] : x < -180 ? (y < 280 ? [[-165, -30]] : []) : [[-150, -44], [-158, -30]]));
  for (const [px, pz, turn, high] of [[-179 + 1.7, -8.3, 90, 16], [-179, -8.3 - 1.7, 180, 16]] as const) b.draw('pipes', [px, 252, pz], turn, { seed: turn, high });
  b.draw('climber', [-175.72, 252, -8.9], 90, { seed: 12, wide: 2.6, high: 1.4 }); b.draw('sign', [-177.3, 256.8, -7.4], 90, { seed: 14, high: 2.2, open: true });
}

function also(b: Block): void {
  walls(b); station(b); tap(b);
  // the blocks' own bodies, behind their fronts, with a roof one can look down on
  const core = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number): void => { b.walls.box([x0, y0, z0], [x1, y1 - 0.21, z1], WALL, { skip: 'Yy' }); b.walls.box([x0 - 1.4, y1 - 0.2, z0 - 1.4], [x1 + 1.4, y1 + 0.02, z1 + 1.4], ROOF, { skip: 'y' }); };
  core(-161.2, -152.5, -16.3, -6.3, FOOT - 0.9, TOPS.low); core(-171.4, -164.1, 6, 16.6, FOOT - 0.1, TOPS.low); core(-172.8, -164.4, -17.7, -6.3, TOPS.homes, TOPS.low);
  core(-195, -187.7, 4.9, 16.6, FOOT - 0.1, TOPS.high); core(-195, -187.7, -18, -6.3, FOOT - 0.1, TOPS.high);
  for (const [x, z, y] of [[-157, -12, TOPS.low], [-168.6, 10, TOPS.low], [-168.6, -12, TOPS.low], [-190.5, 10, TOPS.high], [-190.5, -12, TOPS.high]] as const) { b.draw('cistern', [x - 2, y, z + 2], 0, { seed: Math.round(-x) }); b.draw('aerial', [x + /* (there stands the round tank of a side story) */ (x === -168.6 && z < 0 ? -4.2 : 2.4), y, z - 3], 0, { seed: Math.round(-x) + 1 }); }
  // the cooks on the low roofs, right under the rails: from here the bowls go up to a train that has stopped
  for (const [x, z, turn, seed] of ROOFS) { const y = TOPS.low + 0.02; b.draw('stall', [x, y, z], turn, { seed, wide: 3, bare: true, out: 1.05 }); b.draw('awning', [x, y + 2.9, z], turn, { seed, wide: 3.6, reach: 2.3 }); b.walls.lamp({ at: [x + Math.sin(turn * RAD) * 0.9, y + 2.1, z + Math.cos(turn * RAD) * 0.9], colour: [1, 0.66, 0.34], power: 26, reach: 8, kind: 'lamp' }); b.draw('gas', [x + 2.1, y, z], turn, { seed }); b.draw('crates', [x - 2.2, y, z], turn + 8, { seed }); }
  for (const [i, [a, c]] of ([[[-171.6, 272.4, -7], [-171.6, 272.2, 6]], [[-166, 272.6, -7], [-159.6, 272.3, -7]], [[-164.8, 272.4, 5.4], [-154, 272.6, -6.6]]] as const).entries()) b.draw('lanterns', [...a], 0, { seed: 70 + i, to: [c[0] - a[0], c[1] - a[1], c[2] - a[2]], open: true });
  for (const dx of [-1, 1]) for (const dz of [0.1, 1.5]) b.walls.tube([[-165.6 + dx, 273, -5.4 + dz], [-165.6 + dx * 0.6, 277.4, -4.7]], 0.02, RUST, 5);
  for (const [x, z] of [[-171.6, -7], [-171.6, 6], [-166, -7], [-159.6, -7], [-164.8, 5.4], [-154, -6.6]] as const) b.walls.tube([[x, TOPS.low, z], [x, 272.7, z]], 0.045, RUST, 6, true);
  // the gate: a beam, a ceiling of ribs, and the two walls' backs
  b.walls.box([-173.1, TOPS.ceiling, -18], [-164.1, TOPS.homes, -6], STAINED); b.walls.box([-175.4, TOPS.ceiling, -18], [-161.8, TOPS.ceiling + 0.7, -6], STAINED); for (let z = -17; z < -6; z += 2.2) b.walls.box([-174.6, TOPS.ceiling - 0.32, z], [-162.6, TOPS.ceiling, z + 0.36], STAINED);
  for (const [x, z, long] of [[-172.95, -14.7, 8.7], [-164.98, -10.34, 9]] as const) b.walls.at([x, FOOT, z], 65, () => b.walls.box([-long / 2, -0.1, -0.32], [long / 2, TOPS.ceiling - FOOT, 0.32], STAINED));
  // the railway's pier: its plinth, and the shaft as far as one looks up from the street, with the pipes that everybody has led along it
  { const { x, z, half } = PIER, top = 252, w = 1.68; b.walls.box([x - half - 0.02, FOOT - 0.1, z - half - 0.02], [x + half + 0.02, top + 0.02, z + half + 0.02], STAINED, { bevel: 0.06 }); b.walls.box([x - w, top, z - w], [x + w, 269.4, z + w], STAINED, { bevel: 0.08 });
    for (const y of [255, 259.5, 264]) b.walls.box([x - w - 0.06, y, z - w - 0.06], [x + w + 0.06, y + 0.45, z + w + 0.06], RUST, { bevel: 0.02 });
    for (const [dx, dz, turn] of [[w + 0.02, 0.6, 90], [-w - 0.02, -0.5, -90], [0.7, w + 0.02, 0], [-0.6, -w - 0.02, 180]] as const) b.draw('pipes', [x + dx, top, z + dz], turn, { seed: Math.round(turn + 200), high: 16 });
    for (const [dx, dz, turn] of [[half + 0.05, 1.4, 90], [-1.6, -half - 0.05, 180]] as const) b.draw('climber', [x + dx, top + 0.02, z + dz], turn, { seed: 5 + Math.round(turn), wide: 1.7, high: 1.3 });
    b.draw('sign', [x + w + 0.02, 256.6, z - 0.6], 90, { seed: 4, high: 2.2, open: true }); b.draw('sign', [x + 0.4, 257.4, z - w - 0.02], 180, { seed: 9, high: 2.2, open: true }); }
  // the homes over the gate, on all sides but the one that touches its neighbour
  facade(b, { left: [-164.1, -18.05], right: [-173.1, -18.05], from: TOPS.homes, top: TOPS.low, seed: 31 }); facade(b, { left: [-173.1, -5.95], right: [-164.1, -5.95], from: TOPS.homes, top: TOPS.low, seed: 32 }); facade(b, { left: [-173.15, -18], right: [-173.15, -6], from: TOPS.homes, top: TOPS.low, seed: 33 });
  // and the blocks' ends, which look on to the lanes between them
  facade(b, { left: [-164.1, 4.55], right: [-173.1, 4.55], from: FOOT, top: TOPS.low, /* (with 34 a cloth hung before the face of whoever talks there) */ seed: 234 });  facade(b, { left: [-161.55, -18], right: [-161.55, -6], from: FOOT, top: TOPS.low, seed: 37 }); facade(b, { left: [-161.5, -5.95], right: [-152.5, -5.95], from: FOOT, top: TOPS.low, seed: 38 }); facade(b, { left: [-173.1, 16.65], right: [-164.1, 16.65], from: FOOT, top: TOPS.low, seed: 39 }); facade(b, { left: [-195, 16.65], right: [-185.95, 16.65], from: FOOT, top: TOPS.high, seed: 40 });
  facade(b, { left: [-185.95, 4.55], right: [-195, 4.55], from: FOOT, top: TOPS.high, seed: 35 }); facade(b, { left: [-195, -5.95], right: [-185.95, -5.95], from: FOOT, top: TOPS.high, seed: 36 });
  // the gate's beam says where one is, from both sides, and lanterns hang under it
  for (const [z, turn] of [[-18.1, 180], [-5.9, 0]] as const) { b.draw('board', [-168.6, 255.5, z], turn, { seed: 5, wide: 6, high: 1.1, sign: 'restaurant', open: true }); for (const x of [-171.9, -165.3]) b.draw('sign', [x, 255.3, z], turn, { seed: Math.abs(Math.round(x)), high: 1.7, open: true }); }
  for (const [x0, z0, x1, z1] of [[-171.6, -16.6, -164.2, -13.4], [-173.2, -11.6, -165.6, -8.4]] as const) b.draw('lanterns', [x0, 254.7, z0], 0, { seed: 9, to: [x1 - x0, 0, z1 - z0], open: true });
  // over the square and the walk, from house to house
  for (const [i, [a, c]] of ([[[-173.2, 256.4, 8], [-185.9, 257, 7]], [[-173.2, 257.2, 14], [-185.9, 256.4, 15]], [[-173, 256.6, -5.8], [-185.9, 256.2, -8]]] as const).entries()) b.draw('lanterns', [...a], 0, { seed: 20 + i, to: [c[0] - a[0], c[1] - a[1], c[2] - a[2]], open: true });
  for (const [i, [a, c]] of ([[[-173.2, 261, 6], [-185.9, 261.5, 6]], [[-173.2, 264.5, 11], [-185.9, 264, 12]], [[-172, 261.3, 4.4], [-170, 261, -5.8]], [[-190, 262, 4.4], [-190, 262.4, -5.8]], [[-193, 266, 4.4], [-193, 265.6, -5.8]]] as const).entries()) b.draw('line', [...a], 0, { seed: 40 + i, to: [c[0] - a[0], c[1] - a[1], c[2] - a[2]] });
  // round the legs of the high trestle: whoever waits there for the evening's first bowl
  for (const [name, x, z, turn, seed] of [['cart', -156.2, -46.6, 90, 14], ['crates', -153.2, -50, 20, 15], ['pot', -153.4, -48, 0, 16], ['gas', -158.6, -47.2, 0, 17], ['basket', -160.4, -43.6, 0, 18], ['carton', -159.4, -42.4, 30, 19]] as const) b.draw(name, [x, FOOT, z], turn, { seed });
  b.draw('lanterns', [-156, 256, -47.6], 0, { seed: 31, to: [-3, -0.4, 17], open: true });
  // the platform's yellow line along the gorge's railing, worn by feet, two arrows to the barrier, and the wall with the line map
  for (const { left, right } of PLAN.fronts.filter((f) => f.id.startsWith('edge '))) edgeLine(b, left, right);
  arrows(b); lineMap(b);
  // light that reaches the ground: before the shops, in the gate, and in the lane under the rails
  for (const [x, y, z, power] of [[-157, 2.7, -20.2, 34], [-175, 2.7, 8, 34], [-175, 2.7, 13.6, 34], [-184.2, 2.7, 8, 30], [-184.2, 2.7, 13.6, 30], [-184.2, 2.7, -12, 30], [-168.6, 4.4, -14.6, 44], [-169.8, 4.4, -9.4, 44], [-174, 3.4, -3, 34], [-180, 3.4, -1.6, 34], [-162.4, 3.2, -27.4, 34], [-157, 3.2, -31.4, 34], [-152.6, 3.4, -41.6, 38], [-158, 3.2, -40, 34]] as const) b.walls.lamp({ at: [x, FOOT + y, z], colour: [1, 0.7, 0.4], power, reach: 11, kind: 'lamp' });
  // a low wall where the low roofs end over a drop
  for (const [x0, z0, x1, z1] of PARAPETS) { const l = Math.hypot(x1 - x0, z1 - z0), turn = Math.atan2(-(z1 - z0), x1 - x0) / RAD; b.walls.at([(x0 + x1) / 2, TOPS.low, (z0 + z1) / 2], turn, () => { b.walls.box([-l / 2, 0, -0.09], [l / 2, 0.65, 0.09], WALL, { bevel: 0.03 }); b.walls.box([-l / 2, 0.65, -0.13], [l / 2, 0.72, 0.13], STAINED, { bevel: 0.02 }); }); }
  // and an iron gutter over the slit between the two
  b.walls.box([-163.08, TOPS.low - 0.12, -17.7], [-162.52, TOPS.low + 0.025, -4.9], RUST, { bevel: 0.01 });
  // two bulbs under an enamel shade: on a bracket over the stools by the noodle wall, and on a post by the round tank on the gate's roof
  for (const [[x, y, z], [u, w], power] of BULBS) {
    b.walls.tube([[x, y, z], [u, y + 0.12, w]], 0.022, RUST, 6); b.walls.tube([[u, y + 0.12, w], [u, y, w]], 0.05, RUST, 8, true); b.walls.tube([[u, y, w], [u, y - 0.08, w]], 0.19, SHADE, 12, true); b.walls.tube([[u, y - 0.18, w], [u, y - 0.08, w]], 0.055, { scan: 'plain', tint: [1, 0.74, 0.42], glow: 0.9 }, 7, true);
    b.walls.lamp({ at: [u, y - 0.3, w], colour: [1, 0.72, 0.42], power, reach: 11, kind: 'lamp' });
  }
  b.walls.tube([[MAST[0], TOPS.low, MAST[1]], [MAST[0], TOPS.low + 3.35, MAST[1]]], 0.045, RUST, 7, true);
  // the last of the sky on the tall blocks' sides, which would else stand there black
  for (const [x, y, z] of [[-168.6, 261, 23], [-190.5, 262, 24], [-190.5, 278, 24], [-179, 268, 14], [-171, 262, -30], [-164, 266, -26], [-179, 264, -13], [-160, 264, 1], [-190, 263, 0], [-156, 262, -28]] as const) b.walls.lamp({ at: [x, y, z], colour: [0.86, 0.66, 0.72], power: 85, reach: 24, kind: 'lamp' });
  // (the two shop fronts glow by themselves, but throw no light on the street)
  for (const f of NORTH) b.walls.lamp({ at: [f.x + Math.sin(f.turn * RAD) * 1.5, FOOT + 2.6, f.z + Math.cos(f.turn * RAD) * 1.5], colour: f.name === 'repair-front' ? [1, 0.72, 0.42] : [1, 0.62, 0.7], power: 34, reach: 10, kind: 'lamp' });
  // the cooks
  for (const [i, s] of STANDS.entries()) {
    const seed = 60 + i * 7; b.draw('stall', at(s, 0, 0), s.turn, { seed, wide: s.wide, bare: true, out: 1.05 }); /* (none over the stall by the tap: the lens hung under its cloth for the whole fight) */ if (i !== 6) b.draw('awning', at(s, 0, -0.25, 2.9), s.turn, { seed, wide: s.wide + 0.7, reach: 2.3 });
    b.walls.lamp({ at: at(s, 0, 0.9, 2.1), colour: [1, 0.66, 0.34], power: 26, reach: 8, kind: 'lamp' });
    b.draw('gas', at(s, s.wide / 2 + 0.3, 0.3), s.turn, { seed }); b.draw(i % 2 ? 'crates' : 'basket', at(s, -s.wide / 2 - 0.45, 0.45), s.turn + 10, { seed });
  }
  for (const [i, s] of STALLS.entries()) {
    const seed = 140 + i * 9; b.draw('stall', at(s, 0, 0), s.turn, { seed, wide: s.wide, bare: true, out: 1.05 }); booth(b, s, i); for (const [q, p] of stoolsOf(s, i).entries()) b.walls.at(p, s.turn + q * 17 - 12, () => stool(b.walls));
    if (i) b.draw('basket', at(s, -s.wide / 2 - 0.55, 0.45), s.turn, { seed }); else b.draw('gas', at(s, s.wide / 2 + 0.5, 0.3), s.turn, { seed });
  }
  // the homes under the stair's head, whose wall one looks at from the railing; and the southern block's wall by the deck
  facade(b, { left: [-140.1, -41.3], right: [-131.4, -32.6], from: 233.4, top: 249.9, seed: 43, bare: true }); facade(b, { left: [-152.45, 4.5], right: [-161.5, 4.5], from: 251.35, top: TOPS.low, seed: 44 });
  // (the one by the railing drew a whitish line in the wet floor: warmer and half as strong)
  b.walls.lamp({ at: [-141.4, 253.2, -33.6], colour: [1, 0.62, 0.32], power: 17, reach: 15, kind: 'lamp' });
  for (const [x, y, z, power] of [[-136.4, 246, -31.4, 70], /* and over the deck, under its lanterns */ [-157.4, 253.6, -1, 60], [-153, 253.2, -0.6, 44]] as const) b.walls.lamp({ at: [x, y, z], colour: [1, 0.74, 0.5], power, reach: 15, kind: 'lamp' });
  b.draw('lanterns', [-157, 255.6, -5.9], 0, { seed: 157, to: [1.6, 0.2, 10.4], open: true });
  // bowls that somebody has taken from the cooks, on the deck east of the square
  for (const [name, x, z, turn, seed] of [['crates', -152.4, -4.4, 10, 21], ['crates', -153.1, -5, 80, 22], ['basket', -152.2, 2.9, 0, 23], ['basket', -152.9, 3.3, 0, 24], ['carton', -153.6, -4.6, 20, 25], ['cart', -151.6, 0.6, 5, 27]] as const) b.draw(name, [x, FOOT, z], turn, { seed });
  for (const [name, x, z, turn, seed] of LEFT) b.draw(name, [x, FOOT, z], turn, { seed, open: true });
  for (const [x, z, turn, seed] of POSTS) b.draw('lampPost', [x, FOOT, z], turn, { seed, open: true });
  for (const [name, x, z, turn, seed] of [['cart', -162, -36.4, 40, 2], ['cart', -188.2, -1.2, 80, 5], ['crates', -172.2, 1.6, 0, 4], ['crates', -174.6, -19.8, 20, 7], ['pot', -161.9, -19.2, 0, 3], ['pot', -152, -19.2, 0, 6], ['carton', -188.6, 3.4, 30, 9], ['gas', -164.6, 3.7, 0, 8]] as const) b.draw(name, [x, FOOT, z], turn, { seed });
}

/** Nobody walks there, but everybody looks there: the ground past the railing by the Conductor and beyond the shutter on the road north, up to the edge.
 *  Four corners each, as Paving.quad takes them, and what stands on it: part, x, z, turn, seed */
const BEYOND = [[[-147.2, -36.6], [-139.4, -39.2], [-132.2, -46.6], [-140.6, -57.4]], [[-132.2, -46.6], [-119, -62.6], [-126.4, -73.4], [-140.6, -57.4]], [[-119, -62.6], [-105.4, -76.6], [-111.6, -88], [-126.4, -73.4]], [[-139.5, -64], [-124.4, -75.6], [-128.6, -80], [-142, -79.6]], [[-150.6, -70.5], [-139.5, -64], [-142, -79.6], [-151.6, -78.6]]] as const;
const LEFT = [['lampPost', -132.6, -50.6, 215, 6], ['lampPost', -121.8, -62.4, 215, 3], ['cart', -130.2, -54.4, 40, 14], ['crates', -134.4, -49.4, 45, 2], ['crates', -128.4, -55.8, 60, 5], ['gas', -133.2, -49.8, 0, 7], ['basket', -129.2, -56.9, 0, 12], ['carton', -127.2, -57.2, 20, 9], ['cistern', -124.6, -60, 45, 4], ['cistern', -126.4, -58.4, 45, 11], ['pot', -122.6, -61.4, 0, 6], ['crates', -138.8, -76.8, 0, 4], ['pot', -129.4, -77, 0, 9]] as const;
const SHADE: Paint = { scan: 'metal-green', tint: [0.9, 1, 0.9], grime: 0.6, wet: 0.5 };
/** from, to (x, z): round the gate's roof and the valley house's, which are one; and round the southern one, open to the square, where the ring over the street lands */
const PARAPETS = [[-173, -17.88, -162.9, -17.88], [-163.1, -17.5, -151.3, -17.5], [-151.4, -17.6, -151.4, -6], [-173, -6.12, -151.3, -6.12], [-172.88, -17.9, -172.88, -16.9], [-173, 16.38, -162.9, 16.38], [-163, 5.2, -163, 16.5], [-172.88, 16.4, -172.88, 15.4]] as const;
/** the roofs as wide as they are drawn, eaves and all (x and z from, to), and the ridge of the low house in the north: what the city has under them is a metre less on every side */
const DECKS = [[-174.2, -162.55, -19.1, -4.9, 269.42], [-162.65, -151.1, -17.7, -4.9, 269.42], [-172.8, -162.7, 4.6, 18, 269.42], [-165.5, -164.5, -45.65, -44.95, 256.28]] as const;
/** the post by the tank on the gate's roof: x, z */ const MAST = [-171.6, -13.6] as const;
/** a bracket's foot, where its lamp hangs (x, z), and how bright */
const BULBS = [[[-169.5, FOOT + 2.9, 4.75], [-169.5, 2.9], /* (40 turned the green on the wall beside it yellow) */ 22], [[MAST[0], TOPS.low + 3.2, MAST[1]], [-169.9, -14.3], 60]] as const;
/** lamp posts: x, z, turn, seed */
const POSTS = [[-149.4, -47.4, 62, 6], [-139.4, -43.3, 200, 6], [-159.2, -21.9, -118, 3], [-154.6, -29.3, -125, 3], [-157.2, 3.8, 180, 5], [-186.2, 19.4, 130, 3]] as const;
export const shapes: Shapes = () => {
  const { look, solids, lamps, prints } = streetShapes(PLAN, also), floor = new Paving();
  look.wet = floor.shape; floor.strip(PLAN.way.map((p) => [p.at[0], p.at[2]] as const), 4.4, 4.4, FOOT);
  for (const [x0, z0, x1, z1] of [[-186, -6, -161.5, 4.6], [-187.7, 4.6, -171.4, 23], [-196, -6, -186, 4.6], [-187.7, -18, -172.4, -6], [-161.5, -6, -150, 4.6], [-164, -20.5, -152.5, -16.3]] as const) floor.flat(x0, z0, x1, z1, FOOT);
  floor.quad([[-164, -30], [-150, -36], [-146, -56], [-166, -56]], FOOT); floor.quad([[-150.4, -32.2], [-143.2, -37.2], [-138.5, -46], [-150, -46]], FOOT); /* up to the row at the cliff's foot */ floor.quad([[-146, -54], [-139.5, -64], [-150.6, -70.5], [-161, -55.5]], FOOT); floor.strip([[-144.2, -48.3], [-142.9, -52], [-137.5, -59.3], [-130.5, -65.6]], 4.1, 4.1, FOOT);
  floor.quad([[-184.4, -15.4], [-166.4, -17.6], [-153.6, -36.4], [-175.6, -41.5]], FOOT);
  for (const q of BEYOND) floor.quad(q, FOOT);
  /* and the strip between the gorge's railing and the edge */ floor.strip([[-137.4, -41.6], [-143.4, -37.4], [-150.38, -32.42], [-153.34, -30.82], [-155.13, -28.35], [-157.49, -25.12], [-159.46, -21.5]], 1.6, 0.3, FOOT);
  // (the city's own walls are solid already: only what stands on the ground is added)
  const stalls = [...STANDS, ...STALLS].map((s) => { const [x, , z] = at(s, 0, 0.5), h = s.turn * RAD / 2; return { x, y: FOOT + 0.5, z, hx: s.wide / 2, hy: 0.5, hz: 0.5, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }, tone: 'wall' as const }; });
  // (what the cooks have behind them, and the tables)
  for (const s of STANDS.slice(0, 4)) { const [x, , z] = at(s, 0.2, -2.1), h = s.turn * RAD / 2; stalls.push({ x, y: FOOT + 0.6, z, hx: 1.4, hy: 0.6, hz: 0.38, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }, tone: 'wall' as const }); }
  for (const [x, z] of TABLES) stalls.push({ x, y: FOOT + 0.4, z, hx: 0.36, hy: 0.4, hz: 0.36, rot: { x: 0, y: 0, z: 0, w: 1 }, tone: 'wall' as const });
  for (const [x, z] of POSTS) stalls.push({ x, y: FOOT + 1.6, z, hx: 0.14, hy: 1.6, hz: 0.14, rot: { x: 0, y: 0, z: 0, w: 1 }, tone: 'wall' as const });
  for (const [x0, z0, x1, z1] of PARAPETS) stalls.push({ x: (x0 + x1) / 2, y: TOPS.low + 0.36, z: (z0 + z1) / 2, hx: Math.abs(x1 - x0) / 2 + 0.1, hy: 0.36, hz: Math.abs(z1 - z0) / 2 + 0.1, rot: { x: 0, y: 0, z: 0, w: 1 }, tone: 'wall' as const });
  // (behind the southern one it goes 24 m down: nobody leaps over it by mistake. tools/zone/rails.mjs lays those over the others)
  // (their unseen edges are laid here: the eaves stand out past the walls, so tools/zone/rails.mjs sees no drop behind them. An edge holds only whoever comes from behind it: each looks out over its drop)
  for (const [x0, z0, x1, z1] of PARAPETS) stalls.push(edge([(x0 + x1) / 2, TOPS.low + 0.72, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2 + 0.1, 8, x0 === x1 ? (x0 < -170 ? -90 : 90) : z0 < -17 ? 180 : 0]) as (typeof stalls)[number]);
  // and over every railing at the gorge, for the same reason: behind them the paving goes on for a step or two. (A railing's right hand lies at the drop, seen from its left end)
  for (const f of PLAN.fronts) if (f.kind === 'rail') { const dx = f.right[0] - f.left[0], dz = f.right[1] - f.left[1]; stalls.push(edge([(f.left[0] + f.right[0]) / 2, FOOT + 1.1, (f.left[1] + f.right[1]) / 2, Math.hypot(dx, dz) / 2 + 0.1, 8, Math.atan2(dz, -dx) / RAD]) as (typeof stalls)[number]); }
  for (const [x0, x1, z0, z1, top] of DECKS) stalls.push({ x: (x0 + x1) / 2, y: top - 0.15, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: 0.15, hz: (z1 - z0) / 2, rot: { x: 0, y: 0, z: 0, w: 1 }, tone: 'wall' as const });
  stalls.push({ x: MAST[0], y: TOPS.low + 1.6, z: MAST[1], hx: 0.06, hy: 1.6, hz: 0.06, rot: { x: 0, y: 0, z: 0, w: 1 }, tone: 'wall' as const });
  // (the cooks on the roofs)
  for (const [x, z, turn] of ROOFS) { const h = turn * RAD / 2; stalls.push({ x: x + Math.sin(turn * RAD) * 0.5, y: TOPS.low + 0.52, z: z + Math.cos(turn * RAD) * 0.5, hx: 1.5, hy: 0.5, hz: 0.5, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }, tone: 'wall' as const }); }
  // and the cooks' houses, which the city doesn't have
  const houses = PLAN.fronts.filter((f) => /^(cooks|north)/.test(f.id)).map((f) => { const dx = f.right[0] - f.left[0], dz = f.right[1] - f.left[1], l = Math.hypot(dx, dz), h = Math.atan2(-dz, dx) / 2, o = [dz / l, -dx / l] as const; return { x: (f.left[0] + f.right[0]) / 2 + o[0] * 1, y: (FOOT + f.top) / 2, z: (f.left[1] + f.right[1]) / 2 + o[1] * 1, hx: l / 2, hy: (f.top - FOOT) / 2, hz: 1, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }, tone: 'wall' as const }; });
  // (the gate's east wall stands 1.1 m further in than in the city's file of 910b377b: so it is drawn since then)
  const gate = { x: -165.12, y: FOOT + 2.5, z: -10.4, hx: 4.6, hy: 2.6, hz: 0.68, rot: { x: 0, y: Math.sin(65 * RAD / 2), z: 0, w: Math.cos(65 * RAD / 2) }, tone: 'wall' as const };
  const north = NORTH.map((f) => { const h = f.turn * RAD / 2; return { x: f.x + Math.sin(h * 2) * 0.17, y: FOOT + 1.8, z: f.z + Math.cos(h * 2) * 0.17, hx: 1.82, hy: 1.8, hz: 0.17, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }, tone: 'wall' as const }; });
  // (the open shops of the noodle row and the high house are 1.7 m deep: whoever stood with his back to one had the lens inside it, right before its lamp)
  look.lens = [...look.lens, ...PLAN.fronts.filter((f) => /^(noodle row|high house (south|north))$/.test(f.id)).map((f) => { const into = f.id === 'noodle row' ? 1 : -1; return { x: f.left[0] + into * 0.95, y: FOOT + 1.75, z: (f.left[1] + f.right[1]) / 2, hx: 0.85, hy: 1.75, hz: Math.abs(f.right[1] - f.left[1]) / 2, yaw: 0 }; })];
  return { look, lamps, prints, solids, ground: { solids: [...floor.solids, ...PLAN.fronts.filter((f) => f.kind === 'rail').map((f) => railSolid(f, FOOT)), ...stalls, ...houses, ...north, gate, tapSolid, mapSolid, ...boothSolids(STALLS), ...stationSolids()] } };
};
