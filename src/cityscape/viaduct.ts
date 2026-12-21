// Continuous guideway sampled on the same rounded, graded Track that moves
// the train. Its top is below the passenger deck. Both running faces stay
// parallel through a turn instead of overlapping at a chain of straight joins.
import * as THREE from 'three/webgpu';
import { Track, along } from '../core/track';
import { PITCH } from '../course/car-plan';
import type { StackRailSpec } from '../ground/stack-rail';
import { Geo, S, V3, NZ } from '../look/geo';
import { EXIT, GOLD, GRIP, IRON, IVORY, JADE, RED, RUBBER, SILVER, WAIT, WINE, plaque } from './livery';

type Stop = StackRailSpec['platforms'][number];
const cement = 0x83786a;
const stationCol: Record<string, number> = { square: RED, station: JADE, market: 0x40845d, steps: 0xdb9c2e };

function at(track: Track, s: number): THREE.Matrix4 {
  const p = track.at(s), q = along(p);
  return new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion(q.x, q.y, q.z, q.w)).setPosition(p.x, p.y, p.z);
}

export function viaduct(spec: StackRailSpec, track: Track) {
  const g = new Geo(), { piers, hangers } = spec.bearings(track);
  // The sweep runs clockwise in the local XY plane, looking back up-track.
  const outline = [
    [-0.46, -0.61, IRON], [-0.33, -0.61, GRIP], [0.33, -0.61, IRON], [0.46, -0.61, GRIP],
    [0.46, -1, IRON], [0.68, -1.1, cement],
    [0.68, -1.49, RED], [0.74, -1.49, WINE], [0.74, -1.72, IRON], [0.53, -1.87, GRIP],
    [-0.53, -1.87, IRON], [-0.74, -1.72, RED], [-0.74, -1.49, WINE], [-0.68, -1.49, cement],
    [-0.68, -1.1, IRON], [-0.46, -1, GRIP],
  ];
  const ring = (s: number) => {
    const m = at(track, s);
    return outline.map(([x, y]) => V3(x, y, 0).applyMatrix4(m));
  };
  let prev = ring(0);
  for (let s = 0; s < track.length;) {
    const a = track.at(s), b = track.at(s + 2);
    const turn = Math.hypot(b.dx - a.dx, b.dz - a.dz, b.dy - a.dy);
    s = Math.min(track.length, s + (turn > 0.025 ? 0.45 : 2));
    const next = ring(s);
    for (let i = 0; i < prev.length; i++) {
      const j = (i + 1) % prev.length;
      g.hex(outline[i][2]).quad(prev[i], next[i], next[j], prev[j]);
    }
    prev = next;
  }
  for (let s = 0; s <= track.length; s += 2.5) {
    g.push(at(track, s));
    g.hex(IRON).box(1.59, 0.31, 0.24, 0, -1.58, 0);
    g.hex(GRIP).box(1.36, 0.38, 0.16, 0, -1.78, 0);
    if (s % 5 === 0) {
      for (const d of [-1, 1]) g.color(2.8, 0.74, 0.14).surf(S.emissive).box(0.09, 0.12, 0.59, d * 0.74, -1.31, 0);
      g.color(1.7, 2.3, 2.1).box(0.42, 0.12, 0.58, 0, -1.95, 0).surf(S.concrete);
    }
    g.pop();
  }
  // The shoulders are wider than the stem. All the feet were selected
  // against occupied mass and kept clear of the traversable world above.
  for (const { s, base, street } of piers) {
    const p = track.at(s), h = p.y - 1.63 - base;
    if (street) {
      const { x, z, cap } = street;
      const span = Math.hypot(p.x-x, p.z-z), rise = cap - base;
      const deck = street.id === 'S2' && z < -17;
      // Shoes sit square on the street. The crosshead alone turns to
      // follow the bend, so it meets the underside of the guideway.
      g.at(x, base, z);
      g.hex(cement).post(.96, rise, .96);
      g.hex(IRON).post(1.04, .36, 1.04);
      g.hex(WINE).post(1.02, .26, 1.02, 0, .36);
      g.hex(GOLD).post(1.024, .042, 1.024, 0, .62);
      for (const y of [1.38, rise-1.37]) g.hex(IRON).post(.99, .11, .99, 0, y);
      // The same three cores carry the square platform above the beam.
      if (deck) {
        g.hex(cement).post(1.24, 1.8, 1.24, 0, rise-.16);
        g.hex(IRON).box(1.72, .4, 4.78, 0, rise + 1.53, -.34);
      }
      g.at(0, rise, 0, Math.atan2(z-p.z, p.x-x));
      g.hex(IRON).box(span+1.28, .61, .99, span/2);
      g.hex(WINE).box(span+1.42, .15, 1.14, span/2, -.32);
      g.hex(0x716555).box(1.28, .18, 1.05, span, .31);
      if (span > 1.6) {
        const run = span * .79, lift = run * .63;
        for (const side of [-1, 1]) {
          g.at(0, -lift - .27, side * .31, 0, 0, Math.atan2(lift, run));
          g.hex(RED).box(Math.hypot(run, lift), .36, .22, Math.hypot(run, lift)/2);
          g.pop();
        }
      }
      g.pop().pop();
      continue;
    }
    g.at(p.x, base, p.z, Math.atan2(p.dx, p.dz));
    g.hex(cement).post(1.16, h, 1.02);
    g.hex(0x53473d).post(1.52, 0.92, 1.46);
    g.hex(IRON).post(2.06, 0.58, 1.49, 0, h - 0.58, 0);
    g.hex(WINE).post(1.29, 0.37, 1.22, 0, h - 1.06, 0);
    for (const sign of [-1, 1]) {
      g.hex(0x9c5f41).post(0.15, h - 0.55, 0.19, sign * 0.62, 0, 0.13);
    }
    g.hex(GOLD).box(1.24, 0.11, 1.14, 0, Math.min(h * 0.44, 1.42), 0);
    g.pop();
  }
  for (const { s, x, z, top, side } of hangers) {
    const p = track.at(s), h = top - p.y + 2.07;
    g.at(x, p.y - 2.07, z, Math.atan2(p.dx, p.dz));
    g.hex(IRON).box(5.55, 0.42, 0.71, -side * 2.36, 0, 0);
    g.hex(WINE).box(5.62, 0.099, 0.77, -side * 2.36, -0.19, 0);
    g.hex(0x66584e).post(0.44, h + 0.11, 0.56);
    for (const d of [-1, 1]) g.hex(RED).post(0.094, h, 0.072, d * 0.19, 0, 0.291);
    g.hex(IRON).box(1.2, 0.42, 1.18, 0, h - 0.16, 0);
    for (let t = 0.51; t < h; t += 4.1) g.hex(GRIP).box(0.56, 0.165, 0.74, 0, t, 0);
    g.hex(GOLD).at(-side * 0.72, 0.63, 0, 0, 0, side * 0.81)
      .box(0.27, 1.92, 0.41).pop();
    g.pop();
  }
  // Red box stops, visible from the cab looking through the terminus.
  for (const s of [0, track.length]) {
    g.push(at(track, s)).hex(IRON).box(1.74, 1.9, 0.53, 0, -0.73, 0);
    g.hex(RED).box(2.35, 0.56, 0.42, 0, 0.13, 0);
    for (const x of [-0.77, 0.77]) g.hex(RUBBER).cyl(0.19, 0.19, 0.82, 8, x, 0.14, -0.41, 'z');
    g.pop();
  }
  return { geometry: g.build(), piers, hangers };
}

function hanging(g: Geo, tile: number, x: number, z: number, y: number, yaw: number, w: number, h: number, gain: number) {
  g.at(x, y, z, yaw);
  g.hex(IRON).box(w + 0.15, h + 0.16, 0.17);
  g.hex(GOLD).box(w + 0.08, 0.066, 0.21, 0, -h / 2 - 0.025, 0);
  for (const d of [-1, 1]) {
    g.hex(GRIP).post(0.067, 4.47 - y - h * 0.5, 0.067, d * w * 0.42, h / 2, 0);
    g.at(0, 0, d * 0.095, d === 1 ? 0 : Math.PI);
    plaque(g, tile, w, h, gain);
    g.pop();
  }
  g.pop();
}

export function platform(p: Stop, index: number): THREE.BufferGeometry {
  const g = new Geo(), [x, y, z] = p.at, { sideX, sideZ, edge } = p;
  const { width, length: long, height, thickness, overhang } = p.canopy;
  const half = long / 2, colour = stationCol[p.district], middle = edge + width / 2;
  g.at(x, y, z, Math.atan2(sideX, sideZ));
  // A turned-down farebox-red lip with a cream return demarcates the line
  // from the buildings above. The yellow comb follows the real door centres.
  g.hex(GRIP).box(long, 0.59, 0.28, 0, -0.31, edge + 0.1, NZ);
  g.hex(colour).box(long, 0.29, 0.13, 0, -0.42, edge - 0.046);
  g.hex(IVORY).box(long, 0.05, 0.11, 0, -0.27, edge - 0.057);
  for (let t = -half + 0.28; t < half; t += 0.53) {
    g.hex(GOLD).box(0.28, 0.017, 0.22, t, 0.015, edge + 0.49);
  }
  for (const t of [-PITCH, 0, PITCH]) {
    for (const d of [-1, 1]) {
      g.hex(IVORY).at(t + d * 0.19, 0.024, edge + 1.12, d * 0.67)
        .box(0.09, 0.015, 0.61).pop();
    }
    g.at(t, 0.022, edge + 1.77, 0, -Math.PI / 2);
    plaque(g, WAIT, 1.66, 0.42, 0.83);
    g.pop();
  }
  // No freestanding posts in the boarding lanes. The rear of the canopy
  // bears on the wall ends, and its front is a deep steel girder.
  g.hex(cement).box(long, thickness, width + overhang * 2, 0, height, middle);
  g.hex(IRON).box(long, 0.41, 0.23, 0, 4.45, edge + 0.1);
  g.hex(colour).box(long + 0.03, 0.25, 0.35, 0, 4.4, edge + 0.05);
  g.hex(IVORY).box(long, 0.072, 0.36, 0, 4.57, edge + 0.05);
  for (let t = -half + 0.21; t < half; t += 3.35) {
    g.hex(IRON).box(0.2, 0.27, width, t, 4.4, middle);
    if (t + 3.1 <= half) {
      g.hex(GRIP).box(2.68, 0.16, 0.43, t + 1.6, 4.34, middle);
      for (const d of [-1, 1]) g.color(2.4, 2.43, 2.27).surf(S.emissive)
        .box(2.38, 0.074, 0.087, t + 1.6, 4.22, middle + d * 0.097);
      g.surf(S.concrete);
    }
  }
  for (const d of [-1, 1]) {
    g.hex(d < 0 ? WINE : GRIP).cyl(0.11, 0.11, long, 8, -half, 4.09, edge + (d < 0 ? 0.33 : width - 0.32), 'x');
    const u = d * (half - 0.52);
    g.hex(cement).post(0.37, 4.64, 0.28, u, 0, edge + width + 0.17);
    g.hex(colour).post(0.41, 1.26, 0.29, u, 0, edge + width + 0.17);
    for (const yy of [1.05, 3.65]) g.hex(GOLD).box(0.44, 0.089, 0.33, u, yy, edge + width + 0.17);
    // Brackets and longitudinal tension rods, clear of the runner's head.
    g.hex(IRON).at(u, 3.94, edge + width - 0.59, 0, 0.93).box(0.18, 1.93, 0.21).pop();
    g.hex(RED).cyl(0.089, 0.089, 4.23, 8, u - 0.31, 0, edge + width + 0.12);
  }
  // The shoulder camera passes the platform edge at +3.3 m as a car
  // departs. Keep the underside of every board above the moving lens.
  hanging(g, index, 0, edge + 0.62, 3.92, 0, 4.08, 0.93, 1.4);
  for (const d of [-1, 1]) {
    hanging(g, 4 + index, d * PITCH, edge + 0.62, 3.88, 0, 3.46, 0.83, 1.08);
    hanging(g, d === 1 ? index : EXIT, d * 6.42, middle, 3.81, Math.PI / 2, 2.33, 0.64, 1.47);
  }
  g.pop();
  return g.build();
}
