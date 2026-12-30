// Two ferries' routes round the outside of the playable island. The
// geometry and wake share this list and the same simulation clock. For
// either route even the longest bow clears both the wharves and the city.
import { abs, atan, clamp, float, fract, length, max, mix, normalGeometry, positionGeometry, sin, smoothstep, step, vec2, vec3 } from '../tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const TAU = 2 * Math.PI;
const LANES = [
  { radius: 453, speed: -4.8, count: 6, offset: .43 },
  { radius: 411, speed: 7.5, count: 8, offset: .91 },
] as const;

export interface Offshore { x: number; z: number; base: number; high: number; wide: number; deep: number; turn: number; seed: number; pier: number; velocity?: number; part?: number }

const HULL = 1, BOW = 2, STERN = 3, CABIN = 4, ROOF = 5, FUNNEL = 6, MAST = 7, LIGHT = 8;

/** Low wooden hulls, two decks of passengers, an open walk round each
 * deck, one stack between a pair of masts. All in the bank's one draw. */
export function fleet(): Offshore[] {
  const parts: Offshore[] = [];
  for (const { radius, speed, count, offset } of LANES) for (let i = 0; i < count; i++) {
    const turn = (i + offset) * TAU / count - Math.PI, c = Math.cos(turn), s = Math.sin(turn), seed = ((i + count) * .71803) % 1;
    const put = (part: number, along: number, base: number, deep: number, wide: number, high: number): void => {
      const end = along * Math.sign(speed);
      parts.push({ x: c * radius - s * end, z: s * radius + c * end, base, high, wide, deep, turn, seed, pier: -1, velocity: speed / radius, part });
    };
    put(HULL, 0, -.17, 8.9, 25.4, 2.24);
    put(BOW, 15, -.17, 8.9, 4.8, 2.24); put(STERN, -15, -.17, 8.9, 4.8, 2.24);
    put(CABIN, 0, 2.07, 7.2, 26.6, 2.42);
    put(ROOF, 0, 4.49, 9.4, 29.5, .32);
    put(CABIN, 0, 4.81, 6.7, 23, 2.42);
    put(ROOF, 0, 7.23, 8.5, 25.7, .34);
    put(FUNNEL, -2, 7.57, 1.65, 1.95, 2.36);
    for (const at of [-10, 10]) {
      put(MAST, at, 7.57, .24, .24, 3.97);
      put(LIGHT, at, 11.54, .72, .72, .55);
    }
  }
  return parts;
}

const is = (part: N, kind: number): N => step(abs(part.sub(kind)), .5);

/** Rotate around the island after turning each hull into the channel. */
export function sailing(at: N, p: N, turn: N, seconds: N): N {
  const spin = turn.z.mul(seconds), c = sin(spin.add(Math.PI / 2)), s = sin(spin);
  const bow = is(turn.w, BOW).sub(is(turn.w, STERN));
  const taper = max(0, bow.mul(positionGeometry.z).mul(2).mul(turn.z.sign()));
  const x = p.x.mul(taper.mul(.65).oneMinus());
  const wave = sin(seconds.mul(1.7).add(at.w.mul(21))).mul(.09).mul(step(.5, turn.w));
  const a = x.mul(turn.x).sub(p.z.mul(turn.y)).add(at.x);
  const b = p.z.mul(turn.x).add(x.mul(turn.y)).add(at.z);
  return vec3(a.mul(c).sub(b.mul(s)), at.y.add(p.y).add(wave), b.mul(c).add(a.mul(s)));
}

/** Painted timber and warm light behind the posts of each covered deck. */
export function ferryColour(wall: N, part: N, seed: N, p: N, under: N, lamps: N): N {
  const paint = mix(vec3(.46, .034, .019), vec3(.025, .20, .176), step(.53, seed));
  const side = mix(.61, 1, abs(normalGeometry.x)), white = vec3(.76, .72, .58);
  const rail = step(.22, positionGeometry.y).mul(step(part, 3));
  const shell = mix(mix(paint, white, rail), white, step(CABIN, part)).mul(side);
  const strip = is(part, CABIN).mul(smoothstep(.38, .22, abs(positionGeometry.y))).mul(smoothstep(.11, .20, fract(p.z.mul(.53))));
  const light = strip.mul(1.7).add(is(part, LIGHT).mul(8)).mul(lamps);
  const top = mix(shell, paint.mul(.26), step(FUNNEL, part));
  const body = top.mul(under).mul(mix(.74, .09, strip)).add(vec3(1, .66, .28).mul(light));
  return mix(wall, body, step(.5, part));
}

/** The two arms open at the deep-water Kelvin angle. Propeller wash
 * widens more slowly and goes away towards the next boat. */
export function wake(surface: N, p: N, rough: N, seconds: N, sky: N): N {
  const angle = atan(p.y, p.x).div(TAU).add(.5), radius = length(p);
  let foam = float(0), beside = float(0);
  for (const { radius: r, speed, count, offset } of LANES) {
    const sector = angle.sub(seconds.mul(speed / (r * TAU))).mul(count).sub(offset);
    const along = fract(sector.add(.5)).sub(.5).mul(TAU * r / count * Math.sign(speed));
    const back = float(16).sub(along), cross = abs(radius.sub(r).add(rough.mul(1.4)));
    const shoulder = back.mul(Math.SQRT1_2 / 2);
    const arms = smoothstep(2.8, .25, abs(cross.sub(shoulder))).mul(smoothstep(105, 8, back)).mul(smoothstep(1, 10, back));
    const stern = smoothstep(25, 36, back).mul(smoothstep(145, 29, back)).mul(smoothstep(back.mul(.055).add(4.5), 0, cross));
    foam = foam.add(arms.mul(.68)).add(stern);
    beside = beside.add(smoothstep(25, 8, abs(along)).mul(smoothstep(10, 3, cross)));
  }
  const wet = surface.mul(beside.mul(.67).oneMinus());
  return mix(wet, sky.mul(.42), clamp(foam.mul(rough.mul(.58).add(.64)), 0, .88));
}
