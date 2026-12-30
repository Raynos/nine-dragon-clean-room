// Three relatively straight stretches of the opposite bank. The dollies,
// wire ropes and loaded spreaders share the ferries' clock and draw.
import { If } from 'three/tsl';
import { Fn, abs, dot, float, floor, fract, hash, max, mix, normalGeometry, positionGeometry, sin, smoothstep, step, vec3 } from '../tsl';
import type { Offshore } from './ferry';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const HULL = -2, DECK = -3, HOUSE = -4, BOX = -5, STEEL = -6, RAIL = -7, HEAD = -8;
const FORE = -9, BACK = -10, DOLLY = -11, ROPE = -12, LOAD = -13, BOW = -14;
const SPAN = 23, HOOK = 10.4, LIFT = 19;
const SITES = [-28, 8, 62];

export function terminals(coast: (a: number) => number) {
  const parts: Offshore[] = [];
  const plots = SITES.map((index, i) => {
    const a = index * Math.PI / 72, r = coast(a);
    const turn = a + Math.atan((coast(a - .1) - coast(a + .1)) / (.2 * r));
    const x = Math.cos(a) * r, z = Math.sin(a) * r, c = Math.cos(turn), s = Math.sin(turn);
    const put = (part: number, out: number, along: number, base: number, deep: number, wide: number, high: number, seed = (.23 + .39 * i) % 1) => {
      parts.push({ x: x + c * out - s * along, z: z + s * out + c * along, base, high, deep, wide, turn, seed, pier: -1, part, both: part === BOW });
    };
    // The coasters berth outside the lamps on the promenade. A pair of
    // courses on board and four ashore put both landing pads at 10.4 m.
    put(HULL, -SPAN, 0, -.6, 18, 130, 5.8);
    put(BOW, -SPAN, 70, -.6, 18, 10, 5.8);
    put(HOUSE, -SPAN, -56.5, 5.2, 14, 12, 9.6);
    put(DECK, -SPAN, -56.5, 14.8, 17, 10, 2.4);
    put(STEEL, -SPAN, -56.5, 17.2, .64, .64, 6.5);
    for (let k = -1; k <= 1; k++) {
      const bay = k * 38;
      put(BOX, -SPAN, bay + 7, 5.2, 14.64, 36.6, 5.2, (i + 2) * (k + 3) * .091);
      put(BOX, SPAN, bay + 7, 0, 17.08, 36.6, HOOK, (i + 5) * (k + 2) * .071);
      put(BOX, 55, bay + 7, 0, 14.64, 36.6, k === i - 1 ? 5.2 : 7.8, (i + 3) * (k + 1) * .133);
    }
    // The machine house sits at the back. Two triangle stays support the
    // beam from a 63 m head, out past the seaward rail to the bow light.
    const bays = i === 1 ? [-38, 0, 38] : [-22, 34];
    for (const bay of bays) {
      const seed = (i * .421 + bay * .071 + 4) % 1;
      for (const side of [-8.1, 8.1]) {
        for (const foot of [12, 38]) put(STEEL, foot, bay + side, 0, 2.5, 2.15, 40, seed);
        put(RAIL, 2, bay + side, 40, 82, 1.3, 2.6, seed);
        put(HEAD, 12, bay + side, 42.6, 2.1, 1.5, 20.4, seed);
        put(FORE, -13, bay + side, 52.48, 50, .7, .64, seed);
        put(BACK, 27, bay + side, 52.48, 30, .7, .64, seed);
      }
      for (const foot of [12, 38]) put(STEEL, foot, bay, 40, 3.2, 18.6, 2.6, seed);
      for (const at of [-38, -18, 1]) put(STEEL, at, bay, 40, 1.1, 17.4, 1.6, seed);
      for (const side of [-8.1, 8.1]) put(STEEL, 25, bay + side, 13.2, 27, 1.5, 1.7, seed);
      put(STEEL, 12, bay, 62, 2.1, 17.4, 1, seed);
      put(HOUSE, 37, bay, 42.6, 9, 16.7, 4.2, seed);
      put(DOLLY, 0, bay, 37, 4.2, 17.4, 3, seed);
      for (const side of [-4.5, 4.5]) put(ROPE, 0, bay + side, HOOK + 2.6, .36, .36, 37 - HOOK - 2.6, seed);
      put(LOAD, 0, bay, HOOK, 2.44, 12.2, 2.6, seed);
    }
    // Keep the rear edge of the yard clear at the corners of a building.
    return (px: number, pz: number, reach: number) => {
      const u = px - x, v = pz - z, inland = u * c + v * s;
      return inland >= -reach && inland <= 65 + reach && Math.abs(v * c - u * s - 7) <= 60 + reach;
    };
  });
  return { parts, occupied: (x: number, z: number, r: number) => plots.some(inside => inside(x, z, r)) };
}

/** How much of a reflected landing light is behind a moored hull. */
export function berthed(quay: N, height: N, count: number): N {
  let mask = float(0);
  for (const index of SITES) {
    const centre = (index / 144 + .5) * count;
    mask = max(mask, smoothstep(1.33, .88, abs(quay.sub(centre))));
  }
  return mask.mul(smoothstep(26, 8, height));
}

const is = (part: N, id: number): N => step(abs(part.sub(id)), .5);
export function hoist(p: N, part: N, seed: N, time: N, end: N): N {
  return Fn(() => {
    const out = p.toVar('gantryPoint');
    If(part.lessThan(-8.5), () => {
      // A stay meets the head 20.4 m above its end. Both rope tips stay
      // attached while the spreader lifts clear before the dolly travels.
      const slope = is(part, FORE).mul(20.4 / 50).sub(is(part, BACK).mul(20.4 / 30));
      const swing = sin(time.mul(seed.mul(.032).add(.117)).add(seed.mul(43)));
      const reach = smoothstep(-.65, .65, swing).mul(SPAN * 2).sub(SPAN);
      const high = smoothstep(.965, .67, abs(swing)).mul(LIFT);
      const paid = is(part, ROPE).mul(float(.5).sub(positionGeometry.y)).add(is(part, LOAD));
      const bow = is(part, BOW).mul(end.add(.5));
      const carriage = step(part, -10.5).mul(step(LOAD, part));
      out.x.addAssign(reach.mul(carriage).sub(p.x.mul(bow).mul(.84)));
      out.y.addAssign(slope.mul(p.x).add(high.mul(paid)).add(bow.mul(1.46)));
    });
    return out;
  })();
}

export function terminalColour(wall: N, part: N, seed: N, p: N, plot: N, sun: N, normal: N, under: N, lamps: N, time: N): N {
  return Fn(() => {
    const out = wall.toVar();
    If(part.lessThan(-1.5), () => {
      const red = vec3(.51, .086, .045), pearl = vec3(.69, .66, .56);
      const steel = mix(red, vec3(.067, .193, .28), step(.69, seed));
      const roof = max(normal.y, 0);
      const end = abs(normalGeometry.z);
      const face = p.add(plot.xyz.mul(.5));
      const row = floor(face.div(vec3(2.44, 2.6, 12.2)));
      const id = hash(dot(row, vec3(11, 431, 37)).add(seed.mul(7145)));
      const door = mix(vec3(.055, .17, .261), red, step(.33, id));
      const paint = mix(mix(door, vec3(.047, .26, .213), step(.69, id)), pearl, step(.91, id));
      const corrugated = smoothstep(.45, .33, abs(fract(mix(face.z, face.x, end).mul(1.6)).sub(.5)));
      const seam = smoothstep(.36, .5, abs(fract(face.y.div(2.6)).sub(.5))).mul(roof.oneMinus());
      const wear = fract(id.mul(37)).mul(.43).add(.43);
      const freight = paint.mul(corrugated.mul(.34).add(.66)).mul(seam.mul(.81).oneMinus()).mul(wear);
      const scupper = smoothstep(.33, .48, abs(fract(face.z.mul(.164)).sub(.5)));
      const hull = mix(vec3(.34, .027, .018), vec3(.03, .05, .073), step(2, face.y)).mul(scupper.mul(.32).oneMinus());
      const cargo = is(part, BOX).add(is(part, LOAD)), white = is(part, HOUSE).add(is(part, DECK));
      const cabin = mix(face.z, face.x, end);
      const glass = smoothstep(.48, .34, abs(fract(cabin.mul(.5)).sub(.5)))
        .mul(smoothstep(.16, .33, fract(face.y.div(2.4)))).mul(smoothstep(.84, .64, fract(face.y.div(2.4))))
        .mul(roof.oneMinus()).mul(white);
      const cabinWall = pearl.mul(glass.mul(.94).oneMinus());
      const material = mix(mix(mix(steel, hull, is(part, HULL).add(is(part, BOW))), cabinWall, white), freight, cargo);
      const top = smoothstep(.39, .48, positionGeometry.y);
      const rail = is(part, RAIL).mul(step(.81, fract(face.x.mul(.111))));
      const lamp = rail.mul(.86).add(glass.mul(.82));
      const blink = abs(fract(time.mul(.62).add(seed)).sub(.5));
      const beacon = is(part, HEAD).mul(top).mul(smoothstep(.11, .032, blink));
      const light = vec3(1, .75, .4).mul(lamp).add(red.mul(beacon).mul(9));
      const facing = max(dot(normal, sun), 0).mul(.76).add(roof.mul(.25)).add(.29);
      const shadow = smoothstep(.31, .5, abs(positionGeometry.y)).mul(.42).oneMinus();
      const lit = under.mul(facing).mul(shadow).add(vec3(.38, .25, .16).mul(lamps));
      out.assign(material.mul(lit).add(light.mul(lamps)));
    });
    return out;
  })();
}
