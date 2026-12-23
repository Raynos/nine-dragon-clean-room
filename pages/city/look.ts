// How the city is drawn until its real look comes: every part in the colour its designer gave it, and a plain hint of what it is made of:
// boards in concrete, joints in paving, ribs in tin, rock with moss, and windows in the walls of homes. In one home of three somebody has
// a light on, always the same ones; shops, signs and lanterns shine. No lamps: what they throw is in day.ts.
//
// Fifty years of rain lie on all of it (`worn`): stains, runs down the walls, rust on metal, coolers and cages at the windows, scrub and bare earth on the rock.
//
// Cost: one material for everything, so as many draws as the plain look; three reads of the one noise picture (src/look/noise.ts) a dot, and one of the letters.
import * as THREE from 'three/webgpu';
import { abs, attribute, color, float, floor, fract, fwidth, hash, luminance, max, mix, normalWorld, positionWorld, select, smoothstep, step, texture, uniformArray, vec2, vec3 } from 'three/tsl';
import { bakeNoise } from '../../src/look/noise';
import { letters } from './letters';

/** without colours in the file: floors, walls, two that only tests have, and bare rock (the order of src/page/cells.ts, TONES, and the ground after them) */
const HEX = [0xa9a69c, 0x9f9b92, 0x7fae86, 0xb5705f, 0x8b8f7c];
/** all colours a little lighter than the designer's: his light is a lamp's, here it is the sky's */
const LIFT = 1.2;
/** the share of homes with a light on by evening, and how many of those have a cool one */
const HOME = 0.34, COOL = 0.16;
type F = THREE.Node<'float'>; type V = THREE.Node<'vec3'>;

/** a line where `at` is a whole number, `wide` of it; from far off it fades out before it flickers. 0 none, 1 on it */
const line = (at: F, wide: number): F => { const w = fwidth(at) as unknown as F, off = abs(fract(at.sub(0.5)).sub(0.5)) as unknown as F; return smoothstep(float(wide).mul(0.5), w.add(wide * 0.5), off).oneMinus().mul(smoothstep(0.12, 0.5, w).oneMinus()) as unknown as F; };

/** `lit`: how strongly all that shines does so, 0 to 1 */
export function cityWalls(palette: readonly number[] | undefined, lit: THREE.Node): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.88, metalness: 0 }), n = abs(normalWorld), p = positionWorld, t = attribute<'vec4'>('tone', 'vec4').mul(255), as = floor(t.x.add(0.5)) as unknown as F;
  const flat = n.y.greaterThan(0.6), along = select(n.x.greaterThan(n.z), p.z, p.x) as unknown as F, is = (surface: number) => as.equal(16 + surface);
  // what the rain and the years left: broad stains, smaller ones, and what runs down a wall (0 none, 1 all)
  const noise = bakeNoise(), on = select(flat, p.xz, vec2(along, p.y)), askew = vec2(on.x.mul(0.81).sub(on.y.mul(0.59)), on.x.mul(0.59).add(on.y.mul(0.81))), big = texture(noise, askew.mul(0.021)), mid = texture(noise, askew.mul(0.13).add(vec2(0.31, 0.17)));
  const stain = smoothstep(0.4, 0.68, big.r.mul(0.6).add(mid.r.mul(0.4))) as unknown as F, patch = smoothstep(0.5, 0.6, big.g.mul(0.7).add(mid.g.mul(0.3))) as unknown as F, runs = smoothstep(0.5, 0.85, texture(noise, vec2(along.mul(0.053).add(mid.g.mul(0.012)), p.y.mul(0.011))).b).mul(smoothstep(0.42, 0.62, mix(big.g, mid.r, 0.45))).mul(select(flat, float(0), float(1))) as unknown as F;
  const worn = (v: V): V => v.mul(mix(vec3(1.06, 1.05, 1.03), vec3(0.6, 0.6, 0.56), stain)).mul(runs.mul(0.42).oneMinus()).mul(mid.a.mul(0.16).add(0.92)) as unknown as V;
  let c = color(HEX[0]) as unknown as V; for (let i = 1; i < HEX.length; i++) c = select(as.greaterThan(i - 0.5), color(HEX[i]), c) as unknown as V;
  if (palette) {
    const paints = uniformArray(palette.map((v) => new THREE.Vector3(...[v >> 16, (v >> 8) & 255, v & 255].map((x) => Math.min(0.85, (x / 255) ** 2 * LIFT)))), 'vec3');
    const paint = paints.element(floor(t.y.add(0.5)).toInt()) as unknown as V, home = as.greaterThan(63.5);
    // homes: storeys of 3 m, and a window to every 2.9 m or so of wall. Its number along the wall comes with the corner
    const up = p.y.div(3).sub(as.sub(64).div(12)) as unknown as F, storey = floor(up), high = fract(up).mul(3), un = floor(t.z), across = fract(t.z) as unknown as F, own = floor(t.w.add(0.5)), dice = hash(un.add(storey.mul(17)).add(own.mul(31))) as unknown as F;
    const soft = max(fwidth(p.y), 0.02) as unknown as F, side = (fwidth(t.z) as unknown as F).max(0.004), box = (x: F, a: number, b: number, w: F): F => smoothstep(float(a).sub(w), float(a).add(w), x).mul(smoothstep(float(b).sub(w), float(b).add(w), x).oneMinus()) as unknown as F;
    const glass = box(across, 0.2, 0.8, side).mul(box(high as unknown as F, 0.95, 2.5, soft)).mul(step(0.12, dice)), bar = max(box(across, 0.485, 0.515, side), box(high as unknown as F, 1.95, 2.02, soft)), slab = smoothstep(float(0.2), float(0.2).add(soft), high).oneMinus();
    // each house in its own lime wash, and where that has come off, the grey under it
    const wash = fract(own.mul(0.618)) as unknown as F, hueOf = select(wash.lessThan(0.22), vec3(1.05, 0.86, 0.6), select(wash.lessThan(0.4), vec3(0.72, 0.92, 0.84), select(wash.lessThan(0.55), vec3(1.05, 0.74, 0.64), select(wash.lessThan(0.7), vec3(0.78, 0.86, 0.98), vec3(1, 0.97, 0.88)))));
    const plaster = worn(mix(paint.mul(hueOf), vec3(0.2, 0.195, 0.18), patch.mul(0.55)) as unknown as V);
    // at some windows a cooler under the sill with its drip, at some a cage of flat iron before the glass
    const kindOf = hash(dice.mul(613).add(3)) as unknown as F, wall0 = select(flat, float(0), float(1)), cools = step(0.62, kindOf).mul(wall0), caged = step(kindOf, 0.3).mul(wall0), cooler = box(across, 0.5, 0.78, side).mul(box(high as unknown as F, 0.42, 0.86, soft)).mul(cools), grille = line((high as unknown as F).div(0.07) as unknown as F, 0.4).mul(box(across, 0.52, 0.68, side));
    const drip = box(across, 0.55, 0.72, side.add(0.03) as unknown as F).mul(box(high as unknown as F, 0, 0.42, soft)).mul(cools), sill = box(across, 0.17, 0.83, side).mul(box(high as unknown as F, 0.87, 0.95, soft)), under = box(across, 0.2, 0.8, side.add(0.04) as unknown as F).mul(smoothstep(0.05, 0.87, high)).mul(step(high, 0.87)), hood = box(across, 0.15, 0.85, side).mul(box(high as unknown as F, 2.5, 2.6, soft));
    const iron = max(line(across.div(0.075) as unknown as F, 0.2), line((high as unknown as F).div(0.38) as unknown as F, 0.09)).mul(box(across, 0.18, 0.82, side)).mul(box(high as unknown as F, 0.93, 2.52, soft)).mul(caged) as unknown as F;
    const pane = mix(vec3(0.03, 0.04, 0.05), vec3(0.1, 0.12, 0.13), hash(dice.mul(97)));
    const bare = plaster.mul(under.mul(0.3).oneMinus()).mul(drip.mul(0.4).oneMinus()), trimmed = mix(mix(bare, plaster.mul(0.62), slab), mix(plaster.mul(1.12), plaster.mul(0.45), hood), max(sill, hood));
    const glazed = mix(trimmed, mix(pane, plaster.mul(0.7), bar), glass), wall = mix(mix(glazed, vec3(0.42, 0.42, 0.38).mul(grille.mul(0.6).oneMinus()).mul(stain.mul(0.4).oneMinus()), cooler), vec3(0.09, 0.06, 0.045), iron.mul(0.85));
    let q = paint.mul(select(is(0), line(p.y.div(3.2) as unknown as F, 0.016).mul(0.22).oneMinus(), float(1))) as unknown as V;
    q = select(is(2).and(flat), paint.mul(max(line(p.x.div(0.9) as unknown as F, 0.03), line(p.z.div(0.9) as unknown as F, 0.03)).mul(0.25).oneMinus()).mul(hash(floor(p.x.div(0.9)).add(20000).add(floor(p.z.div(0.9)).mul(57))).mul(0.2).add(0.9)), q) as unknown as V;
    q = select(is(3).or(is(22)), paint.mul(line((select(flat, p.x, along) as unknown as F).div(0.5) as unknown as F, 0.3).mul(0.2).oneMinus()), q) as unknown as V;
    // glass in bands, 3.8 m a storey; and paper walls between posts
    q = select(is(9).and(flat.not()), mix(paint, vec3(0.05, 0.07, 0.09), step(0.1, fract(p.y.div(3.8))).mul(line(along.div(1.6) as unknown as F, 0.08).oneMinus()).mul(0.85)), q) as unknown as V;
    q = select(is(11).and(flat.not()), paint.mul(line(along.div(1.5) as unknown as F, 0.08).mul(0.45).oneMinus()), q) as unknown as V;
    // shop fronts: a dark opening under a board
    const u = t.z as unknown as F; q = select(is(8).and(flat.not()), mix(paint, vec3(0.05, 0.04, 0.035), box(u, 0.06, 0.94, side).mul(0.8)), q) as unknown as V;
    // what shines. A home is two windows wide, and its light is its own
    const who = hash(floor(un.div(2)).add(storey.mul(29)).add(own.mul(53)).add(7)) as unknown as F, hue = hash(who.mul(911)) as unknown as F, bright = hash(who.mul(377)), warm = mix(vec3(1, 0.5, 0.2), vec3(1, 0.7, 0.4), bright), lamp = mix(warm, vec3(0.6, 0.85, 1), step(1 - COOL, hue)).mul(bright.mul(1.5).add(0.7));
    const curtain = mix(float(1), float(0.45), step(0.6, hash(dice.mul(41)))), window = lamp.mul(curtain).mul(mix(float(0.5), float(1.25), smoothstep(1, 2.4, high))).mul(glass).mul(bar.oneMinus()).mul(step(1 - HOME, who)).mul(select(flat, float(0), float(1)));
    // a shop: its goods on shelves in warm light, one of five is shut; signs and lanterns in their own colour
    // (closer than about 25 m one sees the shelves, and each thing on them; from further off only the light)
    const fine = (every: number): F => smoothstep(0.7, 0.25, (max(fwidth(along), fwidth(p.y)) as unknown as F).div(every)) as unknown as F, shelf = p.y.div(0.46) as unknown as F, wares = along.div(0.27).add(hash(floor(shelf).add(500)).mul(0.9)).add(2000) as unknown as F, thing = hash(floor(wares).add(floor(shelf).mul(57))) as unknown as F, kind = hash(thing.mul(977)) as unknown as F;
    // (jars, fruit and tins: each as high as it is, round at its ends, in one of six colours; between them the lit back wall, under them the board)
    const tall = thing.mul(0.42).add(0.38), s0 = fract(shelf).sub(0.09).div(tall) as unknown as F, belly = max(abs(s0.mul(2).sub(1)).pow(3).oneMinus(), 0).pow(0.4).mul(0.45), body = step(abs(fract(wares).sub(0.5)), belly).mul(step(0, s0)).mul(step(s0, 1)).mul(step(0.12, kind)), board = step(fract(shelf), 0.08);
    const dye = select(kind.lessThan(0.3), vec3(0.75, 0.16, 0.07), select(kind.lessThan(0.46), vec3(0.85, 0.42, 0.06), select(kind.lessThan(0.6), vec3(0.2, 0.42, 0.14), select(kind.lessThan(0.74), vec3(0.75, 0.62, 0.42), select(kind.lessThan(0.88), vec3(0.3, 0.13, 0.06), vec3(0.12, 0.3, 0.4))))));
    const back = vec3(1, 0.62, 0.32), near = mix(mix(back.mul(0.95), dye.mul(abs(s0.sub(0.6)).mul(-0.7).add(1.05)), body), vec3(0.12, 0.06, 0.03), board), goods = mix(back.mul(0.62), near, fine(0.27)), shop = goods.mul(mix(vec3(1, 0.9, 0.8), vec3(1, 1.05, 1.15), hash(own))).mul(box(u, 0.06, 0.94, side)).mul(step(0.2, hash(own.mul(3.7)))).mul(1.5);
    // A board says a shop's name (letters.ts), its corners say where on it this dot lies (src/page/cells.ts, `onBoard`). Four of ten are dark with letters of glass tube, some of them dead;
    // two are boxes with a lamp inside; the rest are only painted, and shine at no hour
    const say = letters(), no = floor(t.z.div(4)) as unknown as F, U = t.z.sub(no.mul(4)).sub(1).mul(0.5) as unknown as F, form = floor(t.w.div(4)) as unknown as F, W = t.w.sub(form.mul(4)).sub(1).mul(0.5) as unknown as F, tallOne = form.greaterThan(31.5), long = form.sub(select(tallOne, float(32), float(0))).div(6).max(1) as unknown as F;
    const count = select(long.lessThan(1.45), float(1), select(long.lessThan(2.4), float(2), float(4))) as unknown as F, run = select(tallOne, W.oneMinus(), U).clamp(0, 0.999).mul(count) as unknown as F, nth = floor(run), cell = long.div(count), size = cell.min(1).mul(0.84), alongIt = fract(run).sub(0.5).mul(cell).div(size).add(0.5) as unknown as F;
    const lx = select(tallOne, U.sub(0.5).div(size).add(0.5), alongIt) as unknown as F, ly = select(tallOne, alongIt.oneMinus(), W.sub(0.5).div(size).add(0.5)) as unknown as F, onIt = step(0, lx).mul(step(lx, 1)).mul(step(0, ly)).mul(step(ly, 1)).mul(step(0.5, form));
    const ink = texture(say, vec2(float(4).sub(count).add(nth).add(lx).div(4), float(1).sub(no.mod(8).add(ly.oneMinus()).div(8)))).r.mul(onIt) as unknown as F, chance = hash(no.mul(17).add(form)) as unknown as F, tubes = step(chance, 0.42), boxed = step(0.8, chance), dead = step(0.8, hash(no.mul(5).add(nth).add(90)));
    const other = hash(no.mul(3).add(form.mul(7)).add(40)) as unknown as F, tube = select(other.lessThan(0.3), vec3(1, 0.36, 0.08), select(other.lessThan(0.5), vec3(1, 0.1, 0.05), select(other.lessThan(0.62), vec3(0.16, 0.8, 0.62), paint))) as unknown as V, rim = max(max(abs(U.sub(0.5)), abs(W.sub(0.5))).sub(0.46).mul(25), 0).min(1).mul(step(0.5, form)) as unknown as F;
    const plank = mix(mix(paint, vec3(luminance(paint)), 0.55).mul(0.22), vec3(0.055, 0.035, 0.025), hash(no.add(300))) as unknown as V, cream = mix(vec3(0.5, 0.42, 0.28), vec3(0.42, 0.2, 0.07), step(0.5, other)), written = select(tubes.greaterThan(0.5), mix(vec3(0.022, 0.022, 0.026), tube.mul(0.3).add(0.06), ink), select(boxed.greaterThan(0.5), mix(vec3(0.42, 0.36, 0.25), vec3(0.16, 0.02, 0.012), ink), mix(plank, cream, ink)));
    q = select(is(4), mix(written, vec3(0.05, 0.045, 0.04), rim.mul(0.8)), q) as unknown as V;
    const glows = select(tubes.greaterThan(0.5), tube.mul(ink).mul(dead.mul(0.95).oneMinus()).mul(4.2), mix(vec3(1, 0.7, 0.36), vec3(0.16, 0.015, 0.01), ink).mul(boxed).mul(0.55).mul(stain.mul(0.5).oneMinus()).mul(rim.oneMinus())) as unknown as V;
    const shines = select(home, window, select(is(8).and(flat.not()), shop, select(is(4), glows, select(is(13), mix(paint, vec3(1, 0.62, 0.3), 0.4).mul(3.4), select(is(14), paint.mul(0.07), vec3(0)))))) as unknown as V;
    m.emissiveNode = shines.mul(select(home, iron.mul(0.8).oneMinus(), float(1))).mul(lit as F) as unknown as V;
    // metal rusts, the more the thinner its paint; lanterns and shop goods stay as they are
    const metal = is(3).or(is(22)), rust = mix(vec3(0.17, 0.07, 0.03), vec3(0.26, 0.12, 0.05), mid.a), aged = worn(mix(q, rust, select(metal, patch.mul(0.45).add(runs.mul(0.3)), float(0))) as unknown as V), keeps = is(8).or(is(13)).or(is(14));
    c = select(home, select(flat, worn(paint.mul(0.72) as unknown as V), wall), select(as.greaterThan(15.5), select(keeps, q, aged), c)) as unknown as V;
  } else { const a = select(flat, p.xz, vec2(along, p.y)); c = c.mul(max(line(a.x as unknown as F, 0.02), line(a.y as unknown as F, 0.02)).mul(0.28).oneMinus()) as unknown as V; }
  // bare rock in layers, damp where water runs; where it is not steep earth, dry grass and scrub in patches
  const layer = big.r.mul(3).add(p.y.mul(0.55)).add(mid.r.mul(0.9)) as unknown as F, stone = mix(vec3(0.115, 0.11, 0.1), vec3(0.235, 0.215, 0.18), abs(fract(layer).sub(0.5)).mul(2)).mul(mid.a.mul(0.5).add(0.7)).mul(runs.mul(0.25).oneMinus()).mul(stain.mul(0.35).oneMinus());
  const scrub = mix(vec3(0.05, 0.08, 0.035), vec3(0.1, 0.125, 0.045), mid.r), earth = mix(vec3(0.14, 0.105, 0.065), vec3(0.2, 0.17, 0.095), mid.g), ground = mix(earth, scrub, smoothstep(0.4, 0.56, big.r.mul(0.5).add(mid.r.mul(0.5)))), moss = smoothstep(0.45, 0.78, normalWorld.y.add(mid.r.sub(0.5).mul(0.7)));
  c = select(as.equal(4), mix(stone, ground, moss), c) as unknown as V;
  m.colorNode = c;
  return m;
}
