// The big cable car as one sees it: a wet steel roof with ribs, a red edge, cream walls with lit windows, a hanger over each end
// that goes up to the rope, and the pylon the line runs under. Only the look: what is solid is move/cars.ts, and every size here is
// from there. On the roof nothing stands higher than 3 cm, except on its very edge.
//
// The frame is the car's own: the middle of it, y = 0 on the cabin floor, z along it. All patterns hang on that frame and not on the
// world, or the dirt would swim as the car goes.
//
// Cost: a car is four draws (steel, posts, glass, passengers) and about 9,000 triangles; the pylon one, the ropes one. The steel reads its
// noise picture five times and the lights of the city in the wet from a formula, so it needs no mirror and no second drawing.
import * as THREE from 'three/webgpu';
import {
  Fn, abs, attribute, cameraPosition, clamp, dot, exp, float, floor, fract, hash, length, max, min, mix, normalize,
  positionWorld, pow, screenUV, smoothstep, step, texture, transformNormalToView, uniform, vec2, vec3, vec4,
} from '../look/tsl';
import { bool, faceDirection, modelWorldMatrixInverse, normalLocal, normalWorld, positionLocal, sign } from 'three/tsl';
import { Rng } from '../core/rng';
import { bakeNoise } from '../look/noise';
import { wallWith, type Hole } from '../look/parts/parts';
import { Shape, type Paint, type V3 } from '../look/parts/shape';
import { carPrints, prints, type Print } from '../look/kit/prints';
import line from '../screens/art/sign-cable-car.webp?url';
import three from '../screens/art/sign-car-3.webp?url';
import five from '../screens/art/sign-car-5.webp?url';
import { BRAKE, HATCH as LIDDED, brakeFoot, brakeLever, cabin, hatchFrame, hatchLid } from '../look/kit/car';
import { CABLE_CAR, HATCH, PLATFORM } from '../move/cars';
import { LAMPS } from '../move/gap';
import { leans } from './ripples';
import { seenPast } from './sight';
import { PaneView, rainOnGlass, REFRACT_RANGE, wetPane } from './wet-window';
import { panes } from './panes';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const { hx, hz, roof } = CABLE_CAR;
/** the rope over the roof, and the hanger's feet to either side of the middle (m) */
export const LINE_UP = 3.7, HANG = { x: 1.75, z: hz + 0.2 } as const;
const BACK = { from: PLATFORM.z0, to: PLATFORM.z1, half: PLATFORM.hx }, LID = HATCH;

export const plain = (r: number, g: number, b: number, o: Partial<Paint> = {}): Paint => ({ scan: 'plain', tint: [r, g, b], wet: 1, grime: 0.5, metal: 0, ...o });
export const PAINTS = {
  deck: plain(0.16, 0.15, 0.14, { metal: 0.55, grime: 0.55 }), rib: plain(0.13, 0.12, 0.11, { metal: 0.7, grime: 0.4 }), red: plain(0.36, 0.035, 0.028, { grime: 0.75 }),
  cream: plain(0.52, 0.45, 0.33, { grime: 0.7, wet: 0.7 }), iron: plain(0.085, 0.08, 0.075, { metal: 0.6, grime: 0.7 }), dark: plain(0.03, 0.03, 0.032, { metal: 0.3 }), rubber: plain(0.015, 0.015, 0.016, { grime: 0.2 }),
  bright: plain(0.4, 0.39, 0.37, { metal: 0.95, grime: 0.15 }), inside: plain(0.46, 0.43, 0.34, { wet: 0, grime: 0.12 }), floor: plain(0.27, 0.19, 0.125, { wet: 0.12, grime: 0.3 }), lamp: plain(1, 0.62, 0.3, { glow: 0.16, wet: 0, grime: 0 }), stone: plain(0.17, 0.17, 0.175, { grime: 0.8 }),
} as const;

/** What the hour and the weather do to it. The page that owns the light sets these; the first values are 07-cable-car-fight-approved. */
export const cableAir = () => ({
  /** Integrated downward travel and the current runoff rate. */ flow: uniform(0), running: uniform(0),
  /** 0 dry, 1 after rain */ wet: uniform(1), /** the city's signs in the wet, and the light in the cabin */ power: uniform(1), cabin: uniform(1),
  /** the sky that lies in the wet: over his head, low down, and the last of the sun */ high: uniform(new THREE.Color(0x26365c)), low: uniform(new THREE.Color(0x5a6184)), glow: uniform(new THREE.Color(0xb0502a)),
  /** which way the sun went down */ way: uniform(new THREE.Vector3(-0.75, 0, -0.66)), bright: uniform(1),
  /** how far the car has gone (m), where the page lets the car stand still and moves the city past it: the signs in the wet go by with it */ gone: uniform(0),
});
export type CableAir = ReturnType<typeof cableAir>;

/** The city as it lies in something wet: signs and windows on both walls of the gorge and at its end, by where a ray would meet them.
 *  They go by as the car goes. */
const shine = (air: CableAir): ((from: N, way: N, rough: N) => N) => Fn(([from, way, rough]: N[]) => {
  const side: N = mix(float(-1), float(1), step(0, way.x)), end: N = mix(float(-1), float(1), step(0, way.z));
  const tx: N = float(62).div(max(abs(way.x), 0.02)), tz: N = float(120).div(max(abs(way.z), 0.02)), wall: N = step(tx, tz), t: N = min(tx, tz);
  // (along the wall it meets, and how far over the car)
  const u: N = mix(from.x.add(way.x.mul(t)), from.z.add(air.gone).add(way.z.mul(t)), wall).add(mix(end.mul(311), side.mul(137), wall)), h: N = way.y.mul(t);
  const row = (every: number, wide: number, tall: number, high: number, seed: number, some: number): N => {
    const q: N = u.div(every), id: N = floor(q), f: N = fract(q).sub(0.5).mul(every), a: N = hash(id.add(seed)), b: N = hash(id.mul(3.7).add(seed * 2 + 5)), c: N = hash(id.mul(7.3).add(seed * 3 + 11));
    const w: N = length(vec2(wide, t.mul(rough).mul(0.05))), e: N = f.div(w), up: N = length(vec2(tall, t.mul(rough).mul(0.5))), d: N = h.sub(c.mul(high)).div(up);
    const hue: N = mix(mix(vec3(1, 0.1, 0.36), vec3(1, 0.5, 0.2), step(0.34, b)), mix(vec3(0.3, 0.62, 1), vec3(0.62, 0.2, 1), step(0.86, b)), step(0.68, b));
    return hue.mul(exp(e.mul(e).negate())).mul(exp(d.mul(d).negate())).mul(step(float(1).sub(some), a)).mul(a.mul(0.6).add(0.6)).mul(float(wide).div(w)).mul(float(tall).div(up));
  };
  const signs: N = row(19, 2.5, 23, 34, 3, 0.8).mul(9).add(row(8.3, 0.8, 13, 48, 41, 0.6).mul(4)), windows: N = vec3(1, 0.58, 0.28).mul(exp(h.sub(16).div(26).pow(2).negate())).mul(0.16);
  const up: N = clamp(way.y, 0, 1), toSun: N = max(dot(normalize(way), normalize(air.way)), 0), sky: N = mix(air.high, air.low, exp(up.mul(-3.4))).add(air.glow.mul(pow(toSun, 9)).mul(exp(up.mul(-5))));
  return sky.mul(air.bright).add(signs.mul(smoothstep(0.74, 0.46, normalize(way).y)).add(windows).mul(air.power).mul(exp(t.div(-260))));
}) as unknown as (from: N, way: N, rough: N) => N;

/** Wet steel and old paint, for anything drawn into a Shape in 'plain' colours. */
export function cableSteel(air: CableAir, noise: THREE.Texture, /** it goes away where it would hide the two who fight (sight.ts). Only for the little that can: with a mask nothing is left out early */ thin = false): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial(), hue: N = attribute('aTint', 'vec4'), surf: N = attribute('aSurf', 'vec4'), /* (never below zero: with fourfold smoothing a sample may lie beside a thin triangle, and `exp` below would blow it up) */ run: N = (attribute('aRun', 'vec2') as N).max(0), P: N = positionLocal, n: N = normalLocal, light = shine(air);
  const level: N = smoothstep(0.55, 0.9, n.y), across: N = step(abs(n.z), abs(n.x)), q: N = mix(mix(P.xy, P.zy, across), P.xz, smoothstep(0.5, 0.6, abs(n.y)));
  // (the big spots are read askew: straight, one sees the noise's own rows on a roof this long. And no picture comes back within a metre: that made scales of it from above)
  const askew: N = vec2(q.x.mul(0.81).sub(q.y.mul(0.59)), q.x.mul(0.59).add(q.y.mul(0.81))), read = (k: number, x = 0, y = 0): N => texture(noise, (k === 1.1 ? q : askew).mul(k).add(vec2(x, y)));
  const wide: N = read(0.047), mid: N = read(0.13, 0.31, 0.17), fine: N = read(1.1).mul(0.5).add(read(0.57, 0.4, 0.1).mul(0.5)), drops: N = read(0.83, 0.2, 0.6), runs: N = texture(noise, vec2(q.x.mul(0.42), q.y.mul(0.06)));
  const wet: N = air.wet.mul(hue.a), dirt: N = surf.y, metal: N = surf.w;
  // rust: in torn patches, more of it at the foot of a wall and where the water runs off its top edge
  const falls: N = float(1).sub(level).mul(runs.b).mul(exp(run.x.mul(-1.1)).add(exp(run.y.mul(-2.4)))), old: N = wide.g.mul(0.62).add(mid.r.mul(0.5)).add(falls.mul(0.36)).add(dirt.mul(0.3)), rust: N = smoothstep(0.78, 0.98, old.add(fine.a.sub(0.5).mul(0.16))).mul(dirt).mul(1.2).saturate();
  const grime: N = float(1).sub(falls.mul(0.75).add(smoothstep(0.35, 0.75, mid.r).mul(0.34)).mul(dirt)), base: N = hue.rgb.mul(mix(float(0.42), float(2), step(0.999, surf.x))).mul(mid.r.mul(0.24).add(0.86)).mul(fine.r.mul(0.5).add(0.72)).mul(drops.a.mul(0.3).add(0.82)).mul(grime);
  const paint: N = mix(base, mix(vec3(0.1, 0.038, 0.016), vec3(0.2, 0.085, 0.032), fine.r), rust);
  // water: a film on all of it, and standing in the low places of what is level
  const pool: N = level.mul(smoothstep(0.42, 0.66, mid.g.mul(0.62).add(wide.r.mul(0.32)).add(fine.r.sub(0.5).mul(0.16)))).mul(wet);
  const dull: N = mix(mix(float(0.72), float(0.42), metal), float(0.92), rust), rough: N = mix(mix(dull, float(0.27).add(fine.r.mul(0.16)), wet.mul(0.85)), float(0.075), pool).toVar();
  // (the film is not flat: small slopes, less in a pool)
  const slope: N = vec3(drops.r.sub(0.5), 0, fine.g.sub(0.5)).mul(mix(float(0.16), float(0.03), pool)).add(vec3(drops.a.sub(0.5).mul(0.07), 0, drops.g.sub(0.5).mul(0.07))).mul(wet).mul(level.mul(0.8).add(0.2)), dist: N = length(cameraPosition.sub(positionWorld)), face: N = normalize((normalWorld as N).add(slope.mul(mix(float(1), float(0.25), smoothstep(4, 26, dist))))).toVar();
  // (what the city's signs lie in is calmer: only the long waves of it. With the small ones each sign falls to grains, for it is far away; they
  // make it longer instead, toward the eye, as wet streets do)
  // (looked at from above they'd be blots with a hem, so there it lies almost flat)
  // (and as steep in a pool as beside it: where the one slope went over into the other, each sign lay as a bright hem round the pool)
  const steep: N = pow(float(1).sub(clamp(dot(normalWorld as N, normalize(cameraPosition.sub(positionWorld))), 0, 1)), 1.5).mul(0.92).add(0.08), calm: N = normalize((normalWorld as N).add(vec3(mid.r.sub(0.5), 0, mid.a.sub(0.5)).mul(0.02).add(drops.r.sub(0.5).mul(0.006)).mul(mix(float(1), float(0.4), smoothstep(6, 30, dist))).mul(steep).mul(level)).add(thin ? vec3(0) : leans().mul(level).mul(wet)));
  const eye: N = normalize(cameraPosition.sub(positionWorld)), way: N = eye.negate().sub(calm.mul(dot(eye.negate(), calm).mul(2))).toVar(), slant: N = pow(float(1).sub(clamp(dot(calm, eye), 0, 1)), 5);
  const own_: N = mix(float(0.55), float(1.35), level), mirror: N = mix(vec3(0.04), paint.mul(1.6).add(0.05), metal), F: N = mirror.add(vec3(1).sub(mirror).mul(slant).mul(float(1).sub(rough).pow(1.5)));
  // (under an edge or against a wall less of the sky gets there)
  const open: N = smoothstep(-0.7, 0.5, n.y);
  // (its shadow stays whole)
  if (thin) { m.maskNode = seenPast(P.y.sub(roof)); m.maskShadowNode = bool(true) as N; }
  m.colorNode = paint.mul(mix(float(1), float(0.62), wet)); m.roughnessNode = rough; m.metalnessNode = metal.mul(float(1).sub(rust)).mul(0.85); m.normalNode = transformNormalToView(face);
  // (one blur for all of it, near enough: with the steel's own, a sign shows as a hem round every pool, where the blur just reaches it)
  const blur: N = mix(rough.min(0.5), float(0.2), level.mul(0.9));
  m.emissiveNode = light(positionWorld, normalize(vec3(way.x, abs(way.y).add(0.015), way.z)), blur).mul(F).mul(own_).mul(mix(float(1), smoothstep(0.3, 0.68, fine.g.mul(0.6).add(drops.r.mul(0.4))).mul(0.8).add(0.55), level.mul(smoothstep(30, 8, dist)))).mul(mix(float(0.25), float(1), wet)).mul(open).add(hue.rgb.mul(2).mul(surf.z).mul(22).mul(air.cabin))
    // (what a wall of lit windows and signs throws back on the sides of a car: no lamp stands there, and without it they'd be black)
    .add(paint.mul(vec3(0.15, 0.115, 0.125)).mul(air.power).mul(float(1).sub(level)).mul(open.mul(0.6).add(0.4)));
  return m;
}
/** Old window glass with rain on it: warm from outside, and from inside one looks through it. */
function cableGlass(air: CableAir, noise: THREE.Texture, beads: THREE.DataTexture): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 0.12 }), P: N = positionLocal, light = shine(air), q: N = vec2(P.x.add(P.z), P.y), spots: N = texture(noise, q.mul(1.4)), runs: N = texture(noise, vec2(q.x.mul(1.1), q.y.mul(0.16)));
  const { slope, cover, sparkle, clear } = rainOnGlass(air, beads, q, spots);
  const out: N = smoothstep(-.5, .5, faceDirection as N), eye: N = normalize(cameraPosition.sub(positionWorld));
  const normal: N = normalWorld;
  const tilt = vec3(normal.z.mul(slope.x), slope.y, normal.x.negate().mul(slope.x));
  const n: N = normalize(normal.add(tilt.mul(.69)).add(vec3(spots.r.sub(.5), spots.a.sub(.5), spots.g.sub(.5)).mul(.062)));
  const way: N = eye.negate().add(n.mul(dot(eye, n).mul(2)));
  const slant: N = pow(float(1).sub(clamp(abs(dot(n, eye)), 0, 1)), 5).mul(.93).add(.045);
  const room: N = mix(vec3(1, 0.5, 0.2), vec3(1, 0.68, 0.38), smoothstep(1, 2.2, P.y)).mul(smoothstep(0.7, 2.3, P.y).mul(0.75).add(0.3)).mul(runs.b.mul(0.4).add(0.75));
  // the people in there: heads and shoulders against the lamps, half a metre behind the glass, some of them on their feet
  const from: N = (modelWorldMatrixInverse as N).mul(vec4(cameraPosition, 1)).xyz, ray: N = P.sub(from), side: N = step(abs((normalLocal as N).z), abs((normalLocal as N).x)), deep: N = float(0.45).div(max(mix(abs(ray.z), abs(ray.x), side), 0.05)), at: N = P.add(ray.mul(min(deep, 0.5))), z: N = mix(at.x, at.z, side).add(side.mul(sign(P.x)).mul(20)).div(0.66), luck: N = hash(floor(z).add(300)), up: N = step(0.62, fract(luck.mul(17.3))).mul(0.36).add(fract(luck.mul(43.7)).mul(0.09)).add(1.24), px: N = fract(z).sub(0.5).mul(0.66).sub(fract(luck.mul(91.1)).sub(0.5).mul(0.16)), py: N = at.y.sub(up);
  const body: N = min(length(vec2(px.div(0.1), py.div(0.135))), length(vec2(px.div(0.235), py.add(0.52).div(0.36)))), some: N = smoothstep(1.12, 0.9, body).mul(step(0.4, luck)).mul(out);
  // At the platform we see the actual occupants. Keep the parallax
  // silhouettes only in distant cars that cannot afford a full cast.
  const dist = positionWorld.distance(cameraPosition);
  const distant = smoothstep(12, 23, dist);
  const dull = runs.b.mul(.12).add(.061).mul(float(1).sub(clear.mul(.55)));
  const transmitted = room.mul(air.cabin).mul(mix(float(.024), float(.48), out))
    .mul(float(1).sub(some.mul(distant).mul(.88)));
  const city = light(positionWorld, normalize(way), float(.099)).mul(slant.add(cover.mul(.19)));
  // A bead sees an inverted sliver of the scene. Its lower lip sees the sky,
  // and its upper lip looks into the dark footwell. The view itself stays
  // sharp between the drops. Both cars use the same screen capture.
  const lens = cover.mul(smoothstep(1.5, REFRACT_RANGE, dist).oneMinus());
  const lip = smoothstep(.09, .58, slope.y);
  const displacement = slope.mul(vec2(-.031, .047)).mul(lens);
  const bent: N = new PaneView(screenUV.add(displacement).clamp(.001, .999));
  m.addEventListener('dispose', () => bent.dispose());
  m.colorNode = vec3(.014, .016, .018);
  m.metalnessNode = float(0);
  m.roughnessNode = dull;
  m.emissiveNode = transmitted.mul(float(1).sub(lens.mul(.78)))
    .add(city.mul(mix(float(.56), float(1), out)))
    .add(bent.rgb.mul(lens.mul(.77))).mul(float(1).sub(lip.mul(.74)))
    .add(vec3(.92, .87, .85).mul(sparkle).mul(air.cabin));
  m.opacityNode = clamp(mix(dull, dull.add(.16).add(distant.mul(.16)), out)
    .add(slant.mul(.56)).add(max(cover.mul(.38), lens.mul(.86))).add(sparkle.mul(.29)), .052, .98);
  return m;
}

/** a rectangle with round corners, seen from above, the way round that has its outside on the right */
const round = (x: number, z: number, r: number, y: number, n = 6): V3[] => {
  const out: V3[] = [];
  for (const [cx, cz, a0] of [[-x + r, z - r, Math.PI], [x - r, z - r, Math.PI / 2], [x - r, -z + r, 0], [-x + r, -z + r, -Math.PI / 2]] as const) for (let i = 0; i <= n; i++) { const a = a0 - (i / n) * (Math.PI / 2); out.push([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]); }
  return out;
};
/** the same upright, before a wall that looks to +z */
const hoop = (x0: number, y0: number, x1: number, y1: number, r: number, z: number): V3[] => round((x1 - x0) / 2, (y1 - y0) / 2, r, 0, 4).map(([x, , y]) => [x + (x0 + x1) / 2, y + (y0 + y1) / 2, z]);

interface Glass { shape: Shape }
/** A length of wall that looks to +z, from x0 to x1, with its windows: red below, cream above, a rubber seal round each pane. */
function side(s: Shape, g: Glass, x0: number, x1: number, windows: readonly Hole[], high = roof - 0.3): void {
  const t = panes.depth;
  s.box([x0, -0.02, -t], [x1, 0.72, 0], PAINTS.red, { bevel: 0.015 }); s.box([x0, 0.72, -0.02], [x1, 0.775, 0.025], PAINTS.bright, { bevel: 0.012 });
  wallWith(s, [x0, 0.775, x1, high], windows, PAINTS.cream, t, PAINTS.inside);
  s.quad([x1, 0, -t - 0.004], [x0, 0, -t - 0.004], [x0, 0.95, -t - 0.004], [x1, 0.95, -t - 0.004], PAINTS.inside);
  for (const [a, b, c, d] of windows) {
    const line = hoop(a + 0.015, b + 0.015, c - 0.015, d - 0.015, 0.13, 0.005); s.tube([...line, line[0], line[1]], 0.032, PAINTS.rubber, 6);
    // (the corners of the hole are square, those of the seal are not)
    for (const [x, y, p, q] of [[a, b, 1, 1], [c, b, -1, 1], [c, d, -1, -1], [a, d, 1, -1]] as const) { const o: V3 = [x, y, -0.01], u: V3 = [x + p * 0.1, y, -0.01], v: V3 = [x, y + q * 0.1, -0.01]; if (p * q > 0) s.quad(o, u, [x + p * 0.045, y + q * 0.045, -0.01], v, PAINTS.cream); else s.quad(o, v, [x + p * 0.045, y + q * 0.045, -0.01], u, PAINTS.cream); }
    const bar = (b + d) / 2 + panes.bar, z = -panes.inset;
    s.box([a, bar, -0.03], [c, bar + panes.thickness, 0.012], PAINTS.rubber);
    g.shape.quad([a, b, z], [c, b, z], [c, d, z], [a, d, z], PAINTS.lamp);
  }
  // rivets in two rows
  for (let x = x0 + 0.1; x < x1; x += 0.34) for (const y of [0.66, high - 0.07]) s.box([x - 0.014, y - 0.014, -0.002], [x + 0.014, y + 0.014, 0.012], PAINTS.bright, { skip: 'z' });
}
const row = (from: number, n: number, wide: number, gap: number, y0 = panes.sill, y1 = panes.top): Hole[] => Array.from({ length: n }, (_, i) => [from + i * (wide + gap), y0, from + i * (wide + gap) + wide, y1] as const);

/** The hanger over one end: two legs, two cross pieces, plates with bolts, and four wheels on the rope. It looks to +z. */
function hanger(s: Shape): void {
  const top = roof + LINE_UP, { iron, bright, dark } = PAINTS, z = 0.18, leg: [number, number][] = [[-0.17, -0.13], [0.17, -0.13], [0.17, 0.13], [-0.17, 0.13]];
  const x = (y: number): number => HANG.x - (HANG.x - 0.42) * Math.max(0, (y - roof + 0.35) / (top - 0.55 - roof + 0.35)) ** 0.82;
  for (const e of [-1, 1]) {
    const line: V3[] = Array.from({ length: 7 }, (_, i) => { const y = roof - 0.35 + (top - 0.55 - roof + 0.35) * (i / 6); return [e * x(y), y, z]; }); s.sweep(leg, line, iron, { ends: true, carry: true });
    for (const o of [-0.17, 0.17]) s.sweep([[-0.035, -0.19], [0.035, -0.19], [0.035, 0.19], [-0.035, 0.19]], line.map(([a, b, c]) => [a + o, b, c]), iron, { ends: true, carry: true });
    // its foot: a plate on the end wall, with bolts as thick as a wrist
    s.box([e * HANG.x - 0.42, roof - 0.62, -0.22], [e * HANG.x + 0.42, roof - 0.12, 0.42], iron, { bevel: 0.03 }); for (const a of [-0.3, 0.3]) for (const b of [-0.12, 0.3]) s.tube([[e * HANG.x + a, roof - 0.13, b], [e * HANG.x + a, roof - 0.03, b]], 0.055, bright, 6, true);
  }
  for (const [y, h] of [[roof + 0.75, 0.17], [roof + 2.05, 0.14]] as const) { const w = x(y); s.box([-w, y - h, z - 0.12], [w, y + h, z + 0.12], iron, { bevel: 0.02 }); for (const u of [-h, h]) s.box([-w, y + u - 0.02, z - 0.2], [w, y + u + 0.02, z + 0.2], iron); }
  for (const e of [-1, 1]) s.tube([[e * x(roof + 0.92) * 0.92, roof + 0.92, z], [0, roof + 1.94, z]], 0.05, iron, 6);
  // the lamp under the cross piece: it is what lights the roof at night
  s.box([-0.2, roof + 0.46, z - 0.31], [0.2, roof + 0.58, z - 0.1], dark, { bevel: 0.02 }); s.box([-0.17, roof + 0.44, z - 0.29], [0.17, roof + 0.462, z - 0.12], { ...PAINTS.lamp, glow: 0.5 });
  // head, cheeks and wheels
  s.box([-0.56, top - 0.72, z - 0.3], [0.56, top - 0.42, z + 0.3], iron, { bevel: 0.04 });
  for (const e of [-1, 1]) for (const d of [0.14, 0.42]) s.box([e * d - 0.02, top - 0.5, z - 0.72], [e * d + 0.02, top + 0.62, z + 0.72], iron, { bevel: 0.015 });
  const wheel = (cx: number, cz: number): void => {
    const r = 0.4, y = top + r + 0.02, ring = (k: number, at: number): V3[] => Array.from({ length: 21 }, (_, i) => [at, y + Math.cos(i / 20 * Math.PI * 2) * k, cz + Math.sin(i / 20 * Math.PI * 2) * k]);
    for (const at of [cx - 0.055, cx + 0.055]) s.tube(ring(r + 0.03, at), 0.035, iron, 6); s.tube(ring(r - 0.03, cx), 0.05, bright, 6);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; s.tube([[cx, y, cz], [cx, y + Math.cos(a) * (r - 0.03), cz + Math.sin(a) * (r - 0.03)]], 0.03, iron, 5); }
    s.tube([[cx - 0.2, y, cz], [cx + 0.2, y, cz]], 0.075, bright, 8, true);
  };
  for (const cx of [-0.28, 0.28]) for (const cz of [z - 0.45, z + 0.45]) wheel(cx, cz);
}

export type CableCarView = THREE.Group & { lid: THREE.Object3D | null; lever: THREE.Object3D | null; lights: THREE.Group; /** what it hangs on, the one at -z first, so that a page can take away the one its lens stands behind */ hangers: [THREE.Object3D, THREE.Object3D] };
export const GATE = .755;
export interface CableAsk {
  /** A pocket for the end doors that face the lookout. */ boarding?: boolean;
  /** benches, poles and notice */ inside?: boolean; /** 3 or 5: its number plates */ number?: 3 | 5;
  /** the lamp posts at the edge that the hook bites on (move/gap.ts) */ bracket?: 'own' | 'far';
  /** the red handle, and which way it looks (rad) */ brake?: { at: V3; turn: number };
  /** the side doors stand open, as the grey car has them; shut: as it goes over the gorge */ doors?: 'open' | 'shut';
  /** the hole in the roof, with its frame and its lid */ hatch?: boolean;
  /** the platform behind it */ platform?: boolean; seed?: number;
}
/** the whole car but its glass, in its own frame */
export function carShape(o: CableAsk = {}): { steel: Shape; glass: Shape; posts: Shape } {
  const s = new Shape(), glass = new Shape(), g: Glass = { shape: glass }, { deck, rib, red, iron, dark, inside, floor, bright } = PAINTS, y = roof, L = LID, holes = o.hatch ? L : null;
  // the roof: a rib between every two rows of sheets, a flat strip with a bar in the middle for the lines to clip on to
  const lie = (x0: number, x1: number, z0: number, z1: number, paint: Paint): void => { if (x1 - x0 > 0.01 && z1 - z0 > 0.01) s.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], paint, { u0: x0, v0: -z1 }); };
  const sheet = (x0: number, x1: number, z0: number, z1: number, paint: Paint): void => { if (!holes || x1 <= L.x - L.half || x0 >= L.x + L.half || z1 <= L.z - L.half || z0 >= L.z + L.half) { lie(x0, x1, z0, z1, paint); return; } const a = Math.max(z0, L.z - L.half), b = Math.min(z1, L.z + L.half); lie(x0, x1, z0, a, paint); lie(x0, x1, b, z1, paint); lie(x0, L.x - L.half, a, b, paint); lie(L.x + L.half, x1, a, b, paint); };
  const free = (x0: number, x1: number, z0: number, z1: number): boolean => !holes || x1 < L.x - L.half - 0.1 || x0 > L.x + L.half + 0.1 || z1 < L.z - L.half - 0.1 || z0 > L.z + L.half + 0.1, dice = new Rng(`roof ${o.seed ?? 1}`), rivet = (x: number, z: number, h: number): void => s.box([x - 0.009, y, z - 0.009], [x + 0.009, y + h, z + 0.009], bright, { skip: 'y' });
  // long sheets between the ribs, each of its own age, and no two joints side by side; rivets only where one lies over the next
  for (let i = -6; i < 6; i++) {
    const x0 = Math.max(-2.5, i * 0.44), x1 = Math.min(2.5, (i + 1) * 0.44); let z = -7.4;
    while (z < 7.4) {
      const k = dice.range(0.8, 1.22), warm = dice.range(-0.05, 0.05), [a, b, c] = deck.tint!, end = z + (z === -7.4 ? dice.range(1.6, 4.6) : dice.range(3.6, 5.4)), z1 = end > 6.3 ? 7.4 : end; sheet(x0, x1, z, z1, { ...deck, tint: [a * k * (1 + warm), b * k, c * k * (1 - warm)] });
      if (z1 < 7.4 && free(x0, x1, z1 - 0.05, z1 + 0.05)) { s.box([x0 + 0.02, y - 0.01, z1 - 0.03], [x1 - 0.02, y + 0.004, z1 + 0.03], rib, { skip: 'y' }); for (let q = 0; q < 4; q++) rivet(x0 + (x1 - x0) * (0.17 + q * 0.22), z1, 0.011); }
      z = z1;
    }
  }
  // and where it once leaked, a plate on top of it, riveted all round
  for (const [x, z, a, b, t] of [[-1.52, 2.1, 0.33, 0.24, 1.5], [1.1, 4.95, 0.17, 0.4, 0.7], [1.98, -1.4, 0.16, 0.3, 1.7], [-0.66, -1.9, 0.17, 0.22, 0.75], [-1.98, -6.1, 0.16, 0.36, 1.35]] as const) { const [q, w, e] = deck.tint!; s.box([x - a, y - 0.01, z - b], [x + a, y + 0.007, z + b], { ...deck, tint: [q * t, w * t, e * t] }, { bevel: 0.004, skip: 'y' }); for (const f of [-1, 1]) { for (let d = -a + 0.03; d < a; d += 0.095) rivet(x + d, z + f * (b - 0.025), 0.013); for (let d = -b + 0.11; d < b - 0.08; d += 0.095) rivet(x + f * (a - 0.025), z + d, 0.013); } }
  const along = (x: number, half: number, h: number, paint: Paint): void => { const spans = holes && Math.abs(x - L.x) < L.half + 0.05 ? [[-7.36, L.z - L.half - 0.06], [L.z + L.half + 0.06, 7.36]] : [[-7.36, 7.36]]; for (const [a, b] of spans) s.box([x - half, y - 0.01, a], [x + half, y + h, b], paint, { bevel: Math.min(half, h) * 0.6, skip: 'y' }); };
  for (let i = -5; i <= 5; i++) if (i) along(i * 0.44, 0.02, 0.026, rib);
  along(0, 0.075, 0.007, iron); along(0, 0.013, 0.029, bright);
  // its edge: red, thick and round, a little higher than the sheets, with a gutter behind it
  s.sweep([[-0.06, -0.345], [0.06, -0.33], [0.12, -0.24], [0.12, -0.05], [0.07, 0.035], [-0.02, 0.06], [-0.1, 0.035], [-0.16, -0.03]], round(hx - 0.02, hz - 0.02, 0.42, y), red, { soft: true, loop: true, closed: false });
  s.sweep([[-0.15, 0.004], [-0.24, 0.004]], round(hx - 0.02, hz - 0.02, 0.42, y), dark, { loop: true, closed: false });
  // walls: two lengths and a door on each side, the ends, and round corners between them
  for (const turn of [90, -90]) s.at([turn > 0 ? hx : -hx, 0, 0], turn, () => glass.at([turn > 0 ? hx : -hx, 0, 0], turn, () => {
    const { first, last, count, width, gap } = panes.row;
    side(s, g, 1.3, 7.1, row(first, count, width, gap)); side(s, g, -7.1, -1.3, row(last, count, width, gap)); s.box([-1.3, roof - 0.42, -0.2], [1.3, roof - 0.3, 0], PAINTS.cream);
    for (const e of [-1, 1]) s.box([e * 1.3 - 0.05, 0, -0.21], [e * 1.3 + 0.05, roof - 0.3, 0.03], bright, { bevel: 0.015 });
    const { from, to, trim, inset } = panes.door;
    if (o.doors !== 'open') for (const e of [-1, 1]) s.at([0, 0, -inset], 0, () => glass.at([0, 0, -inset], 0, () => {
      const a = e < 0 ? -to : from, b = e < 0 ? -from : to;
      side(s, g, a, b, [[a + trim, panes.sill, b - trim, panes.top]], roof - 0.42);
      s.box([e * 0.13 - 0.02, 0.9, 0.01], [e * 0.13 + 0.02, 1.3, 0.07], bright, { bevel: 0.01 });
    }));
    s.box([-1.3, -0.1, -0.1], [1.3, -0.02, 0.16], iron, { bevel: 0.02 });
  }));
  for (const turn of [0, 180]) s.at([0, 0, turn ? -hz : hz], turn, () => glass.at([0, 0, turn ? -hz : hz], turn, () => {
    if (turn || !o.boarding) {
      side(s, g, -2.2, 2.2, row(panes.rear.from, 3, panes.rear.width, panes.rear.gap).filter((_, i) => !turn || i !== 1));
      return;
    }
    side(s, g, -2.2, -GATE, row(-panes.front.from - panes.front.width, 1, panes.front.width, 0));
    side(s, g, GATE, 2.2, row(panes.front.from, 1, panes.front.width, 0));
    s.box([-GATE, 2.229, -.2], [GATE, 2.6, .013], PAINTS.cream);
    s.box([-.704, 2.261, .01], [.704, 2.59, .075], PAINTS.rubber, { bevel: .03 });
    s.box([-.84, 2.58, .032], [.84, 2.626, .168], red, { bevel: .012 });
    s.box([-.64, 2.566, .075], [.64, 2.58, .133], PAINTS.lamp);
    for (const e of [-1, 1]) {
      const x = e * GATE;
      s.box([x - .024, .012, -.214], [x + .024, 2.24, .034], bright, { bevel: .009 });
      const h = e * .844;
      s.tube([[h, .78, .01], [h, .83, .087], [h, 1.56, .087], [h, 1.61, .01]], .019, bright, 8);
      for (const y of [.78, 1.61]) s.tube([[h, y, -.01], [h, y, .024]], .036, iron, 8, true);
      const p = e * .646;
      for (const y of [2.314, 2.538]) s.tube([[p, y, .073], [p, y, .082]], .017, bright, 6, true);
    }
    // The slotted sill and the broad anti-slip strip bridging the car floor.
    s.box([-.87, -.111, -.462], [.87, .008, .081], iron, { bevel: .018 });
    for (const z of [-.393, -.32, -.211, -.155, -.099, -.043, .013])
      s.box([-GATE, .007, z], [GATE, .021, z + .029], bright, { bevel: .004 });
    s.box([-GATE, .01, .048], [GATE, .019, .076], plain(.91, .43, .04));
  }));
  for (const ex of [-1, 1]) for (const ez of [-1, 1]) for (const [y0, y1, paint] of [[-0.02, 0.72, red], [0.72, roof - 0.28, PAINTS.cream]] as const) s.tube([[ex * (hx - 0.41), y0, ez * (hz - 0.41)], [ex * (hx - 0.41), y1, ez * (hz - 0.41)]], 0.41, paint, 20);
  // under it and inside it
  s.box([-hx + 0.06, -0.5, -hz + 0.06], [hx - 0.06, -0.04, hz - 0.06], iron, { bevel: 0.14 }); for (let z = -6; z <= 6; z += 2) s.box([-hx + 0.3, -0.68, z - 0.08], [hx - 0.3, -0.48, z + 0.08], dark);
  s.quad([-2.4, 0.001, 7.3], [2.4, 0.001, 7.3], [2.4, 0.001, -7.3], [-2.4, 0.001, -7.3], dark);
  // boards along it, worn light down the middle where everybody walks
  for (let i = 0; i < 20; i++) { const x = -2.4 + i * 0.24, k = (1.25 - 0.4 * Math.abs(i - 9.5) / 9.5) * (0.88 + 0.24 * ((i * 0.618) % 1)), [a, b, c] = floor.tint!; s.box([x + 0.006, -0.02, -7.3], [x + 0.234, 0.005, 7.3], { ...floor, tint: [a * k, b * k, c * k] }, { skip: 'yzZ' }); }
  const under = (x0: number, x1: number, z0: number, z1: number): void => s.quad([x0, roof - 0.302, z0], [x1, roof - 0.302, z0], [x1, roof - 0.302, z1], [x0, roof - 0.302, z1], inside);
  if (holes) { under(-2.4, 2.4, -7.3, L.z - L.half); under(-2.4, 2.4, L.z + L.half, 7.3); under(-2.4, L.x - L.half, L.z - L.half, L.z + L.half); under(L.x + L.half, 2.4, L.z - L.half, L.z + L.half); } else under(-2.4, 2.4, -7.3, 7.3);
  // pressed steel sheets overhead: a cover strip over every seam, and its rivets
  { const low = roof - 0.312, clear = (x0: number, x1: number, z0: number, z1: number): boolean => !holes || x1 < L.x - L.half || x0 > L.x + L.half || z1 < L.z - L.half || z0 > L.z + L.half;
    const strip = (x0: number, x1: number, z0: number, z1: number): void => { if (clear(x0, x1, z0, z1)) s.box([x0, low, z0], [x1, roof - 0.3, z1], inside, { bevel: 0.004, skip: 'Y' }); }, rivet = (x: number, z: number): void => { if (clear(x - 0.02, x + 0.02, z - 0.02, z + 0.02)) s.box([x - 0.011, low - 0.006, z - 0.011], [x + 0.011, low, z + 0.011], bright, { bevel: 0.005, skip: 'Y' }); };
    for (let z = -6; z <= 6; z += 1.5) for (const [x0, x1] of [[-2.4, -0.8], [-0.8, 0.8], [0.8, 2.4]]) { strip(x0, x1, z - 0.03, z + 0.03); for (let x = x0 + 0.1; x < x1; x += 0.2) rivet(x, z); }
    for (const x of [-0.8, 0.8]) for (let z = -7.25; z < 7.2; z += 1.5) { strip(x - 0.03, x + 0.03, z + 0.03, z + 1.47); for (let q = 0.2; q < 1.4; q += 0.25) rivet(x, z + q); } }
  if (o.platform !== false) {
    const { from, to } = BACK; const w = BACK.half; s.box([-w, -0.09, to], [w, 0, from], iron, { bevel: 0.02 }); for (let x = -w + 0.05; x <= w - 0.04; x += 0.1) s.box([x - 0.012, 0, to + 0.05], [x + 0.012, 0.008, from - 0.02], bright, { skip: 'y' });
    // rails at both sides; the far end is open, for whoever climbs up there, and the chain that ought to close it hangs down at one post
    for (const e of [-1, 1]) { const x = e * (w - 0.04); for (const h of [0.55, 1.05]) s.tube([[x, h, from - 0.02], [x, h, to + 0.05]], 0.028, red, 8, true); for (const z of [from - 0.05, to + 0.05]) s.tube([[x, 0, z], [x, 1.08, z]], 0.026, red, 7, true); }
    for (let i = 0; i < 17; i++) { const y = 1 - i * 0.052, x = -w + 0.1 + Math.sin(i * 0.4) * 0.006, a = i % 2 ? 0.014 : 0.004, b = i % 2 ? 0.004 : 0.014; s.box([x - a, y - 0.03, to + 0.05 - b], [x + a, y + 0.03, to + 0.05 + b], bright, { bevel: 0.003 }); }
  }
  const posts = new Shape();
  // the posts his hook bites on: a bent steel arm out over the edge, a lamp under it, and a thick bright ring
  for (const z of LAMPS[o.bracket ?? (o.number === 5 ? 'far' : 'own')]) {
    const { x, up } = LAMPS; posts.box([x - 0.09, y - 0.01, z - 0.12], [x + 0.13, y + 0.03, z + 0.12], iron, { bevel: 0.01 }); posts.tube([[x + 0.06, y, z], [x + 0.06, up - 0.12, z], [x + 0.03, up + 0.12, z], [x - 0.04, up + 0.2, z], [x - 0.16, up + 0.2, z]], 0.032, red, 8, true);
    posts.tube(Array.from({ length: 13 }, (_, i): V3 => { const a = i / 12 * Math.PI * 2; return [x + Math.sin(a) * 0.1, up + Math.cos(a) * 0.1, z]; }), 0.018, bright, 6); posts.box([x - 0.32, up + 0.11, z - 0.1], [x - 0.1, up + 0.2, z + 0.1], dark, { bevel: 0.02 }); posts.box([x - 0.3, up + 0.095, z - 0.08], [x - 0.12, up + 0.112, z + 0.08], { ...PAINTS.lamp, glow: 0.7 });
  }
  return { steel: s, glass, posts };
}

/** Two track ropes and the one that hauls, from one z to another, beside x = 0. In the world, not in the car: they stand still. */
export function ropeShape(from: number, to: number, y: number): Shape {
  const s = new Shape(), n = Math.max(2, Math.ceil((to - from) / 20)); for (const [x, up, r] of [[-0.28, 0, 0.045], [0.28, 0, 0.045], [0, -0.16, 0.028]] as const) s.tube(Array.from({ length: n + 1 }, (_, i) => [x, y + up, from + (to - from) * i / n] as V3), r, plain(0.05, 0.05, 0.054, { metal: 0.7, grime: 0.3 }), 6);
  return s;
}
/** The pylon both lines run under, about the middle of the first car's way: y = 0 is that car's floor. `other` is where the second line is, `down` how deep its legs go. */
export function pylonShape(other = 17.2, down = 90): Shape {
  const s = new Shape(), { iron, stone, bright, lamp, dark } = PAINTS, beam = roof + LINE_UP + 1.25, lo = Math.min(0, other) - 6.2, hi = Math.max(0, other) + 6.2, mid = (lo + hi) / 2;
  // two shafts of old concrete, steel over them, and the beam the ten stand on
  for (const x of [lo, hi]) { s.box([x - 1.1, -down, -1.5], [x + 1.1, beam - 2.4, 1.5], stone, { bevel: 0.12 }); s.box([x - 1.35, beam - 2.4, -1.75], [x + 1.35, beam - 1.9, 1.75], stone, { bevel: 0.08 }); for (const z of [-1.1, 1.1]) for (const e of [-0.8, 0.8]) s.box([x + e - 0.14, beam - 1.9, z - 0.14], [x + e + 0.14, beam, z + 0.14], iron); for (let y = -down + 6; y < beam - 4; y += 6) s.box([x - 1.16, y, -1.56], [x + 1.16, y + 0.12, 1.56], dark); }
  for (const z of [-1.15, 1.15]) {
    s.box([lo - 1.3, beam, z - 0.14], [hi + 1.3, beam + 0.16, z + 0.14], iron); s.box([lo - 1.3, beam + 1.5, z - 0.14], [hi + 1.3, beam + 1.66, z + 0.14], iron); const n = Math.round((hi - lo) / 1.7), w = (hi - lo) / n;
    for (let i = 0; i < n; i++) { const a = lo + i * w; s.box([a - 0.06, beam + 0.16, z - 0.07], [a + 0.06, beam + 1.5, z + 0.07], iron); s.tube([[a, beam + (i % 2 ? 1.5 : 0.16), z], [a + w, beam + (i % 2 ? 0.16 : 1.5), z]], 0.05, iron, 6); }
    s.tube([[lo - 1.2, beam + 2.7, z], [hi + 1.2, beam + 2.7, z]], 0.03, PAINTS.red, 6);
  }
  s.box([lo - 1.3, beam + 1.66, -1.25], [hi + 1.3, beam + 1.72, 1.25], iron);
  // a saddle and rollers over each line, and a lamp beside it
  for (const x of [0, other]) { s.box([x - 0.5, beam - 0.12, -1.3], [x + 0.5, beam, 1.3], iron, { bevel: 0.03 }); for (const e of [-0.28, 0.28]) { s.box([x + e - 0.05, roof + LINE_UP + 0.9, -0.2], [x + e + 0.05, beam, 0.2], iron); } for (const e of [-1, 1]) { s.box([x + e * 2.3 - 0.16, beam - 0.3, -0.16], [x + e * 2.3 + 0.16, beam - 0.02, 0.16], dark, { bevel: 0.03 }); s.box([x + e * 2.3 - 0.13, beam - 0.33, -0.13], [x + e * 2.3 + 0.13, beam - 0.29, 0.13], { ...lamp, glow: 0.8 }); } }
  for (const x of [lo, hi]) for (const z of [-1.75, 1.75]) s.box([x - 0.12, beam + 2.75, z - 0.12], [x + 0.12, beam + 3, z + 0.12], { ...lamp, tint: [1, 0.05, 0.03], glow: 0.9 }); void bright; void mid;
  return s;
}

/** All of it that a page needs: one material for the steel, one for the glass, and the cars, ropes and pylon made of them. */
export class CableLook {
  readonly air = cableAir(); readonly noise: THREE.Texture; readonly steel: THREE.MeshStandardNodeMaterial; /** the same, for posts, hangers and ropes */ readonly thin: THREE.MeshStandardNodeMaterial; readonly glass: THREE.MeshStandardNodeMaterial;
  private readonly beads = wetPane();
  constructor(noise?: THREE.Texture) { this.noise = noise ?? bakeNoise(); this.steel = cableSteel(this.air, this.noise); this.thin = cableSteel(this.air, this.noise, true); this.glass = cableGlass(this.air, this.noise, this.beads); }
  dispose(): void {
    this.beads.dispose();
    this.steel.dispose(); this.thin.dispose(); this.glass.dispose();
  }
  /** any Shape in plain colours, in this steel */
  mesh(s: Shape, shadows = true): THREE.Mesh { const m = new THREE.Mesh(s.build(), this.steel); m.castShadow = m.receiveShadow = shadows; return m; }
  /** One car. `lid` turns on its hinge, `lever` on its pivot (both about x), and `lights` are the lamps in the cabin: on only while somebody is in it. */
  car(o: CableAsk = {}): CableCarView { const g = new THREE.Group(), { steel, glass, posts } = carShape(o), pane = new THREE.Mesh(glass.build(), this.glass); pane.renderOrder = 2; g.add(this.mesh(steel), pane); g.name = 'cable car';
    { const m = this.mesh(posts); m.material = this.thin; g.add(m); }
    const own = (at: V3, draw: (s: Shape) => void, shadows = true): THREE.Mesh => { const s = new Shape(); draw(s); const m = this.mesh(s, shadows); m.position.set(...at); g.add(m); return m; };
    // its number on the red band by both front ends, its name over the windows; and the bills in the cabin
    const no = o.number ?? 3, plates: Print[] = [-1, 1].flatMap((e) => [{ url: no === 3 ? three : five, at: [e * (hx + 0.036), 0.38, 6.6 * e] as V3, wide: 0.56, tall: 0.56, turn: e * 90 }, { url: line, at: [e * (hx + 0.036), 2.44, 0] as V3, wide: 1.11, tall: 0.3, turn: e * 90 }]);
    if (o.boarding) plates.push({ url: line, at: [0, 2.424, hz + .077], wide: 1.078, tall: .28 },
      { url: three, at: [1.58, .509, hz + .009], wide: .344, tall: .344 });
    void prints(plates).then((m) => g.add(m)); if (o.inside !== false) g.add(carPrints({ car: no }));
    const hangers = [180, 0].map((turn) => own([0, 0, 0], (s) => s.at([0, 0, turn ? -hz - 0.02 : hz + 0.02], turn, () => hanger(s)))).map((m) => { m.material = this.thin; return m; }) as unknown as [THREE.Object3D, THREE.Object3D];
    const lights = new THREE.Group(); for (const z of [-4.8, 0, 4.8]) { const l = new THREE.SpotLight(0xffbe84, 26, 7, 1.25, 0.9, 1.5); l.position.set(0, 2.5, z); l.target.position.set(0, 0, z); lights.add(l, l.target); } lights.visible = false; g.add(lights);
    let lid: THREE.Object3D | null = null, lever: THREE.Object3D | null = null;
    if (o.inside !== false) own([0, 0, 0], (s) => cabin(s, { seed: o.seed ?? 1 }), false);
    if (o.hatch) { own([HATCH.x, roof, HATCH.z], hatchFrame); lid = own([HATCH.x + LIDDED.hinge[0], roof + LIDDED.hinge[1], HATCH.z + LIDDED.hinge[2]], hatchLid); }
    if (o.brake) { const { at, turn } = o.brake, foot = own(at, brakeFoot); foot.rotation.y = turn; const s = new Shape(); brakeLever(s); lever = this.mesh(s); lever.position.set(...BRAKE.pivot); lever.rotation.x = BRAKE.off * Math.PI / 180; foot.add(lever); }
    return Object.assign(g, { lid, lever, lights, hangers });
  }
  /** Two warm lamps under the cross pieces, for the page that has none of its own there: put them into the car's group. No shadow. */
  lamps(k = 1): THREE.PointLight[] { return [-1, 1].map((e) => { const l = new THREE.PointLight(0xffb070, 11 * k, 12, 1.7); l.position.set(0, roof + 1.35, e * (hz - 0.35)); return l; }); }
  ropes(from: number, to: number, y: number): THREE.Mesh { const m = this.mesh(ropeShape(from, to, y), false); m.material = this.thin; return m; }
  pylon(other?: number, down?: number): THREE.Mesh { return this.mesh(pylonShape(other, down)); }
}
