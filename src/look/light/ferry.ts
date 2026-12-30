// Two ferries' routes round the outside of the playable island. The
// geometry and wake share this list and the same simulation clock. For
// either route even the longest bow clears both the wharves and the city.
import { If } from 'three/tsl';
import { Fn, abs, atan, clamp, float, floor, fract, fwidth, hash, length, max, mix, normalGeometry, positionGeometry, sin, smoothstep, step, vec2, vec3 } from '../tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const TAU = 2 * Math.PI;
const LANES = [
  { radius: 453, speed: -4.8, count: 6, offset: .43 },
  { radius: 411, speed: 7.5, count: 8, offset: .91 },
] as const;

export interface Offshore { x: number; z: number; base: number; high: number; wide: number; deep: number; turn: number; seed: number; pier: number; velocity?: number; part?: number; /** both side walls can face one eye */ both?: boolean }

const HULL = 1, BOW = 2, STERN = 3, CABIN = 4, ROOF = 5, FUNNEL = 6, MAST = 7, LIGHT = 8, BRIDGE = 9, FLAG = 10;

/** Low wooden hulls, two decks of passengers, an open walk round each
 * deck, one stack between a pair of masts. All in the bank's one draw. */
export function fleet(): Offshore[] {
  const parts: Offshore[] = [];
  for (const { radius, speed, count, offset } of LANES) for (let i = 0; i < count; i++) {
    const turn = (i + offset) * TAU / count - Math.PI, c = Math.cos(turn), s = Math.sin(turn), seed = ((i + count) * .71803) % 1;
    const put = (part: number, along: number, base: number, deep: number, wide: number, high: number): void => {
      const end = along * Math.sign(speed);
      parts.push({ x: c * radius - s * end, z: s * radius + c * end, base, high, wide, deep, turn, seed, pier: -1, velocity: speed / radius, part, both: part === BOW || part === STERN });
    };
    put(HULL, 0, -.17, 8.9, 25.4, 2.24);
    put(BOW, 15.1, -.17, 8.9, 4.8, 2.24); put(STERN, -15.1, -.17, 8.9, 4.8, 2.24);
    put(CABIN, 0, 2.07, 7.2, 26.6, 2.42);
    put(ROOF, 0, 4.49, 9.4, 29.5, .32);
    put(CABIN, 0, 4.81, 6.7, 23, 2.42);
    put(ROOF, 0, 7.23, 8.5, 25.7, .34);
    put(FUNNEL, -2, 7.57, 1.65, 1.95, 1.91);
    put(BRIDGE, 7.4, 7.57, 4.2, 3.6, 1.82);
    put(ROOF, 7.4, 9.39, 5.2, 4.3, .16);
    for (const at of [-10, 11]) {
      put(MAST, at, 7.57, .16, .16, 3.97);
      put(LIGHT, at, 11.54, .36, .36, .31);
    }
    put(FLAG, -10.93, 10.16, .07, 1.86, 1.04);
  }
  return parts;
}

const is = (part: N, kind: number): N => step(abs(part.sub(kind)), .5);

/** Rotate around the island after turning each hull into the channel. */
export function sailing(at: N, p: N, turn: N, seconds: N, orbit: N, end: N): N {
  const c = orbit.x, s = orbit.y;
  const bow = is(turn.w, BOW).sub(is(turn.w, STERN));
  const taper = max(0, bow.mul(end).mul(2).mul(turn.z.sign()));
  const low = positionGeometry.y.oneMinus().sub(.5);
  const slim = step(turn.w, STERN).mul(step(.5, turn.w)).mul(low);
  const loose = end.mul(turn.z.sign()).negate().add(.5).mul(is(turn.w, FLAG));
  const flap = loose.mul(sin(seconds.mul(6).add(at.w.mul(31))));
  const x = p.x.mul(taper.mul(.73).oneMinus()).mul(slim.mul(.13).oneMinus()).add(flap.mul(.32));
  const y = p.y.add(taper.mul(.48).mul(low.oneMinus())).add(flap.mul(.18)).sub(loose.mul(.22));
  const wave = sin(seconds.mul(1.7).add(at.w.mul(21))).mul(.09).mul(step(.5, turn.w));
  const a = x.mul(turn.x).sub(p.z.mul(turn.y)).add(at.x);
  const b = p.z.mul(turn.x).add(x.mul(turn.y)).add(at.z);
  return vec3(a.mul(c).sub(b.mul(s)), at.y.add(y).add(wave), b.mul(c).add(a.mul(s)));
}

/** Along the open sides, rings between the posts and the heads of
 * passengers against the cabin light. The same panes face the bow. */
function deck(part: N, seed: N, p: N, width: N, under: N, lamps: N): N {
  const roof = step(.5, normalGeometry.y), bridge = is(part, BRIDGE);
  const x = p.x.mul(normalGeometry.z).sub(p.z.mul(normalGeometry.x)), y = positionGeometry.y;
  const bay = x.mul(.58).add(.5), local = fract(bay).sub(.5);
  const window = smoothstep(.46, .37, abs(local)).mul(smoothstep(.32, .21, abs(y.sub(.067)))).mul(roof.oneMinus());
  const who = hash(floor(bay).add(seed.mul(5703)).add(1024));
  const a = local.sub(who.mul(.45).sub(.225)), b = y.sub(fract(who.mul(52)).mul(.21).sub(.08));
  const head = smoothstep(.105, .052, length(vec2(a, b.mul(1.35))));
  const coat = smoothstep(.185, .11, abs(a)).mul(smoothstep(-.055, -.125, b));
  const passenger = max(head, coat).mul(step(.25, who)).mul(bridge.oneMinus());
  const shade = passenger.mul(.92).oneMinus().mul(smoothstep(-.26, .34, y).mul(.73).add(.25));
  const light = mix(vec3(1, .54, .23), vec3(.58, .77, .91), step(.86, fract(seed.mul(12))));
  const lit = light.mul(who.mul(.88).add(.66)).mul(shade).mul(lamps).mul(bridge.mul(.84).oneMinus());
  const distance = length(vec2(local.mul(1.72), y.add(.29).mul(2.42)));
  const ring = smoothstep(.14, .038, abs(distance.sub(.30))).mul(bridge.oneMinus()).mul(roof.oneMinus());
  const paint = mix(vec3(.80, .75, .62), vec3(.26, .045, .013), step(y, -.14));
  const walls = mix(paint.mul(under).mul(.86), lit.add(under.mul(.042)), window);
  const detailed = mix(walls, vec3(1, .68, .37).mul(lamps.mul(.34)).add(under.mul(.86)), ring);
  const far = under.mul(.31).add(light.mul(lamps.mul(.32)).mul(bridge.oneMinus()));
  return mix(detailed, far, smoothstep(.5, 2.6, width));
}

/** Painted timber, the boot stripe, tyre fenders and the seams on the
 * canvas roof. Only the tiny part of the city out at sea does this work. */
export function ferryColour(wall: N, part: N, seed: N, p: N, under: N, lamps: N): N {
  return Fn(() => {
    const c = wall.toVar(), width = length(fwidth(p)).toVar();
    If(part.greaterThan(.5), () => {
      const paint = mix(vec3(.82, .066, .029), vec3(.026, .41, .32), step(.53, seed));
      const side = mix(.61, 1, abs(normalGeometry.x)), white = vec3(.88, .83, .73);
      const y = positionGeometry.y, rail = smoothstep(.25, .33, y);
      const tyre = length(vec2(fract(p.z.mul(.26)).sub(.5).mul(3.85), p.y.sub(.16)));
      const fender = smoothstep(.27, .08, abs(tyre.sub(.40))).mul(abs(normalGeometry.x));
      const shell = mix(paint, white, rail).mul(side).mul(fender.mul(.87).oneMinus()).mul(smoothstep(-.55, -.05, y));
      const seam = smoothstep(.84, 1, fract(p.z.mul(.60))).mul(smoothstep(1.3, .15, width));
      const canvas = mix(paint, white.mul(seam.mul(.34).oneMinus()), step(.5, normalGeometry.y));
      const stripe = smoothstep(.21, .12, abs(y.sub(.13))).mul(is(part, FUNNEL));
      const stack = mix(vec3(.06), paint, stripe);
      const dark = mix(shell, canvas, is(part, ROOF));
      const body = mix(mix(dark, stack, step(FUNNEL, part)), vec3(.94, .054, .015), is(part, FLAG));
      const light = is(part, LIGHT).mul(9).mul(lamps);
      const lit = body.mul(under).add(vec3(1, .72, .36).mul(light));
      c.assign(mix(lit, deck(part, seed, p, width, under, lamps), is(part, CABIN).add(is(part, BRIDGE))));
    });
    return c;
  })();
}

/** The two arms open at the deep-water Kelvin angle. Propeller wash
 * widens more slowly and goes away towards the next boat. The image of
 * the decks in the water follows the camera as well as the hull. */
export function wake(surface: N, p: N, rough: N, seconds: N, sky: N, d: N, lamps: N): N {
  return Fn(() => {
    const c = surface.toVar(), radius = length(p).toVar();
    If(abs(radius.sub(431)).lessThan(145), () => {
      const angle = (at: N): N => atan(at.y, at.x).div(TAU).add(.5);
      const depth = max(.048, d.y.negate());
      const reflected = p.add(d.xz.mul(rough.mul(3.6).add(4.6).div(depth))).toVar('ferryImage');
      let foam = float(0), beside = float(0), decks = float(0);
      for (const { radius: r, speed, count, offset } of LANES) {
        const advance = seconds.mul(speed / (r * TAU)).mul(count).add(offset);
        const local = (at: N): N => fract(angle(at).mul(count).sub(advance).add(.5)).sub(.5).mul(TAU * r / count * Math.sign(speed));
        const along = local(p), back = float(16).sub(along), cross = abs(radius.sub(r).add(rough.mul(1.4)));
        const shoulder = back.mul(Math.SQRT1_2 / 2);
        const arms = smoothstep(2.8, .25, abs(cross.sub(shoulder))).mul(smoothstep(105, 8, back)).mul(smoothstep(1, 10, back));
        const stern = smoothstep(25, 36, back).mul(smoothstep(145, 29, back)).mul(smoothstep(back.mul(.055).add(4.5), 0, cross));
        foam = foam.add(arms.mul(.68)).add(stern);
        beside = beside.add(smoothstep(25, 8, abs(along)).mul(smoothstep(10, 3, cross)));
        const width = float(2.2).div(depth).add(4);
        const gleam = smoothstep(width, 0, abs(length(reflected).sub(r)));
        decks = decks.add(gleam.mul(smoothstep(17, 10, abs(local(reflected)))));
      }
      const wet = surface.mul(beside.mul(.67).oneMinus());
      const shine = decks.mul(lamps).mul(rough.mul(1.3).add(.25).max(0)).mul(smoothstep(.84, .1, depth));
      c.assign(mix(wet.add(vec3(1, .48, .21).mul(shine)), sky.mul(.42), clamp(foam.mul(rough.mul(.58).add(.64)), 0, .88)));
    });
    return c;
  })();
}
