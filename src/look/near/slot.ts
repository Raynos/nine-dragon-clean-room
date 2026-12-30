// The near material (near.ts) in its place: the plain city asks here what each of its dots is made of close by (pages/city/look.ts, Dot), and open.ts finds this file by its name.
//   ?near=no      the city without it, its shader too
//   In the page `yearsMuch.value` 0 or 1: what the rain has left on walls, near and far
//   ?rock=no      the land's rock as it was
//   ?near=still   its shader, and nothing near: what it costs to be there. In the page `nearMuch.value` is 0 or 1, so that one picture and the next differ in nothing else
import { cameraViewMatrix, clamp, float, max, min, mix, normalWorldGeometry, normalize, select, smoothstep, step, vec2, vec3 } from 'three/tsl';
import type { Dot, NearLook } from '../../../pages/city/look';
import { common } from '../common';
import type { Scans } from '../scans/scans';
import { edges, madeOf, nearSurface } from './near';
import { rockPictures, rockSurface } from './rock';
import { ASIDE, CALM, everWet, groundWater, smooth, streaks, water, wetness, wetted } from './wet';
import { years } from './years';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const asked = new URLSearchParams(globalThis.location?.search ?? '').get('near');
const much = common((asked === 'still' ? 0 : 1) as never) as unknown as { value: number };
const aged = common(1 as never) as unknown as { value: number }, rocks = common(1 as never) as unknown as { value: number }, noRock = new URLSearchParams(globalThis.location?.search ?? '').get('rock') === 'no'; /* (as pages/one/stage.ts knows a phone; `?rock=one` shows its rock on a computer) */ const fewReads = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches || new URLSearchParams(globalThis.location?.search ?? '').get('rock') === 'one'; let pictures: ReturnType<typeof rockPictures> | undefined;
if (typeof window !== 'undefined') Object.assign(window, { nearMuch: much, rockMuch: rocks, yearsMuch: aged });

export const near = (wear: { scans: Scans; dirt?: { streaks: unknown } }): NearLook | undefined => (asked === 'no' || ASIDE ? undefined : (dot: Dot) => {
  // (a house counts its windows across and nobody says how many: only its left edge is known. Beyond half a window the number stands still, and what stands still has no edge near)
  const house: N = (dot.as as N).greaterThan(63.5), across: N = (select as N)(house, min(dot.across as N, 0.5), dot.across), made: N = madeOf(dot.as, dot.paint).add(1).mul(much).sub(1);
  // (years of rain first, at every distance: the near material keeps its colour from what it is given)
  const kind: N = dot.as, wall = (k: number): N => step((kind.sub(k) as N).abs(), 0.25), front: N = step(63.5, kind).mul(step(kind, 79.5)), steep: N = step(((normalWorldGeometry as N).y as N).abs(), 0.35), much1: N = max(max(wall(16), wall(17)), step(63.5, kind)).mul(steep).mul(aged as unknown as N), e = edges(vec2(across, dot.high).mul(2).sub(1), normalize(normalWorldGeometry as N)), tall: N = e.half.y.mul(2), /* (a step's front or a beam is no wall) */ big: N = much1.mul(smoothstep(1.3, 2.4, tall)).mul(/* (what has no corners told is no wall either) */ step(tall, 600));
  const base: N = wear.dirt ? years({ runs: wear.dirt.streaks, much: big, front, top: tall.mul((dot.high as N).oneMinus()), foot: tall.mul(dot.high), own: dot.own, slow: dot.stain, fine: dot.patch, colour: dot.base }) : dot.base;
  const q = nearSurface({ scans: wear.scans, made, colour: base, rough: 0.88, metal: 0, own: dot.own, edges: e, stain: dot.stain, patch: dot.patch, runs: dot.runs, /* (paving has the city's own slabs, near and far) */ slab: { is: wall(18).mul(step(0.6, (normalWorldGeometry as N).y)), ...dot.slab } });
  const r = noRock ? null : rockSurface({ pictures: (pictures ??= rockPictures()), colour: q.colour, rough: q.rough, much: (dot.rock as N).mul(rocks), runs: dot.runs, few: fewReads });
  let colour: N = r ? r.colour : q.colour, rough: N = r ? r.rough : q.rough, faces: N = r ? (mix as N)(q.faces, r.normal, r.much) : q.faces;
  // ground under the sky is wet, near and far: concrete, paving, and the land where it lies level.
  const as: N = dot.as, is = (k: number): N => step((as.sub(k) as N).abs(), 0.25), level: N = smoothstep(0.93, 0.98, (normalWorldGeometry as N).y), holds: N = clamp((max as N)(everWet(), (groundWater.rain as unknown as N).mul(groundWater.outside)), 0, 1).mul(max(/* (landings and steps: damp, hardly a puddle) */ is(16).mul(0.62), max(is(18), is(4).mul(0.8)))).mul(level).mul(/* (the floor of a room behind an open front is dry) */ (dot.indoors as N).oneMinus());
  const w = water({ much: holds, slow: dot.stain, fine: dot.patch, high: q.high, level }), wet = wetted({ colour, rough, ...w, soaks: float(0.8) }); colour = wet.colour; rough = wet.rough; faces = normalize((mix as N)(vec3(0, 1, 0), faces, max(wet.calm, level.oneMinus())));
  const film: N = wetness(w).mul(level).mul(is(18));
  return { colour, normal: (cameraViewMatrix as N).transformDirection(faces), rough, metal: q.metal,
    film: film.mul(smoothstep(.1, .42, q.high)),
    shine: streaks({ rough: smooth(w.pool), slope: faces.xz.div(max(faces.y, 0.2)).mul(CALM), high: q.high, wet: film }).mul(level) };
});
