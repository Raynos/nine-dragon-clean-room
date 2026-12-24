// The long soft lines that lamps draw in damp ground, where no mirror lies (a mirror draws the street a second time; this draws nothing).
//
// The real lights (near.ts) end where they give less than 1, which is right for what they light. But the shine of a lamp eight metres off lies halfway to
// it, past that end, so damp ground stayed dull. These few lamps go on shining there: what the real light already gives is left out, so that none counts twice.
import { cameraPosition, clamp, dot, float, floor, fract, fwidth, max, min, mix, normalize, positionWorld, sin, smoothstep, vec2, vec3 } from '../tsl';
import { Loop, uniform, uniformArray } from 'three/tsl';
import * as THREE from 'three/webgpu';
import type { Lamp } from '../parts/shape';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

type Lying = Pick<Lamp, 'at' | 'colour' | 'power'> & { wide?: number };
interface Drawn { lamps: readonly Lying[]; /** by lamp, in full: where, and its colour */ spots: THREE.Vector4[]; full: THREE.Vector4[]; /** by lamp, how much of it burns */ burns: number[]; /** what the shader reads: only those that draw a line now, `count` of them */ where: THREE.Vector4[]; what: THREE.Vector4[]; count: N; /** no more than so many at a time, the nearest */ most: number }
/** all that anybody has drawn, as long as its material lives */
const DRAWN = new Set<WeakRef<Drawn>>();
/** m from the eye to the lamp: past the second its line is too thin and dim to be seen, and is left out */
const SEEN = [34, 46] as const;
const eye = new THREE.Vector3(1e9, 0, 0);
function remembered(lamps: readonly Lying[], spot: (l: Lying, i: number) => number, /** what a line's colour is multiplied by */ much = (l: Lying): number => l.power, most = Infinity): Drawn {
  const full = lamps.map((l) => { const k = much(l); return new THREE.Vector4(l.colour[0] * k, l.colour[1] * k, l.colour[2] * k, l.wide ?? .2); }), spots = lamps.map((l, i) => new THREE.Vector4(...l.at, spot(l, i)));
  const own: Drawn = { lamps, full, spots, burns: lamps.map(() => 1), where: spots.map((v) => v.clone()), what: full.map((v) => v.clone()), count: uniform(Math.min(most, lamps.length), 'int'), most }; DRAWN.add(new WeakRef(own)); /* (he may be standing still when a district comes in) */ if (eye.x < 1e8) settle(own); return own;
}
const drawn = (): Drawn[] => [...DRAWN].flatMap((ref) => { const d = ref.deref(); if (!d) DRAWN.delete(ref); return d ?? []; });
function settle(d: Drawn): void {
  const away = d.lamps.map((l) => Math.hypot(l.at[0] - eye.x, l.at[1] - eye.y, l.at[2] - eye.z)), /* (where there are too many the last ones fade as he walks, and none jumps) */ end = d.lamps.length > d.most ? [...away].sort((a, b) => a - b)[d.most]! : Infinity;
  let n = 0; d.lamps.forEach((_, i) => { const far = away[i]!, k = d.burns[i]! * (eye.x > 1e8 ? 1 : Math.min(1, Math.max(0, (SEEN[1] - far) / (SEEN[1] - SEEN[0]))) * Math.min(1, Math.max(0, (end - far) / 4)));
    if (k > .02 && n < d.most) { const { x, y, z, w } = d.full[i]!; d.where[n]!.copy(d.spots[i]!); d.what[n++]!.set(x * k, y * k, z * k, w); } }); d.count.value = n;
}
/** The hour is another one: a lamp that is out by day draws no line either (light.ts says how much of each burns) */
export function linesBurn(much: (at: readonly [number, number, number]) => number): void { for (const d of drawn()) { d.lamps.forEach((l, i) => { d.burns[i] = much(l.at); }); settle(d); } }
/** Once a frame: every pixel of damp ground asks each lamp in turn, so only those near the eye are asked */
export function linesFollow(at: THREE.Vector3): void { if (at.distanceToSquared(eye) < 1) return; eye.copy(at); for (const d of drawn()) settle(d); }

const OWN = new WeakMap<object, Drawn>();
/** the lamps that the shader of these `lines` asks now (for a test) */
export const drawnLines = (of: object): { at: number[]; colour: number[] }[] => { const d = OWN.get(of); return d ? d.where.slice(0, d.count.value as number).map((v, i) => ({ at: v.toArray(), colour: d.what[i]!.toArray() })) : []; };

/** `lamps` in the world's metres; `wide`: how big a thing shines, m, a tube of neon more than a bulb. For `damp` of a scan material */
export function lines(lamps: readonly (Pick<Lamp, 'at' | 'colour' | 'power' | 'reach'> & { wide?: number })[]): (rough: N, slope: N) => N {
  const own = remembered(lamps, (_, i) => lamps[i]!.reach), where: N = uniformArray(own.where, 'vec4'), what: N = uniformArray(own.what, 'vec4'), { count } = own;
  /* (held by the material, so that it is forgotten with it) */ what.of = own;
  const draws = (rough: N, slope: N): N => {
    const P: N = positionWorld, view: N = normalize(cameraPosition.sub(P)).toVar(), up: N = normalize(vec3(slope.x, 1, slope.y)).toVar(), nv: N = max(dot(up, view), .04).toVar(), own: N = rough.mul(rough).toVar(), sum: N = vec3(0).toVar();
    Loop(count, ({ i }: { i: N }) => {
      const at: N = where.element(i).toVar(), c: N = what.element(i).toVar(), to: N = at.xyz.sub(P).toVar(), dd: N = max(dot(to, to), .2).toVar(), way: N = to.div(dd.sqrt()).toVar(), half: N = normalize(way.add(view)).toVar();
      const nl: N = clamp(dot(up, way), 0, 1), nh: N = clamp(dot(up, half), 0, 1), vh: N = clamp(dot(view, half), 0, 1);
      // (a big thing shines as if the ground were rougher, and no brighter in all)
      const a: N = clamp(own.add(c.w.div(dd.sqrt().mul(2))), .02, 1).toVar(), aa: N = a.mul(a), k: N = nh.mul(nh).mul(aa.sub(1)).add(1), round: N = own.div(a), D: N = aa.div(k.mul(k).mul(Math.PI)).mul(round.mul(round));
      const s: N = a.mul(.5), V: N = float(.25).div(nl.mul(s.oneMinus()).add(s).mul(nv.mul(s.oneMinus()).add(s))), f: N = vh.oneMinus(), F: N = f.mul(f).mul(f).mul(f).mul(f).mul(.96).add(.04);
      const w: N = clamp(dd.div(at.w.mul(at.w)), 0, 1), fall: N = w.mul(w).oneMinus(), rest: N = fall.mul(fall).oneMinus();
      sum.addAssign(c.rgb.mul(D.mul(V).mul(F).mul(nl).div(dd).mul(rest)));
    });
    return sum.min(vec3(1.2));
  };
  OWN.set(draws, own); return draws;
}
/** The `most` strongest of a street's lamps and signs, for `lines` (what lights a room lies in no paving) */
export const strongest = (lamps: readonly Lamp[], most = 16): (Lamp & { wide: number })[] => lamps.filter((l) => l.kind !== 'room').sort((a, b) => b.power - a.power).slice(0, most).map((l) => ({ ...l, wide: l.kind === 'sign' ? .7 : .22 }));

/** half across and half along, as the lean of a face that still throws the lamp at the eye */
const ACROSS = .03, ALONG = .3;
/** a line is brightest at this power, and never brighter */
const FULL = 45;

/** The slabs of soaked ground, m, laid in rows, each half a slab on from the one before. No two lie quite level, and that is where a line in them breaks */
const SLAB = 1.1, JOINT = .009, LEVEL = .045;
const slab = (): { at: N; to: N } => { const p: N = positionWorld.xz.div(SLAB), row: N = floor(p.y), q: N = vec2(p.x.add(row.mul(.5)), p.y); return { at: vec2(floor(q.x), row), to: min(fract(q), fract(q).oneMinus()).mul(SLAB) }; };
/** how much of the stone's own brightness is left there: next to none in the joints, and no two slabs are alike */
const stone = (): N => { const { at, to } = slab(), wide: N = max(fwidth(positionWorld.xz), vec2(.004)), open: N = smoothstep(vec2(JOINT), wide.add(JOINT), to), thin: N = clamp(float(JOINT * 2).div(max(wide.x, wide.y)), .25, 1); return mix(float(1), min(open.x, open.y).mul(.85).add(.15), thin).mul(fract(sin(dot(at, vec2(12.99, 78.23))).mul(4375.85)).mul(.5).add(.75)); };

/** The same as a picture, and no reckoning of light: each line is as bright as its lamp is told to be, whatever the distance, narrow across and long toward the
 *  eye, and the stone's own slopes break it up. For a street that lays its lines by hand (districts/night-market/colours.ts); its ground is soaked.
 *  `rough`: how much the stone's own grain breaks a line up, 1 at most; the coarser the picture, the more it marbles.
 *  `thin`: how narrow a line is, 1 as on a desktop. `most`: so many are reckoned at a time, the nearest: each costs time in every dot of the ground */
export function streaks(lamps: readonly (Pick<Lamp, 'at' | 'colour' | 'power'> & { wide?: number })[], { rough: grains = .55, thin: slim = 1, most }: { rough?: number; thin?: number; most?: number } = {}): ((rough: N, slope: N) => N) & { soaked: () => N } {
  const own = remembered(lamps, (l) => (l.wide ?? .2) / 2, (l) => Math.min(1, l.power / FULL) / Math.max(...l.colour, .01), most), where: N = uniformArray(own.where, 'vec4'), what: N = uniformArray(own.what, 'vec4'), { count } = own; what.of = own;
  const draws = Object.assign((rough: N, grain: N): N => {
    const { at: which } = slab(), slope: N = grain.mul(1.5 * grains).add(vec2(fract(sin(dot(which, vec2(41.3, 28.9))).mul(2371.3)), fract(sin(dot(which, vec2(17.7, 63.1))).mul(3517.9))).sub(.5).mul(LEVEL)).toVar();
    const P: N = positionWorld, view: N = normalize(cameraPosition.sub(P)).toVar(), to: N = normalize(view.xz.add(1e-4)).toVar(), off: N = vec2(to.y.negate(), to.x).toVar(), sum: N = vec3(0).toVar(), soft: N = rough.mul(2.2).toVar();
    Loop(count, ({ i }: { i: N }) => {
      const at: N = where.element(i).toVar(), way: N = at.xyz.sub(P).toVar(), far: N = max(way.length(), .5).toVar(), half: N = way.div(far).add(view).toVar();
      // how a face there would have to lean, against how it leans: across the line, and along it
      const lean: N = half.xz.div(max(half.y, .02)).sub(slope).toVar(), a: N = dot(lean, off).div(soft.mul(ACROSS * slim).add(at.w.div(far))), b: N = dot(lean, to).div(soft.mul(ALONG).add(.06)), k: N = a.mul(a).add(b.mul(b)).add(1);
      sum.addAssign(what.element(i).xyz.mul(smoothstep(26, 12, far)).div(k.mul(k)));
    });
    // (looked at from straight above, damp stone throws back little)
    const flat: N = clamp(view.y, 0, 1).oneMinus(); return sum.mul(stone()).mul(mix(.5, 2.6, flat.mul(flat)));
  }, { soaked: stone });
  OWN.set(draws, own); return draws;
}
