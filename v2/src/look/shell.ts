// The grey city at night, for no draws: one material for the city's own cell meshes and far shells
// (world/mesh.ts: position, normal, and `tint` whose fourth byte is the tone). Walls get stained
// concrete and a grid of windows, some of them lit, that settles to its mean glow far off, so a
// distant tower glitters and never goes dark. Floors are wet stone. Both take the lamp field.
import * as THREE from 'three/webgpu';
import { TONES } from '../world/mesh';
import type { LookCtx } from './surface';
import { abs, attribute, float, floor, fract, fwidth, hash, max, min, mix, normalWorldGeometry, positionWorld, smoothstep, step, texture, uniform, vec2, vec3 } from './tsl';

type N = any;

export interface Shell {
  material: THREE.MeshStandardNodeMaterial;
  /** x0, z0, x1, z1 and, in hideY, from and to: the grey block inside this box is not drawn (a set piece stands there) */
  hide: N;
  hideY: N;
  /** the two colours most lit windows take: the District's own */
  warm: N;
  cool: N;
  /** how bright lit windows are */
  windows: N;
}

export function makeShellMaterial(ctx: LookCtx): Shell {
  const m = new THREE.MeshStandardNodeMaterial();
  const hide = uniform(new THREE.Vector4(1e6, 1e6, 1e6, 1e6)), hideY = uniform(new THREE.Vector2(0, 0)), windows = uniform(1.5);
  const tint: N = attribute('tint', 'vec4'), p: N = positionWorld, ng: N = normalWorldGeometry, n: N = abs(ng);
  const tone = tint.w.mul(255);
  const is = (t: (typeof TONES)[number]): N => float(1).sub(step(0.5, abs(tone.sub(TONES.indexOf(t)))));
  const flat = step(0.5, n.y);
  const wall = is('wall').mul(float(1).sub(flat));

  // ---- walls: a window to most bays of 2 m by a storey; a quarter of them lit ----
  const u = mix(p.x, p.z, step(0.5, n.x));
  const bay = vec2(u.div(2), p.y.div(3.5)), cell = floor(bay), at = fract(bay);
  const fw = max(fwidth(bay.x), fwidth(bay.y));
  const h1 = hash(cell.x.mul(17.13).add(cell.y.mul(311.7)).add(floor(p.x.add(p.z).div(16)).mul(7.7)));
  const h2 = fract(h1.mul(91.7)), h3 = fract(h1.mul(37.3));
  const frame = step(0.16, at.x).mul(step(at.x, 0.84)).mul(step(0.26, at.y)).mul(step(at.y, 0.74)).mul(step(0.3, h1));
  // a curtain or a blind part of the way down, a bar up the middle
  const blind = step(at.y, h3.mul(0.3).add(0.5));
  const bar = float(1).sub(step(abs(at.x.sub(0.5)), 0.018));
  const far = smoothstep(0.25, 0.8, fw);
  const pane = mix(frame, float(0.23), far);
  const lit = mix(frame.mul(step(0.74, h1)).mul(blind.mul(0.6).add(0.4)).mul(bar), float(0.05), far);
  const warm = uniform(new THREE.Color(1.0, 0.6, 0.26)), cool = uniform(new THREE.Color(0.5, 0.82, 1.0)), red = vec3(1.0, 0.3, 0.24);
  const glow = mix(mix(mix(warm, cool, step(0.7, h2)), red, step(0.94, h2)).mul(h2.mul(0.9).add(0.45)), mix(warm, cool, 0.3).mul(0.9), far);
  const block = hash(floor(p.y.div(14)).mul(13.1).add(floor(u.div(14)).mul(3.7))).mul(0.34).add(0.66);
  const stain = texture(ctx.noise, vec2(u.mul(0.09), p.y.mul(0.011))).r;
  const storey = float(1).sub(smoothstep(0.0, 0.04, min(at.y, float(1).sub(at.y)))).mul(float(1).sub(far));
  const concrete = tint.xyz.mul(0.42).mul(block).mul(stain.mul(0.6).add(0.55)).mul(float(1).sub(storey.mul(0.45)));
  const wallCol = mix(concrete, vec3(0.018, 0.022, 0.028), pane);

  // ---- floors: wet stone in 2 m flags; treads where it slopes ----
  const jd = min(abs(fract(p.x.div(2)).sub(0.5)), abs(fract(p.z.div(2)).sub(0.5)));
  const joint = float(1).sub(smoothstep(0.0, 0.012, jd)).mul(float(1).sub(smoothstep(0.02, 0.2, fwidth(p.x).add(fwidth(p.z)))));
  const slab = hash(floor(p.x.div(2)).mul(5.3).add(floor(p.z.div(2)).mul(71.7))).mul(0.3).add(0.7);
  // a floor that slopes is a stair: a dark riser every 17.5 cm of height, a worn light nosing over it
  const slope = float(1).sub(step(0.9965, ng.y)), tr = fract(p.y.div(0.175));
  const riser = float(1).sub(smoothstep(0.0, 0.3, tr)).mul(slope), nose = smoothstep(0.82, 0.97, tr).mul(slope);
  const wet = smoothstep(0.38, 0.62, texture(ctx.noise, vec2(p.x.mul(0.031), p.z.mul(0.031))).r);
  const paved = tint.xyz.mul(mix(float(0.15), float(0.075), wet)).mul(slab).mul(float(1).sub(joint.mul(0.7).mul(float(1).sub(slope)))).mul(float(1).sub(riser.mul(0.75))).mul(nose.mul(0.9).add(1));
  // a side that is no wall (a deck's edge, a link's flank, a pier): stained panels 2.4 m high, a seam every 4 m
  const sd = min(abs(fract(p.y.div(2.4)).sub(0.5)), abs(fract(u.div(4)).sub(0.5)).mul(1.6));
  const seam = float(1).sub(smoothstep(0.0, 0.012, sd)).mul(float(1).sub(far));
  const streak = texture(ctx.noise, vec2(u.mul(0.35), p.y.mul(0.02))).r;
  const other = tint.xyz.mul(0.15).mul(stain.mul(0.7).add(0.35)).mul(streak.mul(0.5).add(0.6)).mul(float(1).sub(seam.mul(0.6)));
  const col = mix(mix(other, paved, flat), wallCol, wall);
  m.colorNode = col;

  const fill = ctx.lamps.fill(p, ng).add(ctx.lamps.skyLight(p, ng));
  m.emissiveNode = col.mul(fill).add(glow.mul(lit).mul(wall).mul(windows)).add(tint.xyz.mul(is('shop')).mul(0.5));
  m.roughnessNode = mix(float(0.9), mix(slab.mul(0.3).add(0.3), float(0.05), wet), flat);
  m.metalnessNode = float(0);
  const inHide = step(hide.x, p.x).mul(step(p.x, hide.z)).mul(step(hide.y, p.z)).mul(step(p.z, hide.w));
  m.opacityNode = float(1).sub(inHide.mul(step(hideY.x, p.y)).mul(step(p.y, hideY.y)));
  m.alphaTest = 0.5;
  return { material: m, hide, hideY, windows, warm, cool };
}
