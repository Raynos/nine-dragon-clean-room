// The fronts of the plain city's houses, from the street and from the air: a wall as wide as a street is houses side by side, three to five windows wide, each with its own
// paint, its own kind of window and its own way of living behind it. High up they are colourful, far down grey (the owner's wish: sunny above, dark below).
//
//   const f = facade({ no, across, storey, high, own, side, soft, base, patch, stain, near });      f.colour, f.shine, f.iron
//
// Kinds of window: a small one behind bars, a wide one of three panes, a balcony with a door and washing over its rail, one with painted shutters, and here and there a wall
// without any, with a cooler or a pipe. Within a house they are alike, but for one in five. A flat is two windows wide, and its lamp and its curtains are its own.
//
// Cost: arithmetic only, no picture is read. It stands in the place of two older ones, for homes and for back walls, that were both reckoned at every dot.
import { Fn, If, cos, abs, dot, float, floor, fract, fwidth, hash, max, min, mix, select as pick, smoothstep, step, vec2, vec3, vec4 } from 'three/tsl';
import { throughGlass } from './tenement';
import { wardSurface } from './ward-surface';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const select = pick as (...a: N[]) => N;

export interface Front {
  /** which window along the wall, and where in it (0 to 1) */ no: N; across: N; /** which storey, and m over its floor */ storey: N; high: N; /** m, a storey */ tall: N;
  /** the wall's own number */ own: N; /** how much of `across`, and of a metre, one dot covers */ side: N; soft: N;
  /** the wall's paint as its designer gave it */ base: N; /** where the plaster has come off, and where the rain has left its stains, 0 to 1 */ patch: N; stain: N;
  /** m over the ground of the cube */ y: N; /** m along the wall */ along: N; /** 1 right before one's eyes, 0 from 40 m on */ near: N;
  /** opt-in exact outward White Wards tag / source guard atlas, absent in stock */ ward?: { at: N; opacity: N; distance: N; footprint:N; amount:N; style: 1 | 2 };
  /** its place on the ground, a little inside the wall, in pieces of 26 m: from afar what stands on one of them is one house, however many boxes its wall is made of */ plot: N;
}
/** the grounds by which houses are told apart from afar: pale plaster, brick, washed blue-green, bare concrete */
const GROUNDS = [[.66, .6, .49], [.3, .115, .07], [.13, .3, .3], [.25, .255, .275]] as const;
/** the long signs down a house's edge: red, sea green, amber, rose */
const TUBES = [[1, .1, .05], [.1, .95, .72], [1, .55, .12], [1, .2, .5]] as const;
/** pieces of 26 m, made uneven: houses of some 19 to 40 m, no two alike */
const uneven = (v: N): N => v.add(cos(v.mul(2.3)).mul(.16));
/** the washes of the houses: ochre, jade, rose, sky, cream, brick, sea green, and bare lime */
const WASH = [[1.02, .72, .36], [.5, .82, .66], [1, .6, .54], [.52, .72, .96], [1.02, .94, .74], [.86, .42, .32], [.36, .68, .7], [.84, .84, .82]] as const;
/** shutters, rails and washing */
const GAY = [[.62, .1, .07], [.08, .36, .3], [.1, .22, .5], [.72, .5, .12], [.72, .7, .64]] as const;
const list = (all: readonly (readonly [number, number, number])[], k: N): N => { let c: N = vec3(...all[0]!); for (let i = 1; i < all.length; i++) c = select(k.mul(all.length).greaterThan(i), vec3(...all[i]!), c); return c; };
/** 1 between a and b, its edges as soft as a dot */
const box = (x: N, a: N, b: N, w: N): N => smoothstep(float(a).sub(w), float(a).add(w), x).mul(smoothstep(float(b).sub(w), float(b).add(w), x).oneMinus());
/** thin lines, `wide` of the way from one to the next; from afar their mean */
const lines = (at: N, wide: number, /** how much of `at` one dot covers */ w: N = fwidth(at)): N => mix(smoothstep(float(wide / 2), w.add(wide / 2), abs(fract(at).sub(.5))).oneMinus(), float(wide), smoothstep(.25, .8, w));

type Wall = Pick<Front, 'no' | 'across' | 'storey' | 'high' | 'tall' | 'own' | 'side' | 'soft' | 'patch' | 'along' | 'near'> & { /** the house's wash, ready mixed */ paint: N };
/** the wall alone: its wash, bare brick where the plaster is off, a darker course at every floor, and a pipe where two houses meet */
function bricksOf({ no, across, storey, high, tall, own, side, soft, paint, patch, along, near }: Wall): { wall: N; course: N; pipes: N } {
  const shift: N = floor(own.mul(1.7)), house: N = floor(no.add(shift).div(4)), tier: N = floor(storey.add(own.mul(3)).div(7)), H: N = hash(house.mul(13).add(tier.mul(71)).add(own.mul(29)).add(1700)), h = (k: number): N => fract(H.mul(k)), inHouse: N = fract(no.add(shift).add(across).div(4)).mul(4);
  const row: N = high.div(.15), bricks: N = max(lines(row, .16), lines(along.div(.42).add(floor(row).mod(2).mul(.5)), .07)), brick: N = mix(vec3(.2, .105, .075), vec3(.24, .22, .19), bricks.mul(near.mul(.6).add(.2))), course: N = max(box(high, -.1, .14, soft), box(high, tall.sub(.05), tall.add(1), soft)), pipe: N = box(inHouse, -1, .035, side), pipe2: N = box(inHouse, 2.02, 2.05, side).mul(step(.5, h(41)));
  return { wall: mix(paint, brick, patch.mul(mix(float(.45), float(.8), h(73)))), course, pipes: max(pipe, pipe2).mul(.75) };
}

/** The dirty water that escapes at the ends of a sill darkens and rusts
 * the lime. Its skirts widen with the footprint of a pixel. All inputs
 * are from the wall and opening already being shaded. */
function belowSill(distance: N, edge: N, side: N, soft: N, stain: N, seed: N, visible: N) {
  return Fn(() => {
    const tint: N = vec3(1).toVar();
    const p: N = vec4(distance, edge, side.mul(2.9), soft).toVar();
    const s: N = vec3(seed, stain, visible).toVar();
    If(s.z.greaterThan(.015), () => {
      const fromFoot: N = p.x.max(0).toVar();
      const jitter: N = s.y.sub(.5).mul(.052).add(fract(s.x.mul(91)).sub(.5).mul(.12));
      const width: N = fract(s.x.mul(59)).mul(.064).add(.035).toVar();
      const reach: N = width.add(p.z).toVar();
      const band: N = abs(p.y.add(jitter).sub(.048));
      const falls: N = smoothstep(fract(s.x.mul(119)).mul(1.64).add(.45), .03, fromFoot);
      const run: N = smoothstep(reach, float(0), band).mul(width.div(reach))
        .mul(falls).mul(s.y.mul(.79).add(.39)).toVar('sillRun');
      const cover: N = smoothstep(p.z.add(.17), -.02, p.y);
      const shadow: N = smoothstep(p.w.add(.37), .01, fromFoot).mul(cover).toVar('sillShadow');
      const down: N = smoothstep(p.w.negate(), p.w, p.x);
      const loss: N = vec3(.37, .57, .64).mul(run).add(vec3(.46, .44, .4).mul(shadow));
      tint.assign(float(1).sub(loss.mul(s.z).mul(down).min(.79)));
    });
    return tint;
  })();
}
/** a wall whose windows stand before it as things of their own (src/look/parts/middle.ts) */
export function wallOf(w: Wall): N { const { wall, course } = bricksOf(w); return wall.mul(course.mul(.26).oneMinus()); }

/** the light of a house from afar, before the gap between two of them: groups of windows, stairwells and long signs. `B` is the house's number, `front` m from its middle */
function lampsAfar({ along, y, high, soft, front, blur, hole, flat, B }: Record<'along' | 'y' | 'high' | 'soft' | 'front' | 'blur' | 'hole' | 'flat' | 'B', N>): N {
  const b = (n: number): N => fract(B.mul(n));
  const group: N = hash(floor(along.div(11)).add(400).mul(7).add(floor(y.div(9)).mul(983)).add(floor(B.mul(97))).add(3700)).toVar(), lampAfar: N = select(fract(group.mul(23)).lessThan(.78), vec3(1, .58, .27), vec3(.7, .86, 1)), lit: N = step(.52, group).mul(step(.3, fract(flat.mul(131))));
  // (and lines for the eye to hold on to from 300 m: in half of the houses the windows of a stairwell one over the other, and down the edge of one in four a long sign)
  const well: N = b(13).sub(.5).mul(13), climbs: N = box(front, well.sub(.9), well.add(.9), blur).mul(step(.5, b(71))).mul(step(.3, hash(floor(y.div(38).add(b(5))).add(floor(B.mul(977)).mul(41)).add(60)))), stairs: N = climbs.mul(box(high, .5, 2.3, soft)), tube: N = mix(vec3(1, .66, .36), vec3(.72, 1, .82), step(.6, b(19)));
  const down: N = fract(y.div(74).add(b(83))).mul(74), long: N = b(47).mul(13).add(15), sign: N = box(front, 10.1, 11.7, blur).mul(box(down, 8, long.add(8), soft)).mul(step(.74, b(29))), says: N = box(fract(down.div(1.7)), .14, .86, soft.div(1.7)).mul(.75).add(.25);
  const homesAfar: N = lampAfar.mul(lit).mul(hole).mul(fract(group.mul(57)).mul(.5).add(.5)).mul(.85), all: N = mix(mix(homesAfar, tube.mul(.62), stairs), list(TUBES, b(67)).mul(says).mul(.8), sign);
  return all;
}

export function facade({ no, across, storey, high, tall, own, side, soft, base, patch, stain, y, along, near, plot, ward }: Front): { colour: N; shine: N; /** 1 where only the far form is left */ far: N; wardEligible?:N } {
  // from far off, where a window is a few dots wide: 0 up to some 200 m, 1 from some 500 m. There a cell's own colours are only noise, as rust is: so each house has one paint from its foot to its roof, its storeys show as
  // lines, its windows are dark alike, and the lamps burn in groups in the colours of lamps
  const far: N = smoothstep(.07, .17, side).toVar(), here: N = far.oneMinus();
  // which house that is, its number and its ground, never the same as next door's; m along its front from its middle; and between two of them a gap of some 1.6 m, in the shade from top to bottom
  const lot: N = floor(vec2(uneven(plot.x), uneven(plot.y))), B: N = hash(lot.x.add(400).mul(131).add(lot.y.add(400)).add(5200)).toVar(), b = (n: number): N => fract(B.mul(n)), ground: N = fract(lot.x.add(lot.y.mul(2)).add(801).div(4)).add(.01), front: N = fract(uneven(along.div(26))).sub(.5).mul(26).toVar(), blur: N = max(fwidth(along), .02).mul(.5), gap: N = smoothstep(float(12.2).sub(blur), float(12.2).add(blur), abs(front)).mul(far);
  // whose house it is: four windows wide on most walls, and seven storeys high; then another begins
  const shift: N = floor(own.mul(1.7)), house: N = floor(no.add(shift).div(4)), tier: N = floor(storey.add(own.mul(3)).div(7)), H: N = hash(house.mul(13).add(tier.mul(71)).add(own.mul(29)).add(1700)).toVar(), h = (k: number): N => fract(H.mul(k)), cell: N = hash(no.mul(3).add(storey.mul(127)).add(own.mul(31)).add(500)).toVar(), c = (k: number): N => fract(cell.mul(k));
  const up: N = smoothstep(70, 300, y), odd: N = step(.8, c(53)), K: N = select(odd.greaterThan(.5), c(131), h(37)).toVar(), barred: N = step(K, .24), wide: N = step(.24, K).mul(step(K, .5)), balcony: N = step(.5, K).mul(step(K, .78)), shut: N = step(.78, K), some: N = step(.1, c(17));
  // the opening: from left to right (0 to 1), from below to above (m)
  const x0: N = barred.mul(.3).add(wide.mul(.14)).add(balcony.mul(.16)).add(shut.mul(.32)).add(h(91).mul(.06)).toVar(), x1: N = barred.mul(.68).add(wide.mul(.84)).add(balcony.mul(.82)).add(shut.mul(.66)).toVar(), y0: N = barred.mul(1.3).add(wide.mul(.92)).add(balcony.mul(.12)).add(shut.mul(.8)).toVar(), y1: N = float(2.36).add(h(57).mul(.2)).toVar();
  const hole: N = box(across, x0, x1, side).mul(box(high, y0, y1, soft)).mul(some).toVar(), rim: N = box(across, x0.sub(.028), x1.add(.028), side).mul(box(high, y0.sub(.09), y1.add(.07), soft)).mul(some).mul(hole.oneMinus()), k: N = across.sub(x0).div(x1.sub(x0)).toVar();
  // its wall: the house's wash, lighter or darker, a course at every floor, a pipe where two houses meet, and bare brick where the plaster is off
  const wash: N = list(WASH, h(7)), grey: N = dot(base, vec3(.3, .55, .15)), block: N = list(GROUNDS, ground).mul(b(31).mul(.7).add(.65)).mul(min(grey, .5).mul(.9).add(.72)), painted: N = mix(base.mul(h(19).mul(.35).add(.62)), max(grey, .16).mul(wash).mul(h(23).mul(.5).add(.95)), up.mul(.6).add(.32)), chalk: N = dot(painted, vec3(.3, .55, .15)).mul(.74).add(.047);
  // A fresh patch keeps the dye the builder chose. On exposed faces
  // daylight and the lime below the wash have bleached the older paint.
  const plaster: N = mix(vec3(1.12, 1, .84), vec3(.92, 1, 1.025), b(19)).mul(chalk);
  const edge: N = max(x0.sub(across), across.sub(x1)).mul(2.9).toVar();
  const border: N = max(edge, max(y0.sub(high), high.sub(y1))).toVar();
  const repair: N = step(.62, c(291)).mul(some)
    .mul(smoothstep(soft.add(.31), -.08, border.add(patch.sub(.5).mul(.23)))).toVar('limeRepair');
  const age: N = h(71).mul(.19).add(.42).add(stain.mul(.21));
  const bleached: N = age.mul(repair.mul(.68).oneMinus());
  const paint: N = mix(mix(painted, plaster, bleached).mul(repair.mul(.22).add(.99)), block, far.mul(.84));
  const { wall, course, pipes } = bricksOf({ no, across, storey, high, tall, own, side, soft, paint, patch: patch.mul(far.mul(.8).oneMinus()).mul(repair.mul(.65).oneMinus()), along, near });
  const wet: N = belowSill(y0.sub(high), edge, side, soft, stain, cell,
    here.mul(some).mul(balcony.oneMinus()).mul(smoothstep(-.23, .025, y0.sub(high))));
  // Accumulated grit below the slab, darker down a construction joint.
  const joint: N = abs(fract(no.add(shift).add(across).mul(.5).add(.5)).sub(.5)).mul(5.8);
  const leak: N = smoothstep(side.mul(2.9).add(.32), .01, joint.add(stain.sub(.5).mul(.15)))
    .mul(stain.mul(.28).add(.22)).mul(here).toVar('leakingJoint');
  const lip: N = smoothstep(.39, .035, tall.sub(high)).mul(here).mul(.24);
  let q: N = wall.mul(wet).mul(float(1).sub(leak).sub(lip));
  // what the rain draws under a sill, and the shade in which a balcony puts the wall
  const wept: N = box(across, x0.add(.04), x1.sub(.04), side.add(.03)).mul(smoothstep(0, 1.1, high)).mul(step(high, y0.sub(.08))).mul(some); q = q.mul(wept.mul(.34).oneMinus()).mul(course.mul(far.mul(.24).add(.26)).oneMinus());
  q = mix(q, vec3(.1, .09, .085), pipes); q = mix(q, mix(vec3(.3, .29, .27), paint.mul(1.25), h(29)), rim);
  // the glass: dark, with the light of the sky in its upper part; frames, bars, or an old blind
  const pane: N = mix(vec3(.022, .028, .036), vec3(.1, .125, .15), smoothstep(y0, y1, high).mul(c(97))), bar: N = max(max(box(k, .32, .35, side), box(k, .65, .68, side)).mul(wide), max(box(k, .485, .515, side), box(high, 1.86, 1.92, soft)).mul(max(shut, balcony))), grid: N = max(lines(k.mul(7), .2), lines(high.div(.5), .1)).mul(barred), blind: N = step(.64, c(211)).mul(step(mix(y0, y1, c(311).mul(.7).add(.1)), high)), cloth: N = list(GAY, c(401)).mul(.55).add(.12).mul(lines(high.div(.07), .34).mul(near).mul(.45).oneMinus());
  // (its reveal lies in the shade: without that a window is a dark sheet stuck on to the wall)
  const flat: N = hash(floor(no.div(2)).add(storey.mul(29)).add(own.mul(53)).add(7)).toVar(), l = (n: number): N => fract(flat.mul(n)), awake: N = step(float(.67).add(up.mul(-.03)), flat);
  const room = throughGlass({ along: no.add(across), high, x0, x1, y0, y1, across, side, soft, hole, lamp: awake, cell });
  const reveal: N = max(box(high, y1.sub(.16), y1.add(.1), soft), box(k, -.1, .06, side));
  const polished: N = mix(pane.mul(.52).add(room.reflection), cloth, blind.mul(here));
  const recess: N = paint.mul(smoothstep(y0.add(.3), y0, high).mul(.45).add(.155));
  const mounted: N = mix(polished, vec3(.115, .108, .096), max(bar, grid.mul(.8))).mul(reveal.mul(.53).oneMinus());
  q = mix(q, mix(recess, mounted, room.glass), hole);
  // shutters to both sides of it, their slats and their colour
  const wing: N = max(box(across, x0.sub(.17), x0.sub(.02), side), box(across, x1.add(.02), x1.add(.17), side)).mul(box(high, y0.sub(.03), y1.add(.03), soft)).mul(shut).mul(some), gay: N = mix(list(GAY, h(61)), plaster, stain.mul(.24).add(.13)); q = mix(q, gay.mul(up.mul(.5).add(.5)).mul(lines(high.div(.11), .3).mul(.4).oneMinus()).mul(stain.mul(.3).oneMinus()), wing.mul(far.mul(.8).oneMinus()));
  // a balcony: its slab, a rail of bars or a painted parapet, and what hangs over it to dry
  const on: N = balcony.mul(some), span: N = box(across, .06, .94, side), solid: N = step(.45, h(83)), rail: N = span.mul(box(high, .14, 1.06, soft)).mul(on), slab: N = span.mul(box(high, -.02, .16, soft)).mul(on), bars: N = max(max(lines(across.mul(26), .24), box(high, .98, 1.06, soft)), solid), over: N = span.mul(box(high, 1.06, 2.75, soft)).mul(on);
  q = q.mul(over.mul(hole.oneMinus()).mul(.38).oneMinus()); q = mix(q, mix(vec3(.07, .075, .075), mix(paint.mul(1.2), gay, step(.5, h(89))).mul(stain.mul(.35).oneMinus()), solid), rail.mul(bars).mul(far.mul(.6).oneMinus())); q = mix(q, vec3(.33, .32, .3), slab);
  const piece: N = floor(across.mul(6)), what: N = fract(cell.mul(77).add(piece.mul(.37))), hung: N = box(fract(across.mul(6)), .1, .9, side.mul(6)).mul(box(high, float(1.02).sub(what.mul(.6)), 1.12, soft)).mul(step(.45, fract(what.mul(13)))).mul(step(.5, c(173))).mul(span).mul(on); q = mix(q, list(GAY, fract(what.mul(29))).mul(1.15).add(.08), hung.mul(here));
  // a cooler under one window of four, with its fan and its drip, and a tin hood over some
  const cools: N = step(.74, c(229)).mul(barred.add(wide)).mul(some), cooler: N = box(across, .52, .8, side).mul(box(high, .3, .76, soft)).mul(cools), drip: N = box(across, .6, .64, side.add(.01)).mul(box(high, -1, .3, soft)).mul(cools); q = mix(q.mul(drip.mul(.4).oneMinus()), vec3(.46, .46, .43).mul(lines(high.div(.09), .4).mul(box(across, .54, .68, side)).mul(.6).oneMinus()).mul(stain.mul(.4).oneMinus()), cooler);
  const hood: N = box(across, x0.sub(.06), x1.add(.06), side).mul(box(high, y1.add(.06), y1.add(.24), soft)).mul(step(.62, h(101))).mul(balcony.oneMinus()).mul(some); q = mix(q, mix(vec3(.3, .33, .32), gay.mul(.8), step(.5, h(103))).mul(lines(across.mul(18), .3).mul(.3).oneMinus()), hood.mul(far.mul(.8).oneMinus()));
  // whose light is on: a flat is two windows wide. Lamps, tubes, a red shrine, a blue screen; a curtain drawn half across, or one of colour
  const hue: N = select(l(91).lessThan(.62), mix(vec3(1, .48, .17), vec3(1, .72, .4), l(37)), select(l(91).lessThan(.8), vec3(.62, .86, 1), select(l(91).lessThan(.9), vec3(1, .24, .12), vec3(.5, 1, .74)))), drawn: N = mix(float(1), float(.3), step(l(17).mul(1.6), k)), lamp: N = mix(float(.45), float(1.3), smoothstep(y0, y1, high)), shade: N = mix(vec3(1), list(GAY, l(59)).mul(1.6).add(.25), step(.7, l(43)));
  // (close by a curtain hangs in folds, not two alike, and is darker at its hem: a whole window of one glowing colour was a sheet of card. An old blind has its slats)
  const veiled: N = max(step(.7, l(43)), step(l(17).mul(1.6), k)), fold: N = cos(k.mul(l(67).mul(16).add(30)).add(cos(k.mul(9).add(l(71).mul(6))).mul(1.6))).mul(.5).add(.5), folds: N = mix(float(1), fold.mul(.62).add(.38).mul(smoothstep(y0.sub(.1), y0.add(.45), high).mul(.4).add(.6)), veiled.mul(near));
  const paneLight: N = mix(room.light, float(.78), max(veiled, blind)).mul(room.glass.mul(.87).add(.09));
  const mask: N = max(bar, grid.mul(.8)).oneMinus().mul(rail.mul(bars).oneMinus()).mul(hung.oneMinus());
  const bounce: N = smoothstep(.32, -.015, border).mul(hole.oneMinus()).mul(.093).mul(some);
  const intensity: N = l(23).mul(l(23)).mul(1.9).add(.35).mul(awake);
  const shine: N = hue.mul(intensity).mul(shade).mul(drawn).mul(folds).mul(lamp)
    .mul(hole.mul(paneLight).add(bounce)).mul(mask);
  // (from afar: homes that are up lie beside and over each other, four windows by three storeys, and of all windows a third is lit. Three groups of four are amber, one is cool)
  // (all that only where some of it shows: from 200 m on. What it needs is worked out before the question, or the chip would have it in one branch only)
  const shineAfar: N = Fn(() => {
    const sum: N = vec3(0).toVar(), a: N = vec4(along, y, high, soft).toVar(), g: N = vec4(front, blur, hole, flat).toVar(), own2: N = vec2(B, gap).toVar();
    If(far.greaterThan(0), () => { sum.assign(lampsAfar({ along: a.x, y: a.y, high: a.z, soft: a.w, front: g.x, blur: g.y, hole: g.z, flat: g.w, B: own2.x }).mul(own2.y.oneMinus())); }); return sum;
  })();
  q = mix(q, q.mul(.09), gap);
  let wardEligible: N | undefined;
  if (ward) {
    // All original panes, rims, shutter wings, slabs, rails, balcony shadow,
    // washing, coolers, their drip, awnings, pipes, weep, gap and sill bounce
    // remain source-exact. Derivatives are evaluated before this optional guard.
    const protectedSurface = [hole, rim, wing, rail, slab, hung, over, cooler, drip, hood, pipes, wept, gap, bounce].reduce((a,b)=>max(a,b),float(0));
    const trial=wardSurface(q, ward.at, ward.opacity, protectedSurface, ward.distance, ward.footprint, ward.amount, ward.style);
    q=trial.colour; wardEligible=trial.eligible;
  }
  return { colour: min(q, .9), shine: mix(shine, shineAfar, far), far, ...(wardEligible!==undefined && { wardEligible }) };
}

/** The top of a house, for whoever flies over it: rolls of felt laid side by side and mended, or a coat of red, green or blue against the rain, worn pale where people walk */
export function roofTop({ at, own, base, stain, trod, y, soft, covers = fwidth(at) }: { /** its place on the ground, m */ at: N; /** m that one dot covers, both ways: for whoever asks behind an If */ covers?: N; own: N; base: N; stain: N; /** a slow noise, 0 to 1 */ trod: N; y: N; soft: N }): N {
  const h = (n: number): N => fract(hash(own.mul(17).add(4100)).mul(n)), up: N = smoothstep(70, 300, y), sheet: N = at.div(vec2(1.1, 4.2)), roll: N = floor(sheet), one: N = hash(roll.x.mul(7).add(roll.y.mul(131)).add(own).add(9000)), fine: N = smoothstep(.5, .1, soft);
  const coat: N = list([[.42, .16, .1], [.2, .3, .22], [.21, .2, .19], [.36, .34, .3], [.16, .26, .36], [.44, .3, .17]], h(3)), felt: N = coat.mul(one.mul(.45).add(.78)), seam: N = max(lines(sheet.x, .035, covers.x.div(1.1)), lines(sheet.y, .012, covers.y.div(4.2))).mul(fine), mended: N = step(.9, one);
  const path: N = smoothstep(.06, .015, abs(trod.sub(.5))), wet: N = smoothstep(.62, .72, stain.mul(.6).add(trod.mul(.45)));
  let c: N = mix(base.mul(.7), felt, up.mul(.5).add(.35)); c = mix(c, vec3(.13, .13, .135), mended.mul(.7)); c = c.mul(seam.mul(.45).oneMinus()); c = mix(c, c.mul(1.35).add(.05), path.mul(.6)); return c.mul(wet.mul(.35).oneMinus());
}

/** Bare concrete, the city's beams, piers, arches and terraces, as it was cast: boards of 2.4 by 1.2 m with joints and tie holes, a tone for every pour, rust under the
 *  holes, and on some high beams a coat of old paint, worn off along its foot */
export function concrete({ at, flat, own, base, stain, patch, y, near, tall }: { /** m: how high this face is. A step's front was never cast against boards */ tall: N; /** along the wall and up, or over the ground (m) */ at: N; flat: N; own: N; base: N; stain: N; patch: N; y: N; near: N }): N {
  const h = (n: number): N => fract(hash(own.mul(19).add(6100)).mul(n)), up: N = smoothstep(120, 300, y), row: N = floor(at.y.div(1.2)), board: N = vec2(at.x.div(2.4).add(row.mod(2).mul(.5)), at.y.div(1.2)), one: N = hash(floor(board.x).mul(7).add(row.mul(113)).add(own).add(8200)), pour: N = hash(floor(at.y.div(3.6)).mul(31).add(own).add(floor(at.x.div(9.6)).mul(select(flat, float(17), float(0)))).add(8800));
  const joint: N = max(lines(board.x, .012), lines(board.y, .024)), q: N = fract(board).sub(.5), wide: N = fwidth(board.x), hole: N = vec2(abs(q.x).sub(.32).mul(2.4), abs(q.y).sub(.27).mul(1.2)).length(), dot1: N = smoothstep(.055, .035, hole).mul(smoothstep(.06, .015, wide)), run: N = box(abs(q.x).mul(2.4), .755, .78, .02).mul(step(.62, one)).mul(smoothstep(.06, .015, wide)).mul(select(flat, float(0), float(1)));
  const coat: N = list([[.4, .15, .09], [.2, .36, .3], [.42, .33, .15]], h(5)), painted: N = step(.62, h(11)).mul(up).mul(select(flat, float(0), float(1))).mul(patch.oneMinus()).mul(stain.mul(.5).oneMinus()).mul(.6);
  let c: N = base.mul(one.mul(.16).add(pour.mul(.3)).add(.78)); c = mix(c, coat.mul(pour.mul(.3).add(.85)), painted); const open: N = painted.div(.6).oneMinus(); /* (nobody casts a floor or a step against boards) */ const stands: N = select(flat, float(0), smoothstep(.45, .7, tall)); c = c.mul(joint.mul(.34).mul(open).mul(stands).oneMinus()).mul(dot1.mul(.6).mul(open).mul(stands).oneMinus()); c = mix(c, vec3(.2, .085, .035), run.mul(open).mul(stands).mul(near.mul(.15).add(.4)));
  // (its red braces were never cast: no boards and no tie holes, but thick paint, chalky where the rain runs, and rust where it has come off)
  const red: N = step(1.6, base.x.div(base.y.max(.001))), bare: N = smoothstep(.35, .75, patch.mul(.75).add(stain.mul(.45))), brace: N = mix(base.mul(stain.mul(-.35).add(1.02)), mix(vec3(.1, .035, .018), vec3(.24, .1, .045), stain), bare.mul(near.mul(.25).add(.6)));
  return mix(c, brace, red);
}

/** Old paving on the city's bare ground, where people have trodden for fifty years: flags of worn stone, each another grey and a little askew in height, moss in the joints, some gone and earth in
 *  their place. x, y, z: the colour, w: how much of the ground it covers (0 where it has broken up) */
export function oldPaving({ set: { one, two, joint, rim, seen }, earth, slow, grit, close }: { set: Slabs; earth: N; /** a slow noise, 0 to 1: where the paving still holds */ slow: N; /** a fine one */ grit: N; /** 1 near by, 0 from afar */ close: N }): N {
  const holds: N = smoothstep(.62, .52, slow.add(grit.sub(.5).mul(.12))), gone: N = step(.93, two).mul(seen), stone: N = mix(vec3(.15, .145, .135), vec3(.27, .25, .22), one).mul(grit.mul(.5).mul(close).add(float(1).sub(close.mul(.22)))), moss: N = mix(vec3(.05, .056, .026), vec3(.085, .09, .038), grit);
  return vec4(mix(mix(stone.mul(rim.mul(.2).add(1)), moss, joint), earth, gone), holds);
}
/** The tin on the city's roofs: sheets of .92 by 2.6 m, each row laid a little further along, ridges close by, a dark lap with rust running from it, and one in nine mended with whatever was at hand */
export function tinRoof({ at, base, stain, grit, close }: { /** the roof, m */ at: N; base: N; stain: N; grit: N; close: N }): N {
  const row: N = floor(at.x.div(.92)), y: N = at.y.div(2.6).add(hash(row.add(5100)).mul(.7)), one: N = hash(floor(y).mul(29).add(row.mul(131)).add(6400)), two: N = fract(one.mul(57)), blur: N = fwidth(at.x).add(fwidth(at.y)), seen: N = smoothstep(.7, .15, blur), qx: N = abs(fract(at.x.div(.92)).sub(.5)).mul(.92), qy: N = fract(y).mul(2.6);
  const ridge: N = cos(at.x.mul(Math.PI * 2 / .115)).mul(smoothstep(.05, .012, blur)).mul(.16), lap: N = max(smoothstep(blur.mul(.7).add(.03), .012, qy), smoothstep(float(.448).sub(blur.mul(.7)), .455, qx)).mul(seen);
  const other: N = mix(mix(vec3(.12, .2, .19), vec3(.25, .09, .05), step(.92, two)), vec3(.3, .3, .29), step(.96, two)), paint: N = mix(base, other, step(.89, two).mul(seen).mul(.8)), rust: N = mix(vec3(.13, .05, .022), vec3(.24, .105, .045), grit);
  const eaten: N = smoothstep(.52, .78, stain.mul(.55).add(smoothstep(.9, 0, qy).mul(seen).mul(.28)).add(grit.sub(.5).mul(close).mul(.5)).add(one.mul(.2).mul(seen)));
  return mix(mix(paint.mul(mix(float(1), one.mul(.5).add(.74), seen)), rust, eaten.mul(.75)).mul(ridge.add(1)), vec3(.03, .024, .02), lap.mul(.7));
}
type Slabs = { one: N; two: N; joint: N; rim: N; seen: N; lean: N };
/** The city's own streets, rings and decks: slabs in their owner's colour, each a little darker or paler, one in eight laid later than the rest, some cracked, dirt in the joints */
export function streetSlabs({ set: { one, two, joint, rim, seen }, base, slow, grit, close }: { set: Slabs; base: N; slow: N; grit: N; close: N }): N {
  const later: N = step(.88, two).mul(seen), crack: N = smoothstep(.03, 0, abs(slow.sub(.5))).mul(step(two, .22)).mul(seen).mul(close), tone: N = one.mul(.36).add(.8).mul(mix(float(1), grit.mul(.5).add(.75), close));
  return mix(base.mul(tone).mul(mix(vec3(1, 1, 1), vec3(1.12, 1.06, .96), later)).mul(rim.mul(.22).add(1)), base.mul(vec3(.36, .37, .31)), max(joint.mul(.9), crack.mul(.7)));
}
/** Where the slabs of both lie: rows, each pushed along by its own bit. `one` and `two` are a slab's own numbers, `joint` is 1 between them, `rim` 1 on a worn edge close by (it catches the light), `seen` 0 where they are too far off to tell apart; `lean` (x and z) which way a slab's worn edge falls off towards its joint, 0 on the slab */
export function slabs({ at, grit, close, fine }: { /** the ground, m */ at: N; grit: N; close: N; /** how wide the joints are, 1 as from afar: there 6 to 12 cm is what it takes to see them at all */ fine?: N }): Slabs {
  const row: N = floor(at.y.div(.74)), cell: N = vec2(at.x.div(1.16).add(hash(row.add(3100)).mul(.8)), at.y.div(.74)), one: N = hash(floor(cell.x).mul(13).add(row.mul(173)).add(7700)), two: N = fract(one.mul(71)), q: N = fract(cell).sub(.5);
  const blur: N = fwidth(at.x).add(fwidth(at.y)), seen: N = smoothstep(.55, .12, blur), wide: N = float(.028).add(grit.mul(.03)).mul(fine ?? 1), ex: N = abs(q.x).mul(1.16).sub(float(.58).sub(wide)), ey: N = abs(q.y).mul(.74).sub(float(.37).sub(wide)), edge: N = max(ex, ey), joint: N = smoothstep(blur.mul(-.7).sub(.006), blur.mul(.7).add(.006), edge).mul(seen);
  return { one: mix(float(.5), one, seen), two, joint, rim: smoothstep(-.05, -.012, edge).mul(joint.oneMinus()).mul(close), seen, lean: mix(vec2(0, q.y.sign()), vec2(q.x.sign(), 0), step(ey, ex)).mul(smoothstep(-.02, -.002, edge)).mul(joint.oneMinus()).mul(seen) };
}

/** An office with its light on, as one sees it from the roof opposite (1 = the lamp's own light): tubes under the ceiling, shelves of files along the back wall, desks and their screens dark before it, and in one of three the blind is down.
 *  From far off it is one lit square, that is the caller's */
export const officeRoom = (along: N, y: N, id: N): N => {
  const u = fract(along.div(3.2)), v = fract(y.div(3.8)), tubes = box(v, .8, .84, .012).mul(box(fract(u.mul(2)), .12, .88, .03)), file = hash(floor(along.div(.16)).add(floor(v.mul(9)).mul(71)).add(id.mul(997))) as unknown as N;
  const shelf = box(v, .38, .74, .01).mul(box(u, .06, .5, .01)), wall = smoothstep(.1, .9, v).mul(.5).add(.12), back = mix(vec3(wall), mix(vec3(.3, .22, .16), vec3(.5, .42, .32), file).mul(step(.12, fract(v.mul(9)))).mul(wall.add(.15)), shelf);
  const desk = max(box(v, .1, .3, .008).mul(box(u, .16, .84, .01)), box(v, .3, .44, .008).mul(max(box(u, .24, .36, .01), box(u, .62, .74, .01)))), blind = vec3(.62, .5, .34).mul(mix(float(.72), float(1), step(.3, fract(y.div(.09))))).mul(v.mul(.35).add(.55));
  return mix(mix(back, vec3(.035, .04, .05), desk).add(tubes.mul(1.7)), blind, step(.66, hash(id.mul(613)) as unknown as N)) as unknown as N;
};
/** and one that is dark: night in the glass, the sky's last light in its upper part, and no two panes hang quite alike */
export const officePane = (along: N, y: N, own: N): N => { const tone = hash(floor(along.div(1.6)).add(floor(y.div(3.8)).mul(131)).add(own.mul(17)).add(500)) as unknown as N, v = fract(y.div(3.8)); return mix(vec3(.026, .034, .044), vec3(.13, .125, .16), smoothstep(.35, 1, v).mul(tone.mul(.8).add(.2))) as unknown as N; };
