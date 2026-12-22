// The rock a railway goes through (row K28): two kinds of tunnel. The straight ones are old and laid in brick, with a stone rib every six
// metres; the bends behind the walls are hewn, held up by rusted steel. Cables run along the high side from bracket to bracket, a caged
// lamp hangs there every 18 m, and between two of them it's dark. Here and there is a niche with a man and his lantern in it, who waits
// for the train to be past. Nothing comes nearer to the train than line.ts says (`about`): all that is rough is rough outwards.
import * as THREE from 'three/webgpu';
import { clamp, lerp, vnoise } from '../core/rng';
import { ball, turned } from '../look/things/make';
import type { Paint, Shape, V3 } from '../look/parts/shape';
import { about, CEILING, type Course } from './line';
import { CAR } from './train';

const ROOF = CAR.roof + CAR.rails, p = (scan: string, tint: V3 = [1, 1, 1], more: Partial<Paint> = {}): Paint => ({ scan, tint, ...more }), lamp = (r: number, g: number, b: number, glow: number): Paint => ({ scan: 'plain', tint: [r, g, b], glow });
export const EVERY = { rib: 6, lamp: 18, niche: 90 } as const;
const NICHE = { half: 0.85, low: ROOF - 1.0, high: ROOF + 1.25, deep: 1.25 } as const;
/** the arch of brick: it springs so far under the ceiling that line.ts gives, and rises so high. Flatter, and its shoulders stood where the lens may go */
const ARCH = { foot: 0.75, rise: 1.1 } as const;
export interface RockLamp { s: number; at: THREE.Vector3; k: number; hue?: number }

/** a niche here? Always on the high side, or on the left where it is straight */
const niche = (c: Course, s: number): number | null => { const n = Math.round((s - 47) / EVERY.niche) * EVERY.niche + 47; return Math.abs(s - n) < 3 && about(c, n - 2).stretch.sort === 'rock' && about(c, n + 2).stretch.sort === 'rock' && about(c, n).stretch.id !== 'the shed' ? n : null; };
/** The terminus: from here to there along the line the left wall stands back, and there is a platform before it */
export const HALL = { back: 96, on: 27, wide: 11.6, rise: 2.7, /** the platform over the rails */ floor: 1.02, edge: CAR.hx + 0.14, post: 8 } as const;
export const hallOf = (c: Course): { from: number; to: number } | null => (c.power ? { from: Math.round((c.end - HALL.back) / 6) * 6, to: Math.round((c.end + HALL.on) / 6) * 6 } : null);
const highOf = (low?: 1 | -1): 1 | -1 => (low ? (-low as 1 | -1) : 1);

/** `frame` as Scenery.at: x to the left, y up from the rails, z ahead */
export function tunnel(b: Shape, course: Course, frame: (s: number) => THREE.Matrix4, from: number, to: number, lamps: RockLamp[]): void {
  const STEP = 0.5, N = 34, v3 = new THREE.Vector3(), q = new THREE.Quaternion(), one = new THREE.Vector3(), at = (s: number, draw: () => void): void => { frame(s).decompose(v3, q, one); b.at([v3.x, v3.y, v3.z], 0, draw, q.clone()); };
  const point = (m: THREE.Matrix4, x: number, y: number, z = 0): V3 => { v3.set(x, y, z).applyMatrix4(m); return [v3.x, v3.y, v3.z]; };
  const lump = (a: number, c: number): number => { const big = vnoise(a * 0.33, c * 0.42), small = vnoise(a * 1.15 + 40, c * 1.3), fine = vnoise(a * 2.6 + 90, c * 2.9); return clamp(big * 0.62 + Math.abs(small - 0.5) * 0.75 + fine * 0.2 - 0.12, 0, 1); };
  const hall = hallOf(course); interface Ring { pts: THREE.Vector3[]; way: number[]; laid: boolean; s: number; hall: boolean }
  const ring = (s: number, wide?: boolean): Ring => {
    const a = about(course, s), m = frame(s), inHall = wide ?? (!!hall && s >= hall.from && s <= hall.to), l = inHall ? HALL.wide : CAR.hx + Math.min(a.left, 2), r = CAR.hx + Math.min(a.right, 2), top = ROOF + CEILING.rock, laid = !a.stretch.low, shed = !course.power && a.stretch.id === 'the shed' ? 1.6 : 0, hole = inHall ? null : niche(course, s), high = highOf(a.stretch.low), pts: THREE.Vector3[] = [], way: number[] = []; let run = 0;
    for (let i = 0; i <= N; i++) {
      const u = i / N, side = u < 0.36 || u > 0.64, w = u < 0.36 ? u / 0.36 : u > 0.64 ? (1 - u) / 0.36 : 1, left = u < 0.5, out = left ? 1 : -1;
      let x = u < 0.36 ? l : u > 0.64 ? -r : laid ? (l - r) / 2 + ((l + r) / 2) * Math.cos((Math.PI * (u - 0.36)) / 0.28) : lerp(l, -r, (u - 0.36) / 0.28), y = side ? lerp(-0.5, top - (laid ? ARCH.foot : 0.3), w) : 0; // (hewn: nearly square in its corners, or the slope there would stand in the lens's way on the narrow side)
      // the crown: an arch where it is laid, broken flat where it is hewn
      if (!side) { const k = (2 * x - (l - r)) / (l + r); y = laid ? top - ARCH.foot + (inHall ? HALL.rise - 1.4 + ARCH.foot : ARCH.rise) * Math.sqrt(Math.max(0, 1 - k * k * 0.98)) : top; }
      const h = lump(s, i * 0.62), rough = inHall ? 0.02 : i === 0 || i === N ? 0.1 : laid ? h * 0.05 : h * (Math.min(left ? a.left : a.right, 1.15) * 0.62 + 0.05); if (side || Math.abs(u - 0.5) > 0.1) x += out * (rough + shed); if (!side) y += rough + shed * 0.5;
      if (hole !== null && side && out === high && Math.abs(s - hole) < NICHE.half + 0.1 && y > NICHE.low - 0.05 && y < NICHE.high) x += out * NICHE.deep;
      const v = new THREE.Vector3(x, y, 0); if (i) run += Math.hypot(x - pts[i - 1].x, y - pts[i - 1].y); way.push(run); pts.push(v);
    }
    for (const v of pts) v.applyMatrix4(m); return { pts, way, laid, s, hall: inHall };
  };
  const brick = p('paving-blocks', [0.84, 0.86, 0.9], { grime: 1, wet: 0.35 }), tiles = p('tile-white', [0.95, 0.93, 0.86], { grime: 1, wet: 0.2 }), hewn = p('rock-dark', [2, 1.9, 1.75], { grime: 0.5, wet: 0.75 }), a3 = new THREE.Vector3(), b3 = new THREE.Vector3(), n3 = new THREE.Vector3();
  let rows: Ring[] = [];
  const lay = (): void => {
    if (rows.length > 1) {
      const ids = rows.map((row, i) => row.pts.map((v, k) => {
        const up = rows[Math.min(i + 1, rows.length - 1)].pts[k], dn = rows[Math.max(i - 1, 0)].pts[k]; n3.copy(a3.copy(row.pts[Math.min(k + 1, N)]).sub(row.pts[Math.max(k - 1, 0)])).cross(b3.copy(up).sub(dn)).normalize().negate();
        // (wet comes down in lanes)
        const lane = clamp(vnoise(row.s * 0.21 + 7, 3.3) * 2.2 - 0.7, 0, 1), base = row.hall && k < 14 ? tiles : row.laid ? brick : hewn, tone = 0.86 + 0.28 * vnoise(row.s * 0.7, k * 0.9);
        return b.point([v.x, v.y, v.z], [n3.x, n3.y, n3.z], row.s, row.way[k], { ...base, wet: clamp((base.wet ?? 0) * 0.45 + lane * 0.75, 0, 1), tint: base.tint!.map((c) => Math.min(2, c * tone)) as unknown as V3 }, 60, 60);
      }));
      for (let i = 0; i < ids.length - 1; i++) for (let k = 0; k < N; k++) { const [A, B, C, D] = [ids[i][k], ids[i][k + 1], ids[i + 1][k + 1], ids[i + 1][k]]; b.tri(A, C, B); b.tri(A, D, C); }
      // the ground from wall to wall
      const ground = rows.map((row) => [row.pts[0], row.pts[N]].map((v, k) => b.point([v.x, v.y + 0.02, v.z], [0, 1, 0], row.s, k ? 4.6 : 0, { scan: 'rock-dark', tint: [0.5, 0.47, 0.43], grime: 1, wet: 0.6 }, 60, 60))); for (let i = 0; i < ground.length - 1; i++) { const [[A, B], [D, C]] = [ground[i], ground[i + 1]]; b.tri(A, B, C); b.tri(A, C, D); }
    }
    rows = [];
  };
  for (let s = from; s <= to; s += STEP) { if (about(course, Math.min(s, to - 0.01)).stretch.sort === 'rock') { const row = ring(s), was = rows[rows.length - 1]; if (was && was.laid !== row.laid) { rows.push({ ...row, laid: was.laid }); lay(); } if (was && was.hall !== row.hall) { rows.push(ring(s, was.hall)); lay(); } rows.push(row); } else lay(); }
  lay();
  // A wall across, laid in the same brick: with the mouth of the tunnel at `mouth` left open in it, or whole
  const across = (s: number, mouth: number | null): void => {
    if (s < from || s >= to) return; const m = frame(s), mid = new THREE.Vector3(0, 2.6, 0), rim = ring(mouth ?? s), back = frame(mouth ?? s).clone().invert(), pts = rim.pts.map((v) => v.clone().applyMatrix4(back)); pts.push(pts[0].clone());
    for (const e of [-1, 1]) { const n = new THREE.Vector3(0, 0, e).transformDirection(m), put = (v: THREE.Vector3): number => { const w = v.clone().setZ(e * 0.12).applyMatrix4(m); return b.point([w.x, w.y, w.z], [n.x, n.y, n.z], v.x, v.y, brick, 60, 60); };
      // (from two hands inside the tunnel, whose brick is not quite even, out to far behind the wider one)
      const ids = pts.map((v) => { const d = v.clone().sub(mid), l = d.length(); return [put(mid.clone().addScaledVector(d, mouth === null ? 0.001 : (l - 0.17) / l)), put(mid.clone().addScaledVector(d, 17 / l))]; }); for (let k = 0; k < ids.length - 1; k++) { const [A, B] = ids[k], [D, C] = ids[k + 1]; if (e < 0) { b.tri(A, C, B); b.tri(A, D, C); } else { b.tri(A, B, C); b.tri(A, C, D); } } }
  };
  if (hall) { across(hall.from - 0.1, hall.from - STEP); across(hall.to + 0.1, hall.to + STEP); across(1, null); across(course.length - 1, null); }
  const steel = p('metal-flaking', [1.5, 1.2, 1.05], { grime: 0.7 }), stone = p('concrete-stained', [0.62, 0.6, 0.58], { grime: 0.9 }), black = p('plain', [0.012, 0.012, 0.014], { wet: 0.5 }), iron = p('metal-flaking', [0.8, 0.75, 0.7]);
  const top = ROOF + CEILING.rock, edges = (s: number) => { const a = about(course, s), high = highOf(a.stretch.low); return { a, high, l: CAR.hx + a.left, r: CAR.hx + a.right, edge: CAR.hx + (high > 0 ? a.left : a.right), rock: a.stretch.sort === 'rock' }; };
  for (let s = Math.ceil(from / EVERY.rib) * EVERY.rib; s < to; s += EVERY.rib) {
    const { a, high, l, r, edge, rock } = edges(s); if (!rock || (hall && s >= hall.from && s <= hall.to)) continue; const laid = !a.stretch.low, shed = !course.power && a.stretch.id === 'the shed';
    at(s, () => {
      if (shed) return;
      if (laid) { // a stone rib, a hand's breadth proud of nothing: it stands back in the brick
        for (const [x, e] of [[l, 1], [-r, -1]] as const) b.box([Math.min(x, x + e * 0.16), -0.5, -0.24], [Math.max(x, x + e * 0.16), top - ARCH.foot - 0.02, 0.24], stone, { bevel: 0.03, skip: e > 0 ? 'XyY' : 'xyY' });
        const mid = (l - r) / 2, half = (l + r) / 2, arc = Array.from({ length: 13 }, (_, i) => { const k = 1 - i / 6; return [mid + k * (half + 0.08), top - ARCH.foot - 0.02 + (ARCH.rise + 0.02) * Math.sqrt(Math.max(0, 1 - k * k)) + 0.03, 0] as V3; });
        b.sweep([[-0.24, -0.1], [0.24, -0.1], [0.24, 0.1], [-0.24, 0.1]], arc, stone);
      } else { // a set of steel: two legs, a cap, plates at the corners, and boards wedged behind
        for (const [x, e] of [[l, 1], [-r, -1]] as const) { b.box([Math.min(x, x + e * 0.03), -0.5, -0.1], [Math.max(x, x + e * 0.03), top - 0.3, 0.1], steel); b.box([Math.min(x + e * 0.03, x + e * 0.17), -0.5, -0.02], [Math.max(x + e * 0.03, x + e * 0.17), top - 0.3, 0.02], steel); b.box([Math.min(x + e * 0.16, x + e * 0.19), -0.5, -0.1], [Math.max(x + e * 0.16, x + e * 0.19), top - 0.3, 0.1], steel); if ((e > 0 ? a.left : a.right) > 0.6) b.tube([[x - e * 0.02, top - 0.74, 0], [x - e * 0.34, top - 0.42, 0]], 0.045, steel, 5); }
        b.box([-r, top - 0.42, -0.1], [l, top - 0.39, 0.1], steel); b.box([-r, top - 0.39, -0.02], [l, top - 0.22, 0.02], steel); b.box([-r, top - 0.22, -0.1], [l, top - 0.19, 0.1], steel);
      }
      // the bracket the cables lie on
      const x = high * (edge + 0.02); b.box([Math.min(x, x - high * 0.09), ROOF + 1.62, -0.02], [Math.max(x, x - high * 0.09), ROOF + 2.16, 0.02], iron);
    });
    if (!shed && !(hall && s + EVERY.rib >= hall.from && s <= hall.to) && edges(s + EVERY.rib).rock && edges(s + EVERY.rib).high === high) for (let k = 0; k < 4; k++) b.tube([0, 0.17, 0.34, 0.5, 0.66, 0.83, 1].map((u) => { const e = edges(s + u * EVERY.rib), sag = (0.1 + 0.05 * ((k * 7 + s) % 3)) * (1 - (2 * u - 1) ** 2); return point(frame(s + u * EVERY.rib), high * (e.edge - 0.045), ROOF + 1.7 + k * 0.13 - sag); }), k === 1 ? 0.034 : 0.02, k === 2 ? p('plain', [0.09, 0.02, 0.012], { wet: 0.4 }) : black, 5);
    if (s % EVERY.lamp === 0) {
      const live = course.power || a.stretch.id === 'the gate'; if (!live && s % 36) continue;
      const x = high * (edge + 0.03), y = ROOF + (live ? 2.72 : 1.9), m = frame(s);
      at(s, () => {
        b.box([Math.min(x, x + high * 0.12), y - 0.02, -0.12], [Math.max(x, x + high * 0.12), y + 0.34, 0.12], iron, { bevel: 0.02 }); turned(b, [x - high * 0.05, y + 0.12, 0], [[0.13, 0], [0.07, 0.12], [0.03, 0.16]], p('metal-green', [1.4, 1.4, 1.4]), 10);
        ball(b, [x - high * 0.05, y + 0.02, 0], 0.075, live ? lamp(1, 0.66, 0.32, 1) : lamp(1, 0.34, 0.1, 0.55), 8, 1.35);
        for (let k = 0; k < 4; k++) { const c = Math.cos((k * Math.PI) / 2 + 0.6) * 0.1, d = Math.sin((k * Math.PI) / 2 + 0.6) * 0.1; b.tube([[x - high * 0.05 + c, y + 0.12, d], [x - high * 0.05 + c, y - 0.06, d], [x - high * 0.05, y - 0.13, 0]], 0.006, black, 3); }
      });
      const P = point(m, high * (edge - 0.35), y - 0.02); lamps.push({ s, at: new THREE.Vector3(...P), k: live ? 1 : 0.42 });
    }
  }
  if (hall) terminus(b, course, hall, frame, from, to, lamps, at);
  // the niches, each with a frame of cut stone; and in every second one somebody
  for (let s = Math.ceil(from); s < to; s++) {
    if (niche(course, s) !== s || (hall && s > hall.from - 3 && s < hall.to + 3)) continue; const { high, edge } = edges(s), X = (d: number): number => high * (edge + d), span = (d0: number, d1: number): [number, number] => [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))], { half, low, high: up } = NICHE;
    at(s, () => {
      const [x0, x1] = span(0, 0.32), [f0, f1] = span(0, 1.5); for (const e of [-1, 1]) b.box([x0, low - 0.1, e * (half + 0.13) - 0.15], [x1, up + 0.1, e * (half + 0.13) + 0.15], stone, { bevel: 0.03 }); b.box([x0, up, -half - 0.3], [x1, up + 0.34, half + 0.3], stone, { bevel: 0.03 }); b.box([f0, low - 0.25, -half - 0.3], [f1, low, half + 0.3], stone, { bevel: 0.03 });
      if (Math.round((s - 47) / EVERY.niche) % 2) return;
      man(b, [X(0.62), low, -0.1], high > 0 ? -90 : 90);
    });
    if (Math.round((s - 47) / EVERY.niche) % 2 === 0) lamps.push({ s, at: new THREE.Vector3(...point(frame(s), X(0.3), low + 1.02, 0.3)), k: 0.22, hue: 0xff8a3c });
  }
}

/** Where the ride ends: a platform under a wide vault, posts with lamps between, benches, a stair up at its far end */
function terminus(b: Shape, course: Course, hall: { from: number; to: number }, frame: (s: number) => THREE.Matrix4, from: number, to: number, lamps: RockLamp[], at: (s: number, draw: () => void) => void): void {
  const { wide, edge, floor, rise, post } = HALL, top = ROOF + CEILING.rock, v = new THREE.Vector3(), stone = p('concrete-stained', [0.8, 0.77, 0.72], { grime: 0.8 }), slab = p('paving-slabs', [0.95, 0.92, 0.86], { grime: 0.8, wet: 0.3 }), iron = p('metal-green', [1.9, 2, 1.9]), wood = p('wood-planks', [1.1, 0.95, 0.8]), brick = p('paving-blocks', [1.05, 0.9, 0.82], { grime: 0.95 }), pale = p('plain', [0.5, 0.42, 0.16]);
  for (let s = Math.max(hall.from, Math.ceil(from / 2) * 2); s < Math.min(hall.to, to); s += 2) at(s + 1, () => {
    b.box([edge + 0.5, floor - 1.4, -1.01], [wide + 0.3, floor, 1.01], slab, { skip: 'yzZX', shift: s }); b.box([edge, floor - 0.22, -1.01], [edge + 0.5, floor + 0.01, 1.01], stone, { skip: 'yzZX', shift: s }); b.box([edge + 0.52, floor, -1.01], [edge + 0.66, floor + 0.008, 1.01], pale, { skip: 'yzZ' });
    // a band of dark tiles along the wall
    b.box([wide - 0.03, floor + 2.55, -1.01], [wide + 0.05, floor + 2.95, 1.01], p('tile-brown', [0.7, 1.2, 1]), { skip: 'XzZ', shift: s });
  });
  for (let s = hall.from + 4; s < hall.to - 2; s += post) {
    if (s < from || s >= to) continue; const n = Math.round((s - hall.from) / post);
    at(s, () => {
      const x = 5.6, up = top + rise - 1.9; turned(b, [x, floor, 0], [[0.26, 0], [0.26, 0.3], [0.17, 0.42], [0.13, 0.6], [0.12, up - floor - 0.6], [0.2, up - floor - 0.25], [0.3, up - floor]], iron, 14); for (const e of [-1, 1]) b.tube([[x, up - 1.2, 0], [x + e * 0.5, up - 0.5, 0], [x + e * 1.3, up - 0.12, 0]], 0.045, iron, 6); b.box([x - 3, up - 0.1, -0.09], [wide, up + 0.12, 0.09], iron);
      // a lamp on each side of a post, over the platform's edge and at the wall
      for (const lx of [x - 2.1, x + 3]) { b.tube([[lx, up - 0.1, 0], [lx, up - 0.75, 0]], 0.014, iron, 4); turned(b, [lx, up - 0.98, 0], [[0.27, 0], [0.12, 0.12], [0.04, 0.22]], iron, 14); ball(b, [lx, up - 0.97, 0], 0.085, lamp(1, 0.8, 0.52, 1), 9); }
      if (n % 2) { b.box([wide - 1, floor + 0.42, 1.4], [wide - 0.55, floor + 0.47, 3.4], wood); b.box([wide - 0.6, floor + 0.55, 1.4], [wide - 0.55, floor + 0.95, 3.4], wood); for (const z of [1.55, 3.25]) b.box([wide - 0.95, floor, z - 0.03], [wide - 0.58, floor + 0.42, z + 0.03], iron); }
      else for (const z of [2, 3.6]) { b.box([wide - 0.07, floor + 0.95, z - 0.55], [wide + 0.02, floor + 2.4, z + 0.55], wood, { bevel: 0.01 }); b.box([wide - 0.08, floor + 1.02, z - 0.48], [wide - 0.05, floor + 2.33, z + 0.48], p('plaster-pink', z < 3 ? [1.5, 1.3, 1] : [0.6, 1.3, 1.5])); }
    });
    if (s === clockPost(course)) at(s, () => clock(b, CLOCK.x, CLOCK.y, 5.6));
    const up = top + rise - 1.9; v.set(4.6, up - 1.1, 0).applyMatrix4(frame(s)); lamps.push({ s, at: v.clone(), k: 1.15, hue: 0xffd3a0 });
  }
}
/** The station's clock, on an arm of the post that stands beside the last coach when it has stopped. It says twenty to seven, and always will */
const CLOCK = { x: 3.4, y: ROOF + 1.9, r: 0.46, hour: 6, minute: 40 } as const;
const clockPost = (c: Course): number => { const h = hallOf(c)!; return h.from + 4 + HALL.post * Math.round((c.end - 84 - h.from - 4) / HALL.post); };
/** its middle, in the world */
export function clockAt(c: Course): { x: number; y: number; z: number } { const s = clockPost(c), a = c.points[s - 1], p = c.points[s], q = c.points[s + 1], l = Math.hypot(q.x - a.x, q.z - a.z); return { x: p.x + ((q.z - a.z) / l) * CLOCK.x, y: p.y - CAR.rails + CLOCK.y, z: p.z - ((q.x - a.x) / l) * CLOCK.x }; }
function clock(b: Shape, x: number, y: number, post: number): void {
  const { r, hour, minute } = CLOCK, iron = p('metal-green', [1.5, 1.6, 1.5]), face = lamp(1, 0.9, 0.7, 0.62), ink = p('plain', [0.012, 0.012, 0.014]), D = 0.11, ring = Array.from({ length: 33 }, (_, i) => (i / 32) * Math.PI * 2);
  b.tube([[post, y + r + 0.22, 0], [x, y + r + 0.22, 0]], 0.035, iron, 8); b.tube([[post, y - 0.2, 0], [x + 0.75, y + r + 0.2, 0]], 0.022, iron, 6); b.tube([[x, y + r + 0.22, 0], [x, y + r - 0.02, 0]], 0.05, iron, 8);
  for (const e of [1, -1] as const) {
    // (seen from its own side the hands go round to the right: that is the other way on the other side)
    const on = (turn: number, far: number, z: number): V3 => [x + e * Math.sin(turn) * far, y + Math.cos(turn) * far, e * (D + z)], mid = b.point([x, y, e * D], [0, 0, e], 0, 0, face), rim = ring.map((a) => b.point(on(a, r - 0.02, 0), [0, 0, e], 0, 0, face));
    for (let i = 0; i < 32; i++) b.tri(mid, rim[i + 1], rim[i]);
    const bar = (turn: number, from: number, to: number, half: number, z: number): void => { const c = Math.cos(turn) * half * e, k = Math.sin(turn) * half, [a0, a1] = [on(turn, from, z), on(turn, to, z)]; b.quad([a0[0] - c, a0[1] + k, a0[2]], [a0[0] + c, a0[1] - k, a0[2]], [a1[0] + c, a1[1] - k, a1[2]], [a1[0] - c, a1[1] + k, a1[2]], ink, { normal: [0, 0, e] }); };
    for (let i = 0; i < 12; i++) bar((i / 6) * Math.PI, r * (i % 3 ? 0.76 : 0.68), r * 0.9, i % 3 ? 0.012 : 0.022, 0.004); bar(((hour + minute / 60) / 6) * Math.PI, -0.06, r * 0.52, 0.026, 0.008); bar((minute / 30) * Math.PI, -0.08, r * 0.8, 0.017, 0.012);
    // the rim stands a little before the glass
    for (let i = 0; i < 32; i++) { const [a, c] = [ring[i], ring[i + 1]]; b.quad(on(a, r - 0.035, 0.03), on(c, r - 0.035, 0.03), on(c, r + 0.02, 0.03), on(a, r + 0.02, 0.03), iron, { normal: [0, 0, e] }); }
  }
  for (let i = 0; i < 32; i++) { const at = (k: number, far: number, z: number): V3 => [x + Math.sin(ring[k]) * far, y + Math.cos(ring[k]) * far, z], n = (ring[i] + ring[i + 1]) / 2; b.quad(at(i, r + 0.02, D + 0.03), at(i + 1, r + 0.02, D + 0.03), at(i + 1, r + 0.02, -D - 0.03), at(i, r + 0.02, -D - 0.03), iron, { normal: [Math.sin(n), Math.cos(n), 0] }); }
}
/** the middle of the terminus' plate on its wall, and which way it faces: for the page that hangs it (screens/art/m2-terminus.webp, 2 by 0.5 m) */
export const plate = (c: Course): { s: number; at: V3 } => ({ s: c.end - 74, at: [HALL.wide - 0.06, HALL.floor + 2.75, 0] });

/** A man of the line, flat to the wall, with his lantern up: seen for a third of a second. He looks along +z before `turn` */
export function man(b: Shape, where: V3, turn: number, o: { coat?: V3; lantern?: boolean } = {}): void {
  const coat: Paint = { scan: 'plain', tint: o.coat ?? [0.09, 0.075, 0.055] }, skin: Paint = { scan: 'plain', tint: [0.42, 0.24, 0.15] }, dark: Paint = { scan: 'plain', tint: [0.025, 0.024, 0.026] };
  b.at(where, turn, () => {
    for (const e of [-1, 1]) { b.tube([[e * 0.11, 0.05, 0.02], [e * 0.1, 0.48, 0.03], [e * 0.09, 0.9, 0]], 0.075, dark, 7); b.box([e * 0.11 - 0.05, 0, -0.08], [e * 0.11 + 0.05, 0.08, 0.17], dark, { bevel: 0.02 }); }
    turned(b, [0, 0.72, 0], [[0.19, 0], [0.17, 0.25], [0.2, 0.5], [0.19, 0.64], [0.07, 0.73], [0.055, 0.8]], coat, 12); ball(b, [0, 1.6, 0.015], 0.1, skin, 10, 1.25);
    // the hat, and the arms: one flat to the wall, one with the light
    turned(b, [0, 1.66, 0], [[0.17, 0], [0.12, 0.03], [0.11, 0.1], [0, 0.13]], dark, 12); b.tube([[-0.2, 1.4, 0], [-0.29, 1.15, -0.05], [-0.27, 0.92, 0.02]], 0.05, coat, 6); b.tube([[0.2, 1.4, 0], [0.3, 1.2, 0.12], [0.3, 1.2, 0.34]], 0.05, coat, 6); ball(b, [0.3, 1.2, 0.38], 0.05, skin, 6);
    if (o.lantern === false) return;
    b.box([0.24, 1.12, 0.32], [0.36, 1.14, 0.44], dark); b.box([0.24, 0.88, 0.32], [0.36, 0.9, 0.44], dark); b.box([0.265, 0.9, 0.345], [0.335, 1.12, 0.415], { scan: 'plain', tint: [1, 0.5, 0.16], glow: 0.7 }); for (const x of [0.245, 0.355]) for (const z of [0.325, 0.435]) b.tube([[x, 0.88, z], [x, 1.14, z]], 0.007, dark, 3);
  });
}
