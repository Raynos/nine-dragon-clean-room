// The long streaks that neon, lanterns and lit shops draw in wet ground, for every floor of the city alike: the plain city's (pages/city/look.ts) and the districts' (scans/material.ts).
// No second picture and no texture: a few lamps, the ones that show most from where the eye is, are asked at each wet dot. What a dry dot costs is one comparison.
//
//   m.emissiveNode = own.add(wetShine({ rough, slope, wet }))      in a floor's material
//   shines.follow(eye, light.near.lamps)                           once a picture (zone/city/dress.ts)
import { cameraPosition, dot, float, max, mix, normalize, positionWorld, smoothstep, vec2, vec3 } from '../tsl';
import { Fn, If, Loop, int } from 'three/tsl';
import { common, commonList } from '../common';
import * as THREE from 'three/webgpu';
import { LAMP } from './bake';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
export interface WetGround {
  /** how rough the wet face is, 0 to 1, as it goes into the material: a pool about .05, a film on stone .3 */ rough: N;
  /** how far the face leans off level at this dot, in the city's x and z (a normal of (x, 1, z)): grain, ripples, rings of rain */ slope: N;
  /** 0 dry (nothing is reckoned there), about .5 a film, 1 standing water */ wet: N;
}
/** so many lamps at a time; on a phone */ const MOST = 3, FEW = 3;
/** m from the eye to a lamp: past the second its streak is not drawn */ const SEEN = [30, 40] as const;
/** s: so long a streak takes to come up or go out */ const FADE = .3;
/** a lamp this strong draws its full streak, and none a brighter one */ const FULL = 26;
/** half across and half along a streak, as the lean of a face that still throws the lamp at the eye */ const ACROSS = .035, ALONG = .3;

/** What the lens sees: which way it looks (length 1), the cosine from its middle to a corner of the picture, and how high the ground lies there */
export interface Seen { way: { x: number; y: number; z: number }; cos: number; ground: number }
/** 0 to 1: does this lamp's streak lie in the picture? It begins where level ground mirrors the lamp. One behind him or beside him has none there, nor one under the ground or on the next floors up (from 8 m over the ground on it counts less, from 14 not at all); a little past the picture's edge it fades, so that none pops as he turns */
export function shows(x: number, y: number, z: number, eye: { x: number; y: number; z: number }, { way, cos, ground }: Seen): number {
  const up = y - ground, high = eye.y - ground; if (up <= 0 || high <= 0) return 0; const t = high / (high + up), dx = (x - eye.x) * t, dz = (z - eye.z) * t, c = (dx * way.x - high * way.y + dz * way.z) / Math.hypot(dx, high, dz), far = Math.hypot(x - eye.x - dx, up, z - eye.z - dz);
  return Math.min(1, Math.max(0, (c - cos) / .08 + 1)) * Math.min(1, Math.max(0, (26 - far) / 16)) * Math.min(1, Math.max(0, (14 - up) / 6));
}
/** Which lamps draw, the strongest first: those that show most from `eye`. `lamps` as Near keeps them: x, y, z, reach, colour times power, circuit. What it gives back fades as he walks, so that none pops in or out */
export function chosen(lamps: Float32Array, eye: { x: number; y: number; z: number }, most: number, seen?: Seen): { /** its number in the list */ lamp: number; at: [number, number, number]; colour: [number, number, number] }[] {
  const all: { o: number; worth: number }[] = [];
  for (let o = 0; o + LAMP <= lamps.length; o += LAMP) {
    const d = Math.hypot(lamps[o]! - eye.x, lamps[o + 1]! - eye.y, lamps[o + 2]! - eye.z), top = Math.max(lamps[o + 4]!, lamps[o + 5]!, lamps[o + 6]!); if (d > SEEN[1] || top <= 0) continue;
    const there = seen ? shows(lamps[o]!, lamps[o + 1]!, lamps[o + 2]!, eye, seen) : 1; if (there <= 0) continue;
    all.push({ o, worth: there * Math.min(1, top / FULL) * Math.min(1, (SEEN[1] - d) / (SEEN[1] - SEEN[0])) / (1 + (d / 12) ** 2) });
  }
  all.sort((a, b) => b.worth - a.worth); const end = all[most]?.worth ?? 0;
  return all.slice(0, most).map(({ o, worth }) => { const top = Math.max(lamps[o + 4]!, lamps[o + 5]!, lamps[o + 6]!), k = Math.min(1, top / FULL) * Math.min(1, (worth - end) / (worth * .3)) / top; return { lamp: o / LAMP, at: [lamps[o]!, lamps[o + 1]!, lamps[o + 2]!], colour: [lamps[o + 4]! * k, lamps[o + 5]! * k, lamps[o + 6]! * k] }; });
}

class Shines {
  private readonly at = Array.from({ length: MOST }, () => new THREE.Vector4()); private readonly hue = Array.from({ length: MOST }, () => new THREE.Vector4());
  readonly where: N = commonList(this.at, 'vec4'); readonly what: N = commonList(this.hue, 'vec4'); readonly count: N = common(0);
  /** 0: none drawn, 1: as made. For a page to try it */ readonly much: N = common(1);
  private readonly was = new THREE.Vector3(1e9, 0, 0); private list: Float32Array | null = null; private readonly way = new THREE.Vector3(); private readonly had = new THREE.Vector3();
  phone = false;
  /** Who sits where. A lamp that loses its seat goes out over FADE, and only then the next one gets it and comes up as slowly: turning quickly, no streak jumps, and the shader never reckons more than its number */
  private readonly seats: ({ lamp: number; at: readonly number[]; shown: [number, number, number] } | null)[] = Array.from({ length: MOST }, () => null); private now: ReturnType<typeof chosen> = [];
  /** Once a picture. Picked anew when he has gone half a metre or turned by 3 degrees, or the lamps are others. `ground`: how high the floor lies that he stands on; `dt`: s since the last picture */
  follow(eye: THREE.Vector3, lamps: Float32Array, lens?: THREE.PerspectiveCamera, ground = eye.y - 2.6, dt = 1): void {
    if (lens) lens.getWorldDirection(this.way); const went = eye.distanceToSquared(this.was), others = lamps !== this.list, most = this.phone ? FEW : MOST, step = went > 25 ? 1 : dt / FADE; /* (after a jump they are simply there) */
    if (others || went >= .25 || (lens && this.way.dot(this.had) <= .9986)) {
      this.list = lamps; this.was.copy(eye); this.had.copy(this.way); this.now = chosen(lamps, eye, most, lens && { way: this.way, cos: 1 / Math.hypot(1, Math.tan(lens.fov * Math.PI / 360) * Math.hypot(1, lens.aspect)), ground });
      if (others) for (const s of this.seats) if (s) s.lamp = this.now.find((l) => l.at.every((v, k) => v === s.at[k]))?.lamp ?? -1; /* (another list counts them otherwise) */
    }
    const { seats, now } = this; let last = 0;
    for (let i = 0; i < MOST; i++) {
      const s = seats[i], l = s && i < most ? now.find((q) => q.lamp === s.lamp) : undefined; if (!s) continue; if (l) s.at = l.at;
      for (let k = 0; k < 3; k++) { const to = l ? l.colour[k]! : 0, by = to - s.shown[k]!; s.shown[k] = s.shown[k]! + Math.max(-step, Math.min(step, by)); } if (!l && Math.max(...s.shown) <= 0) seats[i] = null;
    }
    for (const l of now) { if (seats.some((s) => s?.lamp === l.lamp)) continue; const i = seats.findIndex((s, n) => !s && n < most); if (i < 0) break; seats[i] = { lamp: l.lamp, at: l.at, shown: [0, 1, 2].map((k) => Math.min(step, l.colour[k]!)) as [number, number, number] }; }
    seats.forEach((s, i) => { if (s) { last = i + 1; this.at[i]!.set(s.at[0]!, s.at[1]!, s.at[2]!, 0); this.hue[i]!.set(...s.shown, 0); } else this.hue[i]!.set(0, 0, 0, 0); }); this.count.value = last;
  }
}
export const shines = new Shines();

/** TSL, for level ground of any kind: the long streaks that neon, lanterns and lit shops draw in it, as light to ADD to the material's emissive node. It knows its lamps by itself */
export const wetShine = ({ rough, slope, wet }: WetGround): N => Fn(() => {
  const sum: N = vec3(0).toVar(), w: N = float(wet).mul(shines.much).toVar();
  If(w.greaterThan(.02), () => {
    const P: N = positionWorld, view: N = normalize(cameraPosition.sub(P)).toVar(), to: N = normalize(view.xz.add(1e-4)).toVar(), off: N = vec2(to.y.negate(), to.x).toVar(), lean: N = vec2(slope).toVar(), soft: N = float(rough).mul(2.2).add(.12).toVar();
    Loop(int(shines.count), ({ i }: { i: N }) => {
      const way: N = shines.where.element(i).xyz.sub(P).toVar(), far: N = max(way.length(), .5).toVar(), half: N = way.div(far).add(view).toVar();
      // how a face there would have to lean to throw the lamp at the eye, against how it leans: across the streak, and along it
      const miss: N = half.xz.div(max(half.y, .02)).sub(lean).toVar(), a: N = dot(miss, off).div(soft.mul(ACROSS).add(float(.12).div(far))), b: N = dot(miss, to).div(soft.mul(ALONG).add(.06)), k: N = a.mul(a).add(b.mul(b)).add(1);
      sum.addAssign(shines.what.element(i).xyz.mul(smoothstep(26, 10, far)).mul(smoothstep(-.1, .3, way.y)).div(k.mul(k)));
    });
    // (looked at from straight above, wet stone throws back little; and a film less than a pool)
    const flat: N = float(1).sub(view.y.clamp(0, 1)); sum.mulAssign(mix(.3, 1.9, flat.mul(flat)).mul(mix(w, w.mul(w), .5)));
  });
  return sum;
})();
