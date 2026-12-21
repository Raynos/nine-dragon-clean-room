// S1, Covered Road. Coordinates are those of stack-plan.data.mjs, in metres.
// No Three, Rapier or DOM dependencies. The game supplies the 60 × 9 m road
// surface. Both the renderer and physics take everything above it from here.
import type { Anchor, Vec } from '../core/hook';
import type { BoxCol } from '../core/physics';
import type { Shade } from '../places/build';

export const STREET_ID = 'covered-road';
export const STREET = { start: -112, end: -52, left: -33, right: -24, centre: -28.5, top: 13.5 } as const;
// Street bridge centrelines. The two hanging service pipes sit below
// each deck. Keep the third-person lens out of the covered span.
export const SKY_BRIDGES = [
  { x: -97.45, y: 20.85, z: -33.7, length: 10.4, seed: 933 },
  { x: -58.5, y: 15.5, z: -33.7, length: 10.4, seed: 731 },
] as const;
// Fittings near the stair. The same dimensions keep the spring arm
// outside each service without blocking circulation under it.
export const STAIR_MAIN = -102.53, STAIR_BEND = 2.8;
export const STAIR_LIGHTS = [
  [-102.027, -24.415, 3.825, 0.4, 1], [-95.52, -24.86, 6.88, 0.5, 0],
  [-95.52, -34.3, 9.36, 0.54, 1], [-94.08, -32.18, 5.71, 1.58, 0],
] as const;
export const TEA_BLADE = ['teahouse-neon', -97.35, 6.45, -1, 2.38, 2.34] as const;
// Pigeon Walk (r3) goes under the tower on the left. West Roofs (r4)
// continues under the block opposite. Keep the first two floors open.
export const PIGEON_ARCADE = {
  start: -71.2, left: 4, right: 2, floors: 2, width: 3.2, height: 3.5,
  // Steel shafts at the ends of the beams beneath the return windows.
  piers: [-35.73, -21.26], depth: .64, span: 2.74,
} as const;
/** Centre of the blue towel in the third window above the road. */
// Shared by the physical strainer, droplets, wet paving and street animals.
export const OUTLET = { x: -100.27, z: -30.6, y: 2.491, floor: .03, run: 1.428 } as const;
export const BLUE_TOWEL = { x: -91.74, y: 9.57, z: -31.55 } as const;
export const STREET_DOORS = [
  { id: 's4', x0: -86, x1: -80, z: STREET.left },
  { id: 'k7', x0: -78.5, x1: -73.5, z: STREET.right },
  { id: 's15', x0: -70, x1: -66, z: STREET.right },
] as const;

/** Centre of a Covered Road bench from the operator's toes, in metres. */
export const HATCH_REACH = .706;
export type Trade = 'noodles' | 'radio' | 'mei' | 'tea' | 'produce' | 'laundry';
/** Projection of the canvas and its hanging sign from the wall. The
 * cloth mesh and the camera use the same opening on all six frontages. */
export const shopApron = (id:Trade) => id === 'noodles' ? 2.24 : id === 'laundry' ? .52 : 1.16;
// The fitted kitchens hang their pans on the left and have a clear right
// entrance. Use the other post in the bays with projecting shop signs.
export const soupSign = (width: number, fitted: boolean) => ({
  x: (fitted ? 1 : -1) * (width / 2 - 1.22), y: 2.51, z: .15, height: .54, halfWidth: .52, top: 3.084,
});
export interface StreetShop extends Vec {
  id: Trade;
  /** yaw looks from behind the counter into the street */
  yaw: number;
  out: 1 | -1;
  wall: number;
  width: number;
  depth: number;
  counter: Vec;
  operator: Vec;
}
// Keep the ledge, its collision and the close prop anchors on the same mark.
export const repairLedge = (s: StreetShop) => ({
  x: s.x-s.width/2+.18, z: s.wall+1.097, y: s.y+.984, depth: .509, half: .649,
});
function shop(id: Trade, x: number, out: 1 | -1, width: number, y = 0, depth = 3.7): StreetShop {
  const wall = out === 1 ? STREET.left : STREET.right;
  const overhang = id === 'noodles' ? 1.13 : 0;
  return {
    id, x, y, z: wall + out * (0.85 + overhang), out, yaw: out === 1 ? 0 : Math.PI, width, wall, depth,
    counter: { x: x - 0.68 * out, y: y + 0.94, z: wall + (overhang - 0.32) * out },
    operator: { x: x - 0.68 * out, y, z: wall + (overhang - .32 - HATCH_REACH) * out },
  };
}
export interface StreetStair { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }
/** Visible treads are centred on the smooth ramp followed by the controller. */
export function stairFlight(s: StreetStair) {
  const n = Math.ceil((s.y1 - s.y0) / .195);
  return { n, step: (s.x1 - s.x0) / n, rise: (s.y1 - s.y0) / n };
}
export interface StreetBox extends BoxCol {
  shade: Shade;
  kind: 'wall' | 'shop' | 'deck' | 'stair' | 'rail' | 'soffit' | 'counter' | 'stock' | 'gate';
}
export interface StreetPlan {
  boxes: StreetBox[];
  stairs: StreetStair[];
  shops: StreetShop[];
  anchors: Anchor[];
}

function road(): StreetPlan {
  const boxes: StreetBox[] = [], anchors: Anchor[] = [];
  const shops = [
    shop('noodles', -103.4, 1, 7.6), shop('radio', -106, -1, 6.8, 0, 3.3),
    shop('mei', -89.5, 1, 6.6), shop('tea', -75, 1, 7.8), shop('produce', -60, -1, 7.6),
    shop('laundry', -103.4, 1, 7.6, 3.5),
  ];
  const box = (kind: StreetBox['kind'], shade: Shade, a: number, b: number, lo: number, hi: number, c: number, d: number): void => {
    boxes.push({ kind, shade, x: (a + b) / 2, y: (lo + hi) / 2, z: (c + d) / 2,
      hx: Math.abs(b - a) / 2, hy: (hi - lo) / 2, hz: Math.abs(d - c) / 2 });
  };
  const deck = (a: number, b: number, y: number, c: number, d: number): void => box('deck', 'slab', a, b, y - 0.26, y, c, d);
  const rail = (a: number, b: number, y: number, c: number, d: number): void => box('rail', 'rail', a - 0.035, b + 0.035, y, y + 0.99, c - 0.035, d + 0.035);
  const hook = (id: string, x: number, y: number, z: number, lx: number, lz: number): void => {
    anchors.push({ id: 'road-' + id, x, y: y + 0.12, z, land: { x: lx, y, z: lz } });
  };

  // Complete rooms with two ways past each counter, a back bench and a lintel.
  for (const s of shops) {
    const { x, y, out, wall, width, depth, counter: c } = s, a = x - width / 2, b = x + width / 2, back = wall - depth * out;
    box('shop', 'floor', a, b, y - 0.22, y, wall, back);
    box('shop', 'room', a, b, y, y + 3.27, back, back + 0.18 * out);
    for (const edge of [a, b - 0.18]) box('shop', 'wall', edge, edge + 0.18, y, y + 3.27, wall, back);
    box('shop', 'trim', a, b, y + 2.82, y + 3.27, wall, wall - 0.25 * out);
    if (s.id !== 'noodles') box('shop', 'slab', a, b, y + 3.27, y + 3.5, wall, back);
    box('counter', 'wood', c.x - width / 2 + 2.0, c.x + width / 2 - 2.0, y, c.y, c.z - 0.37, c.z + 0.37);
    if (s.id === 'radio') {
      const ledge = repairLedge(s);
      box('stock','wood',ledge.x,ledge.x+ledge.depth,ledge.y-.058,ledge.y,ledge.z-ledge.half,ledge.z+ledge.half);
    }
    box('stock', 'wood', a + 0.24, b - 0.24, y, y + 0.87, back + 0.18 * out, back + 0.86 * out);
  }
  // The slit behind the left stair is a second flight, open to the gallery.
  for (const out of [1, -1]) {
    const wall = out === 1 ? STREET.left : STREET.right;
    const holes = [
      ...STREET_DOORS.filter(d => d.z === wall).map(d => [d.x0, d.x1, 4]),
      ...shops.filter(s => s.wall === wall && !s.y).map(s => [s.x - s.width / 2, s.x + s.width / 2, s.id === 'noodles' ? 7 : 3.5]),
    ].sort((a, b) => a[0] - b[0]);
    let prev: number = STREET.start;
    for (const [a, b, h] of holes) {
      if (a > prev) box('wall', 'mass', prev, a, 0, 3.5, wall, wall - out * 0.44);
      box('wall', 'wall', a, b, h, 10, wall, wall - out * 0.44);
      prev = b;
    }
    box('wall', 'mass', prev, STREET.end, 0, 3.5, wall, wall - out * 0.44);
    // Fill each remaining span above the shutters. Leave the inner flight clear.
    let u: number = STREET.start;
    for (const [a, b] of [...holes, [STREET.end, STREET.end]]) {
      if (a > u && !(out === 1 && Math.abs(u + 99.6) < 1e-6)) box('wall', 'wall', u, a, 3.5, 10, wall, wall - out * 0.44);
      u = b;
    }
    // The elevated train passes through real holes on both sides.
    for (const [a, b] of [[STREET.start, -84.2], [-79.8, STREET.end]]) box('wall', 'wall', a, b, 10, STREET.top, wall, wall - out * 0.44);
  }
  box('wall', 'wall', -99.6, -92.8, 3.5, 10, -35.35, -35.1);
  box('wall', 'wall', -99.6, -92.8, 9.5, 10, -35.35, -33);
  for (const edge of [-99.6, -92.95]) box('wall', 'wall', edge, edge + 0.15, 3.5, 9.5, -35.1, -33);
  // Covered entrance, the deck of the Pigeon Roofs, and the far service bridge.
  box('soffit', 'slab', -112, -106.8, 5.55, 6.2, -33, -24);
  box('soffit', 'slab', -90, -72, 13.2, 13.5, -33, -24);
  box('soffit', 'slab', -65.8, -61.8, 6.8, 7.4, -33, -24);

  const stairs: StreetStair[] = [];
  const stair = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void => {
    stairs.push({ x0, x1, y0, y1, z0, z1 });
    const dx = x1 - x0, dy = y1 - y0, angle = Math.atan(dy / dx), half = 0.14;
    boxes.push({ kind: 'stair', shade: 'floor', x: (x0 + x1) / 2, y: (y0 + y1) / 2 - half / Math.cos(angle), z: (z0 + z1) / 2,
      hx: Math.hypot(dx, dy) / 2, hy: half, hz: (z1 - z0) / 2, rot: { x: 0, y: 0, z: Math.sin(angle / 2), w: Math.cos(angle / 2) } });
  };
  // A continuous circuit. Start by the radio, cross above Mei, go through the
  // recess to the laundry, descend facing the goods door. Each flight has a landing.
  stair(-102.2, -96.6, 0, 3.5, -26.05, -24);
  deck(-96.6, -94.5, 3.5, -26.05, -24);
  stair(-94.5, -89.5, 3.5, 6.5, -26.05, -24);
  deck(-89.5, -86.4, 6.5, -33, -24);
  deck(-94.3, -89.5, 6.5, -33, -30.95);
  deck(-94.3, -92.8, 6.5, -35.1, -33);
  stair(-98.2, -94.3, 3.5, 6.5, -35.1, -33);
  deck(-99.6, -98.2, 3.5, -35.1, -33);
  deck(-107.2, -98.2, 3.5, -33, -31.0);
  stair(-93.0, -98.2, 0, 3.5, -33, -31.0);
  rail(-107.1, -104.8, 3.5, -31.06, -31.06);
  rail(-103.1, -99.7, 3.5, -31.06, -31.06);
  rail(-94.2, -89.5, 6.5, -31, -31);
  rail(-89.45, -89.45, 6.5, -30.95, -29.65);
  rail(-89.45, -89.45, 6.5, -28.0, -26.05);
  rail(-86.45, -86.45, 6.5, -32.95, -24.1);
  hook('laundry', -103.9, 3.5, -30.89, -103.9, -31.9);
  hook('radio', -95.6, 3.5, -26.16, -95.6, -25.0);
  hook('crossing', -89.61, 6.5, -28.82, -88.45, -28.82);
  // The west landing is a closed goods cage. Behind it is a drop to
  // the lower flats. Leave the rest of the street open to the east.
  box('gate','metal',STREET.start-.181,STREET.start+.019,0,5.55,STREET.left,STREET.right);
  return { boxes, stairs, shops, anchors };
}

export const COVERED_ROAD = road();

/** Transform the local plan once, before either physics or the look consumes it. */
export function coveredRoadAt(y: number): StreetPlan {
  const move = <T extends { y: number }>(p: T): T => ({ ...p, y: p.y + y });
  return {
    boxes: COVERED_ROAD.boxes.map(move),
    stairs: COVERED_ROAD.stairs.map(s => ({ ...s, y0: s.y0 + y, y1: s.y1 + y })),
    shops: COVERED_ROAD.shops.map(s => ({ ...move(s), counter: move(s.counter), operator: move(s.operator) })),
    anchors: COVERED_ROAD.anchors.map(a => ({ ...move(a), land: move(a.land) })),
  };
}
