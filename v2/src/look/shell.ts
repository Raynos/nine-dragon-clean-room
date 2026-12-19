// The grey city at night, for no draws: one material for the city's own cell meshes and far shells
// (world/mesh.ts: position, normal, and `tint` whose fourth byte is the tone). Walls get stained
// concrete and a grid of windows, some of them lit, that settles to its mean glow far off, so a
// distant tower glitters and never goes dark. Floors are wet stone. Both take the lamp field.
import * as THREE from 'three/webgpu';
import { TONES } from '../world/mesh';
import type { LookCtx } from './surface';
import { abs, attribute, float, floor, fract, fwidth, hash, max, min, mix, mod, normalWorldGeometry, positionWorld, smoothstep, step, texture, uniform, vec2, vec3 } from './tsl';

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
  const hide = uniform(new THREE.Vector4(1e6, 1e6, 1e6, 1e6)), hideY = uniform(new THREE.Vector2(0, 0)), windows = uniform(1.15);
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
  const h2 = fract(h1.mul(91.7)), h3 = fract(h1.mul(37.3)), h4 = fract(h1.mul(53.1));
  // windows are grouped, so a tower reads as a building and not as scattered dots. A tower is 18 m of wall
  // (9 bays): it is dark, lived in or bright as a whole; it has one lit stairwell; some of its floors are lit
  // from end to end and some are dark; some carry a sign four storeys tall; some have ribbon windows.
  const perp = mix(p.z, p.x, step(0.5, n.x));
  const tw = floor(u.div(18)), tk = tw.mul(31.7).add(floor(perp.div(18)).mul(57.3));
  const t1 = hash(tk), t2 = hash(tk.add(11.3)), t3 = hash(tk.add(23.9)), t4 = hash(tk.add(41.1));
  const dens = mix(mix(float(0.04), float(0.2), step(0.28, t1)), float(0.44), step(0.78, t1));
  const fl = hash(tk.add(cell.y.mul(7.31)));
  const brightFloor = step(0.9, fl).mul(step(0.28, t1)), darkFloor = float(1).sub(step(0.16, fl));
  const col9 = cell.x.sub(tw.mul(9));
  const stair = float(1).sub(step(0.5, abs(col9.sub(floor(t2.mul(9))))));
  const signBay = float(1).sub(step(0.5, abs(col9.sub(floor(t3.mul(9)))))).mul(step(0.6, t4)).mul(float(1).sub(stair));
  const sign = signBay.mul(float(1).sub(step(3.5, mod(cell.y.add(floor(t3.mul(12))), 12))));
  const ribbon = step(0.62, t2);
  const x0 = mix(float(0.16), float(0.03), ribbon);
  const room = step(x0, at.x).mul(step(at.x, float(1).sub(x0))).mul(step(0.26, at.y)).mul(step(at.y, 0.74)).mul(max(step(0.3, h1), ribbon));
  const slit = step(0.36, at.x).mul(step(at.x, 0.64)).mul(step(0.05, at.y)).mul(step(at.y, 0.95));
  const frame = mix(room, slit, stair).mul(float(1).sub(sign));
  // a curtain or a blind part of the way down, a bar up the middle, the lamp near the ceiling
  const blind = step(at.y, h3.mul(0.3).add(0.5));
  const bar = float(1).sub(step(abs(at.x.sub(0.5)), 0.018));
  const far = smoothstep(0.25, 0.8, fw);
  const seenY = float(1).sub(smoothstep(0.5, 1.6, fwidth(bay.y))), seenX = float(1).sub(smoothstep(0.5, 1.6, fwidth(bay.x)));
  const pane = mix(frame, float(0.23), far);
  const on = max(max(step(float(1).sub(dens), h4).mul(float(1).sub(darkFloor)), brightFloor), stair);
  const near = frame.mul(on).mul(mix(blind.mul(0.6).add(0.4).mul(bar), float(1), stair)).mul(mix(float(0.5), float(1), at.y));
  // far off the panes merge, but the tower keeps its own brightness, its bright floors and its stairwell
  const mean = dens.mul(0.26).mul(float(1).sub(darkFloor.mul(seenY))).add(brightFloor.mul(0.3).mul(seenY)).add(stair.mul(0.14).mul(seenX));
  const lit = mix(near, mean, far);
  const warm = uniform(new THREE.Color(1.0, 0.6, 0.26)), cool = uniform(new THREE.Color(0.5, 0.82, 1.0)), red = vec3(1.0, 0.3, 0.24);
  const mine = mix(warm, cool, step(0.6, t3)), theirs = mix(cool, warm, step(0.6, t3));
  const room1 = mix(mix(mine, theirs, step(0.82, h2)), red, step(0.96, h2)).mul(h2.mul(0.5).add(0.6));
  const glowNear = mix(mix(room1, mix(cool, vec3(1.0, 0.95, 0.85), 0.5), brightFloor), vec3(0.72, 1.0, 0.84), stair);
  const glow = mix(glowNear, mix(mine, vec3(0.72, 1.0, 0.84), stair.mul(seenX).mul(0.6)).mul(0.9), far);
  // the sign: a lit board down four storeys, broken where its characters would be
  const board = step(0.14, at.x).mul(step(at.x, 0.86)).mul(mix(step(0.1, at.y).mul(step(at.y, 0.9)).mul(h2.mul(0.5).add(0.5)), float(0.6), far));
  const signLit = sign.mul(mix(board, float(0.6).mul(seenX), far));
  const signCol = mix(mix(vec3(1.0, 0.16, 0.12), vec3(0.15, 0.9, 1.0), step(0.3, t1)), mix(vec3(1.0, 0.22, 0.7), vec3(1.0, 0.68, 0.18), step(0.8, t1)), step(0.55, t1));
  const block = hash(floor(p.y.div(14)).mul(13.1).add(floor(u.div(14)).mul(3.7))).mul(0.34).add(0.66);
  const stain = texture(ctx.noise, vec2(u.mul(0.09), p.y.mul(0.011))).r;
  const storey = float(1).sub(smoothstep(0.0, 0.04, min(at.y, float(1).sub(at.y)))).mul(float(1).sub(far));
  const dayP = ctx.day.at(p);
  // by day a tower is painted: cream, ochre, jade or coral, a tower at a time, washed and patched but not grimy
  const cream = vec3(0.74, 0.64, 0.43), ochre = vec3(0.76, 0.54, 0.26), jade = vec3(0.44, 0.62, 0.5), coral = vec3(0.78, 0.46, 0.34);
  const paint = mix(mix(cream, ochre, step(0.34, t4)), mix(jade, coral, step(0.82, t4)), step(0.62, t4)).mul(t2.mul(0.16).add(0.8));
  const concrete = mix(tint.xyz.mul(0.42).mul(block).mul(stain.mul(0.6).add(0.55)), paint.mul(block.mul(0.35).add(0.65)).mul(stain.mul(0.3).add(0.76)), dayP).mul(float(1).sub(storey.mul(0.45)));
  // (far off a pane is a glint of sky in a painted wall, not a hole in it)
  const wallCol = mix(concrete, mix(vec3(0.018, 0.022, 0.028), mix(vec3(0.05, 0.075, 0.1), vec3(0.3, 0.36, 0.44), far), dayP), max(pane, sign.mul(float(1).sub(far))));

  // ---- floors: wet stone in 2 m flags; treads where it slopes ----
  const jd = min(abs(fract(p.x.div(2)).sub(0.5)), abs(fract(p.z.div(2)).sub(0.5)));
  const joint = float(1).sub(smoothstep(0.0, 0.012, jd)).mul(float(1).sub(smoothstep(0.02, 0.2, fwidth(p.x).add(fwidth(p.z)))));
  const slab = hash(floor(p.x.div(2)).mul(5.3).add(floor(p.z.div(2)).mul(71.7))).mul(0.3).add(0.7);
  // a floor that slopes is a stair: a dark riser every 17.5 cm of height, a worn light nosing over it
  const slope = float(1).sub(step(0.9965, ng.y)), tr = fract(p.y.div(0.175));
  const riser = float(1).sub(smoothstep(0.0, 0.3, tr)).mul(slope), nose = smoothstep(0.82, 0.97, tr).mul(slope);
  const wet = smoothstep(0.38, 0.62, texture(ctx.noise, vec2(p.x.mul(0.031), p.z.mul(0.031))).r);
  const paved = tint.xyz.mul(mix(float(0.15), float(0.075), wet)).mul(mix(float(1), float(3.2), dayP)).mul(slab).mul(float(1).sub(joint.mul(0.7).mul(float(1).sub(slope)))).mul(float(1).sub(riser.mul(0.75))).mul(nose.mul(0.9).add(1));
  // a side that is no wall (a deck's edge, a link's flank, a pier): stained panels 2.4 m high, a seam every 4 m
  const sd = min(abs(fract(p.y.div(2.4)).sub(0.5)), abs(fract(u.div(4)).sub(0.5)).mul(1.6));
  const seam = float(1).sub(smoothstep(0.0, 0.012, sd)).mul(float(1).sub(far));
  const streak = texture(ctx.noise, vec2(u.mul(0.35), p.y.mul(0.02))).r;
  const other = tint.xyz.mul(mix(float(0.15), float(0.6), dayP)).mul(stain.mul(0.7).add(0.35)).mul(streak.mul(0.5).add(0.6)).mul(float(1).sub(seam.mul(0.6)));
  const col = mix(mix(other, paved, flat), wallCol, wall);
  m.colorNode = col;

  const night = float(1).sub(dayP);
  const fill = ctx.lamps.fill(p, ng).mul(ctx.day.lamps(p)).add(ctx.lamps.skyLight(p, ng).mul(night)).add(ctx.day.bounceAt(p, ng));
  // by day a window is dark glass that takes the sky; its lamp is a trace
  const lampOn = mix(float(1), float(0.06), dayP);
  m.emissiveNode = col.mul(fill).add(glow.mul(lit).mul(wall).mul(windows).mul(lampOn)).add(signCol.mul(signLit).mul(wall).mul(windows).mul(1.3).mul(lampOn)).add(tint.xyz.mul(is('shop')).mul(0.5).mul(lampOn));
  const glass = max(pane, float(0)).mul(wall).mul(float(1).sub(sign)).mul(dayP);
  m.roughnessNode = mix(mix(float(0.9), mix(slab.mul(0.3).add(0.3), float(0.05), wet), flat), float(0.08), glass);
  (m as N).receivedShadowNode = ctx.day.received;
  m.metalnessNode = float(0);
  const inHide = step(hide.x, p.x).mul(step(p.x, hide.z)).mul(step(hide.y, p.z)).mul(step(p.z, hide.w));
  m.opacityNode = float(1).sub(inHide.mul(step(hideY.x, p.y)).mul(step(p.y, hideY.y))).mul(ctx.day.below(p));
  m.alphaTest = 0.5;
  return { material: m, hide, hideY, windows, warm, cool };
}
