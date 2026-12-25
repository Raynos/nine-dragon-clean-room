// The plain city's shop fronts. Each is cut into bays of about 2.7 m. Three of four are shut: a roller shutter in old paint, rust from its foot upwards, a number painted
// on it. One of four is open, and is a room: the dot follows the eye's own ray to the back wall, a side, the floor or the ceiling, past a counter and whoever stands
// behind it. One lamp hangs in it, so it is bright in one place and dark in its corners.
//
// Cost: no draw and no triangle; reckoned only where a front is, by arithmetic alone (what needs neighbouring dots or a picture comes in from outside).
import type * as THREE from 'three/webgpu';
import { Fn, If, abs, cameraPosition, dot, float, floor, fract, hash, max, min, mix, normalWorldGeometry, normalize, positionWorld, select, smoothstep, step, vec3, vec4 } from 'three/tsl';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
/** m: how high a front is, how wide a bay about, the post between two, how high a bay is open, and how high its counter */
const HIGH = 3.4, BAY = 2.7, POST = 0.11, OPEN = 2.85, COUNTER = 0.92;
/** how many bays are open. (4 below is the throw of the dice that opens one in each of the first houses one sees from the west bridge) */
const SHARE = 0.25;
/** m: how high a painted digit is, and how high its middle hangs */
const DIGIT = 0.5, AT = 1.55;

export interface Front {
  /** 1 where a front is */ on: N; /** 0 to 1 from left to right, and from low to high */ U: N; W: N; /** how many times wider than high */ long: N; /** a number of its own */ no: N;
}
/** where in its bay a dot lies, m, and which bay it is */
export function bayOf({ U, W, long, no }: Front): { x: N; y: N; wide: N; id: N } {
  const all: N = long.mul(HIGH), n: N = max(floor(all.div(BAY).add(0.5)), 1), wide: N = all.div(n), at: N = U.clamp(0, 0.9999).mul(n), which: N = floor(at);
  return { x: fract(at).mul(wide), y: W.mul(HIGH), wide, id: no.mul(11).add(which.mul(3)).add(no.mod(7)) };
}
/** Which of the eight digits (0 to 7) stands here, and where in its cell: for whoever reads the sheet of letters */
export function digitAt({ x, y, wide, id }: ReturnType<typeof bayOf>): { which: N; x: N; y: N; on: N } {
  const u: N = x.sub(wide.mul(0.5)).div(DIGIT).add(1), v: N = y.sub(AT).div(DIGIT).add(0.5), nth: N = floor(u);
  return { which: floor(hash(id.mul(5).add(nth.mul(3)).add(200)).mul(7.99)), x: fract(u), y: v, on: step(0, u).mul(step(u, 1.999)).mul(step(abs(fract(u).sub(0.5)), 0.44)).mul(step(0, v)).mul(step(v, 1)) };
}
/** the light of a bay's lamp: most are warm, one in five is a cold tube */
export const lampOf = (id: N): N => mix(mix(vec3(1, 0.52, 0.2), vec3(1, 0.68, 0.38), hash(id.add(31))), vec3(0.62, 0.86, 1), step(0.8, hash(id.add(47))));

/** Its own colour, and how much of its lamp falls on it (0: it is shut, and only the street's light is on it). `ink`: the digit there, 0 to 1; `dirt`, `rust`: 0 to 1; `dot1`: m a dot is wide */
export function shopFront(o: Front, bay: ReturnType<typeof bayOf>, paint: N, ink: N, dirt: N, rust: N, dot1: N): THREE.Node<'vec4'> {
  return (Fn as N)(() => {
    const out: N = vec4(paint.mul(0.45), 0).toVar(), { x, y, wide, id } = bay, near: N = smoothstep(0.09, 0.025, dot1), edge: N = step(POST, x).mul(step(x, wide.sub(POST))).mul(step(y, OPEN));
    (If as N)(o.on.mul(edge).greaterThan(0.5), () => {
      (If as N)(hash(id.add(4)).greaterThan(SHARE), () => {
        const k: N = hash(id.add(9)), old: N = select(k.lessThan(0.3), vec3(0.13, 0.17, 0.145), select(k.lessThan(0.5), vec3(0.22, 0.1, 0.065), select(k.lessThan(0.72), vec3(0.12, 0.15, 0.185), vec3(0.25, 0.245, 0.225))));
        const rib: N = fract(y.div(0.115)), slats: N = mix(float(0.86), mix(float(0.55), float(1.12), smoothstep(0.05, 0.5, rib).mul(smoothstep(1, 0.8, rib))), near), foot: N = smoothstep(0.9, 0.05, y);
        const eaten: N = smoothstep(0.35, 0.75, rust.mul(0.75).add(foot.mul(0.45))), metal: N = mix(old, mix(vec3(0.15, 0.06, 0.028), vec3(0.24, 0.11, 0.045), rust), eaten.mul(0.85));
        const said: N = mix(metal, vec3(0.42, 0.39, 0.31), ink.mul(0.75).mul(eaten.mul(0.8).oneMinus())), bar: N = step(y, 0.13);
        out.assign(vec4(mix(said.mul(slats), vec3(0.05, 0.048, 0.045), bar).mul(dirt.mul(0.45).oneMinus()), 0));
      }).Else(() => {
        const n: N = normalWorldGeometry, d: N = normalize(positionWorld.sub(cameraPosition)), right: N = vec3(n.z, 0, n.x.negate()), dx: N = dot(d, right), dy: N = d.y, dz: N = max(dot(d, n).negate(), 0.06), deep: N = hash(id.add(12)).add(2.1);
        const back: N = deep.div(dz), side: N = select(dx.greaterThan(0), wide.sub(POST).sub(x), x.sub(POST)).div(max(abs(dx), 1e-3)), lid: N = select(dy.greaterThan(0), float(OPEN).sub(y), y).div(max(abs(dy), 1e-3)), t: N = min(back, min(side, lid));
        const q: N = vec3(x.add(dx.mul(t)), y.add(dy.mul(t)), dz.mul(t)), lamp: N = vec3(wide.mul(hash(id.add(15)).mul(0.4).add(0.3)), 2.3, deep.mul(0.55));
        // the back wall: boards every 42 cm, and on them jars, tins and parcels, three or four of a kind side by side
        const row: N = q.y.div(0.42), shelf: N = floor(row), ware: N = q.x.div(0.17).add(hash(shelf.add(id)).mul(3)), one: N = hash(floor(ware.div(3.4)).add(shelf.mul(57)).add(id.mul(7)).add(1000)), hue: N = hash(one.mul(977)), up: N = fract(row).sub(0.1), mid: N = abs(fract(ware).sub(0.5));
        const thing: N = step(0, up).mul(step(up, one.mul(0.4).add(0.34).sub(mid.mul(mid).mul(mid).mul(1.6)))).mul(step(mid, one.mul(0.12).add(0.32))).mul(step(0.2, hue)).mul(step(0.07, hash(floor(ware).add(shelf.mul(31)).add(id)))).mul(step(0.5, shelf)), dye: N = select(hue.lessThan(0.4), vec3(0.34, 0.09, 0.05), select(hue.lessThan(0.55), vec3(0.4, 0.27, 0.08), select(hue.lessThan(0.72), vec3(0.12, 0.2, 0.12), select(hue.lessThan(0.88), vec3(0.42, 0.36, 0.25), vec3(0.1, 0.17, 0.22)))));
        const wall: N = mix(mix(vec3(0.1, 0.068, 0.042).mul(smoothstep(0.9, 0.2, up).mul(0.7).add(0.45)), dye.mul(0.75).mul(mid.mul(-1.1).add(1.15)), thing), vec3(0.17, 0.1, 0.05), step(up, 0)), far: N = vec3(0.14, 0.095, 0.06), plain: N = select(side.lessThan(lid), vec3(0.2, 0.17, 0.125), select(dy.greaterThan(0), vec3(0.11, 0.095, 0.075), vec3(0.13, 0.105, 0.085)));
        const seen: N = select(back.lessThan(min(side, lid)), mix(far, wall, near), plain).toVar(), away: N = q.sub(lamp), near2: N = dot(away, away), light: N = float(1.5).div(near2.mul(near2).mul(0.55).add(near2).add(0.4)).toVar();
        // whoever keeps it stands behind the counter, dark before the lit wall
        const tf: N = hash(id.add(21)).mul(0.4).add(0.85).div(dz), fx: N = abs(x.add(dx.mul(tf)).sub(wide.mul(hash(id.add(22)).mul(0.45).add(0.2)))), fy: N = y.add(dy.mul(tf)), hx: N = fx.div(0.1), hy: N = fy.sub(1.58).div(0.135);
        const body: N = max(step(hx.mul(hx).add(hy.mul(hy)), 1), step(fx, mix(float(0.17), float(0.23), smoothstep(0.9, 1.3, fy)).mul(smoothstep(1.47, 1.36, fy)))).mul(step(tf, t)).mul(step(0.25, hash(id.add(23))));
        seen.assign(mix(seen, vec3(0.07, 0.06, 0.06), body)); light.assign(mix(light, float(0.45), body));
        const tc: N = float(0.35).div(dz), cx: N = x.add(dx.mul(tc)), cy: N = y.add(dy.mul(tc)), counter: N = step(cy, COUNTER).mul(step(cx, wide.sub(1))).mul(step(tc, t)), top: N = step(COUNTER - 0.07, cy);
        seen.assign(mix(seen, mix(vec3(0.11, 0.06, 0.035), vec3(0.3, 0.24, 0.17), top), counter)); light.assign(mix(light, mix(float(0.16), float(1), top), counter));
        // the lamp itself, under a small shade
        const tl: N = lamp.z.div(dz), lx: N = x.add(dx.mul(tl)).sub(lamp.x), ly: N = y.add(dy.mul(tl)).sub(lamp.y), bulb: N = step(lx.mul(lx).add(ly.mul(ly)), 0.006).mul(step(tl, t));
        out.assign(vec4(mix(seen, vec3(1), bulb), max(mix(light, float(4), bulb), 0.02)));
      });
    });
    return out;
  })() as THREE.Node<'vec4'>;
}
