// What a plain wall, floor, step or rail is made of, seen from close by. From afar such a face is only a colour out of arithmetic; from OUT metres on it takes on
// one of the scanned surfaces that lie on the graphics chip anyway (../scans/scans.ts): its grain and joints, its slopes, how rough it is; and its edges are worn round.
//
//   const q = nearSurface({ scans, made: madeOf(kind, own, paint), colour, rough, metal, own, corner, stain, patch });
//   material.colorNode = q.colour;  material.normalNode = q.normal;  material.roughnessNode = q.rough;  material.metalnessNode = q.metal;
//
// `colour` is what the face looks like from afar, and stays its average: only the scan's grain is laid over it, so nothing jumps on the way. The same call serves a
// wall that somebody draws in another way (src/fronts): give it a `made`, and leave `corner` out if its edges are real.
//
// Paving of the plain city has slabs already, painted at every distance: there each slab is cut out of the stone at a place of its own, and no second set of joints lies over the first.
//
// Cost: no draw, no triangle, no picture of its own. Near by four reads of the scans a dot, two on what lies in rows or slabs, none beyond OUT. Bible 1.3, 4.5, 4.12 (wear with a cause).
import { commonList } from '../common';
import * as THREE from 'three/webgpu';
import { cameraWorldMatrix, mat3 } from 'three/tsl';
import { layerOf, SCANS, type Scans } from '../scans/scans';
import { Fn, abs, cameraPosition, cameraViewMatrix, clamp, dFdx, dFdy, dot, exp, float, floor, fract, max, min, mix, normalWorldGeometry, normalize, positionView, positionWorld, sin, smoothstep, sqrt, step, texture, vec2, vec3, vec4 } from '../tsl';
import { If } from 'three/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** m from the eye: whole up to IN, gone at OUT */
export const IN = 14, OUT = 26, /** the same on what lies level: one looks along it, so it fills the picture's lower half, and far less of its grain is seen */ LOW_IN = 9, LOW_OUT = 18;
/** m: how far an edge is worn round */
export const EDGE = 0.014;

/** The materials a painted piece can have, each with the scans it may wear: which one, its own number says. `level`: when it lies flat, for nobody casts a floor against boards.
 *  `edge`: how much of an edge breaks away; `metal`: how much of it is bare metal where the paint is off; `grain`: how strongly the scan's light and dark show; `gloss`: how much smoother than the scan, for paint */
export const MADE = {
  concrete: { wall: ['concrete-cast', 'concrete-stained', 'concrete-plain'], level: ['concrete-stained', 'concrete-plain'], edge: 1, metal: 0, grain: 0.46, gloss: 0 },
  plaster: { wall: ['plaster-mossy', 'plaster-teal', 'concrete-plain'], level: ['concrete-stained', 'concrete-plain'], edge: 1, metal: 0, grain: 0.6, gloss: 0 },
  paving: { wall: ['concrete-stained'], level: ['paving-slabs', 'paving-granite'], edge: 0.7, metal: 0, grain: 1, gloss: 0.1 },
  iron: { wall: ['metal-green', 'metal-flaking'], level: ['metal-green', 'metal-flaking'], edge: 0.35, metal: 0.75, grain: 0.24, gloss: 0.42 },
  timber: { wall: ['wood-planks', 'wood-dark'], level: ['wood-planks', 'wood-dark'], edge: 0.6, metal: 0, grain: 1, gloss: 0.1 },
} as const;
export type Made = keyof typeof MADE;
/** in the order of the numbers `madeOf` gives */
export const ORDER = Object.keys(MADE) as Made[];
const MOST = 3;

export interface Near {
  scans: Pick<Scans, 'nodes' | 'colour' | 'relief'>;
  /** which of ORDER, a whole number; below 0: this face stays as it is (glass, signs, cloth) */ made: N;
  /** what it looks like from afar */ colour: N; rough: N; metal: N;
  /** a number of the piece's own, the same all over it */ own: N;
  /** where on its face this dot lies, -1 to 1 both ways; left out, no edge is worn */ corner?: N; /** what `edges` says of it, for a caller who has asked already: then nobody reckons it twice */ edges?: Edges;
  /** `is` 1: here lie slabs that the caller draws. Their own number, where their joints are, and which way (x and z) their worn edge falls off */ slab?: { is: N; own: N; joint: N; lean: N };
  /** rain and age, 0 to 1: broad stains, paint that has come off, where water runs down a wall */ stain?: N; patch?: N; runs?: N;
}

const table = (row: (s: (typeof SCANS)[number]) => readonly [number, number, number, number]): N => commonList(SCANS.map((s) => new THREE.Vector4(...row(s))) as never);
/** every material's scans: x to z their layers, w how many there are; the walls first, then what lies level */
export const PICKS: readonly (readonly [number, number, number, number])[] = (['wall', 'level'] as const).flatMap((k) => ORDER.map((m) => {
  const all = MADE[m][k].map(layerOf); return [all[0]!, all[1 % all.length]!, all[2 % all.length]!, Math.min(all.length, MOST)] as const;
}));
const odd = (v: N): N => fract(sin(dot(v, vec2(12.9898, 78.233))).mul(43758.5453));

/**
 * How far a dot is from the two nearest edges of its face (m), and which way each lies (city, length 1). A corner's -1 and 1 run evenly over a flat face, so
 * how fast they change beside the place itself is all that is needed: no size is stored anywhere, and a turned or leaning box comes out right as well.
 */
export interface Edges { off: N; toU: N; toV: N; /** m from the face's middle, and half its size */ along: N; half: N; alongU: N; alongV: N }
export function edges(corner: N, face: N): Edges {
  // (out of the eye's own coordinates: the city's are some hundred metres, and what is left of their last digits between two dots was a tenth of a metre along a brace of twenty)
  const own = (d: N): N => (cameraWorldMatrix as N).mul(vec4(d, 0)).xyz, px: N = own(dFdx(positionView)), py: N = own(dFdy(positionView)), r1: N = py.cross(face), r2: N = face.cross(px), det: N = px.dot(r1), whole: N = det.sign().div(max(abs(det), 1e-12));
  const way = (c: N): N => r1.mul(dFdx(c)).add(r2.mul(dFdy(c))).mul(whole), u: N = way(corner.x), v: N = way(corner.y), lu: N = max(u.length(), 1e-5), lv: N = max(v.length(), 1e-5);
  return { off: vec2(abs(corner.x).oneMinus().div(lu), abs(corner.y).oneMinus().div(lv)).max(0), toU: u.div(lu).mul(corner.x.sign()), toV: v.div(lv).mul(corner.y.sign()), along: vec2(corner.x.div(lu), corner.y.div(lv)), half: vec2(lu, lv).reciprocal(), alongU: u.div(lu), alongV: v.div(lv) };
}

/** m: from the edge to the row of rivets, from one rivet to the next, half a rivet; from joint to joint of the plates, and half a cover plate */
const ROW = 0.085, PITCH = 0.17, HEAD = 0.023, JOINT = 2.6, COVER = 0.15;
/** Riveted iron, by arithmetic alone: a row of heads along both long edges, a flange, and now and then a plate that covers a joint with its own rows. What it bends the face by, and
 *  how near a dot is to where rust begins (0 to 1). Only on pieces .34 to 5 m wide and longer than 1.4 */
const ringed = (d: N): N => smoothstep(HEAD * 0.86, HEAD, d).mul(smoothstep(HEAD * 1.45, HEAD, d));
function riveted(e: { off: N; toU: N; toV: N; along: N; half: N; alongU: N; alongV: N }, own: N): { bend: N; sore: N; seam: N; /** on a rivet's head */ heads: N } {
  const upright: N = step(e.half.x, e.half.y), a: N = mix(e.off.y, e.off.x, upright).toVar(), s: N = mix(e.along.x, e.along.y, upright).toVar(), out: N = mix(e.toV, e.toU, upright), on: N = mix(e.alongU, e.alongV, upright), wide: N = min(e.half.x, e.half.y), long: N = max(e.half.x, e.half.y);
  const is: N = step(0.17, wide).mul(step(wide, 2.5)).mul(step(0.7, long)), head = (v: N): { by: N; d: N } => { const d: N = v.length().toVar(); return { by: v.div(HEAD).mul(smoothstep(HEAD, HEAD * 0.72, d)), d }; }, cell = (v: N): N => fract(v.div(PITCH)).sub(0.5).mul(PITCH);
  const row = head(vec2(a.sub(ROW), cell(s))), j: N = fract(s.div(JOINT).add(odd(vec2(own, 5)))).sub(0.5).mul(JOINT).toVar(), aj: N = abs(j).toVar(), way: N = on.mul(j.sign()), column = head(vec2(aj.sub(COVER / 2), cell(a))), cover: N = step(aj, COVER), lip: N = smoothstep(0.009, 0, abs(aj.sub(COVER))), flange: N = smoothstep(0.008, 0, abs(a.sub(ROW * 1.95))).mul(cover.oneMinus());
  return { bend: out.mul(row.by.x.negate()).add(on.mul(row.by.y)).add(way.mul(column.by.x).sub(out.mul(column.by.y)).mul(cover)).add(way.mul(lip).mul(0.8)).sub(out.mul(flange).mul(0.7)).mul(is), sore: max(exp(max(row.d.sub(HEAD), 0).mul(-38)), max(exp(max(column.d.sub(HEAD), 0).mul(-38)).mul(cover), lip)).mul(is), seam: max(max(smoothstep(0.005, 0, aj), max(lip, flange).mul(0.5)), /* (the dirt round each head) */ max(ringed(row.d), ringed(column.d).mul(cover)).mul(0.8)).mul(is), heads: max(smoothstep(HEAD, HEAD * 0.6, row.d), smoothstep(HEAD, HEAD * 0.6, column.d).mul(cover)).mul(is) };
}

export function nearSurface(o: Near): { colour: N; normal: N; /** the same in the city, not the eye's */ faces: N; rough: N; metal: N; /** how high the stone stands at this dot, 0 to 1; .5 from afar */ high: N } {
  const seen = { colour: o.scans.nodes?.colour ?? o.scans.colour, relief: o.scans.nodes?.relief ?? o.scans.relief }, sizes = table((s) => [s.metres, s.grid ? 1 : 0, s.rusts ? 1 : 0, s.rough]), means = table((s) => [...(s.mean as [number, number, number]), 0]);
  const picks: N = commonList(PICKS.map((p) => new THREE.Vector4(...p)) as never), wears: N = commonList(ORDER.map((m) => new THREE.Vector4(MADE[m].edge, MADE[m].metal, MADE[m].grain, MADE[m].gloss)) as never);
  /* (one answer in three columns: colour; the way the face looks, in the city; rough and metal. Reckoned once, whoever asks) */
  const all: N = Fn(() => {
    // (everything that looks at its neighbour dots stands before the If: behind it a chip may not ask them)
    const P: N = positionWorld, face: N = normalize(normalWorldGeometry).toVar(), far: N = P.distance(cameraPosition).toVar(), level: N = step(0.6, abs(face.y)).toVar(), close: N = smoothstep(mix(float(IN), float(LOW_IN), level), mix(float(OUT), float(LOW_OUT), level), far).oneMinus().mul(step(-0.5, o.made)).toVar();
    const laid: N = float(o.slab?.is ?? 0).toVar(), stone: N = float(o.slab?.own ?? 0).toVar(), joint: N = float(o.slab?.joint ?? 0).mul(laid).toVar(), lean: N = vec2(o.slab?.lean ?? vec2(0)).mul(laid).toVar(), right: N = mix(normalize(vec3(face.z, 0, face.x.negate()).add(vec3(1e-5, 0, 0))), vec3(1, 0, 0), level).toVar(), up: N = face.cross(right).toVar(), at: N = vec2(dot(P, right), dot(P, up)).toVar(), dx: N = dFdx(at).toVar(), dy: N = dFdy(at).toVar();
    const colour: N = vec3(o.colour).toVar(), n: N = vec3(face).toVar(), rough: N = float(o.rough).toVar(), metal: N = float(o.metal).toVar(), high: N = float(0.5).toVar(), stain: N = float(o.stain ?? 0).toVar(), patch: N = float(o.patch ?? 0).toVar(), runs: N = float(o.runs ?? 0).toVar(), own: N = float(o.own).toVar();
    const e = o.edges ?? (o.corner ? edges(o.corner, face) : null), off: N = (e ? e.off : vec2(9)).toVar(), toU: N = (e ? e.toU : vec3(0)).toVar(), toV: N = (e ? e.toV : vec3(0)).toVar(), dot1: N = dx.length().add(dy.length()).mul(0.5).toVar(), plates = e ? { off, toU, toV, along: e.along.toVar(), half: e.half.toVar(), alongU: e.alongU.toVar(), alongV: e.alongV.toVar() } : null;
    If(close.greaterThan(0.004), () => {
      const made: N = o.made.add(0.5).floor().max(0), pick: N = picks.element(made.mul(laid.oneMinus()).add(level.mul(ORDER.length)).toInt()).toVar(), piece: N = mix(own, stone.mul(977), laid).toVar(), which: N = floor(odd(vec2(piece, 3)).mul(pick.w)), layer: N = mix(pick.x, mix(pick.y, pick.z, step(1.5, which)), step(0.5, which)).add(0.5).floor().toInt().toVar();
      const size: N = sizes.element(layer).toVar(), iron: N = step(0.1, wears.element(made.toInt()).y).toVar(), /* (what rusts, rusts in spots of 2 to 10 cm: the scan is laid finer there) */ metres: N = size.x.mul(mix(float(1), float(0.55), iron)).toVar(), mean: N = means.element(layer).xyz.toVar(), rows: N = size.y.mul(laid.oneMinus()).toVar(), wear: N = wears.element(made.toInt()).toVar(), gx: N = dx.div(metres), gy: N = dy.div(metres);
      // no two pieces begin at the same place of the scan. One with rows keeps its rows, and each repeat of them is pushed along by its own bit; one without is torn into a shifted copy of itself
      const st: N = at.div(metres).add(mix(vec2(odd(vec2(piece, 11)), odd(vec2(piece, 17))), vec2(0), rows)).toVar(); st.x.addAssign(odd(vec2(floor(st.y), 29)).mul(rows));
      const read = (of: N, uv: N): N => (texture(of, uv) as N).depth(layer).grad(gx, gy), other: N = st.add(vec2(0.47, 0.39)), c: N = read(seen.colour, st).toVar(), r: N = vec4(0).toVar(), torn: N = float(0).toVar();
      // (what lies in rows or in slabs is never torn: there the second copy isn't read at all)
      If(max(rows, laid).lessThan(0.5), () => { const c2: N = read(seen.colour, other).toVar(); torn.assign(smoothstep(-0.07, 0.07, stain.sub(0.5).mul(0.5).add(c2.a.sub(c.a).mul(0.22)))); c.assign(mix(c, c2, torn)); });
      // (its slopes are read from both copies only in the narrow band where one goes over into the other)
      If(torn.lessThan(1), () => { r.assign(read(seen.relief, st)); }); If(torn.greaterThan(0), () => { r.assign(mix(r, read(seen.relief, other), torn)); });
      c.w.assign(mix(c.w, 0.03, joint)); r.w.assign(mix(r.w, 0.1, joint));
      const grain: N = mix(vec3(1), clamp(c.rgb.div(max(mean, 0.004)), 0.12, 2.6), wear.z), grey: N = dot(grain, vec3(0.3, 0.55, 0.15));
      // (mostly its light and dark: the colour is the piece's own paint)
      const skin: N = colour.mul(mix(vec3(grey), grain, 0.35)).toVar();
      // an edge is worn round, more in one place than in another, and off concrete whole chips are gone. A thin bar is round all over
      const chip: N = c.a.mul(0.8).add(r.b.mul(0.2)).sub(0.45).mul(wear.x), reach = (d: N, to: N): N => { const wide: N = max(float(EDGE).mul(chip.mul(2).add(1).max(0.35)), dot1.mul(1.3)); return to.mul(smoothstep(wide, 0, d)); };
      const bent: N = reach(off.x, toU).add(reach(off.y, toV)).toVar(), rim: N = clamp(bent.length(), 0, 1).toVar(), broken: N = smoothstep(0.35, 0.8, rim.add(chip.mul(0.6))).mul(wear.x).toVar();
      // slopes: right and up along the face; finer than a dot they turn into roughness, by the distance
      const /* a shine where water runs down a wall (what lies level is wetted by wet.ts) */ film: N = runs.mul(0.7).mul(level.oneMinus()).toVar(), slope: N = r.rg.mul(2).sub(1).mul(smoothstep(0.02, 0.004, dot1).mul(0.6).add(0.4)).toVar(), relief: N = face.mul(sqrt(clamp(float(1).sub(dot(slope, slope)), 0.05, 1))).add(right.mul(slope.x)).add(up.mul(slope.y)).add(bent.mul(0.9)).add(vec3(lean.x, 0, lean.y).mul(0.55)).toVar();
      // dirt has a cause: it lies in the low parts, and at the foot of what stands
      const low: N = c.a.oneMinus(), /* (which of the two runs upwards differs from side to side of a box) */ foot: N = max(exp(off.y.mul(-9)).mul(step(toV.y, -0.5)), exp(off.x.mul(-9)).mul(step(toU.y, -0.5))).mul(level.oneMinus()), dirt: N = clamp(low.mul(0.45).mul(stain.mul(0.7).add(0.5)).add(foot.mul(0.45)), 0, 0.8);
      // rust begins at rivets, seams and edges and runs down from there; between them wide areas of paint are whole
      const work = plates ? { bend: vec3(0).toVar(), sore: float(0).toVar(), seam: float(0).toVar(), heads: float(0).toVar() } : null, seen1: N = smoothstep(0.02, 0.006, dot1).mul(iron).toVar();
      /* (concrete has no rivets, and nobody reckons them there) */ if (work && plates) If(seen1.greaterThan(0), () => { const w = riveted(plates, own); work.bend.assign(w.bend); work.sore.assign(w.sore); work.seam.assign(w.seam); work.heads.assign(w.heads); });
      const sore: N = work ? work.sore.mul(seen1) : float(0), by: N = exp(min(off.x, off.y).mul(-6)), old: N = smoothstep(0.5, 0.68, stain.mul(0.55).add(patch.mul(0.45)));
      const bare: N = smoothstep(0.56, 0.74, low.mul(0.42).add(old.mul(0.24)).add(rim.mul(0.32)).add(sore.mul(0.3)).add(runs.mul(by.mul(0.7).add(0.15)).mul(0.4))).mul(iron).toVar(); if (work) relief.addAssign(work.bend.mul(seen1).mul(1.35));
      let q: N = skin.mul(mix(vec3(1), vec3(0.4, 0.36, 0.31), dirt)).mul(mix(float(0.55), float(1), r.a)).mul(1.24); // (dirt and shade take a fifth of the light: near by it has to stay as bright as from afar)
      q = q.mul(iron.mul(0.34).add(1)); q = mix(q, mix(colour.mul(1.35).add(0.02), colour.mul(1.5).add(vec3(0.085, 0.066, 0.052)), iron), broken.mul(mix(float(0.55), float(0.85), iron))); q = mix(q, vec3(0.19, 0.075, 0.032).mul(grey.mul(0.7).add(0.4)), bare.mul(0.72)).mul(film.mul(0.26).oneMinus()); if (work) q = q.mul(work.seam.mul(seen1).mul(0.55).oneMinus()).mul(work.heads.mul(seen1).mul(0.5).add(1)).add(work.heads.mul(seen1).mul(0.012));
      colour.assign(mix(colour, min(q, 0.9), close)); n.assign(normalize(mix(face, relief, close)));
      rough.assign(mix(rough, clamp(mix(mix(r.b, float(0.95), dirt.mul(0.6)).mul(wear.w.oneMinus()).add(bare.mul(0.3)).add(broken.mul(0.1)).sub(level.mul(rim).mul(0.18)), float(0.34), film.mul(0.85)), 0.06, 1), close)); high.assign(mix(float(0.5), c.a, close)); metal.assign(mix(metal, wear.y.mul(bare.oneMinus()).mul(0.25), close));
    });
    return (mat3 as N)(colour, n, vec3(rough, metal, high));
  })();
  return { faces: all.element(1), high: all.element(2).z, colour: all.element(0), normal: cameraViewMatrix.transformDirection(all.element(1)), rough: all.element(2).x, metal: all.element(2).y };
}

/** The painted kinds of the plain city (src/page/pieces.ts, paintOf) as one of ORDER, -1 for what is no such material: glass, signs, cloth, lamps, goods. `paint`: its designer's colour as light, not as a number of the file (pages/city/look.ts squares it): its iron braces and rails are red concrete in the file */
export const KINDS: Readonly<Record<number, Made>> = { 16: 'concrete', 17: 'plaster', 18: 'paving', 19: 'iron', 21: 'paving', 27: 'timber', 38: 'iron' };
export function madeOf(kind: N, paint: N): N {
  const is = (k: number): N => step(abs(kind.sub(k)), 0.25), to = (m: Made): number => ORDER.indexOf(m) + 1; let v: N = step(63.5, kind).mul(to('plaster'));
  for (const [k, m] of Object.entries(KINDS)) v = v.add(is(Number(k)).mul(to(m)));
  const red: N = step(2.56, paint.x.div(max(paint.y, 0.001))).mul(is(16)); return mix(v, float(to('iron')), red).sub(1);
}
