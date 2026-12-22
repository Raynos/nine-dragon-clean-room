// The paint of the gorge's houses and signs (cable-gorge.ts has their shapes): concrete with storeys and rain stains, windows of which
// whole blocks are lit or dark together, terraces of shops, and signs in tubes. All of it by formula, no picture is read. Whoever sets the
// light sets the uniforms of GorgeAir; this file only says what they do to a wall.
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { abs, dot, exp, float, floor, fract, fwidth, hash, max, mix, sin, smoothstep, step, uniform, vec2, vec3 } from '../look/tsl';
import { withHills } from '../look/light/hills';
import { mx_noise_float } from 'three/tsl';

type N = any;
export const gorgeAir = () => ({
  /** how many homes have a lamp on, 0 to 1 (at 1 it's about one in seven), and how far signs, shops and lamps are up */ lit: uniform(1), power: uniform(1),
  /** what falls on a wall from above and from below */ sky: uniform(new THREE.Color(0x5b6a94)), ground: uniform(new THREE.Color(0x3a2c34)),
  /** the last sun: its colour times its strength, where it stands, and the height above which it still lies on the houses (m) */ sun: uniform(new THREE.Color(0, 0, 0)), way: uniform(new THREE.Vector3(0, 0.1, 1)), rim: uniform(1e4),
  /** the haze's colour, and how dense: 1 is a third gone at 130 m; the far end fades anyway, or one would see it repeat */ haze: uniform(new THREE.Color(0x474a68)), thick: uniform(1),
  /** the sky behind it all (sky() in src/look/light/hour-light.ts, without its clouds): overhead, at the skyline, the strip of last light, and what lies below the skyline */ high: uniform(new THREE.Color(0x2a3560)), low: uniform(new THREE.Color(0x6a5a78)), strip: uniform(new THREE.Color(0, 0, 0)), under: uniform(new THREE.Color(0x474a68)),
});
export type GorgeAir = ReturnType<typeof gorgeAir>;
/** The sky along `d` (from the eye, length 1). What is about to be left out at the far end fades to this and not to the haze, or one sees its edges stand in the sky. */
export function behind(air: GorgeAir, d: N): N {
  const up: N = max(d.y, 0), toSun: N = max(dot(d, air.way), 0), open: N = mix(air.high, air.low, exp(up.mul(-3.8))).add((air.strip as N).mul(exp(up.mul(-19))).mul(toSun.mul(0.75).add(0.25)));
  return withHills(open, air.under, air.low, d);
}

/** `p` metres on the house (y in the city's), `flat` its own normal, `out` the world's; `y` the world's height, `top` metres to its edge, `kind` 0 plain, 1 homes, 2 terrace */
export interface HouseAt { p: N; flat: N; out: N; y: N; top: N; seed: N; kind: N; tint: N }
export function houseColour(air: GorgeAir, { p, flat: nn, out, y, top, seed, kind, tint }: HouseAt): N {
  const { sky, ground, lit, power, sun, way, rim } = air, wall: N = step(abs(nn.y), 0.5), homes: N = step(0.5, kind).mul(step(kind, 1.5)).mul(wall), across: N = mix(p.x, p.z, step(0.5, abs(nn.x)));
  const broad: N = seed.mul(0.9).add(1.9), cell: N = vec2(across.div(broad).add(seed.mul(17)), p.y.div(3)), id: N = floor(cell), f: N = fract(cell), blur: N = max(fwidth(cell.x), fwidth(cell.y)), fine: N = smoothstep(0.9, 0.3, blur);
  // (the dice of a home are whole numbers: with a fraction in them they fell anew from dot to dot, and a lit window was full of grain)
  const house: N = floor(seed.mul(9173).add(0.5)), own = (a: N, k: number): N => hash(a.x.add(400).mul(37).add(a.y.add(400).mul(517)).add(house).add(k));
  const w: N = own(id, 0), w2: N = fract(w.mul(97.3)), w3: N = fract(w.mul(391.7)), w4: N = fract(w.mul(1553.9));
  // metres on the storey, from the window's own middle: 1 to 1.4 wide, 1.5 high, its sill at 0.9
  const q: N = vec2(f.x.sub(w2.mul(0.14).add(0.43)).mul(broad), f.y.mul(3).sub(1.65)), half: N = vec2(w3.mul(0.2).add(0.5), 0.75), soft: N = max(blur.mul(1.4), 0.012), near: N = smoothstep(0.05, 0.014, blur);
  const box = (at: N, size: N): N => { const d: N = abs(at).sub(size); return smoothstep(soft, soft.negate(), max(d.x, d.y)); }, there: N = step(0.16, own(vec2(id.x, 3), 31)).mul(homes);
  const pane: N = box(q, half).mul(there), hole: N = box(q.add(vec2(0.03, -0.05)), half.add(0.09)).mul(there);
  // close by: a frame, a post in the middle and a bar under the top light; a curtain at one side, or a blind half down
  const bar = (v: N, thick: number): N => smoothstep(float(thick).add(soft.mul(0.6)), float(thick).sub(soft.mul(0.6)), abs(v)), frame: N = max(max(bar(q.x, 0.025), bar(q.y.sub(0.36), 0.025)), box(q, half.sub(0.05)).oneMinus()).mul(near), drawn: N = step(w4, 0.42), blind: N = step(0.7, w4), side: N = mix(float(-1), float(1), step(0.5, w2));
  const cloth: N = max(drawn.mul(step(half.x.mul(fract(w4.mul(7)).mul(1.1).sub(0.1)), q.x.mul(side))), blind.mul(step(fract(w4.mul(11)).mul(0.9).sub(0.3), q.y))), fold: N = sin(q.x.mul(46).add(w2.mul(9))).mul(0.12).mul(drawn).mul(near).add(1);
  // blocks of five by three homes are bright or dark together
  // (and a third of the houses are as good as dark, some are awake from top to bottom, and here and there a whole floor is: a workshop, a restaurant)
  const awake: N = hash(house.add(613)), much: N = mix(float(0.18), awake.sub(0.26).max(0).mul(1.7).add(0.7), step(0.26, awake)), floorOn: N = step(0.955, own(vec2(9, id.y), 51)).mul(step(0.2, awake)).mul(step(0.1, lit)), crowd: N = own(floor(id.div(vec2(5, 3))), 21).mul(much.min(1.3)), on: N = max(step(w, (lit as N).mul(w2.mul(0.24).add(0.13)).mul(crowd.mul(crowd).mul(4.4).add(0.12)).mul(much)), floorOn);
  const slab: N = smoothstep(0.93, 1, f.y).add(smoothstep(0.05, 0, f.y)).mul(wall).mul(fine), stain: N = (mx_noise_float(vec3(across.mul(0.35), p.y.mul(0.05), seed.mul(40))) as N).mul(0.3).add((mx_noise_float(vec3(across.mul(0.09), p.y.mul(0.09), seed.mul(9))) as N).mul(0.3)).add(0.95);
  // (and under each sill the rain has drawn a dark tongue)
  const tongue: N = smoothstep(0.5, 0, abs(q.x)).mul(smoothstep(-0.8, -0.95, q.y)).mul(there).mul(w3.mul(0.35)).mul(fine), stone: N = tint.mul(stain).mul(float(1).sub(slab.mul(0.3))).mul(tongue.oneMinus()), day: N = mix(ground, sky, nn.y.mul(0.5).add(0.5)).mul(mix(float(0.78), float(1), abs(out.x))).mul(smoothstep(-250, -10, y).mul(0.7).add(0.3)), late: N = (sun as N).mul(max(dot(out, way), 0)).mul(smoothstep(-6, 6, y.sub(rim)));
  // the room: brightest under its lamp, dim in the corners
  const hue: N = mix(mix(vec3(1, 0.52, 0.2), vec3(1, 0.74, 0.42), w2), vec3(0.5, 0.78, 1), step(0.9, w3).mul(floorOn.oneMinus())), lamp: N = exp(q.x.sub(w4.sub(0.5).mul(0.5)).pow(2).mul(-3).sub(q.y.sub(0.35).pow(2).mul(1.6))).mul(0.9).add(0.35), room: N = hue.mul(w3.mul(w3).mul(2.2).add(0.5)).mul(mix(lamp, float(0.5).mul(fold), cloth)).mul(frame.mul(0.85).oneMinus());
  // (where a window is less than a dot there is the mean of them, or they would swim as they go by)
  const windows: N = mix(vec3(1, 0.6, 0.3).mul(lit).mul(crowd.mul(crowd).mul(0.17).add(0.004).add(floorOn.mul(0.2))), room.mul(on).mul(pane), fine).mul(homes).mul(2.5);
  // a pane with nobody home holds a little of the sky
  const glass: N = sky.mul(0.05).mul(pane).mul(on.oneMinus()).mul(q.y.mul(0.3).add(0.8)).mul(fine);
  // a terrace: shops under it, one long bright strip; and what falls from it on the wall below
  const strip: N = vec3(1, 0.55, 0.24).mul(step(1.5, kind)).mul(mix(float(0.25), smoothstep(0.25, 0.4, fract(across.div(2.2))).mul(0.8).add(0.3), fine)).mul(wall.mul(0.9).add(step(nn.y, -0.5).mul(1.5))).mul(power), crown: N = smoothstep(1.4, 0.2, top).mul(wall).mul(0.16);
  return stone.mul(day.add(late).add(sky.mul(crown))).mul(mix(float(1), float(0.3), hole.mul(fine))).mul(pane.mul(fine).mul(frame.oneMinus()).mul(0.9).oneMinus()).add(windows).add(glass).add(strip);
}
/** `u` across and up the sign, ±0.5 its edge and more for the glow round it; `size` in metres. How bright it is there: strokes as of written words in a frame of tube, no word one could read */
export function signGlow(u: N, size: N, id: N): N {
  const ax: N = abs(u.x), ay: N = abs(u.y), inside: N = step(ax, 0.5).mul(step(ay, 0.5)), g: N = u.y.add(0.5).mul(size.y).div(size.x.mul(1.05)), word: N = floor(g).mul(13).add(floor(id.mul(977).add(0.5))), x: N = u.x.div(0.76).add(0.5), yy: N = fract(g).sub(0.12).div(0.76), here: N = step(abs(x.sub(0.5)), 0.5).mul(step(abs(yy.sub(0.5)), 0.5)), odd = (a: N, k: number): N => hash(a.mul(7.13).add(word.mul(3.7)).add(k * 101));
  const row: N = floor(yy.mul(5)), col: N = floor(x.mul(5)), beam: N = step(0.3, odd(row, 2)).mul(step(abs(fract(yy.mul(5)).sub(0.5)), 0.24)).mul(step(odd(row, 4).mul(0.4), x)).mul(step(x, odd(row, 6).mul(0.4).add(0.6))), post: N = step(0.55, odd(col, 12)).mul(step(abs(fract(x.mul(5)).sub(0.5)), 0.22)).mul(step(odd(col, 14).mul(0.5), yy)), blur: N = max(fwidth(x), fwidth(yy)).mul(5);
  const stroke: N = mix(float(0.36), max(beam, post).mul(here), smoothstep(1, 0.35, blur)), rim: N = smoothstep(0.42, 0.45, max(ax, ay.mul(size.y).sub(size.y.sub(size.x).mul(0.5)).div(size.x))), aura: N = exp(max(ax.sub(0.42), 0).mul(-9)).mul(exp(max(ay.sub(0.46), 0).mul(-16))).mul(0.16);
  return stroke.mul(2.4).add(rim.mul(1.5)).mul(inside).add(aura);
}
