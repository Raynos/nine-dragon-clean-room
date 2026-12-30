// The one material of everything built from scanned surfaces. A point of the mesh (parts/shape.ts) says which layer it
// wears, its tint, how wet and how dirty it is, and how far it is below the edge that rain runs off, so one program
// draws a whole street and no two walls match.
//
//   dirt      runs down from the top edge of every upright face, and gathers along its foot
//   repeats   a scan without a grid is mixed with a shifted copy of itself in large torn patches, so that no mark comes
//             back at even steps; and every surface has pale and dark clouds larger than its scan
//   wet       darker and glossier; water stands in the low parts of a level face
//   far off   slopes finer than a pixel turn into roughness, so that wet tiles do not sparkle
//
// Bible 1.3 (one node material), 4.5 (little mirror on dry stone), 4.6 (wet: darker, glossier, puddles), 4.12 (wear with a cause).
import { common, commonList } from '../common';
import { drops, settlement } from './settlement';
import * as THREE from 'three/webgpu';
import { twin } from '../one-text';
import {
  Fn, attribute, cameraPosition, clamp, dFdx, dFdy, dot, exp, float, fwidth, max, min, mix, normalize, normalWorldGeometry, pow, positionWorld, smoothstep,
  sqrt, step, texture, uv, vec2, vec3, vec4, output,
} from '../tsl';
import { normalMap } from 'three/tsl';
import { bakeNoise } from '../noise';
import { SCANS, type Scans } from './scans';
import { RAIN_METRES, RAIN_OFFSET } from './runs';
import streaksUrl from '../painted/streaks.webp?url';
import { normalWorld } from 'three/tsl';
import { CALM, everWet, smooth, streaks, water, wetness as howWet } from '../near/wet';
import { receiveFilm, throughWater, escapeCone, backToStone } from '../light/reflections';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

/** how bright glow = 1 is, in the units of the lamps */
export const BRIGHTEST = 22;

export interface Weather {
  /** 0 dry, 1 soaked */
  wet: N;
  /** 0 as clean as the scan, 1 as the parts ask */
  dirt: N;
  /** 0 dark, 1 lit: what a district's power number drives */
  power: N;
  /** the district's power alone, 1 on and 0 cut, whatever the daylight does to its lamps: candles stand in some windows when it is cut */
  cut?: N;
  /** the share of homes with a light in the window, by the hour (light/hours.ts) */
  home?: N;
  /** Local elapsed time. Stands still while the player pauses. */
  seconds?: N;
  /** Travel of rain on exposed panes and the supply of new drops. */
  runoff?: N;
  /** 0 by evening and night, 1 in full day (light/light.ts `fill`) */
  day?: N;
}
export const weather = (): Weather => ({ wet: common(1), dirt: common(1), power: common(1) });

export async function dirtPictures(): Promise<{ streaks: THREE.Texture; noise: THREE.Texture }> {
  const streaks = await new THREE.TextureLoader().loadAsync(streaksUrl);
  streaks.wrapS = THREE.RepeatWrapping; streaks.wrapT = THREE.ClampToEdgeWrapping;
  streaks.anisotropy = 4; streaks.name = 'Painted • streaks';
  return { streaks, noise: bakeNoise() };
}

export interface Extra {
  /** Distances from the two edges in normalised millimetres, offset to retain extrapolated corners. */
  rainInMillimetres?: boolean;
  /** For the street alone: a mirror leaves out everything that wears this material, so walls need one without it.
   *  What a level wet face mirrors, already blurred by its roughness: added by the mirror's strength (Fresnel) */
  mirror?: (rough: N, slope: N) => N;
  /** Ground that people keep wet, whatever the weather and the roof over it: damp all over, without black standing water, so that lamps draw long soft lines in it (a paint's `wet` says how dark it is: .6 and more all soaked, .2 trodden nearly dry): what it throws back of those too far for the real lights (light/lines.ts), added */
  damp?: ((rough: N, slope: N) => N) & { /** darker and wetter still, for painted lines (`streaks`); how bright its stone is there, 0 to 1 */ soaked?: () => N; /** how many times lighter the whole ground is made while its lamps burn: by day, whatever lamps burn then, it is darker than its paints say, or sun and shade on it are both white */ stone?: number; /** fraction of the hemisphere (r) and lamp light (g) blocked by nearby objects */ cover?: () => N };
  /** For cloth in the sun: the light that falls on its other side, and shines through in the cloth's own colour */
  through?: () => N;
}

/** What is left of a surface from across the street is how it was put together, and a scan of one or two metres holds none of
 *  that. Metres: how wide and how tall the pieces are, how much their tones differ, how far each column is shifted (0 to 1), and
 *  whether the ties of the shuttering left holes. It grows in between 3 and 14 m, so that close by the scan speaks alone. */
export const PIECES: Record<string, { wide: number; tall: number; tone: number; shift?: number; holes?: boolean }> = {
  'concrete-cast': { wide: 1.8, tall: 1.2, tone: .3, holes: true },
  'metal-green': { wide: 1.5, tall: 2.4, tone: .34 },
};
/** Laid stones whose joints and tones are drawn stronger from afar than the scan's own average, which is a grey sheet */
export const CLEARER: Record<string, number> = { 'paving-granite': 1, 'paving-blocks': 1 };

/** the scans that are paving, by their layer */ const PAVING = SCANS.flatMap((s, i) => (s.id.startsWith('paving-') ? [i] : []));
/** Ribbed sheets: from afar their ribs go on catching narrow lights, where other slopes finer than a pixel turn dull.
 *  (Seams and odd sheets were tried on it: three judges of three liked the plain ribs better) */
export const RIBBED: Record<string, number> = { 'metal-sheet': 1, 'roof-tin': 1 };
/** The scan of rusted tin is rust all over, and from afar that is one flat brown sheet. There, bare zinc shows and shines between
 *  large dull patches of rust: how much of the scan's own colour the zinc takes over */
export const ZINC: Record<string, number> = { 'roof-tin': .8 };

/** Paint without a scan ('plain') borrows its grain from this one: it is read for such a dot anyway. In the page `paintMuch.value` 0 or 1 */
// Unpainted cloth uses the mottled rock sample for transmitted light.
const WEAVE = SCANS.findIndex(s => s.id === 'rock-dark');
const PLASTER = SCANS.findIndex((s) => s.id === 'concrete-plain'), coats = common(1); if (typeof window !== 'undefined') Object.assign(window, { paintMuch: coats });
/** The darkest of the cast concretes was nearly black beside a lamp: so many times lighter */ const DARKEST = SCANS.findIndex((s) => s.id === 'concrete-dark'), LIFTED = 1.8;

export function scanMaterial(scans: Scans, dirt: { streaks: THREE.Texture; noise: THREE.Texture }, sky: Weather, extra?: Extra): THREE.MeshStandardNodeMaterial {
  return extra && Object.keys(extra).length ? scanned(scans, dirt, sky, extra) : twin([scanMaterial, scans, dirt, sky], () => scanned(scans, dirt, sky, {}));
}
function scanned(scans: Scans, dirt: { streaks: THREE.Texture; noise: THREE.Texture }, sky: Weather, extra: Extra): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial();
  mat.name = 'Scanned surfaces';
  const surf: N = attribute('aSurf', 'vec4'), paint: N = attribute('aTint', 'vec4'), pair: N = attribute('aRun', 'vec2');
  // Keep negative corners through interpolation. Clamping the vertices
  // before they reach the pixel would move the dry line up the wall.
  const run: N = (extra.rainInMillimetres ? pair.mul(RAIN_METRES).sub(RAIN_OFFSET) : pair).max(0);
  const layer: N = surf.x.mul(255).add(.5).floor(), plain: N = step(254.5, layer), at: N = mix(min(layer, SCANS.length - 1), float(extra.through ? WEAVE : PLASTER), plain).toInt();
  // What is known of each scan. Every table is a uniform buffer of its own, and a chip may allow no more than 12 in one shader,
  // the lights' among them: so all of it goes into four tables of four numbers, and new numbers find room in these.
  const table = (row: (s: (typeof SCANS)[number]) => readonly [number, number, number, number]): N => commonList(SCANS.map((s) => new THREE.Vector4(...row(s)))).element(at);
  const own4: N = table((s) => [s.metres, s.grid ? 0 : 1, s.lift ?? 1, s.grid ? 0 : s.blotches ? .6 : .12]);
  const mean4: N = table((s) => [...(s.mean as [number, number, number]), s.rusts ? 1 : 0]);
  const afar4: N = table((s) => [RIBBED[s.id] ?? 0, CLEARER[s.id] ?? 0, PIECES[s.id]?.holes ? 1 : 0, ZINC[s.id] ?? 0]);
  const metres: N = own4.x;
  const st: N = uv().div(mix(float(1), float(SCANS[PLASTER]!.metres), plain)), P: N = positionWorld, up: N = normalWorldGeometry.y;
  const level: N = smoothstep(.7, .9, up), upright: N = smoothstep(.3, .55, up.abs()).oneMinus();
  const free: N = own4.y;
  const grey = (c: N): N => dot(c, vec3(.2126, .7152, .0722));

  const seen = { colour: scans.nodes?.colour ?? scans.colour, relief: scans.nodes?.relief ?? scans.relief };
  // patches of a shifted copy, torn along the scan's own height so that no seam shows
  const spread: N = texture(dirt.noise, st.mul(.137).add(.31)), other: N = st.add(vec2(.47, .39));
  // (joints and ribs are thin: read a step sharper, or they are gone at 20 m. The steady edges calm what then flickers)
  const near: N = smoothstep(3, 14, P.distance(cameraPosition)).oneMinus(), ribbed: N = afar4.x.mul(near.oneMinus());
  const sharp: N = free.sub(1).mul(1.1).add(ribbed.mul(1.5)), lift: N = own4.z;
  const first: N = (texture(seen.colour, st) as N).depth(at).bias(sharp), second: N = (texture(seen.colour, other) as N).depth(at);
  const torn: N = smoothstep(-.07, .07, spread.r.sub(.5).add(second.a.sub(first.a).mul(.22))).mul(free);
  const colour: N = mix(first, second, torn), relief: N = mix((texture(seen.relief, st) as N).depth(at).bias(sharp), (texture(seen.relief, other) as N).depth(at), torn);
  // from across the street a scan's own blotches are what gives its repeats away: they fade, and the dirt takes over
  const far: N = smoothstep(7, 26, P.distance(cameraPosition)).mul(own4.w), usual: N = mean4.xyz;
  const away: N = near.oneMinus(), clearer: N = afar4.y.mul(away);
  const deep: N = clamp(mix(colour.a, colour.a.sub(.5).mul(1.9).add(.62), clearer), 0, 1);
  const skin: N = max(mix(mix(colour.rgb, usual, far), usual.add(colour.rgb.sub(usual).mul(2.1)), clearer), usual.mul(.25)).mul(lift);
  const tint: N = paint.rgb.mul(2);

  // dirt: u in metres along the wall, and metres down from the edge
  const along: N = dot(P, normalize(vec3(normalWorldGeometry.z, 0, normalWorldGeometry.x.negate()).add(vec3(1e-4, 0, 0))));
  const face: N = mix(vec2(along, P.y), P.xz, level), n1: N = texture(dirt.noise, face.mul(.071)), n2: N = texture(dirt.noise, vec2(face.x.add(face.y.mul(.3)), face.y).mul(.61));
  // the pieces it was made in: plates, sheets, or one day's pour of concrete
  const piece: N = table((s) => { const p = PIECES[s.id]; return p ? [p.wide, p.tall, p.tone, p.shift ?? 0] : [1, 1, 0, 0]; }), ties: N = afar4.z;
  const made: N = step(.01, piece.z).mul(away).mul(upright), odd = (v: N): N => dot(v, vec2(12.9898, 78.233)).sin().mul(43758.5453).fract();
  const column: N = along.div(piece.x).floor(), row: N = P.y.div(piece.y).add(odd(vec2(column, 7)).mul(piece.w)), own1: N = odd(vec2(column, row.floor()));
  const px: N = along.div(piece.x).fract().mul(piece.x), py: N = row.fract().mul(piece.y), thick: N = max(P.distance(cameraPosition).mul(.0011), .012);
  const seam: N = max(smoothstep(thick, thick.mul(2.2), min(px, piece.x.sub(px))).oneMinus(), smoothstep(thick, thick.mul(2.2), min(py, piece.y.sub(py))).oneMinus()).mul(made);
  const tie: N = vec2(px.sub(piece.x.mul(.5)).abs().sub(piece.x.mul(.27)), py.sub(piece.y.mul(.5)).abs().sub(piece.y.mul(.25))).length(), hole: N = smoothstep(thick, thick.mul(2.4), tie).oneMinus().mul(made).mul(ties);
  const cloud: N = n1.g.mul(.5).add(n1.r.mul(.3)).add(.6);
  // long faint runs down the whole height: what a wall shows from across the street
  const long: N = texture(dirt.noise, vec2(along.mul(.083), P.y.mul(.0037).add(along.mul(.002)))).b, thin: N = texture(dirt.noise, vec2(along.mul(.31), P.y.mul(.017))).b;
  const damp: N = smoothstep(.42, .95, long.mul(.6).add(thin.mul(.4)).add(n1.r.sub(.5).mul(.6))).mul(upright);
  const reach: N = mix(float(1.1), float(3.6), n1.r);
  const streak: N = texture(dirt.streaks, vec2(along.mul(.31).add(n1.g.mul(.05)), float(1).sub(clamp(run.x.div(reach), 0, 1)))).r;
  const foot: N = exp(run.y.max(0).mul(-3.2)).mul(n2.g.mul(1.3).add(.15));
  // (dirt sits in the low parts first: grout, cracks, the bottoms of ribs)
  const low: N = float(1).sub(colour.a);
  const soot: N = clamp(streak.mul(1.15).add(foot).add(damp.mul(.55)).add(exp(piece.y.sub(py).mul(-2.6)).mul(smoothstep(.35, .75, thin)).mul(made).mul(.75)).mul(low.mul(.7).add(.65)), 0, 1).mul(upright).mul(surf.y).mul(sky.dirt);
  const lying: N = smoothstep(.35, .8, n1.g.add(low.mul(.35))).mul(level).mul(surf.y).mul(sky.dirt).mul(float(.6).sub(paint.a.mul(sky.wet).mul(.3)));
  const grime: N = max(soot, lying);
  const stain: N = mix(vec3(.035, .028, .02), vec3(.085, .045, .02), smoothstep(.45, .7, n1.a));

  // water
  // (paving is street, and most of it was painted with hardly any wet: it gets its water all the same, unless its paint says 0)
  const slabs: N = PAVING.reduce((n: N, k) => n.add(step(layer.sub(k).abs(), .25)), float(0)).mul(smoothstep(.02, .1, paint.a));
  const kept = !!extra.damp, soaked = extra.damp?.soaked, 
    /* (what lies level and may get wet at all is never quite dry, whatever the weather: near/wet.ts. By its paint alone, .4 on most paving, one dot in a hundred held water) */ rain: N = kept ? paint.a : max(paint.a.mul(sky.wet), everWet().mul(max(smoothstep(.2, .38, paint.a), slabs)).mul(level));
  // The market used to ignore passing showers. Its paving is washed before
  // opening and retains water in the low spots long after the crowns dry.
  const puddles = extra.damp?.stone ? max(rain, slabs.mul(clamp(paint.a.add(.48).add(sky.wet.mul(.32)), 0, 1))) : rain;
  const settled = extra.damp?.stone
    ? settlement(st,slabs.mul(level),n2.g,clamp(sky.wet,0,1)) : undefined;
  const highStone = settled ? colour.a.add(settled.crown) : colour.a;
  const { pool } = water({ much: puddles, slow: n1.r, fine: n2.r, high: highStone, level });
  const film: N = mix(rain, puddles, level).mul(mix(n2.b.mul(.25).add(.45).add(damp.mul(.35)), float(1), level));

  // rust breaks through paint and tin in patches, with a dark run under each
  const rusts: N = mean4.w, n3: N = texture(dirt.noise, face.mul(3.3)), sore: N = n1.r.mul(.5).add(n2.r.mul(.32)).add(n3.r.mul(.18)).add(thin.sub(.5).mul(.12)).add(own1.sub(.55).mul(made).mul(.13)), zinc: N = afar4.w.mul(away), blots: N = smoothstep(.5, .56, n1.r.mul(.5).add(n2.r.mul(.44)).add(n3.r.mul(.06))), rust: N = mix(smoothstep(.565, .63, sore), blots, step(.01, zinc).mul(away)).mul(rusts), stainRun: N = smoothstep(.49, .62, sore.add(thin.sub(.5).mul(.3))).mul(rusts).mul(.5);
  // (the scans were taken in daylight and lean yellow; this city is lit cold from above)
  const bare: N = zinc.mul(rust.oneMinus()), shade: N = clamp(grey(skin).div(max(grey(usual).mul(lift), .001)), .35, 1.7);
  let base: N = mix(mix(vec3(grey(skin)), skin, .8), vec3(.17, .172, .17).mul(shade), bare).mul(vec3(.95, 1, 1.06)).mul(cloud).mul(tint);
  base = mix(base.mul(float(1).sub(stainRun.mul(.6))), mix(vec3(.05, .018, .01), vec3(.32, .13, .05), smoothstep(.3, .7, n3.r.mul(.6).add(n2.g.mul(.4)))).mul(grey(skin).mul(1.5).add(.6).min(1.3)), rust.mul(.9));
  base = mix(base, stain, grime.mul(.86));
  base = base.mul(float(1).add(own1.sub(.45).mul(piece.z).mul(2).mul(made))).mul(max(seam.mul(float(.3).add(n2.g.mul(.5))), hole.mul(.75)).oneMinus());
  base = base.mul(mix(float(1), float(LIFTED), step(layer.sub(DARKEST).abs(), .25)));
  // joints and cracks hold dirt and shade: seen from afar they are most of what is left of a floor
  base = base.mul(smoothstep(-.05, .5, deep).mul(level.mul(.72)).add(float(1).sub(level.mul(.72))));
  // (a porous wall soaks up water and goes dark; glazed tile hardly changes)
  const soaks: N = smoothstep(.25, .75, relief.b);
  // (what is only damp, without rain, stays as light as it was: by lamplight a darker floor looked dirty, not wet)
  const rained: N = kept ? float(1) : clamp(paint.a.mul(sky.wet).div(max(rain, .001)), 0, 1);
  // Water inside the stone darkens its pores. Clear water above an
  // already saturated slab loses light at the two interfaces.
  const stone = !!extra.damp?.stone;
  const into: N = clamp(dot(normalWorldGeometry, cameraPosition.sub(P).normalize()), 0, 1);
  base = base.mul(float(1).sub(film.mul(soaks.mul(.34).add(.1)).mul(rained.mul(.8).add(.2))));
  if (stone) {
    // Sum the trips between the surface and the slab per colour channel.
    // The exit angle also partitions the light with the mirror above.
    const exit = float(throughWater * escapeCone).mul(pow(into.oneMinus(), 5).oneMinus());
    const returns = clamp(base, 0, 1).mul(backToStone);
    base = base.mul(mix(vec3(1), vec3(exit).div(returns.oneMinus()), pool));
  } else {
    base = base.mul(float(1).sub(pool.mul(soaked ? .2 : .42)));
  }

  // The smooth film throws back the lamps, but a puddle doesn't block
  // the sky. Keep the local shade determined by the underlying stone.
  const wetness: N = smoothstep(.15, .6, paint.a), soak: N = stone ? mix(wetness, float(1), pool) : float(1);
  if (kept) base = base.mul(soaked ? soaked().mul(.34) : mix(float(.95), float(.42), wetness)).mul(extra.damp!.stone ? mix(float(.6), float(extra.damp!.stone), clamp(sky.power, 0, 1).mul(sky.day ? sky.day.oneMinus() : float(1))) : /* (paints are tuned by lamplight: in the noon sun they were plain white, joints and all) */ sky.day ? mix(float(1), float(.7), sky.day) : float(1));
  const ribs: N = ribbed.mul(rust.oneMinus());
  // Paint without a scan was one colour from edge to edge, and whole walls and doors wear it. From .4 m up it is quiet plaster on what is higher or lower than a door, and gloss paint on doors and wood, darker at its rim and foot and where hands push it. A piece tells its
  // height (`run`: metres to its top and to its foot); what gives light, is metal, lies level or is bent has none of this
  const high: N = run.x.add(run.y), still: N = step(fwidth(normalWorldGeometry).length(), .0005).mul(step(up.abs(), .02)), coat: N = plain.mul(step(surf.z, .01)).mul(step(surf.w, .01)).mul(smoothstep(.38, .46, high)).mul(step(high, 59)).mul(upright).mul(coats), most: N = max(tint.x, max(tint.y, tint.z)), wall: N = max(max(smoothstep(2.25, 2.5, high), smoothstep(1.75, 1.6, high)), smoothstep(.45, .33, most.sub(min(tint.x, min(tint.y, tint.z))).div(max(most, .001))).mul(smoothstep(.1, .16, grey(tint))));
  // (where a piece stands and where its picture begins: the same all over it, and another for its neighbour)
  const stands: N = vec2(P.y.sub(run.y), along.sub(uv().x)).mul(4).add(.37).floor(), odd1: N = mix(float(.5), odd(stands), still), odd2: N = mix(float(.5), odd(stands.add(17)), still);
  const pores: N = clamp(grey(colour.rgb).div(max(grey(usual), .001)), .5, 1.6), hand: N = exp(run.y.sub(1.03).div(.17).pow2().negate()).mul(step(1.8, high)), rim: N = max(exp(run.x.mul(-24)), exp(run.y.mul(-13)));
  const worn: N = smoothstep(.645, .7, n3.r.mul(.42).add(n2.g.mul(.3)).add(rim.mul(.27)).add(hand.mul(.07)).add(odd2.mul(.06))), soiled: N = clamp(exp(run.y.mul(-4.5)).mul(n2.g.add(.25)).mul(.5).add(hand.mul(smoothstep(.4, .7, n2.r)).mul(.22)).add(streak.mul(wall).mul(.22)), 0, .6).mul(surf.y.add(.4)).mul(sky.dirt);
  let painted: N = tint.mul(odd1.sub(.5).mul(.16).add(1)).mul(mix(vec3(1.025, 1, .965), vec3(.975, 1, 1.03), odd2)).mul(mix(float(1), pores, mix(float(.24), float(.55), wall))).mul(n2.r.sub(.5).mul(mix(float(.1), float(.24), wall)).add(1));
  // (what comes out from under it: filler on a wall, dark wood on a door)
  painted = mix(painted, mix(vec3(grey(tint)).mul(.42), mix(vec3(grey(tint)), tint, .75).mul(1.28).add(.012), wall).mul(pores), worn.mul(.7)); painted = mix(painted, stain.add(tint.mul(.25)), soiled).mul(max(exp(run.x.mul(-11)).mul(.3), exp(run.y.mul(-6)).mul(.42)).add(hand.mul(n2.r).mul(.22)).mul(wall.oneMinus()).oneMinus());
  // (wet stone glitters: its film follows the grain, finer than the scan holds)
  const grain: N = vec2(n3.r, n3.g).sub(.5).mul(film).mul(level).mul(.22).mul(rained);
  const bent: N = relief.rg.mul(2).sub(1).mul(ribs.mul(1.5).add(1)).add(grain).mul(float(1).sub(pool.mul(kept ? .6 : .86))).mul(mix(float(1), coat.mul(mix(float(.12), float(.42), wall)), plain));
  let slope: N = settled ? bent.mul(.32).add(settled.tilt.mul(pool.mul(.91).oneMinus())) : kept ? bent.mul(.32) : bent;
  if (settled && sky.seconds && sky.runoff) {
    // Air.wet already includes the five shelter probes. The market
    // stays damp under cover, but only exposed puddles receive drops.
    const supply = sky.runoff.w.mul(smoothstep(.36,.75,sky.wet))
      .mul(smoothstep(.12,.84,pool)).mul(slabs).toVar('pavementRain');
    slope = slope.add(drops(P.xz,settled.pixel,sky.seconds,supply));
  }
  const flat: N = float(1).sub(relief.a).mul(.85).oneMinus();
  let rough: N = mix(mix(relief.b, float(.95), grime.mul(.75)), float(.92), rust);
  rough = mix(rough, float(.62), bare);
  rough = mix(rough, rough.mul(.42).add(.05), film.mul(rained.mul(.85).add(.15))); // (mere damp leaves the grain as quiet as it was: every grain of it caught the lamps)
  rough = kept ? mix(mix(float(soaked ? .46 : .32), float(soaked ? .6 : .44), smoothstep(.2, .9, rough)), float(soaked ? .4 : .28), pool).add(soak.oneMinus().mul(.2)) : mix(rough, float(.07), pool);
  if (settled) {
    const worn = rough.mul(settled.finish.add(1)).clamp(.17,.69);
    rough = mix(worn,.133,smoothstep(.56,.98,pool).mul(.85));
  }
  // slopes that change within a pixel (Tokuyoshi and Kaplanyan)
  const sx: N = dFdx(slope), sy: N = dFdy(slope), wide: N = min(dot(sx, sx).add(dot(sy, sy)).mul(.55), .16).mul(ribs.mul(.9).oneMinus());
  rough = sqrt(clamp(rough.mul(rough).add(wide), .0016, 1)).mul(ribs.mul(.42).oneMinus());

  // a tube is coloured glass round a hot core: nearly white where one looks straight into it, deep colour at its edge
  const core: N = into.mul(into).mul(into).mul(step(.35, surf.z));
  const own: N = mix(tint, mix(tint, vec3(1), .07), core).mul(mix(float(1), float(.62).add(core.mul(.5)), step(.35, surf.z))).mul(surf.z).mul(BRIGHTEST).mul(sky.power);
  mat.colorNode = mix(base, mix(tint.mul(float(1).sub(step(.01, surf.z).mul(.85))), painted, coat), plain);
  mat.roughnessNode = mix(rough, mix(float(.75), float(.2), paint.a).add(coat.mul(wall.oneMinus().mul(-.2).add(worn.mul(.2).add(soiled.mul(.25))))).clamp(.05, 1), plain);
  mat.metalnessNode = max(surf.w, ribs.mul(.28).mul(grime.mul(.7).oneMinus()));
  mat.aoNode = mix(kept ? flat.mul(mix(float(1), sky.day ? mix(float(.16), float(1), sky.day) : float(.16), stone ? wetness : soak)) : flat, float(1), plain);
  mat.normalNode = normalMap(vec3(slope.mul(.5).add(.5), sqrt(clamp(float(1).sub(dot(slope, slope)), .05, 1)).mul(.5).add(.5)) as N);
  // Reflected signs, direct lamps and light from the grid all meet here.
  // Keep a little scattered light even under a completely covered table.
  const block: N = extra.damp?.cover?.();
  const visible: N = block && block.r.mul(.89).oneMinus().mul(block.g.mul(sky.power).mul(.76).oneMinus());
  if (visible) mat.outputNode = vec4(output.rgb.mul(visible), output.a);
  const { through } = extra;
  if (through) { mat.emissiveNode = Fn(() => own.add(skin.mul(tint).mul(cloud).mul(grime.mul(.5).oneMinus()).mul(through())))(); return mat; }
  if (!extra.mirror) {
    const broken = smoothstep(.1, .42, deep).mul(n3.r.mul(.26).add(.74));
    const reflected = howWet({ pool, film: puddles }).mul(broken).mul(level).mul(slabs);
    receiveFilm(mat, visible ? reflected.mul(visible) : reflected);
  }
  // (damp stone breaks the picture up in its own grain: only standing water shows all of it, else the whole floor is one pale sheet)
  if (extra.damp) { mat.emissiveNode = Fn(() => own.add((soaked ? extra.damp!(rough, slope.mul(1.7)).mul(flat) : extra.damp!(rough.mul(.62), slope.mul(1.7)).mul(mix(float(.9), float(1.6), soak)).mul(mix(pow(flat, float(3)), float(1), soak))).mul(level).mul(float(1).sub(plain))))(); return mat; }
  if (!extra.mirror) { const lean: N = (normalWorld as N).xz.div(max((normalWorld as N).y, .2)).mul(CALM); mat.emissiveNode = own.add(streaks({ rough: smooth(pool), slope: lean, high: colour.a, wet: howWet({ pool, film }).mul(level) }).mul(level).mul(float(1).sub(plain))); return mat; }
  mat.emissiveNode = extra.mirror ? own.add(extra.mirror(max(rough, mix(float(.36), float(.07), pool)), slope).mul(level).mul(mix(float(.3), float(1), pool)).mul(float(1).sub(plain))) : own;
  return mat;
}
