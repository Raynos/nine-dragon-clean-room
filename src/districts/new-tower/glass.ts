// The glass in the New Tower's 4,000 windows. They are one like the next, and only the hour tells them apart: by day frosted, cool, with the sky in it and here and there a
// blind half down; towards evening they light up floor by floor from below, and not all at once. The floors over LIT stand empty and never do.
//
//   const g = glass();   g.mesh into the look's `things`;   g.goes(dt) once a picture
//
// The city's hour stands still at 18.64 while he plays, in the midst of that. So the floors that are not lit yet follow while he is there, one every EACH seconds.
// Cost: one draw, two triangles a window, no picture is read.
import * as THREE from 'three/webgpu';
import { attribute, cameraPosition, clamp, float, fract, max, mix, normalWorldGeometry, normalize, positionWorld, reflect, smoothstep, step, uniform, uv, vec3 } from 'three/tsl';
import { hourAt } from '../../look/light/hours';
import { LIT, afar, isLit } from './foot';
import { ALL, SILL, STOREY, WIDE, Y, face, floorsOf } from './plan';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** the city's hour (src/zone/city/open.ts) */ const CLOCK = 18.64;
/** by the clock: the lowest floor's lamps, the last one's, and when they go out in the morning; s from one floor to the next while he looks on */
const FIRST = 17.4, LAST = 20.2, OUT = 30.2, EACH = 22;
const some = (n: number): number => { const x = Math.sin(n * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };
/** when that floor's lamps come on. Mostly from below upwards, but one is home earlier than the other; null: nobody lives there */
export const comesOn = (f: number): number | null => (f >= LIT ? null : Math.max(FIRST, Math.min(LAST, FIRST + (LAST - FIRST) * (f + (some(f) - .5) * 9) / (LIT - 1))));
/** the hour as it goes on past midnight, so that an evening and its night are one line */
export const evening = (clock: number): number => (clock < 12 ? clock + 24 : clock);
export const isOn = (f: number, clock: number): boolean => { const on = comesOn(f), h = evening(clock); return on !== null && h >= on && h < OUT; };

function windows(): THREE.BufferGeometry {
  const p: number[] = [], n: number[] = [], t: number[] = [], of: number[] = [], index: number[] = [], m = new THREE.Matrix4(), v = new THREE.Vector3(), o = new THREE.Vector3();
  for (const s of ALL) {
    const { at, turn } = face(s, .1); m.makeRotationY(turn * Math.PI / 180).setPosition(...at); o.set(0, 0, 1).transformDirection(m); const far = afar(s);
    for (let f = 0; f < floorsOf(s); f++) for (let k = 0; k < 3; k++) {
      // (the frames round them: foot.ts, `front`)
      const x = (k - 1) * WIDE / 3 + (k - 1) * -.06, w = .72, a = SILL[1] - Y + f * STOREY + .95, z = f < 7 && !far ? .03 : .1, i = p.length / 3, on = comesOn(f) ?? 99, dice = some(s * 191 + f * 17 + k * 5 + 3);
      for (const [q, r] of [[-1, 0], [1, 0], [1, 1], [-1, 1]] as const) { v.set(x + q * w, a + r * 2.1, z).applyMatrix4(m); p.push(v.x, v.y, v.z); n.push(o.x, o.y, o.z); t.push((q + 1) / 2, r); of.push(on, dice); }
      index.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setAttribute('aOf', new THREE.Float32BufferAttribute(of, 2)); g.setIndex(index); g.computeBoundingSphere(); return g;
}
export function glass(clock = Number(new URLSearchParams(globalThis.location?.search).get('clock') ?? CLOCK)): { mesh: THREE.Mesh; goes(dt: number): void } {
  const m = new THREE.MeshStandardNodeMaterial(), hour: N = uniform(evening(clock)), power: N = uniform(1), h = hourAt(clock), sky = (c: readonly number[]): N => uniform(new THREE.Vector3(c[0]!, c[1]!, c[2]!).multiplyScalar(2 / Math.PI)), high = sky(h.zenith), low = sky(h.skyline), /** by day the sky stands in it; at dusk it would be as bright as a lamp, so there it is a dark cool pane */ dusk = clock > 8.5 && clock < 16.5 ? 1 : 0;
  const of: N = attribute('aOf', 'vec2'), at: N = uv(), dice: N = of.y, d = (k: number): N => fract(dice.mul(k)), on: N = step(of.x, hour).mul(step(hour, OUT)).mul(power);
  // the sky in it, soft as in frosted glass: brighter where one looks along the wall
  const eye: N = normalize(positionWorld.sub(cameraPosition)), way: N = reflect(eye, normalWorldGeometry), along: N = float(1).sub(clamp(eye.dot(normalWorldGeometry).negate(), 0, 1)), shine: N = along.mul(along).mul(along).mul(.5).add(.17), mirrored: N = mix(low, high, smoothstep(-.15, .75, way.y)).mul(way.y.mul(.35).add(.8).clamp(.45, 1.1));
  // in one of five the blind is down part of the way
  const has: N = step(.8, d(71)), foot: N = d(313).mul(.55).add(.25), blind: N = has.mul(step(foot, at.y)), slat: N = smoothstep(.1, .34, fract(at.y.mul(30))).mul(.35).add(.65), rail: N = has.mul(step(foot, at.y)).mul(step(at.y, foot.add(.022)));
  const bar: N = smoothstep(.028, .02, at.x.sub(.5).abs());
  m.name = 'The New Tower\'s glass'; m.roughness = .55; m.metalness = 0;
  m.colorNode = mix(mix(vec3(.1, .125, .135), vec3(.42, .4, .35).mul(slat), blind).mul(dusk ? 1 : .3), vec3(.12, .085, .05), max(bar, rail));
  const lamp: N = vec3(1, .6, .3).mul(at.y.mul(.4).add(1.05)).mul(mix(float(1), slat.mul(.5), blind)).mul(d(17).mul(.16).add(.86));
  m.emissiveNode = mix(mirrored.mul(dusk ? vec3(1, 1, 1) : vec3(.2, .27, .42)).mul(shine).mul(mix(float(1), float(.18), blind)), lamp, on).mul(max(bar, rail).oneMinus());
  const mesh = new THREE.Mesh(windows(), m); mesh.name = 'the New Tower\'s glass'; mesh.receiveShadow = true;
  return { mesh, goes(dt) { power.value = isLit() === undefined ? 1 : 0; if (hour.value > FIRST && hour.value < LAST) hour.value = Math.min(LAST, hour.value + dt * (LAST - FIRST) / LIT / EACH); } };
}
