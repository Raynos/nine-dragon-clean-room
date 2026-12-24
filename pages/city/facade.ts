// The fronts of the plain city's houses, from the street and from the air: a wall as wide as a street is houses side by side, three to five windows wide, each with its own
// paint, its own kind of window and its own way of living behind it. High up they are colourful, far down grey (the owner's wish: sunny above, dark below).
//
//   const f = facade({ no, across, storey, high, own, side, soft, base, patch, stain, near });      f.colour, f.shine, f.iron
//
// Kinds of window: a small one behind bars, a wide one of three panes, a balcony with a door and washing over its rail, one with painted shutters, and here and there a wall
// without any, with a cooler or a pipe. Within a house they are alike, but for one in five. A flat is two windows wide, and its lamp and its curtains are its own.
//
// Cost: arithmetic only, no picture is read. It stands in the place of two older ones, for homes and for back walls, that were both reckoned at every dot.
import { abs, dot, float, floor, fract, fwidth, hash, max, min, mix, select as pick, smoothstep, step, vec2, vec3, vec4 } from 'three/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const select = pick as (...a: N[]) => N;

export interface Front {
  /** which window along the wall, and where in it (0 to 1) */ no: N; across: N; /** which storey, and m over its floor */ storey: N; high: N; /** m, a storey */ tall: N;
  /** the wall's own number */ own: N; /** how much of `across`, and of a metre, one dot covers */ side: N; soft: N;
  /** the wall's paint as its designer gave it */ base: N; /** where the plaster has come off, and where the rain has left its stains, 0 to 1 */ patch: N; stain: N;
  /** m over the ground of the cube */ y: N; /** m along the wall */ along: N; /** 1 right before one's eyes, 0 from 40 m on */ near: N;
}
/** the washes of the houses: ochre, jade, rose, sky, cream, brick, sea green, and bare lime */
const WASH = [[1.02, .72, .36], [.5, .82, .66], [1, .6, .54], [.52, .72, .96], [1.02, .94, .74], [.86, .42, .32], [.36, .68, .7], [.84, .84, .82]] as const;
/** shutters, rails and washing */
const GAY = [[.62, .1, .07], [.08, .36, .3], [.1, .22, .5], [.72, .5, .12], [.72, .7, .64]] as const;
const list = (all: readonly (readonly [number, number, number])[], k: N): N => { let c: N = vec3(...all[0]!); for (let i = 1; i < all.length; i++) c = select(k.mul(all.length).greaterThan(i), vec3(...all[i]!), c); return c; };
/** 1 between a and b, its edges as soft as a dot */
const box = (x: N, a: N, b: N, w: N): N => smoothstep(float(a).sub(w), float(a).add(w), x).mul(smoothstep(float(b).sub(w), float(b).add(w), x).oneMinus());
/** thin lines, `wide` of the way from one to the next; from afar their mean */
const lines = (at: N, wide: number): N => { const w: N = fwidth(at); return mix(smoothstep(float(wide / 2), w.add(wide / 2), abs(fract(at).sub(.5))).oneMinus(), float(wide), smoothstep(.25, .8, w)); };

export function facade({ no, across, storey, high, tall, own, side, soft, base, patch, stain, y, along, near }: Front): { colour: N; shine: N } {
  // whose house it is: four windows wide on most walls, and seven storeys high; then another begins
  const shift: N = floor(own.mul(1.7)), house: N = floor(no.add(shift).div(4)), tier: N = floor(storey.add(own.mul(3)).div(7)), H: N = hash(house.mul(13).add(tier.mul(71)).add(own.mul(29)).add(1700)).toVar(), h = (k: number): N => fract(H.mul(k)), cell: N = hash(no.mul(3).add(storey.mul(127)).add(own.mul(31)).add(500)).toVar(), c = (k: number): N => fract(cell.mul(k)), inHouse: N = fract(no.add(shift).add(across).div(4)).mul(4);
  const up: N = smoothstep(70, 300, y), odd: N = step(.8, c(53)), K: N = select(odd.greaterThan(.5), c(131), h(37)).toVar(), barred: N = step(K, .24), wide: N = step(.24, K).mul(step(K, .5)), balcony: N = step(.5, K).mul(step(K, .78)), shut: N = step(.78, K), some: N = step(.1, c(17));
  // the opening: from left to right (0 to 1), from below to above (m)
  const x0: N = barred.mul(.3).add(wide.mul(.14)).add(balcony.mul(.16)).add(shut.mul(.32)).add(h(91).mul(.06)).toVar(), x1: N = barred.mul(.68).add(wide.mul(.84)).add(balcony.mul(.82)).add(shut.mul(.66)).toVar(), y0: N = barred.mul(1.3).add(wide.mul(.92)).add(balcony.mul(.12)).add(shut.mul(.8)).toVar(), y1: N = float(2.36).add(h(57).mul(.2)).toVar();
  const hole: N = box(across, x0, x1, side).mul(box(high, y0, y1, soft)).mul(some).toVar(), rim: N = box(across, x0.sub(.028), x1.add(.028), side).mul(box(high, y0.sub(.09), y1.add(.07), soft)).mul(some).mul(hole.oneMinus()), k: N = across.sub(x0).div(x1.sub(x0)).toVar();
  // its wall: the house's wash, lighter or darker, a course at every floor, a pipe where two houses meet, and bare brick where the plaster is off
  const wash: N = list(WASH, h(7)), grey: N = dot(base, vec3(.3, .55, .15)), paint: N = mix(base.mul(h(19).mul(.35).add(.62)), max(grey, .16).mul(wash).mul(h(23).mul(.5).add(.95)), up.mul(.6).add(.32));
  const row: N = high.div(.15), bricks: N = max(lines(row, .16), lines(along.div(.42).add(floor(row).mod(2).mul(.5)), .07)), brick: N = mix(vec3(.2, .105, .075), vec3(.24, .22, .19), bricks.mul(near.mul(.6).add(.2))), course: N = max(box(high, -.1, .14, soft), box(high, tall.sub(.05), tall.add(1), soft)), pipe: N = box(inHouse, -1, .035, side), pipe2: N = box(inHouse, 2.02, 2.05, side).mul(step(.5, h(41)));
  let q: N = mix(paint, brick, patch.mul(mix(float(.45), float(.8), h(73))));
  // what the rain draws under a sill, and the shade in which a balcony puts the wall
  const wept: N = box(across, x0.add(.04), x1.sub(.04), side.add(.03)).mul(smoothstep(0, 1.1, high)).mul(step(high, y0.sub(.08))).mul(some); q = q.mul(wept.mul(.34).oneMinus()).mul(course.mul(.26).oneMinus());
  q = mix(q, vec3(.1, .09, .085), max(pipe, pipe2).mul(.75)); q = mix(q, mix(vec3(.3, .29, .27), paint.mul(1.25), h(29)), rim);
  // the glass: dark, with the light of the sky in its upper part; frames, bars, or an old blind
  const pane: N = mix(vec3(.022, .028, .036), vec3(.1, .125, .15), smoothstep(y0, y1, high).mul(c(97))), bar: N = max(max(box(k, .32, .35, side), box(k, .65, .68, side)).mul(wide), max(box(k, .485, .515, side), box(high, 1.86, 1.92, soft)).mul(max(shut, balcony))), grid: N = max(lines(k.mul(7), .2), lines(high.div(.5), .1)).mul(barred), blind: N = step(.64, c(211)).mul(step(mix(y0, y1, c(311).mul(.7).add(.1)), high)), cloth: N = list(GAY, c(401)).mul(.55).add(.12);
  // (its reveal lies in the shade: without that a window is a dark sheet stuck on to the wall)
  const reveal: N = max(box(high, y1.sub(.16), y1.add(.1), soft), box(k, -.1, .06, side)); q = mix(q, mix(mix(pane, cloth, blind), vec3(.16, .14, .12), max(bar, grid.mul(.8))).mul(reveal.mul(.6).oneMinus()), hole);
  // shutters to both sides of it, their slats and their colour
  const wing: N = max(box(across, x0.sub(.17), x0.sub(.02), side), box(across, x1.add(.02), x1.add(.17), side)).mul(box(high, y0.sub(.03), y1.add(.03), soft)).mul(shut).mul(some), gay: N = list(GAY, h(61)); q = mix(q, gay.mul(up.mul(.5).add(.5)).mul(lines(high.div(.11), .3).mul(.4).oneMinus()).mul(stain.mul(.3).oneMinus()), wing);
  // a balcony: its slab, a rail of bars or a painted parapet, and what hangs over it to dry
  const on: N = balcony.mul(some), span: N = box(across, .06, .94, side), solid: N = step(.45, h(83)), rail: N = span.mul(box(high, .14, 1.06, soft)).mul(on), slab: N = span.mul(box(high, -.02, .16, soft)).mul(on), bars: N = max(max(lines(across.mul(26), .24), box(high, .98, 1.06, soft)), solid), over: N = span.mul(box(high, 1.06, 2.75, soft)).mul(on);
  q = q.mul(over.mul(hole.oneMinus()).mul(.38).oneMinus()); q = mix(q, mix(vec3(.07, .075, .075), mix(paint.mul(1.2), gay, step(.5, h(89))).mul(stain.mul(.35).oneMinus()), solid), rail.mul(bars)); q = mix(q, vec3(.33, .32, .3), slab);
  const piece: N = floor(across.mul(6)), what: N = fract(cell.mul(77).add(piece.mul(.37))), hung: N = box(fract(across.mul(6)), .1, .9, side.mul(6)).mul(box(high, float(1.02).sub(what.mul(.6)), 1.12, soft)).mul(step(.45, fract(what.mul(13)))).mul(step(.5, c(173))).mul(span).mul(on); q = mix(q, list(GAY, fract(what.mul(29))).mul(1.15).add(.08), hung);
  // a cooler under one window of four, with its fan and its drip, and a tin hood over some
  const cools: N = step(.74, c(229)).mul(barred.add(wide)).mul(some), cooler: N = box(across, .52, .8, side).mul(box(high, .3, .76, soft)).mul(cools), drip: N = box(across, .6, .64, side.add(.01)).mul(box(high, -1, .3, soft)).mul(cools); q = mix(q.mul(drip.mul(.4).oneMinus()), vec3(.46, .46, .43).mul(lines(high.div(.09), .4).mul(box(across, .54, .68, side)).mul(.6).oneMinus()).mul(stain.mul(.4).oneMinus()), cooler);
  const hood: N = box(across, x0.sub(.06), x1.add(.06), side).mul(box(high, y1.add(.06), y1.add(.24), soft)).mul(step(.62, h(101))).mul(balcony.oneMinus()).mul(some); q = mix(q, mix(vec3(.3, .33, .32), gay.mul(.8), step(.5, h(103))).mul(lines(across.mul(18), .3).mul(.3).oneMinus()), hood);
  // whose light is on: a flat is two windows wide. Lamps, tubes, a red shrine, a blue screen; a curtain drawn half across, or one of colour
  const flat: N = hash(floor(no.div(2)).add(storey.mul(29)).add(own.mul(53)).add(7)).toVar(), l = (n: number): N => fract(flat.mul(n)), awake: N = step(float(.67).add(up.mul(-.03)), flat), hue: N = select(l(91).lessThan(.62), mix(vec3(1, .48, .17), vec3(1, .72, .4), l(37)), select(l(91).lessThan(.8), vec3(.62, .86, 1), select(l(91).lessThan(.9), vec3(1, .24, .12), vec3(.5, 1, .74)))), drawn: N = mix(float(1), float(.3), step(l(17).mul(1.6), k)), lamp: N = mix(float(.45), float(1.3), smoothstep(y0, y1, high)), shade: N = mix(vec3(1), list(GAY, l(59)).mul(1.6).add(.25), step(.7, l(43)));
  const shine: N = hue.mul(shade).mul(drawn).mul(lamp).mul(l(23).mul(l(23)).mul(1.9).add(.35)).mul(hole).mul(max(bar, grid.mul(.8)).oneMinus()).mul(awake).mul(rail.mul(bars).oneMinus()).mul(hung.oneMinus());
  return { colour: min(q, .9), shine };
}

/** The top of a house, for whoever flies over it: rolls of felt laid side by side and mended, or a coat of red, green or blue against the rain, worn pale where people walk */
export function roofTop({ at, own, base, stain, trod, y, soft }: { /** its place on the ground, m */ at: N; own: N; base: N; stain: N; /** a slow noise, 0 to 1 */ trod: N; y: N; soft: N }): N {
  const h = (n: number): N => fract(hash(own.mul(17).add(4100)).mul(n)), up: N = smoothstep(70, 300, y), sheet: N = at.div(vec2(1.1, 4.2)), roll: N = floor(sheet), one: N = hash(roll.x.mul(7).add(roll.y.mul(131)).add(own).add(9000)), fine: N = smoothstep(.5, .1, soft);
  const coat: N = list([[.42, .16, .1], [.2, .3, .22], [.21, .2, .19], [.36, .34, .3], [.16, .26, .36], [.44, .3, .17]], h(3)), felt: N = coat.mul(one.mul(.45).add(.78)), seam: N = max(lines(sheet.x, .035), lines(sheet.y, .012)).mul(fine), mended: N = step(.9, one);
  const path: N = smoothstep(.06, .015, abs(trod.sub(.5))), wet: N = smoothstep(.62, .72, stain.mul(.6).add(trod.mul(.45)));
  let c: N = mix(base.mul(.7), felt, up.mul(.5).add(.35)); c = mix(c, vec3(.13, .13, .135), mended.mul(.7)); c = c.mul(seam.mul(.45).oneMinus()); c = mix(c, c.mul(1.35).add(.05), path.mul(.6)); return c.mul(wet.mul(.35).oneMinus());
}

/** Bare concrete, the city's beams, piers, arches and terraces, as it was cast: boards of 2.4 by 1.2 m with joints and tie holes, a tone for every pour, rust under the
 *  holes, and on some high beams a coat of old paint, worn off along its foot */
export function concrete({ at, flat, own, base, stain, patch, y, near }: { /** along the wall and up, or over the ground (m) */ at: N; flat: N; own: N; base: N; stain: N; patch: N; y: N; near: N }): N {
  const h = (n: number): N => fract(hash(own.mul(19).add(6100)).mul(n)), up: N = smoothstep(120, 300, y), row: N = floor(at.y.div(1.2)), board: N = vec2(at.x.div(2.4).add(row.mod(2).mul(.5)), at.y.div(1.2)), one: N = hash(floor(board.x).mul(7).add(row.mul(113)).add(own).add(8200)), pour: N = hash(floor(at.y.div(3.6)).mul(31).add(own).add(floor(at.x.div(9.6)).mul(select(flat, float(17), float(0)))).add(8800));
  const joint: N = max(lines(board.x, .012), lines(board.y, .024)), q: N = fract(board).sub(.5), wide: N = fwidth(board.x), hole: N = vec2(abs(q.x).sub(.32).mul(2.4), abs(q.y).sub(.27).mul(1.2)).length(), dot1: N = smoothstep(.055, .035, hole).mul(smoothstep(.06, .015, wide)), run: N = box(abs(q.x).mul(2.4), .755, .78, .02).mul(step(.62, one)).mul(smoothstep(.06, .015, wide)).mul(select(flat, float(0), float(1)));
  const coat: N = list([[.4, .15, .09], [.2, .36, .3], [.42, .33, .15]], h(5)), painted: N = step(.62, h(11)).mul(up).mul(select(flat, float(0), float(1))).mul(patch.oneMinus()).mul(stain.mul(.5).oneMinus()).mul(.6);
  let c: N = base.mul(one.mul(.16).add(pour.mul(.3)).add(.78)); c = mix(c, coat.mul(pour.mul(.3).add(.85)), painted); c = c.mul(joint.mul(.34).oneMinus()).mul(dot1.mul(.6).oneMinus()); return mix(c, vec3(.2, .085, .035), run.mul(near.mul(.15).add(.4)));
}

/** Old paving on the city's bare ground, where people have trodden for fifty years: flags of worn stone, each another grey and a little askew in height, moss in the joints, some gone and earth in
 *  their place. x, y, z: the colour, w: how much of the ground it covers (0 where it has broken up) */
export function oldPaving({ at, earth, slow, grit, close }: { /** the ground, m */ at: N; earth: N; /** a slow noise, 0 to 1: where the paving still holds */ slow: N; /** a fine one */ grit: N; /** 1 near by, 0 from afar */ close: N }): N {
  const row: N = floor(at.y.div(.74)), cell: N = vec2(at.x.div(1.16).add(hash(row.add(3100)).mul(.8)), at.y.div(.74)), one: N = hash(floor(cell.x).mul(13).add(row.mul(173)).add(7700)), two: N = fract(one.mul(71)), q: N = fract(cell).sub(.5);
  const blur: N = fwidth(at.x).add(fwidth(at.y)), seen: N = smoothstep(.55, .12, blur), wide: N = float(.028).add(grit.mul(.03)), edge: N = max(abs(q.x).mul(1.16).sub(float(.58).sub(wide)), abs(q.y).mul(.74).sub(float(.37).sub(wide))), joint: N = smoothstep(blur.mul(-.7).sub(.006), blur.mul(.7).add(.006), edge).mul(seen);
  const holds: N = smoothstep(.62, .52, slow.add(grit.sub(.5).mul(.12))), gone: N = step(.93, two).mul(seen), stone: N = mix(vec3(.15, .145, .135), vec3(.27, .25, .22), mix(float(.5), one, seen)).mul(grit.mul(.5).mul(close).add(float(1).sub(close.mul(.22))));
  // a worn edge catches the light, and the middle where everybody walks is a little paler
  const rim: N = smoothstep(-.05, -.012, edge).mul(joint.oneMinus()).mul(close).mul(.2), moss: N = mix(vec3(.05, .056, .026), vec3(.085, .09, .038), grit);
  return vec4(mix(mix(stone.mul(rim.add(1)), moss, joint), earth, gone), holds);
}
