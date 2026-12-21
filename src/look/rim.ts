// The Rim Line: the city's far viaduct. A second line of the same railway, high on round piers round the rim of the
// city where nobody can walk, with trains in the livery of the one that is ridden. It is scenery: from the Square it
// crosses the sky behind the temple, and from every District it says what city this is. The viaduct is part of the
// far city's one mesh (no draw of its own); the trains are one instanced mesh, a car an instance, moved each frame.
import * as THREE from 'three/webgpu';
import type { FarMark, FarWall } from './far';
import { Geo, S } from './geo';
import type { Kit } from './kit';

type V3 = [number, number, number];

/** the rim it runs round (the far city ends at about 250 m from its middle), how high, and how it is built */
export const RIM = {
  // (so high that from the Square's first view it crosses the sky over the temple's roof, as in the painting)
  x: [-275, 264], z: [-292, 300], y: 390, bend: 70,
  /** the girder, across and deep; a pier every `span`, down to `foot` (below anything the eye reaches) */
  wide: 5.6, deep: 3.8, span: 48, foot: 150,
  /** trains on it, cars to a train, metres a second */
  trains: 6, cars: 5, speed: 17,
} as const;
/** a car's length with the gap to the next (render/train.ts: 9 m long, 3 m wide) */
const CAR = 9.6;

export interface RimPath { pts: THREE.Vector3[]; at: number[]; length: number }

/** The line's middle, a closed loop: four straights a span at a time, four bends in ten pieces each. */
export function rimPath(): RimPath {
  const { x: [x0, x1], z: [z0, z1], y, bend: r, span } = RIM, pts: THREE.Vector3[] = [];
  const straight = (ax: number, az: number, bx: number, bz: number): void => {
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / span));
    for (let i = 0; i < n; i++) pts.push(new THREE.Vector3(ax + ((bx - ax) * i) / n, y, az + ((bz - az) * i) / n));
  };
  // (round by the south: west side going south, south side going east, east side going north, north side going west)
  const arc = (cx: number, cz: number, a0: number, a1: number): void => { for (let i = 0; i < 10; i++) { const a = a0 + ((a1 - a0) * i) / 10; pts.push(new THREE.Vector3(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r)); } };
  straight(x0, z0 + r, x0, z1 - r); arc(x0 + r, z1 - r, Math.PI, Math.PI / 2);
  straight(x0 + r, z1, x1 - r, z1); arc(x1 - r, z1 - r, Math.PI / 2, 0);
  straight(x1, z1 - r, x1, z0 + r); arc(x1 - r, z0 + r, 0, -Math.PI / 2);
  straight(x1 - r, z0, x0 + r, z0); arc(x0 + r, z0 + r, -Math.PI / 2, -Math.PI);
  const at = [0];
  for (let i = 0; i < pts.length; i++) at.push(at[i] + pts[i].distanceTo(pts[(i + 1) % pts.length]));
  return { pts, at, length: at[pts.length] };
}

/** where on the loop `s` metres along is, and which way the line runs there */
export function rimAt(path: RimPath, s: number, out: THREE.Vector3, dir: THREE.Vector3): void {
  const n = path.pts.length, d = ((s % path.length) + path.length) % path.length;
  let lo = 0, hi = n;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (path.at[mid] <= d) lo = mid; else hi = mid; }
  const a = path.pts[lo], b = path.pts[(lo + 1) % n], k = (d - path.at[lo]) / Math.max(1e-6, path.at[lo + 1] - path.at[lo]);
  out.lerpVectors(a, b, k);
  dir.subVectors(b, a).normalize();
}

/**
 * The viaduct for the far city's mesh: a girder a piece, a cinnabar fascia down each side of it, the beam the cars
 * sit astride, and a round pier with a head where `stands` allows one (a pier may not come down where people walk).
 */
export function rimLine(path: RimPath, stands: (x: number, z: number) => boolean = () => true): { walls: FarWall[]; marks: FarMark[] } {
  const walls: FarWall[] = [], marks: FarMark[] = [], { wide, deep, y, foot, span } = RIM, n = path.pts.length;
  // (a far wall with a basis is painted at 2.2 times its tint: these are the stone and the cinnabar that come out)
  const STONE = 0x56524a, RED = 0x470f09, BEAM = 0x3c3a36;
  let since: number = span;
  for (let i = 0; i < n; i++) {
    const a = path.pts[i], b = path.pts[(i + 1) % n], len = a.distanceTo(b), dx = (b.x - a.x) / len, dz = (b.z - a.z) / len;
    const basis: [V3, V3, V3] = [[dz, 0, -dx], [0, 1, 0], [dx, 0, dz]], mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
    walls.push({ at: [mx, y - deep / 2, mz], size: [wide, deep, len + 0.4], tint: STONE, basis });
    for (const s of [-1, 1]) walls.push({ at: [mx + dz * s * (wide / 2 + 0.06), y - 0.6, mz - dx * s * (wide / 2 + 0.06)], size: [0.14, 1.5, len + 0.4], tint: RED, basis });
    walls.push({ at: [mx, y + 0.5, mz], size: [1.2, 1, len + 0.4], tint: BEAM, basis });
    since += len;
    if (since < span - 1) continue;
    since = 0;
    if (!stands(a.x, a.z)) continue;
    marks.push({ at: [a.x, (foot + y - deep - 1.6) / 2, a.z], size: [3.6, y - deep - 1.6 - foot, 3.6], hex: 0xb3ac9e, drum: true });
    marks.push({ at: [a.x, y - deep - 0.8, a.z], size: [6.4, 1.6, 6.4], hex: 0xa59e90, drum: true });
  }
  return { walls, marks };
}

/** One car as the far trains wear it: cinnabar to the waist, open above between gilt posts under a cream roof, people in it. */
function car(): Geo {
  const g = new Geo(), X = 1.5, Z = 4.5, WAIST = 1.1, TOP = 2.75;
  g.hex(0x3a2212).surf(S.timber).box(X * 2, 0.06, Z * 2, 0, 0.03, 0);
  // the skirts that hang over the beam
  g.hex(0x121416).surf(S.bareMetal);
  for (const s of [-1, 1]) g.box(0.6, 0.95, Z * 2 - 1, s * 0.96, -0.68, 0);
  g.hex(0x8a1009).surf(S.lacquer);
  for (const s of [-1, 1]) { g.box(0.1, WAIST, Z * 2, s * (X - 0.05), WAIST / 2, 0); g.box(X * 2, WAIST, 0.1, 0, WAIST / 2, s * (Z - 0.05)); }
  g.hex(0xc98f1e).surf(S.gold);
  for (const s of [-1, 1]) {
    g.box(0.16, 0.09, Z * 2 + 0.06, s * X, WAIST, 0);
    for (const z of [-Z + 0.06, -Z / 2, -1.05, 1.05, Z / 2, Z - 0.06]) g.box(0.1, TOP - WAIST, 0.1, s * (X - 0.05), (WAIST + TOP) / 2, z);
  }
  g.hex(0xd8cdb0).surf(S.paintedMetal).box(X * 2 + 0.24, 0.12, Z * 2 + 0.1, 0, TOP + 0.06, 0).box(X * 2 - 0.5, 0.2, Z * 2 - 0.4, 0, TOP + 0.22, 0);
  g.hex(0x8a1009).surf(S.lacquer);
  for (const s of [-1, 1]) g.box(0.04, 0.26, Z * 2 + 0.1, s * (X + 0.13), TOP, 0);
  // who rides: a coat and a head on the benches along both sides
  const coats = [0x2f5d8a, 0xd9c9a0, 0x9a2d22, 0x3f7a5a, 0xc9a13a, 0x55506a, 0xe2e0d8, 0x6a3a22];
  for (let i = 0; i < 8; i++) {
    const s = i % 2 ? 1 : -1, z = -3.6 + i * 1.02 + (i > 3 ? 0.6 : 0);
    g.hex(coats[(i * 3) % coats.length]).surf(S.cloth).box(0.4, 0.62, 0.42, s * (X - 0.42), 0.9, z);
    g.hex(0xc99a74).surf(S.plaster).box(0.22, 0.24, 0.22, s * (X - 0.42), 1.36, z);
  }
  return g;
}

/**
 * The trains: one instanced mesh in the kit's own material and attributes, a car an instance. `move(t)` puts every
 * car on the line for the time `t` in seconds.
 */
export function rimTrains(kit: Kit, path: RimPath): { mesh: THREE.InstancedMesh; move: (t: number) => void } {
  const n = RIM.trains * RIM.cars, geo = car().build();
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(n).map((_, i) => (i * 0.37) % 1), 1));
  geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3));
  geo.setAttribute('aData', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
  const mesh = new THREE.InstancedMesh(geo, kit.materials.kit, n);
  mesh.name = 'rim-trains';
  mesh.matrixAutoUpdate = false;
  mesh.frustumCulled = false;
  // (as every instanced mesh of the kit is set up, so that it is drawn by a shader that is already built)
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  const p = new THREE.Vector3(), d = new THREE.Vector3(), m = new THREE.Matrix4();
  const move = (t: number): void => {
    for (let k = 0; k < RIM.trains; k++) for (let c = 0; c < RIM.cars; c++) {
      rimAt(path, t * RIM.speed + (k * path.length) / RIM.trains - c * CAR, p, d);
      m.makeRotationY(Math.atan2(d.x, d.z)).setPosition(p.x, p.y + 1.0, p.z);
      mesh.setMatrixAt(k * RIM.cars + c, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  move(0);
  return { mesh, move };
}
