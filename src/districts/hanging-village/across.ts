// What one sees from the Hanging Village: the backs of Gold Street's houses across the gap, in the street kit's own fronts (facade, src/look/street/dress.ts),
// and the back yards under the village: sheds, beds, slabs and what people keep there. The city's houses stay behind the fronts as they are.
import { Quaternion } from 'three/webgpu';
import type { Solid } from '../../core/place';
import type { Turned } from '../../look/light/boxes';
import type { Block } from '../../look/kit/block';
import { leafPot } from '../../look/green/plants';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { facade } from '../../look/street/dress';
import { luck, slack } from './houses';
import { tops } from './tops';

type V2 = readonly [number, number];
/** the ground of the yards */
/** Strips of the yards' ground along the rock, where the city's own floor ends before the drawn one does: from x, to x, from z, to z. No way leads down there, but whoever falls lands on something */
const STRIPS = [[-176.85, -175.7, -134.4, -110.2], [-177.85, -176.15, -170.4, -157.2], [-178.8, -176.8, -104.9, -92.1], [-177.15, -176.45, -150.9, -149.7]] as const;
export const yardFloor = (): Solid[] => STRIPS.map(([x0, x1, z0, z1]) => ({ x: (x0 + x1) / 2, y: YARD + .06 - .15, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: .15, hz: (z1 - z0) / 2, tone: 'floor' }));
export const YARD = 325;
/** A wall as whoever stands before it sees it, from its left end to its right one, and its top. Measured on the city's houses, which begin .22 m behind */
export interface Wall { left: V2; right: V2; from: number; top: number }
const west = (x0: number, z0: number, x1: number, z1: number, top: number): Wall => ({ left: [x0 - .22, z0], right: [x1 - .22, z1], from: YARD, top });
export const WALLS: readonly Wall[] = [
  west(-163.86, -188.08, -163.63, -178.78, 352.7), west(-163.9, -178.7, -163.79, -171.69, 352.7), west(-164.64, -170.77, -164.64, -157.97, 349.3), west(-164, -157.77, -164, -144.97, 342.5),
  west(-164.56, -144.77, -164.56, -131.97, 349.3), west(-165.63, -131.81, -165.64, -119.01, 345.9), west(-164.75, -117.62, -164.82, -109.82, 349.3), west(-166.7, -108.74, -166.96, -95.94, 352.7),
  west(-167.36, -95.9, -167.61, -89.01, 352.7), west(-170.2, -90.85, -170.88, -81.58, 349.3),
  // the sides that look over a lower neighbour's roof
  { left: [-164.6, -157.75], right: [-153.6, -157.75], from: 342.6, top: 349.3 }, { left: [-154, -144.99], right: [-164.5, -144.99], from: 342.6, top: 349.3 },
];
/** which house each wall is: light plaster, pink, teal and white, no two alike side by side */
const SEEDS = [1714, 1620, 1753, 1642, 1766, 1659, 1702, 1780, 1626, 1615, 1628, 1764] as const;
/** The sides of the houses that stand out farther than their neighbour: too narrow for a front. From x to x, at z, and to which side they look (1 is south) */
interface Flank { x0: number; x1: number; z: number; top: number; looks: 1 | -1; /** where it begins, if not on the ground: over a lower neighbour's roof */ from?: number }
export const FLANKS: readonly Flank[] = [{ x0: -167.1, x1: -164.4, z: -108.78, top: 352.7, looks: -1 }, { x0: -165.9, x1: -164.2, z: -131.85, top: 345.9, looks: -1 }, { x0: -165.9, x1: -164.4, z: -118.97, top: 345.9, looks: 1 },
  { x0: -170.45, x1: -166.7, z: -91, top: 349.3, looks: -1 }, { x0: -164.9, x1: -163.7, z: -170.81, top: 349.3, looks: -1 }, { x0: -175.35, x1: -170.4, z: -85.2, top: 349.3, looks: -1 },
  // sides over a lower neighbour's roof
  { x0: -163.9, x1: -153.4, z: -171.7, top: 352.7, looks: 1, from: 349.3 }, { x0: -164.6, x1: -153.9, z: -131.97, top: 349.3, looks: 1, from: 345.9 }, { x0: -164.8, x1: -155.2, z: -117.62, top: 349.3, looks: -1, from: 345.9 },
  { x0: -167, x1: -156.3, z: -108.74, top: 352.7, looks: -1, from: 349.3 }, { x0: -167.6, x1: -157.7, z: -88.72, top: 352.7, looks: 1, from: 349.3 }];
/** the narrow ways between two houses, boarded up: x, from z, to z, the top */
const GAPS = [[-164, -119.05, -117.5, 345.2], [-164.3, -109.85, -108.65, 348.6], [-164, -171.75, -170.75, 348.6]] as const;
/** washing the wind blows along the walls over there, each on two canes: the wall's x, the line's height, its middle. It hangs `OUT` m before the wall, 5.5 m long */
export const WASH: readonly V3[] = [[-164.78, 335.9, -138.6], [-165.85, 337.6, -125.3], [-165.02, 341.4, -113.7], [-166.98, 335.4, -102.3], [-165.85, 342.4, -124.8]];
export const OUT = 1.15;
const LAMPS: readonly V3[] = [[-164.8, 330.6, -139], [-165.9, 336.4, -125.2], [-165.1, 330.2, -114], [-167.1, 337, -103.4], [-167.7, 331.2, -93.4], [-164.3, 334, -151.6]];
const PLASTER: readonly Paint[] = [{ scan: 'plaster-pink', tint: [1, .95, .9], wet: .7, grime: .7 }, { scan: 'plaster-mossy', tint: [1.2, 1.2, 1.1], wet: .7, grime: .7 }, { scan: 'plaster-teal', tint: [1, 1.05, 1], wet: .7, grime: .7 }], RUSTY: Paint = { scan: 'metal-flaking', tint: [.55, .5, .48], wet: .5, grime: .5 };
function flank(s: Shape, { x0, x1, z, top, looks, from = YARD }: Flank, i: number): void {
  const w = x1 - x0; s.at([(x0 + x1) / 2, from, z + looks * .02], looks > 0 ? 0 : 180, () => {
    s.box([-w / 2, 0, -.15], [w / 2, top - from + .3, .06], PLASTER[i % 3]!, { skip: 'y' }); s.tube([[w / 2 - .25, .1, .14], [w / 2 - .25, top - from, .14]], .06, RUSTY, 6);
    for (let y = 1.2; y < top - from - 2; y += 2.95) { s.box([-w / 2, y + 1.62, .06], [w / 2, y + 1.74, .14], PLASTER[(i + 1) % 3]!, { skip: 'z' }); if (w < 1.6 || luck('flank', i * 20 + y) < .25) continue;
      const at = -Math.min(.45, w / 2 - .3); s.pane({ at: [at - .3, y, .075], wide: .85, tall: 1, room: Math.floor(luck('flank', i * 20 + y + 1) * 8), lit: luck('flank', i * 20 + y + 2) < .55 ? 1 : 0, colour: [1, .74, .46] }); for (const [a, c, e, f] of [[-.36, -.06, .61, 0], [-.36, 1, .61, 1.06], [-.36, 0, -.3, 1], [.55, 0, .61, 1], [.1, 0, .15, 1]] as const) s.box([at + a, y + c, .06], [at + e, y + f, .13], DARK, { skip: 'z' }); }
  });
}
const TIN = (k: number): Paint => ({ scan: 'roof-tin', tint: ([[.92, .5, .38], [.7, .82, .82], [1.05, .98, .9]] as const)[k % 3]!, wet: .6, grime: .7 });
export function across(b: Block): Solid[] {
  const rooms: Turned[] = [];
  for (const [x, y, z] of WASH) for (const e of [-1, 1]) b.walls.tube([[x + .1, y - .25, z + e * 2.75], [x - OUT - .15, y + .02, z + e * 2.75]], .025, DARK, 5);
  b.distant = true;
  WALLS.forEach((w, i) => facade(b, { ...w, seed: SEEDS[i]!, reach: .9, rooms })); FLANKS.forEach((f, i) => flank(b.walls, f, i));
  for (const [i, [x, z0, z1, top]] of GAPS.entries()) b.walls.at([x, YARD, (z0 + z1) / 2], -90, () => { const w = (z1 - z0) / 2, s = b.walls; s.box([-w, 0, -.12], [w, top - YARD, 0], { scan: 'metal-sheet', tint: i % 2 ? [.5, .42, .36] : [.42, .5, .48], wet: .6, grime: .9 }, { skip: 'yxX' }); for (let y = 2.9; y < top - YARD; y += 2.95) s.box([-w, y, 0], [w, y + .14, .08], { scan: 'wood-dark', tint: [1, .82, .68], wet: .3, grime: .5 }, { skip: 'z' }); s.tube([[w - .25, .1, .14], [w - .25, top - YARD, .14]], .05, RUSTY, 6); });
  // (a long front is two houses to the kit, and the second ends up to 1.4 m lower: plaster behind each, and behind its panes, or the city's plain wall looks over it and past its ends)
  for (const [i, { left: [x0, z0], right: [x1, z1], from, top }] of WALLS.entries()) { const wide = Math.hypot(x1 - x0, z1 - z0); b.walls.at([x0, from, z0], Math.atan2(z0 - z1, x1 - x0) * 180 / Math.PI, () => b.walls.box([0, 0, -.215], [wide, top - from + .04, -.2], PLASTER[(i + 1) % 3]!, { skip: 'zy' })); }
  // lamps on irons out from the walls, one floor up and three, or the far side is one dark mass at night
  for (const [i, [x, y, z]] of LAMPS.entries()) b.walls.at([x, y, z], -90, () => { const s = b.walls; s.tube([[0, .3, 0], [0, .42, .5], [0, .3, .95]], .03, DARK, 5); s.box([-.1, 0, .85], [.1, .24, 1.05], { scan: 'plain', tint: [1, .7, .4], glow: .3 }, { bevel: .05 }); s.lamp({ at: [0, .1, 1.35], colour: i % 3 ? [1, .68, .38] : [1, .8, .58], power: 60, reach: 11, kind: 'lamp' }); });
  tops(b);
  b.distant = false;
  return rooms.map(r => ({ ...r, tone: 'wall', floor: 'metal' }));
}

/** A shed: its middle, along x and z, how high, degrees; `lit`: somebody is in */
export interface Shed { x: number; z: number; wide: number; deep: number; high: number; turn: number; lit: boolean }
export const SHEDS: readonly Shed[] = ([[-169.4, -132.2, 3.8, 3.8, 2.6, -7.7, 0], [-174.4, -137.3, 3.7, 3.5, 2.6, -3, 1], [-169, -142.5, 3.5, 3.4, 2.6, 2.8, 1], [-170.7, -112.3, 3.5, 4.4, 2.8, -6.3, 1], [-171.2, -107.4, 3.3, 4.3, 2.8, 3.9, 0],
  // The downhill eaves pass beneath the ropewalk. Leave room for its bearers and the hold-down stones.
  [-171.7, -102.7, 3.1, 4.4, 5.06, -1.4, 1], [-172.3, -97.9, 3.7, 4.6, 5.04, -1.4, 0], [-173.1, -93.4, 4, 4.2, 2.6, -3.7, 1],
  /* on the ledge at the head of the public stair */ [-179.07, -77.82, 4.42, 3.99, 2.6, -1.7, 0], [-183.93, -75.65, 3.47, 3.05, 2.8, -9.4, 0], [-182.55, -70.35, 3.9, 3.95, 2.6, -13.3, 1], [-167.42, -68.15, 3.89, 3.29, 2.8, -9.4, 0], [-187.29, -66.65, 3.46, 4.03, 2.8, -15.7, 0], [-188.37, -76.29, 4.1, 3.69, 2.6, -6.4, 0]] as const).map(([x, z, wide, deep, high, turn, lit]) => ({ x, z, wide, deep, high, turn, lit: !!lit }));
/** beds: the middle of each patch of three rows, 4 m wide */
const BEDS: readonly V2[] = [[-168.4, -158.1], [-173.7, -152.9], [-168.6, -147.7], [-173.7, -89.9], [-178.6, -80], [-181.4, -73.5]];
const EARTH: Paint = { scan: 'plain', tint: [.13, .095, .06], wet: .35, grime: .7 }, GROUND: Paint = { scan: 'concrete-stained', tint: [.5, .44, .36], wet: .75, grime: .9 }, SLAB: Paint = { scan: 'paving-slabs', tint: [.72, .68, .62], wet: .8, grime: .6 };
const DARK: Paint = { scan: 'wood-dark', tint: [1, .82, .68], wet: .3, grime: .5 }, BOARDS: readonly Paint[] = [{ scan: 'wood-planks', tint: [1.3, 1.26, 1.18], wet: .3, grime: .6 }, { scan: 'metal-sheet', tint: [.6, .8, .76], wet: .5, grime: .8 }, { scan: 'plaster-mossy', tint: [.95, .92, .84], wet: .4, grime: .8 }];
const OVERHANG = .42, RISE = .34, TIN_DEPTH = .045, RIM = .06;

/** Each shed turns in plan. Its roof also rises along local +x.
 * Keep both faces of the thin sheet at the heights drawn below. */
export function sheds(): Solid[] {
  const out: Solid[] = [];
  for (const { x, z, high, wide, deep, turn } of SHEDS) {
    const yaw = turn * Math.PI / 360, u = Math.sin(yaw), v = Math.cos(yaw);
    const run = deep + 2*OVERHANG, slope = Math.atan2(RISE, run);
    const a = Math.sin(slope/2), b = Math.cos(slope/2), y = YARD + .06;
    out.push({
      tone: 'wall', x, y: y + high/2, z, hx: deep/2, hy: high/2, hz: wide/2,
      rot: { x: 0, y: u, z: 0, w: v },
    }, {
      tone: 'wall', floor: 'metal', x, y: y + high + RIM + (RISE - TIN_DEPTH)/2, z,
      hx: Math.hypot(run, RISE)/2, hy: Math.cos(slope)*TIN_DEPTH/2, hz: wide/2 + OVERHANG,
      rot: { x: u*a, y: u*b, z: v*a, w: v*b },
    });
  }
  return out;
}

export function yards(b: Block, s: Shape): void {
  const g = b.leaves, y = YARD + .06;
  // trodden ground from the rock to the walls, and one row of slabs down the middle, from the path's foot to the last shed
  const flat = (x0: number, x1: number, z0: number, z1: number, h: number, by: Paint): void => s.quad([x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], by, { uv: [[x0, -z1], [x1, -z1], [x1, -z0], [x0, -z0]] });
  for (let z = -170; z < -92; z += 6) flat(-178.5, z > -100 ? -167 : -163.4, z, z + 6, y, GROUND);
  // (here the rock steps back to the west, and the ground goes as far as its foot)
  for (const [i, x] of [-178.6, -179.1, -179.6, -180.6].entries()) flat(x, -167, -92 + i * 1.5, -90.5 + i * 1.5, y, GROUND);
  // (the far end lies 1 cm higher in the city: 4 cm up, and over the whole of its slab)
  for (let z = -86; z < -62; z += 6) flat(-186.5, z < -78 ? -174.6 : z < -70 ? -166.6 : -168.6, z, z + 6, y + .04, GROUND);
  for (let z = -160.5; z < -118; z += 1.05) s.box([-171.9 + luck('slab', z * 10) * .12, y, z], [-171 + luck('slab', z * 10 + 1) * .12, y + .04, z + .98], SLAB, { skip: 'y' });
  SHEDS.forEach((d, i) => shed(b, s, d, i));
  for (const [i, [x, z]] of BEDS.entries()) for (const k of [-1.5, 0, 1.5]) {
    s.box([x - 2, y, z + k - .55], [x + 2, y + .24, z + k + .55], EARTH, { skip: 'y', bevel: .06 }); for (const e of [-.58, .54]) s.box([x - 2.04, y, z + k + e], [x + 2.04, y + .3, z + k + e + .04], DARK, { skip: 'y' });
    for (let n = 0; n < 4; n++) g.at([x - 1.5 + n, y + .2, z + k + (luck('bed', i * 40 + k * 7 + n) - .5) * .4], n * 70, () => leafPot(g, null, { seed: 900 + i * 40 + n + k * 9, near: 0, pot: false, size: .42 + luck('leaf', i * 40 + k * 7 + n) * .35 }));
  }
  // a line of washing across the yards, and what people keep by the path's foot
  b.draw('line', [-165.4, YARD + 3.4, -154.6], 180, { seed: 721, to: [6.2, .2, .3] }); b.draw('line', [-166.2, YARD + 3.5, -120.4], 180, { seed: 722, to: [6.4, .2, -.4] });
  for (const [part, x, z, turn] of [['crates', -173.3, -141.7, 85], ['basket', -174.1, -141, 0], ['basket', -172.7, -141.1, 40], ['gas', -166.2, -140.2, 0], ['carton', -167.9, -128.4, 30], ['pot', -173.4, -145.2, 0], ['pot', -172.8, -145.6, 0], ['pot', -173.2, -134.6, 0]] as const) b.draw(part, [x, y, z], turn, { seed: Math.round(-x * 7 - z * 3) });
}
function shed(b: Block, s: Shape, { x, z, wide: W, deep: D, high: H, turn, lit }: Shed, i: number): void {
  // (its door looks along the gap to the south, toward whoever comes from Gold Street, or to the slabs)
  const y = YARD + .06, wall = BOARDS[i % 3]!, hx = D / 2, hz = W / 2;
  s.at([x, y, z], turn, () => {
    s.box([-hx, 0, -hz], [hx, H, hz], wall, { skip: 'yY' }); for (const a of [-1, 1]) for (const c of [-1, 1]) s.box([a * hx - .06, 0, c * hz - .06], [a * hx + .06, H, c * hz + .06], DARK, { skip: 'yY' });
    // A tin roof that leans, its rafters under the edge, and stones to hold it down.
    s.at([0, H, 0], 0, () => {
      const lean = RISE, o = OVERHANG, under = RIM - TIN_DEPTH;
      const roof: V3[] = [[-hx - o, RIM, hz + o], [hx + o, RIM + lean, hz + o], [hx + o, RIM + lean, -hz - o], [-hx - o, RIM, -hz - o]];
      const back: V3[] = roof.map(([x, , z]) => [x, x < 0 ? under : under + lean, z]);
      const tin = TIN(i);
      s.quad(roof[0]!, roof[1]!, roof[2]!, roof[3]!, tin);
      s.quad(back[3]!, back[2]!, back[1]!, back[0]!, tin);
      for (let k = 0; k < 4; k++) {
        const j = (k + 1) % 4;
        s.quad(roof[k]!, back[k]!, back[j]!, roof[j]!, tin);
      }
      const run = D + 2*o, up = (q: number) => lean * (.5 + q / run);
      // Cladding reaches the underside of the rafters even on the high side.
      const corners = [[-hx, hz], [hx, hz], [hx, -hz], [-hx, -hz]] as const;
      for (let k = 0; k < 4; k++) {
        const [u, v] = corners[k]!, [a, c] = corners[(k+1)%4]!;
        s.quad([u, 0, v], [a, 0, c], [a, under + up(a), c], [u, under + up(u), v], wall);
      }
      const e = hx + o - .05;
      for (let k = -1; k <= 1; k++) s.tube([[-e, up(-e) - .015, k * hz * .9], [e, up(e) - .015, k * hz * .9]], .035, DARK, 5);
      const angle = Math.atan2(lean, run)/2;
      const onTin = new Quaternion(0, 0, Math.sin(angle), Math.cos(angle));
      for (let k = 0; k < 4; k++) {
        const q = (luck('stone', i * 9 + k) - .5) * D;
        s.at([q, RIM + up(q), (k - 1.5) * W * .24], 0, () => {
          const u = .105 + luck('stone width', i * 9 + k) * .066;
          s.at([0, 0, 0], luck('stone yaw', i * 9 + k) * 58 - 29, () =>
            s.box([-u, -.002, -.105], [u, .108, .105], GROUND, { bevel: .033, skip: 'y' }));
        }, onTin);
      }
    });
    for (let floor = 0; floor * 2.7 + 2.2 < H; floor++) for (const side of [0, -90, 90]) {
      const w = side ? W : D, out = side ? hx : hz; s.at([0, floor * 2.7, 0], side, () => {
        const door = !floor && side === 0; if (door) { s.box([-.85, 0, out], [.05, 2, out + .05], DARK, { skip: 'z' }); s.box([-.2, .95, out + .05], [-.12, 1.1, out + .09], { scan: 'plain', tint: [.42, .29, .12], metal: .9, wet: .6 }); }
        const at = door ? .35 : -.5, tall = .85; if (at + 1 < w / 2) { s.pane({ at: [at, 1.05, out + .02], wide: 1, tall, room: (i * 3 + floor + side + 90) % 8, lit: lit && side <= 0 ? .9 : 0, colour: [1, .7, .4] }); for (const [a, c, e, f] of [[-.05, -.06, 1.05, 0], [-.05, tall, 1.05, tall + .06], [-.05, 0, 0, tall], [1, 0, 1.05, tall], [.48, 0, .52, tall]] as const) s.box([at + a, 1.05 + c, out], [at + e, 1.05 + f, out + .06], DARK, { skip: 'z' }); }
      });
    }
    if (lit) { s.box([-1.12, 2.02, hz + .12], [-.96, 2.2, hz + .28], { scan: 'plain', tint: [1, .7, .4], glow: .3 }, { bevel: .04 }); slack(s, [-1.04, 2.2, hz + .2], [-1.04, 2.5, hz], .02, .01); s.lamp({ at: [-1.04, 2.05, hz + .4], colour: [1, .66, .34], power: 26, reach: 6.5, kind: 'lamp' }); }
  });
  if (H > 4) b.draw('washing', [x - hx - .02, y + 4.9, z], turn - 90, { seed: 740 + i, wide: 2.2 });
}
