// What the city's fronts are drawn with from some 40 m on (src/fronts/middle.ts makes the mesh): plaster and brick with fifty years of rain on them, things of tin, iron and cloth that stand out of the wall, and glass
// behind which a room is reckoned (room-behind.ts). One material for a whole cell, so one draw; bars, through which one looks, have their own: a material that leaves dots out keeps the chip from
// passing over walls that stand behind others. The light on both is the plain city's.
//
// Cost: three reads of the one noise picture; the room's arithmetic only where there is glass with its light on.
import * as THREE from 'three/webgpu';
import { If, cos as cosine } from 'three/tsl';
import { wallOf, roofTop } from '../../../pages/city/facade';
import { IS, LAMPS, SIGN_LIGHT } from '../../fronts/middle';
import { bakeNoise } from '../noise';
import type { Weather } from '../scans/material';
import { Fn, abs, attribute, cameraPosition, dot, float, floor, fract, fwidth, hash, max, min, mix, normalize, normalWorldGeometry, positionWorld, smoothstep, step, texture, uv, vec2, vec3, vec4 } from '../tsl';
import { roomBehind } from './room-behind';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const cos = cosine as (x: N) => N;
/** lines `wide` of the way from one to the next, and from afar their mean */
const lines = (at: N, wide: number): N => { const w: N = fwidth(at); return mix(smoothstep(float(wide / 2), w.add(wide / 2), abs(fract(at).sub(.5))).oneMinus(), float(wide), smoothstep(.25, .8, w)); };

/** a reckoned room gives back about a seventh of its lamp; today's painted window is a lamp's full strength. So a window is as bright from afar as it was */
const GAIN = 5;

/** What one sees in a pane: `colour` of its glass, curtain and frame by the light outside, and `glow`, what comes from within. The same for a front from afar and from near (glassMaterial), so that a window
 *  doesn't change before one's eyes. `u`, `v`: where on the pane; W, H: its size (m); `which`: its room; `hue`: its lamp; `drawn`: its curtain, 0 to 1; `framed`: a frame and bars are drawn on it */
function behindGlass({ u, v, W, H, which, someone, hue, drawn, seed, lit, n, p, sky, framed }: { u: N; v: N; W: N; H: N; which: N; someone: N; hue: N; drawn: N; seed: N; lit: N; n: N; p: N; sky: Weather; framed: boolean }): { colour: N; glow: N; frame: N } {
  const gx: N = u.mul(W), gy: N = v.mul(H), shop: N = step(7.5, which), wd: N = fwidth(gx).max(.004), hd: N = fwidth(gy).max(.004);
  const parts: N = max(floor(W.div(.8).add(.5)), 1), frame: N = !framed ? float(0) : max(max(smoothstep(float(.045).add(wd), .045, abs(fract(u.mul(parts).add(.5)).sub(.5)).mul(W).div(parts)), smoothstep(float(.05).add(hd), .05, min(gy, H.sub(gy)))), smoothstep(float(.025).add(hd), .025, abs(gy.sub(H.mul(.7)))).mul(shop.oneMinus()));
  const eye: N = normalize(p.sub(cameraPosition)), right: N = normalize(vec3(n.z, 0, n.x.negate()).add(vec3(1e-5, 0, 0))), dir: N = vec3(dot(eye, right), eye.y, max(dot(eye, n).negate(), .03));
  const lamp: N = LAMPS.slice(1).reduce((c: N, l, i) => mix(c, vec3(...l), step(i + .5, hue)), vec3(...LAMPS[0]));
  // (reckoned from some 12 to 60 m; further off its lamp's light, brighter below, with the bars across: a room of three dots is noise, and it was dimmer than the windows the plain city paints)
  const off: N = p.sub(cameraPosition).length(), away: N = smoothstep(48, 62, off), ware: N = step(.42, hash(floor(gx.div(.34)).add(floor(gy.div(.38)).mul(31)).add(floor(seed.mul(9173))))), goods: N = mix(ware.mul(.72).add(.28), float(.7), smoothstep(.12, .3, max(wd, hd))), glowing: N = mix(float(1.15), float(.5), v).mul(mix(float(.8), float(1.1), fract(seed.mul(29)))).mul(mix(float(1), goods.mul(1.15), shop));
  const inside: N = Fn(() => {
    const c: N = vec3(glowing).toVar(); If(lit.greaterThan(.01).and(off.lessThan(62)), () => {
      const spare: N = mix(float(.5), float(.12), shop), lo: N = vec3(spare.negate(), mix(float(-.75), float(-.05), shop), 0), hi: N = vec3(W.add(spare), H.add(mix(float(.45), float(.25), shop)), mix(seed.mul(1.2).add(2.2), float(2.6), shop)); c.assign(mix(roomBehind({ from: vec3(gx, gy, 0), dir, lo, hi, which, seed, dot: max(wd, hd), home: someone }).seen.mul(GAIN).max(glowing.mul(.45)).min(vec3(1.6)), vec3(glowing), away));
    }); return c;
  })();
  const veil: N = step(u, drawn.mul(.8)).mul(step(.25, drawn)).mul(shop.oneMinus()), fold: N = cos(gx.mul(38)).mul(.2).add(.7), cloth: N = mix(vec3(.55, .36, .18), mix(vec3(.45, .14, .09), vec3(.25, .36, .32), step(.5, fract(seed.mul(17)))), step(.4, fract(seed.mul(31)))), shade: N = smoothstep(H, H.sub(.22), gy).mul(.55).add(.45);
  const pane: N = mix(mix(vec3(.02, .025, .032), vec3(.07, .09, .11), v.mul(fract(seed.mul(7)))), cloth.mul(.35), veil).mul(shade), wood: N = mix(vec3(.05, .055, .05), vec3(.16, .15, .13), step(.5, fract(seed.mul(53))));
  // (nobody stands before a home and looks into a room that is only reckoned: from some 13 m on a net curtain takes over, whole at 9. What is behind it still moves a little)
  const net: N = smoothstep(13, 9, off).mul(shop.oneMinus()).mul(veil.oneMinus()).mul(.82), weave: N = cos(gx.mul(29).add(cos(v.mul(3)).mul(1.1))).mul(.16).add(.8), netted: N = vec3(.62, .52, .4).mul(weave).mul(v.mul(-.35).add(1));
  return { colour: mix(pane, wood, frame), frame, glow: mix(mix(inside, netted, net), cloth.mul(fold).mul(.42), veil).mul(lamp).mul(lit.mul(1.8)).mul(frame.oneMinus()).mul(shade).mul(sky.power) };
}

/** Glass by itself, for the fronts one stands before: their frames are real there. A pane's `colour` (shape.ts) says its lamp, its curtain in sevenths and its own number; `room` has 16 more if somebody is in it */
export function glassMaterial(sky: Weather): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0 }), pane: N = attribute('aPane', 'vec4'), own: N = attribute('aTint', 'vec3'), at: N = uv(), code: N = floor(pane.z.add(.5)), someone: N = step(15.5, code), lit: N = pane.w; m.name = 'Fronts, glass';
  const { colour, glow } = behindGlass({ u: at.x, v: at.y, W: pane.x, H: pane.y, which: code.sub(someone.mul(16)), someone, hue: floor(own.x.add(.5)), drawn: own.y.div(7), seed: own.z, lit, n: normalWorldGeometry, p: positionWorld, sky, framed: false });
  m.colorNode = colour; m.emissiveNode = glow; m.roughnessNode = mix(float(.86), float(.3), step(lit, .01)); return m;
}

/** `solid` for all but the bars (IS.bars), `bars` for those alone */
export function middleMaterials(sky: Weather): { solid: THREE.MeshStandardNodeMaterial; bars: THREE.MeshStandardNodeMaterial } {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: .86, metalness: 0, side: THREE.DoubleSide }), open = new THREE.MeshStandardNodeMaterial({ roughness: .86, metalness: 0, side: THREE.DoubleSide, alphaTest: .5 }); m.name = 'Fronts, middle'; open.name = 'Fronts, bars';
  const tone: N = attribute('tone', 'vec4').mul(255), put: N = attribute('aPut', 'vec4'), by: N = attribute('aBy', 'vec4'), kind: N = floor(put.x.mul(255).add(.5)), is = (k: number): N => step(abs(kind.sub(k)), .5), n: N = normalWorldGeometry, p: N = positionWorld, u: N = put.y, v: N = put.z, last: N = put.w;
  const noise = bakeNoise(), level: N = step(.6, abs(n.y)), along: N = mix(p.x, p.z, step(abs(n.z), abs(n.x))), on: N = mix(vec2(along, p.y), p.xz, level), askew: N = vec2(on.x.mul(.81).sub(on.y.mul(.59)), on.x.mul(.59).add(on.y.mul(.81))), big: N = texture(noise, askew.mul(.021)), mid: N = texture(noise, askew.mul(.13).add(vec2(.31, .17))), grit: N = texture(noise, askew.mul(.37).add(vec2(.53, .29)));
  const stain: N = smoothstep(.4, .68, big.r.mul(.6).add(mid.r.mul(.4))), patch: N = smoothstep(.5, .6, big.g.mul(.7).add(mid.g.mul(.3))), runs: N = smoothstep(.5, .85, texture(noise, vec2(along.mul(.053).add(mid.g.mul(.012)), p.y.mul(.011))).b).mul(smoothstep(.42, .62, mix(big.g, mid.r, .45))).mul(level.oneMinus());
  const worn = (c: N): N => c.mul(mix(vec3(1.06, 1.05, 1.03), vec3(.6, .6, .56), stain)).mul(runs.mul(.42).oneMinus()).mul(mid.a.mul(.16).add(.92)).mul(grit.a.mul(.34).add(.8)), dye: N = by.xyz.mul(by.xyz);
  // what only this form can draw goes, bit by bit, before the next one takes over at some 14 m, so that nothing jumps there: bare brick, light on the wall round a window, a sign in its trade's colour
  const afar: N = smoothstep(18, 34, p.sub(cameraPosition).length());
  // the wall, as the plain city's own front has it, without the windows painted there
  const as: N = floor(tone.x.add(.5)), back: N = step(79.5, as), tall: N = mix(float(3), float(3.2), back), floors: N = p.y.div(tall).sub(mix(as.sub(64).div(12), float(0), back)), no: N = floor(tone.z.add(.5)), own: N = floor(tone.w.add(.5)), across: N = tone.y.div(255);
  const wall: N = wallOf({ no, across, storey: floor(floors), high: fract(floors).mul(tall), tall, own, side: max(fwidth(across), .004), soft: max(fwidth(p.y), .02), paint: dye, patch: patch.mul(afar), along, near: float(.35) });
  // (only where there is one: a triangle is all roof or none of it)
  const roof: N = Fn(() => { const c: N = vec3(0).toVar(), a: N = vec4(p, own).toVar(), b: N = vec4(stain, mid.r, fwidth(p.xz)).toVar(), d: N = dye.toVar(); If(is(IS.top).greaterThan(.5), () => { c.assign(roofTop({ at: a.xz, own: a.w, base: d, stain: b.x, trod: b.y, y: a.y, soft: b.z.add(b.w), covers: b.zw })); }); return c; })();
  // things on it: bars let one look through, ribs and stripes run up or across, tin rusts
  const wide: N = tone.x.div(40), high: N = tone.y.div(40), x: N = u.mul(wide), y: N = v.mul(high), bar: N = max(max(lines(x.div(.13), .2), lines(y.div(.5), .07)), max(step(abs(u.sub(.5)), .5).mul(step(high.sub(.05), y)), step(y, .04))), rib: N = lines(y.div(.11), .36), stripe: N = step(.5, fract(x.div(.5)));
  const rusty: N = mix(dye, mix(vec3(.15, .06, .025), vec3(.22, .1, .045), mid.a), patch.mul(.28).add(runs.mul(.2))), thing: N = mix(mix(rusty, dye.mul(rib.mul(.55).oneMinus()), is(IS.ribs)), mix(dye, vec3(.5, .47, .4), stripe), is(IS.stripes));
  // glass: a frame, panes, a curtain in cloth, and the room
  const W: N = by.x.mul(255 / 40), H: N = by.y.mul(255 / 40), code: N = floor(by.z.mul(255).add(.5)), someone: N = step(15.5, code), which: N = code.sub(someone.mul(16)), last2: N = floor(by.w.mul(255).add(.5)), hue: N = floor(last2.div(8)), drawn: N = last2.sub(hue.mul(8)).div(7), seed: N = fract(tone.x.mul(.00392).add(tone.y.mul(.6180)).add(.37)), glass: N = is(IS.glass), lit: N = last.mul(glass);
  const seen = behindGlass({ u, v, W, H, which, someone, hue, drawn, seed, lit, n, p, sky, framed: true }), frame = seen.frame;
  const all: N = worn(mix(mix(thing, wall, is(IS.wall)), roof, is(IS.top))).mul(last), colour: N = mix(all, seen.colour, glass), glows: N = is(IS.glows);
  const which2: N = floor(by.w.mul(255).add(.5)), real: N = SIGN_LIGHT.reduce((q: N, c, i) => mix(q, vec3(...c), step(abs(which2.sub(i + 1)), .5)), dye), sign: N = mix(mix(dye, real.mul(step(abs(u.sub(.5)).mul(2), tone.w.div(255)).mul(.96).add(.04)), step(.5, which2)), dye, afar);
  m.colorNode = mix(colour, sign.mul(.4), glows); m.roughnessNode = mix(float(.86), float(.3), glass.mul(frame.oneMinus()).mul(step(lit, .01)));
  // (warm light round a lit window: strongest beside and below it, gone where the next bay begins, so no seam shows)
  const spilt: N = wall.mul(vec3(1, .46, .15)).mul(by.w).mul(u.mul(u.oneMinus()).mul(4).pow(1.6)).mul(v.mul(v.oneMinus()).mul(4).pow(1.3)).mul(is(IS.wall)).mul(afar).mul(3.2).mul(sky.power);
  m.emissiveNode = seen.glow.add(sign.mul(last).mul(glows).mul(4).mul(sky.power)).add(spilt);
  open.colorNode = worn(rusty).mul(last); open.opacityNode = bar; return { solid: m, bars: open };
}
