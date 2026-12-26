// Wet ground, one for all: the plain city's floors (slot.ts) and the districts' pavings (../scans/material.ts) ask here how much water lies on a dot, and what it does to it. Water stands in
// hollows some metres wide and in the low parts of the stone, joints first; round them lies a film; what stands higher only darkens. The lamps in it are ../light/wet-shine.ts.
//
// Down in the city the ground is never quite dry: pipes drip, people pour out their buckets, and fog settles. `ever` is how wet it is there without rain. Up where the sky is open, from
// TOP to DRY, that fades: there only a shower wets it. Rain comes on top of it.
import { common } from '../common';
import { shines, wetShine } from '../light/wet-shine';
import { cameraPosition, float, mix, positionWorld, sin, smoothstep, step, vec2, vec3 } from '../tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** 0 to 1. In the page `groundWater.ever.value`: 0 is the ground as it was */
export const groundWater = { ever: common(0.62 as never) as unknown as { value: number }, rain: common(0 as never) as unknown as { value: number }, /** 0 while he is in a room: the city round it is not drawn then, and its floor is dry */ outside: common(1 as never) as unknown as { value: number } };
if (typeof window !== 'undefined') Object.assign(window, { groundWater, wetShines: shines });

/** On a phone nothing of all this for now: no near material, no wet ground without rain, no streaks, no stairs laid over (slot.ts, ../../zone/city/painters/surfaces.ts). `?near=yes` shows it there all the same. As pages/one/stage.ts knows a phone */
export const ASIDE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && new URLSearchParams(globalThis.location?.search ?? '').get('near') !== 'yes';
/** The long streaks of lamps in the film (../light/wet-shine.ts). false: none, and they cost nothing */
export const STREAKS = true;
/** m from the eye: no streak lies further off (a lamp has one up to 40 m, and it reaches 26 m from its foot) */ const LAST = 66;
/** `high`: how high the stone stands there; its joints break a streak. So does a slow wave, for no paving lies quite level: without it a streak was as straight as a beam. (Three times as strong it wriggled like a snake.)
 *  Towards him it grows broader and paler: 14 cm by the lamp, some 36 cm at his feet. With one roughness all along it was 14 cm from end to end */
export const streaks = (o: { rough: N; slope: N; wet: N; high: N }): N => {
  if (!STREAKS || ASIDE) return vec3(0); const P: N = positionWorld, away: N = P.distance(cameraPosition).toVar(), near: N = step(away, LAST);
  const wave: N = vec2(sin(P.x.mul(0.9).add(P.z.mul(1.3)).add(sin(P.z.mul(0.7)).mul(1.2))), sin(P.z.mul(1.1).sub(P.x.mul(1.2)).add(1.7))).mul(0.006), gap: N = smoothstep(0.25, 0.8, sin(P.x.mul(1.1).add(P.z.mul(1.7))).add(sin(P.z.mul(1.3).sub(P.x.mul(0.9)).add(2))).mul(0.5)).mul(0.6);
  const by: N = smoothstep(18, 4, away);
  return wetShine({ rough: o.rough.mul(by.mul(3.5).add(1)), slope: o.slope.add(wave), wet: o.wet.mul(near).mul(by.mul(0.45).oneMinus()).mul(smoothstep(0.2, 0.48, o.high)).mul(gap.oneMinus()) });
};
/** how much of the stone's own slopes shows in the film of water on it: with all of it the streaks of the lamps broke up into scales */
export const CALM = 0.08;
/** m over the sea: always wet up to TOP, never without rain from DRY on */
export const TOP = 245, DRY = 265;
/** (Whether there is a roof over it cannot be read from the city's light: a street under the ring road has no sky at all, a room by its window some. So the paint has to say what may get wet) */
export const everWet = (): N => (ASIDE ? float(0) : (groundWater.ever as unknown as N).mul(groundWater.outside).mul(smoothstep(TOP, DRY, positionWorld.y).oneMinus()));

/** `much`: 0 to 1, how much water this ground gets and holds; `slow`, `fine`: two noises, 0 to 1, of about 14 m and 2 m; `high`: how high the stone stands at this dot, 0 to 1; `level`: 1 where it lies flat.
 *  pool: water that stands, 0 or 1 and a soft edge. film: 0 dry to 1 */
export function water(o: { much: N; slow: N; fine: N; high: N; level: N }): { pool: N; film: N } {
  const pool: N = smoothstep(0, 0.34, o.much.mul(0.62).add(o.slow.mul(0.75)).add(o.fine.mul(0.12)).sub(o.high.mul(0.34)).sub(0.68)).mul(o.level).mul(step(0.02, o.much)); return { pool, film: o.much.mul(o.level) };
}
/** What water does to stone. `soaks`: 0 glazed to 1 porous, which goes dark. `rough` comes back as it goes into the material; `calm`: what is left of the stone's slopes */
export function wetted(o: { colour: N; rough: N; pool: N; film: N; soaks: N }): { colour: N; rough: N; calm: N } {
  return { colour: o.colour.mul(o.film.mul(o.soaks.mul(0.34).add(0.1)).oneMinus()).mul(o.pool.mul(0.42).oneMinus()), rough: mix(mix(o.rough, o.rough.mul(0.42).add(0.05), o.film), float(0.07), o.pool), calm: o.pool.mul(0.86).oneMinus() };
}
/** how rough the film is that draws the streaks: the same all over, for with the stone's own they broke up into scales. Only the joints break them */
export const smooth = (pool: N): N => mix(float(0.3), float(0.07), pool);
/** how wet that is for the lamps in it (wetShine): about .5 a film, 1 standing water */
export const wetness = (w: { pool: N; film: N }): N => mix(w.film.mul(0.6), float(1), w.pool);
