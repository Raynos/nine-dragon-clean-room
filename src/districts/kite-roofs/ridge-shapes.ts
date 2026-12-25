// How the kite ridge looks (its measures: ridge.ts): seven roofs of half-round tiles in rows down both slopes, red boards along the top, six kite posts with a
// lantern each and flags of paper between them, two chimneys, and the nets on canes under the eaves with boards back up. Every row is drawn, for he walks on them.
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { luck, slack } from '../hanging-village/houses';
import { CHIMNEYS, CLAMP, DOWN, EAVES, FOOTBRIDGE, GANGWAYS, GUARD, held, NETTED, POSTS, RAMP, REACH, RIDGE_NETS, RIM, ROOFS, SPAN, STAY, STEEP, STEP, TOP, WALK, type Roof, PERCH } from './ridge';
import * as THREE from 'three/webgpu';

type RGB = readonly [number, number, number];
const TILES: readonly RGB[] = [[.5, .72, .74], [.95, .5, .38], [.56, .74, .6], [.88, .74, .54]], RED: Paint = { scan: 'wood-planks', tint: [1.5, .42, .28], wet: .2, grime: .35 }, DARK: Paint = { scan: 'wood-dark', tint: [1.1, .86, .68], wet: .2, grime: .4 }, CANE: Paint = { scan: 'wood-planks', tint: [1.7, 1.3, .72], wet: .1, grime: .35 }, ROPE: Paint = { scan: 'plain', tint: [.5, .4, .24], grime: .4 };
const FLAGS = [[.62, .2, .14], [.8, .6, .3], [.2, .42, .4], [.74, .68, .52]] as const;
const of = <T>(all: readonly T[], i: number): T => all[((i % all.length) + all.length) % all.length]!;

function roof(s: Shape, r: Roof, n: number): void {
  const half = r.long / 2, tile = of(TILES, n), bed: Paint = { scan: 'roof-tiles', tint: [tile[0] * .7, tile[1] * .7, tile[2] * .7], wet: .3, grime: .6 };
  s.at([r.x, 0, r.z], r.yaw, () => {
    // the walk: boards across, a beam along either side
    for (let x = -half - .06, i = 0; x < half + .05; x += .3, i++) { const k = .85 + luck('board', i + n * 40) * .4, X = Math.min(half + .1, x + .285); s.box([x, WALK - .09, -TOP + luck('board', i + n * 40 + 9) * .05], [X, WALK + .004, TOP - luck('board', i + n * 40 + 5) * .05], { scan: 'wood-dark', tint: [1.75 * k, .82 * k, .6 * k], wet: .2, grime: .45 }); }
    for (const e of [-1, 1]) s.box([-half - .1, WALK - .3, e * TOP - .08], [half + .1, WALK - .07, e * TOP + .08], DARK, { bevel: .02 });
    for (const side of [0, 180]) s.at([0, WALK - .02, side ? -TOP : TOP], side, () => {
      // (here +z runs down the tiles and +y stands off them)
      s.quad([-half - .1, 0, DOWN], [half + .1, 0, DOWN], [half + .1, 0, 0], [-half - .1, 0, 0], bed); s.quad([-half - .1, -.28, 0], [half + .1, -.28, 0], [half + .1, -.28, DOWN], [-half - .1, -.28, DOWN], DARK);
      for (let x = -half + .1, i = 0; x < half; x += .29, i++) for (let k = 0; k < 6; k++) { const a = DOWN * k / 6, b = DOWN * (k + 1) / 6 + .07, t = .82 + luck('tile', i * 7 + k + n * 300 + side) * .4, slip = luck('slip', i * 5 + k + n * 170 + side) > .97 ? .07 : 0; s.tube([[x + slip, -.005, a], [x + slip * 1.6, .03, b]], .072, { scan: 'roof-tiles', tint: [tile[0] * t, tile[1] * t, tile[2] * t], wet: .35, grime: .4 }, 6, k === 5); }
      s.box([-half - .1, -.24, DOWN - .02], [half + .1, .01, DOWN + .06], RED, { bevel: .015 });
    }, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), STEEP));
    // the gables: boards, and a red one along each slope
    for (const e of [-1, 1]) {
      const x = e * (half + .02), low = EAVES - .45, a: V3 = [x, low, -REACH + .1], b: V3 = [x, low, REACH - .1], c: V3 = [x, WALK - .1, TOP], d: V3 = [x, WALK - .1, -TOP]; if (e > 0) s.quad(b, a, d, c, CANE); else s.quad(a, b, c, d, CANE);
      for (const z of [-1, 1]) s.sweep([[-.05, -.13], [.05, -.13], [.05, .13], [-.05, .13]], [[x + e * .06, EAVES - .08, z * (REACH + .02)], [x + e * .06, WALK - .08, z * TOP]], RED, { closed: true, ends: true });
    }
  });
}
function post(s: Shape, { x, z, top }: (typeof POSTS)[number], next?: (typeof POSTS)[number]): void {
  s.tube([[x, WALK - .1, z], [x, top, z]], .09, RED, 8, true); for (const y of [.35, 1.6]) s.tube([[x, WALK + y, z], [x, WALK + y + .12, z]], .11, ROPE, 8); s.box([x - .2, WALK, z - .2], [x + .2, WALK + .09, z + .2], DARK, { bevel: .02 });
  // the lantern on an arm over the walk; the lantern itself is in ridge-lights.ts, for it can go out; its light is one lamp each
  s.tube([[x, top - .35, z], [x + .75, top - .2, z]], .03, DARK, 6); s.tube([[x + .7, top - .22, z], [x + .7, top - .42, z]], .01, ROPE, 3); for (const y of [top - .44, top - .86]) s.tube([[x + .7, y, z], [x + .7, y + .05, z]], .09, RED, 8, true); s.lamp({ at: [x + .7, top - .95, z], colour: [1, .62, .32], power: 30, reach: 9, kind: 'lamp' });
  if (!next) { const { half: h } = PERCH; for (let i = 0; i < 4; i++) s.box([x - h, PERCH.y - .05, z - h + i * h / 2 + .01], [x + h, PERCH.y, z - h + (i + 1) * h / 2 - .01], RED, { bevel: .01 }); for (const e of [-1, 1]) s.tube([[x, top - .5, z], [x + e * h * .8, PERCH.y - .06, z]], .025, DARK, 5); return; }
  const a: V3 = [x, top - .1, z], b: V3 = [next.x, next.top - .1, next.z], long = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.floor(long / .62); slack(s, a, b, .3, .012, ROPE, 9);
  for (let i = 1; i < n; i++) { const t = i / n, w = .17 / long, y = (u: number): number => a[1] + (b[1] - a[1]) * u - .3 * 4 * u * (1 - u), at = (u: number, down: number, out = 0): V3 => [a[0] + (b[0] - a[0]) * u + out, y(u) - down, a[2] + (b[2] - a[2]) * u], tint = of(FLAGS, i + Math.round(z)), sway = (luck('flag', i + z) - .3) * .16; const p = at(t - w, .01), q = at(t + w, .01), r = at(t, .46, sway); const paint: Paint = { scan: 'plain', tint: [...tint] as [number, number, number], grime: .2 }; s.quad(p, q, r, r, paint); s.quad(q, p, r, r, paint); }
}
function chimney(s: Shape, c: (typeof CHIMNEYS)[number]): void {
  const h = c.half, brick: Paint = { scan: 'paving-blocks', tint: [1.2, .74, .58], wet: .25, grime: .6 }; s.at([c.x, 0, c.z], c.yaw, () => { s.box([-h, 420.4, -h], [h, c.top - .2, h], brick, { bevel: .03 }); s.box([-h - .08, c.top - .32, -h - .08], [h + .08, c.top - .12, h + .08], { scan: 'concrete-stained', tint: [1.1, 1, .92], wet: .3, grime: .6 }, { bevel: .03 }); for (const e of [-1, 1]) s.tube([[e * .2, c.top - .12, 0], [e * .2, c.top + .32, 0]], .12, { scan: 'metal-flaking', tint: [1.3, .6, .42], grime: .5 }, 8, true); });
}
/** the nets, the canes they hang on, and round their rims a rope on posts */
function nets(s: Shape): void {
  for (const { x0: a, x1: b, z0: c, z1: d } of RIDGE_NETS) { for (let z = c; z <= d + .01; z += .62) slack(s, [a, NETTED, z], [b, NETTED, z], .05, .016, ROPE, 3); for (let x = a; x <= b + .01; x += .62) for (let z = c; z < d - .01; z += 5) slack(s, [x, NETTED, z], [x, NETTED, Math.min(d, z + 5)], .04, .016, ROPE, 3); for (const x of [a, b]) s.tube([[x, NETTED, c], [x, NETTED, d]], .06, CANE, 6); for (const z of [c, d]) s.tube([[a, NETTED, z], [b, NETTED, z]], .06, CANE, 6); }
  RIM.forEach(([x, z], i) => { const n = RIM[i + 1], long = n ? Math.hypot(n[0] - x, n[1] - z) : 0; if (long > .02 && n) for (const up of [.4, .75, 1.08]) slack(s, [x, NETTED + up, z], [n[0], NETTED + up, n[1]], long > 1 ? .07 : 0, .016, ROPE, 3); s.tube([[x, NETTED, z], [x, NETTED + 1.15, z]], .05, CANE, 6, true); });
  // (the arms that carry them stand out of the houses' walls)
  for (const r of ROOFS) for (const along of [-r.long / 2 + .5, r.long / 2 - .5]) s.at([r.x, 0, r.z], r.yaw, () => { for (const e of [-1, 1]) s.tube([[along, NETTED - 2.7, e * 4.95], [along, NETTED - .1, e * 8.6]], .08, CANE, 6, true); });
  for (const { foot, head, wide } of [...GANGWAYS, RAMP, STEP]) {
    const dx = head.x - foot.x, dy = head.y - foot.y, dz = head.z - foot.z, l = Math.hypot(dx, dz), nx = -dz / l * wide / 2, nz = dx / l * wide / 2, at = (t: number, e: number, up = 0): V3 => [foot.x + dx * t + nx * e, foot.y + dy * t + up, foot.z + dz * t + nz * e];
    for (let i = 0; i < 4; i++) { const e = -1 + i * .5, f = e + .46; s.quad(at(0, e), at(0, f), at(1, f), at(1, e), CANE, { normal: [0, 1, 0] }); s.quad(at(0, f, -.06), at(0, e, -.06), at(1, e, -.06), at(1, f, -.06), DARK); } for (let k = 1; k < 8; k++) s.tube([at(k / 8, -1, .015), at(k / 8, 1, .015)], .022, DARK, 5);
  }
}
/** boards on two ropes, a post at each joint, two ropes to hold on to */
function footbridge(s: Shape): void {
  const w = FOOTBRIDGE.wide / 2;
  SPAN.forEach((a, i) => {
    const b = SPAN[i + 1], c = b ?? SPAN[i - 1]!, k = b ? 1 : -1, long = Math.hypot(c.x - a.x, c.z - a.z), ox = -(c.z - a.z) / long * k, oz = (c.x - a.x) / long * k, at = (t: number, e: number, up: number): V3 => [a.x + ((b ?? a).x - a.x) * t + ox * w * e, a.y + ((b ?? a).y - a.y) * t + up, a.z + ((b ?? a).z - a.z) * t + oz * w * e];
    for (const e of [-1, 1]) { s.tube([at(0, e, -.16), at(0, e, 1.12)], .05, RED, 7, true); if (b) { s.tube([at(0, e * .94, -.12), at(1, e * .94, -.12)], .045, ROPE, 6); for (const [from, to] of held(i, e === 1 ? 1 : -1)) { /* (a post on either side of the opening) */ for (const t of [from, to]) if (t > 0 && t < 1) s.tube([at(t, e, -.16), at(t, e, 1.12)], .05, RED, 7, true); for (const up of [.55, 1.02]) slack(s, at(from, e, up), at(to, e, up), .08 * (to - from), .02, ROPE, 5); } } }
    if (b) for (let n = Math.round(long / .3), j = 0; j < n; j++) { const t = j / n, u = t + .27 / long, d = luck('span', i * 20 + j) * .05, l = .8 + luck('span', i * 20 + j + 300) * .4, p: Paint = { ...CANE, tint: [1.45 * l, 1.1 * l, .68 * l] }; s.quad(at(t, -1 + d, .006), at(t, 1 - d, .006), at(u, 1 - d, .006), at(u, -1 + d, .006), p, { normal: [0, 1, 0] }); s.quad(at(t, 1 - d, -.04), at(t, -1 + d, -.04), at(u, -1 + d, -.04), at(u, 1 - d, -.04), DARK); s.quad(at(u, -1 + d, -.04), at(u, 1 - d, -.04), at(u, 1 - d, .006), at(u, -1 + d, .006), DARK); }
  });
}
/** the rope at the edges of the roof it comes down on, between posts like its own */
function guard(s: Shape): void {
  const y = FOOTBRIDGE.to.y - .03; for (const line of GUARD) line.forEach(([x, z], i) => {
    const b = line[i + 1], n = b ? Math.max(1, Math.round(Math.hypot(b[0] - x, b[1] - z) / 2)) : 0, at = (j: number, up: number): V3 => [x + (b![0] - x) * j / n, y + up, z + (b![1] - z) * j / n];
    for (let j = 0; j < n; j++) { const [px, , pz] = at(j, 0); s.tube([[px, y, pz], [px, y + 1.12, pz]], .05, RED, 7, true); for (const up of [.55, 1.02]) slack(s, at(j, up), at(j + 1, up), .08, .02, ROPE, 5); } if (!b) s.tube([[x, y, z], [x, y + 1.12, z]], .05, RED, 7, true);
  });
}
/** the mast on the yard side of the walk, its arm over it, and the clamp at the arm's end with the company's cable in it; a stay holds against the pull, down to the eaves behind */
function mast(s: Shape): void {
  const iron: Paint = { scan: 'metal-flaking', tint: [.46, .43, .4], wet: .2, grime: .5 }, { x, y, z } = CLAMP, { x: mx, z: mz, top, foot } = STAY;
  s.box([mx - .3, WALK, mz - .3], [mx + .3, WALK + .06, mz + .3], iron, { bevel: .02 }); s.tube([[mx, WALK, mz], [mx, top, mz]], .11, iron, 10, true); for (const up of [WALK + .5, y - .5, top - .12]) s.tube([[mx, up, mz], [mx, up + .1, mz]], .15, RED, 10, true);
  s.tube([[mx, y, mz], [x, y, z]], .09, iron, 8, true); s.tube([[mx, top - .1, mz], [x + .2, y + .1, z]], .05, iron, 7, true); s.tube([[mx, top - .1, mz], [foot.x, foot.y, foot.z]], .035, iron, 6, true); s.box([foot.x - .16, foot.y - .2, foot.z - .16], [foot.x + .16, foot.y + .12, foot.z + .16], iron, { bevel: .03 });
  s.box([x - .34, y - .27, z - .27], [x + .34, y + .27, z + .27], iron, { bevel: .05 }); for (const e of [-1, 1]) s.tube([[x + e * .2, y - .34, z], [x + e * .2, y + .34, z]], .035, RED, 6, true);
}
export function ridgeLook(tiles: Shape, out: Shape): void { ROOFS.forEach((r, i) => roof(tiles, r, i)); POSTS.forEach((p, i) => post(out, p, POSTS[i + 1])); CHIMNEYS.forEach((c) => chimney(tiles, c)); nets(out); footbridge(out); guard(out); mast(out); }
