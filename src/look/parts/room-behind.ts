// A room behind a pane of glass, reckoned at every dot and never painted: the line of sight is cut against its floor, its walls and its ceiling, and against up to four boxes that furnish it.
// One lamp hangs in it, so it is bright in one place and dark in its corners. Kind of room, colours, sides and who is at home come out of the pane's own number, so no two are alike.
//
//   const { seen, near } = roomBehind({ from, dir, lo, hi, which, seed, dot });      seen: its light, 1 where the lamp falls full on something white; near: 1 right before it, 0 from afar
//
// `which` is a number of ROOMS (panes.ts). Metres; x to the right, y up, z into the room, 0 at the lower left of the pane.
//
// Cost: arithmetic only, about 60 lines for a dot of glass, and none elsewhere. Two short lists of numbers, no picture.
import * as THREE from 'three/webgpu';
import { commonList } from '../common';
import { Fn, abs, clamp, dot, float, floor, fract, hash, max, min, mix, normalize, smoothstep, step, vec3 } from '../tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

/** what things are made of */
const DYES = { wood: [.23, .12, .06], pale: [.42, .3, .17], steel: [.36, .37, .37], white: [.62, .6, .54], red: [.42, .06, .04], green: [.07, .24, .16], blue: [.09, .18, .32], cloth: [.46, .36, .24], meat: [.4, .13, .05], dark: [.05, .045, .045], screen: [.3, .5, .75], felt: [.05, .3, .14] } as const;
type Dye = keyof typeof DYES; const DYE = Object.keys(DYES) as Dye[];
/** x: where its middle is, 0 to 1 from side to side; its foot, m over the floor; z: 0 at the glass to 1 at the back; wide, high, deep (m); what it is made of; whether it shines by itself */
type Thing = readonly [x: number, y: number, z: number, wide: number, high: number, deep: number, dye: Dye, glow?: number];
const NONE: Thing = [0, -9, 0, .01, .01, .01, 'dark'];
/** the four things in each room, in the order of ROOMS */
const FURNISHED: readonly (readonly Thing[])[] = [
  /* kitchen   */ [[.5, 0, .9, 2.4, .9, .6, 'white'], [.5, 1.5, .94, 2, .6, .35, 'pale'], [.1, 0, .8, .62, 1.75, .6, 'steel'], [.55, .9, .88, .5, .28, .35, 'steel']],
  /* living    */ [[.2, 0, .55, .85, .45, 1.9, 'cloth'], [.07, .4, .55, .22, .5, 1.9, 'cloth'], [.8, 0, .85, 1.2, .55, .45, 'wood'], [.8, .58, .85, .85, .52, .1, 'screen', 1]],
  /* workshop  */ [[.5, 0, .8, 2.2, .85, .7, 'wood'], [.3, .85, .78, .5, .35, .35, 'steel'], [.88, 0, .5, .5, 1.9, .9, 'steel'], [.62, .85, .8, .3, .5, .3, 'red']],
  /* bedroom   */ [[.22, .3, .6, 1, .3, 1.95, 'white'], [.22, 1.35, .6, 1, .16, 1.95, 'cloth'], [.22, 0, .27, 1.05, 1.95, .06, 'steel'], [.82, 0, .85, 1, 1.95, .55, 'wood']],
  /* noodles   */ [[.5, 0, .72, 2.4, 1, .5, 'steel'], [.35, 1, .72, .5, .35, .45, 'steel'], [.22, 0, .3, .8, .74, .8, 'red'], [.8, 0, .32, .8, .74, .8, 'red']],
  /* herbs     */ [[.5, 0, .45, 2.4, .95, .5, 'wood'], [.7, .95, .45, .35, .3, .25, 'green'], NONE, NONE],
  /* corridor  */ [[.93, 0, .35, .12, 2, .85, 'green'], [.07, 0, .6, .12, 2, .85, 'wood'], [.12, 0, .2, .3, .5, .3, 'blue'], NONE],
  /* mahjong   */ [[.5, .68, .5, .95, .06, .95, 'felt'], [.5, 0, .5, .12, .68, .12, 'wood'], [.24, 0, .5, .4, .46, .4, 'red'], [.76, 0, .5, .4, .46, .4, 'red']],
  /* roast     */ [[.45, 0, .16, 2.2, .95, .55, 'white'], [.35, 1.35, .12, .22, .55, .16, 'meat'], [.52, 1.3, .12, .2, .6, .16, 'meat'], [.68, 1.38, .12, .24, .5, .16, 'meat']],
  /* goods     */ [[.4, 0, .22, 2.1, .95, .5, 'wood'], [.9, 0, .5, .45, 2, 1.8, 'pale'], [.25, .95, .22, .4, .35, .3, 'red'], [.5, .95, .22, .35, .28, .3, 'blue']],
  /* tea       */ [[.4, 0, .6, 2, .95, .5, 'wood'], [.3, 0, .2, .75, .74, .75, 'wood'], [.3, .74, .2, .22, .16, .22, 'white'], [.8, 0, .25, .7, .74, .7, 'wood']],
  /* repairs   */ [[.45, 0, .2, 2.2, .9, .6, 'steel'], [.3, .9, .2, .42, .4, .35, 'screen', .6], [.6, .9, .22, .4, .3, .3, 'dark'], [.92, 0, .55, .45, 2.1, 1.6, 'steel']],
  /* tailor    */ [[.35, 0, .3, 1.5, .8, .7, 'wood'], [.35, .8, .3, .45, .3, .2, 'dark'], [.85, .5, .6, .35, 1.2, 1.6, 'blue'], [.68, .75, .72, .4, .75, .25, 'red']],
  /* noodles 2 */ [[.42, 0, .2, 2.2, 1.02, .5, 'white'], [.25, 1.02, .2, .5, .35, .4, 'steel'], [.6, 1.02, .2, .3, .22, .3, 'steel'], [.5, 1.7, .9, 1.8, .55, .06, 'red']],
];
const WALLS = [[.3, .4, .33], [.5, .43, .28], [.43, .27, .22], [.26, .34, .42], [.48, .46, .4], [.38, .4, .25]] as const;
const list = (all: readonly (readonly number[])[]): { element(i: N): N } => commonList(all.map((v) => new THREE.Vector4(v[0], v[1], v[2], v[3] ?? 0)) as never, 'vec4' as never) as never;
const AT = list(FURNISHED.flat().map(([x, y, z, w]) => [x, y, z, w])), SIZE = list(FURNISHED.flat().map(([, , , , h, d, dye, glow]) => [h, d, DYE.indexOf(dye), glow ?? 0])), TINT = list(Object.values(DYES).map((v) => [...v])), WASH = list(WALLS.map((v) => [...v]));
/** kinds with shelves of goods along the back wall, one bit each: workshop, herbs, goods, tea, repairs, tailor */
const SHELVES = [2, 5, 9, 10, 11, 12];

export interface Behind { /** where the eye's line passes the glass, and its way */ from: N; dir: N; /** the room's low corner and its high one */ lo: N; hi: N; which: N; /** 0 to 1 */ seed: N; /** m that one dot covers on the glass */ dot: N; /** 1: somebody may be at home */ home: N }
export function roomBehind({ from, dir, lo, hi, which, seed, dot: wide, home }: Behind): { seen: N; near: N } {
  const near: N = smoothstep(.07, .018, wide), out: N = Fn(() => {
    const h = (k: number): N => hash(floor(seed.mul(9173)).add(k * 37)), size: N = hi.sub(lo), kind: N = which.toInt(), shop: N = step(7.5, which), way: N = mix(dir, vec3(1e-4), step(abs(dir), vec3(1e-4))).toVar(), inv: N = vec3(1).div(way).toVar();
    // walls, floor and ceiling: the first of the three planes that the line runs towards
    const ends: N = mix(lo, hi, step(0, way)).sub(from).mul(inv).toVar(), t: N = min(ends.x, min(ends.y, ends.z)).toVar(), q: N = from.add(way.mul(t)).toVar(), up: N = q.y.sub(lo.y).toVar(), isBack: N = step(ends.z, min(ends.x, ends.y)).toVar(), isLevel: N = step(ends.y, min(ends.x, ends.z)).mul(isBack.oneMinus()).toVar();
    const n: N = mix(mix(vec3(step(0, way.x).mul(-2).add(1), 0, 0), vec3(0, step(0, way.y).mul(-2).add(1), 0), isLevel), vec3(0, 0, -1), isBack).toVar();
    const wash: N = WASH.element(floor(h(1).mul(WALLS.length)).toInt()).xyz.mul(h(2).mul(.5).add(.75)).toVar(), low: N = mix(wash, vec3(.13, .2, .17), step(.5, h(3)).mul(.75)), lining: N = smoothstep(.02, 0, abs(up.sub(1.05)).sub(.02));
    const along: N = mix(q.z, q.x.sub(lo.x), isBack), walls: N = mix(mix(wash, low, step(up, 1.05)), vec3(.1, .06, .04), lining.mul(near)).toVar();
    // on the back wall of a home a door, or a picture and a calendar; in a shop and a workroom shelves with goods, three or four of a kind side by side
    const doorAt: N = h(4).mul(.6).add(.2).mul(size.x), aDoor: N = step(abs(q.x.sub(lo.x).sub(doorAt)), .42).mul(step(up, 2.02)).mul(step(.45, h(5))), frame: N = step(abs(q.x.sub(lo.x).sub(size.x.sub(doorAt))), h(6).mul(.2).add(.16)).mul(step(abs(up.sub(1.6)), h(7).mul(.15).add(.2)));
    const plain: N = mix(mix(walls, WASH.element(floor(h(8).mul(WALLS.length)).toInt()).xyz.mul(1.25), frame), vec3(.1, .055, .03), aDoor);
    const row: N = up.sub(.25).div(.4), shelf: N = floor(row), ware: N = q.x.sub(lo.x).div(.17).add(hash(shelf.add(100).add(floor(seed.mul(911)))).mul(3)), one: N = hash(floor(ware.div(3.4)).add(shelf.mul(57)).add(floor(seed.mul(7331))).add(1000)), rise: N = fract(row).sub(.08), mid: N = abs(fract(ware).sub(.5));
    const thing: N = step(0, rise).mul(step(rise, one.mul(.4).add(.36).sub(mid.mul(mid).mul(mid).mul(1.6)))).mul(step(mid, one.mul(.12).add(.32))).mul(step(.12, one)), dye: N = TINT.element(floor(fract(one.mul(77)).mul(DYE.length - 2)).toInt()).xyz;
    const shelves: N = mix(mix(vec3(.1, .068, .042).mul(smoothstep(.9, .2, rise).mul(.7).add(.45)), dye.mul(mid.mul(-1.1).add(1.15)), thing), vec3(.2, .12, .06), step(rise, 0)), stocked: N = SHELVES.reduce((s: N, k) => s.add(step(abs(which.sub(k)), .5)), float(0)).mul(step(.25, up)).mul(step(up, 2.25));
    const back: N = mix(plain, mix(vec3(.15, .11, .075), shelves, near), stocked);
    // its floor in tiles or boards, and a ceiling gone brown over the lamp
    const tile: N = floor(q.x.div(.3)).add(floor(q.z.div(.3))).mod(2), ground: N = mix(vec3(.2, .16, .11), mix(vec3(.12, .15, .14), vec3(.38, .35, .28), mix(float(.5), tile, near)), step(.4, h(9))), lid: N = vec3(.36, .33, .27);
    const c: N = mix(mix(walls, mix(ground, lid, step(0, way.y)), isLevel), back, isBack).toVar(), glow: N = float(0).toVar(), best: N = t.toVar();
    // the furniture, half of the time the other way round
    const turned: N = step(.5, h(10)).mul(shop.oneMinus()), long: N = mix(float(1), size.x.div(2.6), step(size.x, 2.6));
    for (let i = 0; i < 4; i++) {
      const at: N = AT.element(kind.mul(4).add(i)), its: N = SIZE.element(kind.mul(4).add(i)), half: N = vec3(at.w.mul(long), its.x, its.y).mul(.5), x: N = clamp(mix(at.x, at.x.oneMinus(), turned).mul(size.x), half.x, max(half.x, size.x.sub(half.x))), m: N = vec3(lo.x.add(x), lo.y.add(at.y).add(half.y), clamp(at.z.mul(size.z), half.z.add(.05), size.z.sub(half.z)));
      const a: N = m.sub(half).sub(from).mul(inv), b: N = m.add(half).sub(from).mul(inv), first: N = min(a, b).toVar(), last: N = max(a, b), tn: N = max(first.x, max(first.y, first.z)).toVar(), tf: N = min(last.x, min(last.y, last.z)), hit: N = step(tn, tf).mul(step(0, tn)).mul(step(tn, best)).toVar();
      const side: N = step(first.y.max(first.z), first.x), top: N = step(first.x.max(first.z), first.y).mul(side.oneMinus()), face: N = mix(mix(vec3(0, 0, -1), vec3(0, step(0, way.y).mul(-2).add(1), 0), top), vec3(step(0, way.x).mul(-2).add(1), 0, 0), side);
      // (a rail along its upper edge and a few upright joints, or it is a block)
      const p: N = from.add(way.mul(tn)), edge: N = step(m.y.add(half.y).sub(p.y), .035).mul(top.oneMinus()), joint: N = step(fract(p.x.div(.45)), .035).mul(top.oneMinus()).mul(side.oneMinus()).mul(step(.6, half.y.mul(2))), tint: N = TINT.element(its.z.toInt()).xyz.mul(h(20 + i).mul(.5).add(.75)).mul(edge.mul(.45).add(1)).mul(joint.mul(near).mul(.6).oneMinus());
      best.assign(mix(best, tn, hit)); c.assign(mix(c, tint, hit)); n.assign(mix(n, face, hit)); glow.assign(mix(glow, its.w, hit));
    }
    // the lamp and its light: a bulb in most rooms, a tube in one of four; and what stands in a corner is darker
    const p: N = from.add(way.mul(best)).toVar(), lamp: N = vec3(lo.x.add(size.x.mul(h(11).mul(.4).add(.3))), hi.y.sub(.32), size.z.mul(h(12).mul(.3).add(.35))), to: N = lamp.sub(p), d2: N = dot(to, to), falls: N = max(dot(n, normalize(to)), 0).mul(.75).add(.25);
    const inner: N = min(min(p.x.sub(lo.x), hi.x.sub(p.x)), min(p.y.sub(lo.y), size.z.sub(p.z))), corner: N = smoothstep(-.1, .45, inner).mul(.45).add(.55), light: N = float(2.1).div(d2.add(.75)).mul(falls).mul(corner).add(.05).toVar();
    const seen: N = c.mul(light).add(c.mul(glow).mul(1.6)).toVar();
    // whoever is at home: dark before the lit wall, standing or, a little lower, at the table
    const tp: N = size.z.mul(h(13).mul(.35).add(.35)).div(max(way.z, .05)), body: N = from.add(way.mul(tp)), fx: N = abs(body.x.sub(lo.x).sub(size.x.mul(h(14).mul(.5).add(.25)))), fy: N = body.y.sub(lo.y).add(step(.6, h(15)).mul(.42)), hx: N = fx.div(.095), hy: N = fy.sub(1.56).div(.125);
    const man: N = max(step(hx.mul(hx).add(hy.mul(hy)), 1), step(fx, mix(float(.16), float(.225), smoothstep(.85, 1.3, fy)).mul(smoothstep(1.46, 1.34, fy)))).mul(step(tp, best)).mul(home);
    seen.assign(mix(seen, mix(vec3(.07, .055, .05), wash.mul(.22), step(.5, h(16)).mul(step(fy, 1.4))), man));
    const tl: N = lamp.z.div(max(way.z, .05)), l: N = from.add(way.mul(tl)).sub(lamp), tube: N = step(.75, h(17)), bulb: N = max(step(dot(l.xy, l.xy), .0045).mul(tube.oneMinus()), step(abs(l.x), .55).mul(step(abs(l.y), .022)).mul(tube)).mul(step(tl, best)).mul(man.oneMinus());
    return mix(seen, vec3(2.6), bulb);
  })();
  return { seen: out, near };
}
