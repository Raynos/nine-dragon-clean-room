// The stack's through car. Local +Z points to the first cab. The mechanics
// own poses, seats, door travel and the moving roof. All dimensions below
// are read from the same plan used to build the kinematic bodies.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import type { Ride } from '../core/rides';
import {
  BENCH, BOARD, CAB, CARS, CEILING, COUPLING, DOOR, DRUM, HALF, HEAD, LEVERS, PLATE, PORTAL, POST, POSTS_AT, STRAPS, WAIST, WALL,
  benches, straps,
} from '../course/car-plan';
import { HOOD } from './platform-light';
import { Geo, S, V3 } from '../look/geo';
import { BADGE, DASH, GOLD, GRIP, IRON, IVORY, JADE, NEXT, RED, RUBBER, SILVER, WINE, plaque } from './livery';

const { x: X, z: Z } = HALF;
const both = [1, -1] as const;
type Cab = (typeof CARS)[number]['cab'];

function chassis(g: Geo) {
  g.hex(0x5d594d).box(2 * X, 0.2, 2 * Z, 0, -0.1, 0);
  // Worn planks, rubber sill and steel nosing. The polished floor stays
  // within a few millimetres of the running surface.
  for (let i = -5; i <= 5; i++) {
    g.hex(i % 2 ? 0x8a6951 : 0x966f4d).box(0.238, 0.013, 8.98, i * 0.24, 0, 0);
  }
  for (const d of both) {
    g.hex(SILVER).box(0.24, 0.047, 2.08, 1.38 * d, 0, 0);
    g.hex(GOLD).box(0.052, 0.025, 2.04, 1.36 * d, 0.02, 0);
    g.hex(IRON).box(0.31, 0.46, 8.83, 1.22 * d, -0.4, 0);
    g.hex(RUBBER).box(0.16, 0.13, 8.91, 1.34 * d, -0.56, 0);
    g.hex(0x786b5a).box(0.23, 0.51, 3.34, d * 1.04, -0.68, 0);
    for (let z = -1.46; z < 1.53; z += 0.37) g.hex(GRIP).box(0.27, 0.43, 0.055, d * 1.04, -0.68, z);
    for (const e of both) {
      const a = Z * 0.7 * e;
      g.hex(RUBBER).box(0.44, 0.64, 1.86, d * 0.93, -0.54, a);
      for (const t of [-0.56, 0.56]) {
        g.hex(GRIP).cyl(0.39, 0.39, 0.42, 12, d * 1.02 - 0.21, -0.74, a + t, 'x');
        g.hex(0x776f61).cyl(0.22, 0.22, 0.09, 10, d * 1.23 - 0.045, -0.74, a + t, 'x');
      }
      g.hex(SILVER).box(0.12, 0.17, 1.38, d * 1.28, -0.73, a);
    }
  }
}

function jammedLatch() {
  // The seized tread spans only the gap in the moving leaves. A broken
  // amber tread and the red warning lamp remain readable from either side.
  const g = new Geo();
  g.hex(IRON).box(0.32, 0.242, 0.679, 0, 0.151, 0);
  g.hex(GOLD).box(0.342, 0.081, 0.676, 0, 0.306, 0);
  for (let i = -2; i <= 2; i++) g.at(0, 0.151, 0.128 * i, 0, 0.24)
    .hex(RUBBER).box(0.335, 0.187, 0.057).pop();
  g.hex(WINE).box(0.121, 0.136, 0.376, 0, 1.968, 0);
  g.surf(S.emissive).color(4.79, 0.162, 0.031).box(0.155, 0.074, 0.304, 0, 1.966, 0).surf(S.concrete);
  return g.build();
}

function falseSeat() {
  const g = new Geo();
  g.hex(JADE).box(0.286, 0.048, 0.794, -0.144, 0, 0);
  for (const d of both) g.hex(GOLD).box(0.218, 0.017, 0.038, -0.138, 0.028, 0.326 * d);
  g.hex(GRIP).box(0.037, 0.09, 0.227, -0.291, -0.022, 0);
  g.hex(GOLD).box(0.024, 0.041, 0.176, -0.312, -0.037, 0);
  return g.build();
}

function seatRows(g: Geo, cab: Cab): void {
  for (const { end, side, z } of benches(cab)) {
    const x = side * (BENCH.in + BENCH.out) / 2, mid = (z[0] + z[1]) / 2 * end, wide = z[1] - z[0];
    g.hex(0x564a40).box(0.3, BENCH.seat - 0.1, wide, x, (BENCH.seat - 0.1) / 2, mid);
    if (cab === -1 && side === 1 && end === -1) {
      for (const [lo, hi] of [[z[0], 2.19], [3.011, z[1]]]) {
        g.hex(JADE).box(BENCH.out - BENCH.in, 0.13, hi - lo, x, BENCH.seat - 0.065, -(lo + hi) / 2);
      }
      g.hex(GRIP).box(0.41, 0.049, 0.816, x, BENCH.seat - 0.095, -2.6);
      g.hex(IVORY).box(0.191, 0.031, 0.423, x, BENCH.seat - 0.066, -2.6);
      g.hex(RED).box(0.189, 0.014, 0.053, x, BENCH.seat - 0.046, -2.599);
      g.hex(GOLD).cyl(0.027, 0.027, 0.864, 6, 1.298, BENCH.seat, -3.031, 'z');
    } else g.hex(JADE).box(BENCH.out - BENCH.in, 0.13, wide, x, BENCH.seat - 0.065, mid);
    g.hex(0x2c7067).box(0.087, BENCH.back - BENCH.seat, wide, side * 1.35, (BENCH.back + BENCH.seat) / 2, mid);
    for (let p = BENCH.first + BENCH.pitch / 2; p < z[1]; p += BENCH.pitch) {
      if (cab === -1 && side === 1 && end === -1 && p > 2.19 && p < 3.011) continue;
      g.hex(0x184a43).box(0.41, 0.075, 0.023, x, BENCH.seat - 0.036, p * end)
        .box(0.13, 0.43, 0.022, side * 1.35, 0.68, p * end);
    }
    g.hex(0x8e5b37).box(BENCH.boardOut - BENCH.in, 0.93, BENCH.board[1] - BENCH.board[0],
      x, 0.465, end * (BENCH.board[0] + BENCH.board[1]) / 2);
    g.hex(SILVER).cyl(POST.thick / 2, POST.thick / 2, CEILING, 8, side * POST.x, 0, end * POST.z);
    g.hex(0xa77c4f).cyl(0.034, 0.034, 0.62, 8, side * POST.x, 0.84, end * POST.z);
    g.hex(SILVER).cyl(0.034, 0.034, STRAPS.x + 0.08, 6,
      side * (STRAPS.x + POST.x) / 2 - 0.35, STRAPS.y, end * POST.z, 'x');
  }
}

// Keep the plates under the player's feet even when the nearest partition
// is between the player and the camera.
function bridge(g: Geo, end: 1 | -1): void {
  g.at(0, 0, 0, end === 1 ? 0 : Math.PI);
  g.hex(0x75716b).cyl(PLATE, PLATE, 0.128, 16, 0, end === 1 ? -0.118 : -0.138, COUPLING);
  for (let i = -2; i <= 2; i++) g.hex(RUBBER).box(1.08, 0.015, 0.023, 0, end === 1 ? 0.014 : -0.006, COUPLING + i * 0.13);
  g.pop();
}

function gangway(g: Geo, end: 1 | -1): void {
  const u = PORTAL.clear, w = X - u;
  g.at(0, 0, 0, end === 1 ? 0 : Math.PI);
  for (const side of both) {
    g.hex(IVORY).box(w, CEILING, WALL, side * (u + w / 2), CEILING / 2, Z - WALL / 2);
    g.hex(RED).box(w, 0.54, 0.05, side * (u + w / 2), 0.76, Z - 0.006);
    g.hex(SILVER).box(0.075, PORTAL.high, WALL + 0.024, side * (u + 0.038), PORTAL.high / 2, Z - WALL / 2);
    for (let i = 0; i < 5; i++) {
      g.hex(i % 2 ? GRIP : RUBBER).box(i % 2 ? 0.12 : 0.08, CEILING - 0.11, 0.087, side * DRUM, CEILING / 2, Z + i * 0.071);
    }
  }
  g.hex(IRON).box(u * 2, CEILING - PORTAL.high, WALL, 0, (CEILING + PORTAL.high) / 2, Z - WALL / 2);
  g.hex(GRIP).box(1.6, 0.1, COUPLING - Z, 0, CEILING - 0.05, (COUPLING + Z) / 2);
  g.at(0, (BOARD.y[0] + BOARD.y[1]) / 2, Z - 0.111, Math.PI);
  plaque(g, NEXT, BOARD.half * 2, BOARD.y[1] - BOARD.y[0], 2.2);
  g.pop().pop();
}

function cabEnd(g: Geo, end: 1 | -1) {
  g.at(0, 0, 0, end === 1 ? 0 : Math.PI);
  const nose = CAB.nose, front = (CAB.to + nose) / 2;
  // A rounded three-piece brow, sloping corner posts, a pair of enamelled
  // lamp bezels and separate white headlights and red tail lamps.
  for (const d of both) {
    g.hex(IRON).box(0.13, CEILING - 0.1, 0.13, d * 1.29, 1.34, CAB.to);
    g.hex(IVORY).box(0.74, 1.13, 0.12, d * 0.99, 0.56, CAB.from);
    g.hex(0x917357).box(0.1, 1.58, 0.13, d * 0.59, 1.81, CAB.from);
    g.hex(IVORY).box(0.84, 0.31, 0.13, d * 0.99, 2.54, CAB.from);
    g.at(d * 1.18, 1.72, front, d * 0.55, -0.14).hex(SILVER).box(0.14, 1.66, 0.18).pop();
    g.at(d * 1.21, 0.51, front, d * 0.69);
    g.hex(SILVER).box(0.56, 1.16, 0.19);
    g.hex(RED).box(0.56, 0.52, 0.21, 0, 0.14, 0);
    g.pop();
    g.hex(0x24282a).cyl(0.19, 0.18, 0.12, 16, d * 0.76, 0.55, nose - 0.12, 'z');
    g.color(end > 0 ? 5 : 2.9, end > 0 ? 4.6 : 0.12, end > 0 ? 3.72 : 0.04)
      .surf(S.emissive).cyl(0.146, 0.146, 0.04, 14, d * 0.76, 0.55, nose - 0.024, 'z').surf(S.concrete);
    g.hex(RUBBER).at(d * 0.48, 1.45, nose - 0.13, 0, -0.12, d * 0.41).box(0.024, 0.86, 0.033).pop();
  }
  g.hex(IVORY).box(1.28, 1.03, 0.13, 0, 0.51, CAB.from)
    .box(2 * X, 0.22, 0.12, 0, CEILING - 0.11, CAB.from);
  g.hex(SILVER).box(2.12, 1.13, 0.325, 0, 0.47, front);
  g.hex(RED).box(2.18, 0.58, 0.076, 0, 0.63, nose - 0.054);
  g.hex(GRIP).box(2.64, 0.19, 0.36, 0, -0.12, front);
  g.hex(RUBBER).box(2.57, 0.12, 0.33, 0, WAIST - 0.04, front);
  g.hex(IRON).box(0.09, 1.48, 0.12, 0, 1.77, front + 0.04);
  g.hex(RED).box(2.66, 0.41, 0.34, 0, 2.59, front - 0.06);
  g.hex(GRIP).box(1.42, 0.34, 0.12, 0, 2.49, front + 0.07);
  g.at(0, 2.49, front + 0.14);
  plaque(g, NEXT, 1.28, 0.28, 2.7);
  g.pop();
  g.at(0, 0.67, nose - 0.007);
  plaque(g, BADGE, 0.87, 0.21, 1.23);
  g.pop();
  // Console below the driver's sight line. Leave the specified driver
  // position and both knees clear of the pedestal and brake levers.
  g.hex(0x404845).box(2.33, 0.87, 0.36, 0, 0.43, 4.48);
  g.hex(0x3d584f).box(2.22, 0.16, 0.36, 0, 0.94, 4.35);
  g.at(0, 1.03, 4.35, Math.PI, -Math.PI / 2);
  plaque(g, DASH, 0.92, 0.19, 1.9);
  g.pop();
  for (let d = 0; d < 4; d++) {
    const x = (d < 2 ? 1 : -1) * (d % 2 ? 0.92 : 0.73);
    g.hex(GRIP).cyl(0.089, 0.095, 0.04, 12, x, 1.018, 4.34);
    g.color(0.35, 1.36, 0.9).surf(S.emissive).cyl(0.071, 0.071, 0.012, 10, x, 1.058, 4.34).surf(S.concrete);
    g.hex(WINE).box(0.02, 0.012, 0.071, x, 1.078, 4.36);
  }
  for (const side of both) {
    const x = LEVERS.x * side;
    g.hex(GRIP).cyl(.042,.042,.012,10,x,1.02,4.242);
    g.hex(SILVER).tube([V3(x,1.032,4.242),V3(x,LEVERS.y,LEVERS.z)],.011,6);
    g.hex(side === -1 ? WINE : GRIP).cyl(.021,.021,.115,9,x-.0575,LEVERS.y,LEVERS.z,'x');
    g.hex(GOLD).cyl(.022,.022,.009,9,x-.052,LEVERS.y,LEVERS.z,'x');
  }
  g.hex(IRON).cyl(0.086, 0.086, 0.4, 8, CAB.seat[0], 0, CAB.seat[1]);
  g.hex(0x405b51).box(0.51, 0.09, 0.49, 0, BENCH.seat - 0.045, CAB.seat[1]);
  g.pop();
}

function sidewall(side: 1 | -1, index: number) {
  const g = new Geo();
  g.at(side * (X - WALL / 2), 0, 0, side * Math.PI / 2);
  for (const d of both) {
    const w = Z - DOOR.half, x = d * (Z + DOOR.half) / 2;
    g.hex(SILVER).box(w, WAIST, WALL, x, WAIST / 2, 0);
    g.hex(RED).box(w, 0.53, 0.035, x, 0.65, 0.044);
    g.hex(IVORY).box(w, 0.075, 0.038, x, 0.96, 0.044);
    g.hex(WINE).box(w, 0.037, 0.042, x, 0.38, 0.044);
    g.hex(IRON).box(w, 0.055, 0.15, x, WAIST - 0.025, 0);
    for (let j = 0; j < 4; j++) g.hex(0xa6a49b).box(w, 0.022, 0.024, x, 0.08 + j * 0.071, 0.055);
    for (const at of POSTS_AT) {
      g.hex(GRIP).box(0.108, HEAD - WAIST, WALL, d * at, (WAIST + HEAD) / 2, 0);
      g.hex(SILVER).box(0.065, HEAD - WAIST, 0.12, d * at, (WAIST + HEAD) / 2, 0);
    }
    g.hex(IRON).box(w, 0.069, 0.081, x, HEAD - 0.1, 0);
    g.hex(SILVER).box(w, 0.061, 0.055, x, 2.25, 0);
    if (d === 1) {
      g.at(x + 0.26, 0.65, 0.068);
      plaque(g, BADGE, 1.31, 0.31, 0.87);
      g.pop();
    } else {
      // Car number in three short brass strokes.
      for (let k = 0; k <= index; k++) g.hex(GOLD).box(0.079, 0.29, 0.018, x + (k - index / 2) * 0.131, 0.65, 0.067);
    }
    g.hex(GRIP).box(0.092, DOOR.high, 0.11, d * (DOOR.half + 0.046), DOOR.high / 2, 0);
    g.hex(GOLD).box(0.046, 1.04, 0.091, d * (DOOR.half + 0.082), 0.58, -0.018);
  }
  if (index === 2 && side === 1) {
    // Scuffed tags under three specific inspection windows. This side's
    // local horizontal axis runs backwards along the length of the car.
    for (const [i, z] of [2.45, 3.65, -2.55].entries()) {
      g.hex(WINE).box(0.304, 0.201, 0.055, -z, 1.103, 0.089);
      for (let j = 0; j <= i; j++) g.surf(S.emissive).color(1.921, 1.361, 0.411)
        .box(0.04, 0.128, 0.04, -z + 0.077 * (j - i * 0.5), 1.106, 0.124).surf(S.concrete);
    }
  }
  g.hex(SILVER).box(2 * Z, CEILING - HEAD, WALL, 0, (HEAD + CEILING) / 2, 0);
  g.hex(IVORY).box(DOOR.half * 2, HEAD - DOOR.high, WALL, 0, (DOOR.high + HEAD) / 2, 0);
  if (index === 1 && side === 1) {
    const lip = HOOD.out - X + WALL/2;
    g.hex(WINE).box(1.94,.117,lip,0,HOOD.y+.016,lip/2);
    g.hex(GOLD).box(1.88,.017,.031,0,HOOD.y+.065,lip);
    g.surf(S.emissive).color(3.7,2.13,.69).box(1.776,.05,.081,0,HOOD.y-.021,lip-.026).surf(S.concrete);
    for (const dx of [-.857,-.46,0,.46,.857]) g.hex(IRON).box(.022,.091,.065,dx,HOOD.y,lip);
  }
  // Outward-facing illuminated destination, inside-facing line diagram.
  g.hex(GRIP).box(1.8, 0.42, 0.13, 0, 2.36, 0);
  g.at(0, 2.36, 0.073);
  plaque(g, NEXT, 1.65, 0.37, 2.18);
  g.pop();
  g.at(0, 2.36, -0.073, Math.PI);
  plaque(g, 4, 1.73, 0.39, 1.08, true);
  g.pop().pop();
  return g;
}

function leaf() {
  const g = new Geo(), w = DOOR.half;
  g.hex(SILVER).box(w, WAIST, 0.063, 0, WAIST / 2, 0);
  g.hex(RED).box(w, 0.52, 0.068, 0, 0.64, 0);
  g.hex(WINE).box(w, 0.034, 0.079, 0, 0.37, 0);
  g.hex(GRIP).box(w, 0.079, 0.055, 0, 0.05, 0);
  for (const d of both) {
    g.hex(SILVER).box(0.104, 0.93, 0.063, d * (w / 2 - 0.052), WAIST + 0.445, 0);
    g.hex(RUBBER).box(0.028, 0.87, 0.068, d * (w / 2 - 0.11), WAIST + 0.44, 0);
    g.hex(GRIP).box(0.025, DOOR.high, 0.07, d * (w / 2 - 0.013), DOOR.high / 2, 0);
    g.hex(GOLD).box(0.031, DOOR.high - 0.21, 0.07, d * (w / 2 - 0.041), DOOR.high / 2, 0);
  }
  g.hex(SILVER).box(w, 0.12, 0.063, 0, DOOR.high - 0.06, 0);
  g.hex(RUBBER).box(w * 0.77, 0.032, 0.067, 0, 1.108, 0);
  return g.build();
}

function lid(cab: Cab, phone: boolean) {
  const g = new Geo();
  // Standing surface matches the kinematic roof's 3.05 m. Casing steps
  // outward below it, keeping space between the station and the eaves.
  g.hex(IVORY).box(X * 2, 0.12, Z * 2, 0, CEILING + 0.06, 0);
  g.hex(0x7d7765).box(2.51, 0.18, 9.46, 0, 2.96, 0);
  for (const side of both) {
    g.hex(RED).box(0.19, 0.2, 9.04, side * 1.41, 2.77, 0);
    g.hex(SILVER).at(side * 1.328, 2.92, 0, 0, 0, -side * 0.53).box(0.35, 0.092, 9.04).pop();
    g.hex(IRON).box(0.048, 0.025, 8.81, side * 1.118, 3.05, 0);
    g.hex(GOLD).box(0.052, 0.06, 9.03, side * 1.47, 2.648, 0);
    for (let j = -1; j <= 1; j++) {
      g.hex(IRON).box(0.29, 0.09, 2.25, side * 0.76, 2.7, j * 2.56);
      g.color(2.88, 2.31, 1.46).surf(S.emissive).box(0.16, 0.055, 2.12, side * 0.76, 2.63, j * 2.56).surf(S.concrete);
    }
  }
  if (cab) g.hex(SILVER).box(2.57, 0.25, 0.41, 0, 2.81, cab * (Z + 0.18));
  const ceiling = g.idx.length;
  for (const side of both) {
    g.hex(SILVER).cyl(0.029, 0.029, 7.91, 8, side * STRAPS.x, STRAPS.y, -3.96, 'z');
  }
  for (const { x, z } of straps(cab)) {
    const { ring, r, y } = STRAPS;
    g.hex(0x806142).box(0.053, y - ring - r, 0.046, x, (y + ring + r) / 2, z);
    if (phone) {
      // Same bottom edge as the round ceramic ring on desktop. The guard
      // takes it at that point while turning to inspect the bench.
      g.hex(IVORY).tube([
        V3(x,ring+r,z), V3(x,ring+.012,z-r), V3(x,ring-r,z-.056),
        V3(x,ring-r,z+.056), V3(x,ring+.012,z+r), V3(x,ring+r,z),
      ],.014,4);
    } else {
      const loop = Array.from({ length: 10 }, (_, i) => {
        const a = i / 9 * 2 * Math.PI;
        return V3(x, ring + r * Math.cos(a), z + r * Math.sin(a));
      });
      g.hex(IVORY).tube(loop, 0.014, 4);
    }
  }
  return {geometry:g, ceiling};
}

/** The normal camera is allowed to stand across the coupling from its
 * rider. Only open the partitions between them, in the drawn car's own
 * frame, including on a bend. Never cut a car seen from the platform. */
function across(end: number, cab: Cab, eye: number, target: number): boolean {
  const driver = end === cab;
  const near = (driver ? CAB.from : Z - WALL) - .18;
  const far = (driver ? CAB.nose : COUPLING) + .18;
  return Math.max(end * eye, end * target) >= near && Math.min(end * eye, end * target) <= far;
}

export class Carriage {
  /** Read by the actor pass after draw range selection. Keep the driver
   * and both controls on the same side of a camera cutaway. */
  driverVisible = true;
  readonly group = new THREE.Group();
  private readonly roof: THREE.Mesh;
  private readonly shell: THREE.BufferGeometry;
  private readonly ceiling: number;
  private readonly shellEnd: number;
  private readonly leaves: THREE.InstancedMesh;
  private readonly open = [NaN, NaN];
  private readonly rearEnd: number;
  private readonly frontStart: number;
  private readonly focus = new THREE.Vector3();
  private readonly warning?: THREE.Mesh;
  private readonly sides: { wall: THREE.Mesh; doors: THREE.Mesh[] }[];
  private readonly target = new THREE.Quaternion();
  private readonly local = new THREE.Vector3();

  constructor(scene: THREE.Scene, material: THREE.Material, private readonly index: number, phone: boolean) {
    const { cab } = CARS[index], body = new Geo();
    // Ordering the batch like this lets either end roll out of the draw
    // range without creating more materials, meshes or render passes.
    if (cab === -1) cabEnd(body,-1); else gangway(body,-1);
    this.rearEnd = body.idx.length;
    chassis(body);
    seatRows(body, cab);
    for (const end of both) if (end !== cab) bridge(body,end);
    this.frontStart = body.idx.length;
    if (cab === 1) cabEnd(body,1); else gangway(body,1);
    const attach = (geometry: THREE.BufferGeometry, name: string) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = name;
      this.group.add(mesh);
      return mesh;
    };
    // From the street, a car is one rigid body. Store the roof and sides at
    // the end of its buffer. In the saloon the same vertices are addressable
    // separately, so the view can still open the near wall and trim the straps.
    const top = lid(cab, phone);
    this.ceiling = top.ceiling;
    this.shellEnd = body.idx.length;
    body.add(top.geometry);
    const roofEnd = body.idx.length, walls = both.map((side) => {
      const start = body.idx.length;
      body.add(sidewall(side, index));
      return [start, body.idx.length] as const;
    });
    this.shell = body.build();
    attach(this.shell, cab ? 'Cab and saloon' : 'Through saloon');
    const section = (start: number, end: number) => {
      const geo = new THREE.BufferGeometry();
      for (const [key, attribute] of Object.entries(this.shell.attributes)) geo.setAttribute(key, attribute);
      geo.setIndex(new THREE.BufferAttribute(this.shell.index!.array.subarray(start, end), 1));
      geo.boundingSphere = this.shell.boundingSphere!.clone();
      return geo;
    };
    this.roof = attach(section(this.shellEnd, roofEnd), 'Roof and straps');
    if (index === 2) {
      const hatch = attach(falseSeat(), 'Rear inspection hatch');
      hatch.position.set(1.298, BENCH.seat - 0.013, -2.6);
      this.warning = attach(jammedLatch(), 'Seized tread');
      this.warning.position.x = X + 0.026;
      this.warning.visible = false;
    }
    const door = leaf();
    this.sides = both.map((side, d) => ({
      wall: attach(section(...walls[d]), 'Window side'),
      doors: both.map(() => {
        const mesh = attach(door, 'Sliding leaf');
        mesh.rotation.y = side * Math.PI / 2;
        mesh.position.x = side * (X + 0.051);
        return mesh;
      }),
    }));
    // The four leaves keep their own transforms and the paint stays in the
    // leaf's local coordinates. The single instance buffer changes only while
    // a door is moving. Boarded players keep the per-side cutaway below.
    this.leaves = new THREE.InstancedMesh(door, material, 4);
    this.leaves.name = 'Sliding doors';
    this.group.add(this.leaves);
    this.group.name = 'Car ' + (index + 1);
    scene.add(this.group);
  }

  update(r: Ride, eye: Vec, k: number, rider?: Vec) {
    const c = this.index, { prev: a, pose: b } = r.cars[c];
    const g = this.group;
    g.position.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k);
    g.quaternion.set(a.rot.x, a.rot.y, a.rot.z, a.rot.w).slerp(this.target.set(b.rot.x, b.rot.y, b.rot.z, b.rot.w), k);
    const local = this.local.set(eye.x, eye.y, eye.z).sub(g.position).applyQuaternion(this.target.copy(g.quaternion).invert());
    const inside = r.aboard !== null && !r.onTop && Math.abs(local.z) < Z + 7;
    const cab = CARS[c].cab;
    const z = inside && rider
      ? this.focus.set(rider.x, rider.y, rider.z).sub(g.position).applyQuaternion(this.target).z
      : local.z;
    const rear = inside && across(-1, cab, local.z, z);
    const front = inside && across(1, cab, local.z, z);
    this.driverVisible = cab === 1 ? !front : cab === -1 ? !rear : false;
    const start = rear ? this.rearEnd : 0;
    const end = !inside ? this.shell.index!.count : front ? this.frontStart : this.shellEnd;
    this.shell.setDrawRange(start, end - start);
    // Keep the geometric visibility flags for the physics camera probe.
    this.roof.layers.mask = inside ? 1 : 0;
    this.leaves.visible = !inside;
    let changed = false;
    this.roof.visible = !inside || local.y < CEILING - .19;
    const along = inside && Math.abs(z - local.z) > 2.25 && local.y > STRAPS.ring;
    this.roof.geometry.setDrawRange(0, along ? this.ceiling : this.roof.geometry.index!.count);
    for (let d = 0; d < this.sides.length; d++) {
      const { wall, doors } = this.sides[d], open = r.doorAt[c][d];
      if (this.warning && d === 0) {
        this.warning.visible = r.isJammed(c, d) && open > 0.09;
        this.warning.scale.z = Math.min(1, open / 0.35);
      }
      wall.layers.mask = inside ? 1 : 0;
      wall.visible = !inside || both[d] * local.x < X - WALL - .07;
      const slide = !inside && this.open[d] !== open;
      if (slide) { this.open[d] = open; changed = true; }
      for (let j = 0; j < doors.length; j++) {
        const leaf = doors[j];
        leaf.visible = inside && wall.visible;
        leaf.position.z = both[j] * DOOR.half * (0.5 + open);
        if (slide) {
          leaf.updateMatrix();
          this.leaves.setMatrixAt(d * 2 + j, leaf.matrix);
        }
      }
    }
    if (changed) {
      this.leaves.instanceMatrix.needsUpdate = true;
      this.leaves.computeBoundingSphere();
    }
  }
}
