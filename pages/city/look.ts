// How the city is drawn until its real look comes: every part in the colour its designer gave it, and a plain hint of what it is made of:
// boards in concrete, joints in paving, ribs in tin, rock with moss, and windows in the walls of homes. In one home of three somebody has
// a light on, always the same ones; shops, signs and lanterns shine. No lamps: what they throw is in day.ts.
//
// Fifty years of rain lie on all of it (`worn`): stains, runs down the walls, rust on metal, coolers and cages at the windows, scrub and bare earth on the rock.
//
// Cost: one material for everything, so as many draws as the plain look; five reads of the one noise picture (src/look/noise.ts) a dot, and one of the letters.
import * as THREE from 'three/webgpu';
import { abs, attribute, cameraPosition, color, float, floor, fract, fwidth, hash, luminance, max, mix, normalWorld, positionWorld, select, smoothstep, step, texture, vec2, vec3 } from 'three/tsl';
import { commonList } from '../../src/look/common';
import { bakeNoise } from '../../src/look/noise';
import { bayOf, digitAt, lampOf, shopFront } from './fronts';
import { ROWS, letters } from './letters';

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
  // (and what one sees only from close by: grit, pores, small stones. Gone from 45 m on)
  const close = smoothstep(45, 6, p.sub(cameraPosition as unknown as V).length()) as unknown as F, grit = texture(noise, askew.mul(0.37).add(vec2(0.53, 0.29))), by = smoothstep(18, 4, p.sub(cameraPosition as unknown as V).length()) as unknown as F, fine = texture(noise, askew.mul(1.9).add(vec2(0.17, 0.71))), pores = mix(float(1), grit.a.mul(0.34).add(0.8), close).mul(mix(float(1), fine.a.mul(0.3).add(fine.r.mul(0.36)).add(0.68), by)) as unknown as F;
  const stain = smoothstep(0.4, 0.68, big.r.mul(0.6).add(mid.r.mul(0.4)).add(grit.g.sub(0.5).mul(close).add(fine.r.sub(0.5).mul(by)).mul(0.2))) as unknown as F, /* (close by, paint and lime come off in flakes with an edge: they were soft clouds, like a picture out of focus) */ flake = grit.r.sub(0.5).mul(close).add(fine.r.sub(0.5).mul(by).mul(0.8)) as unknown as F, patch = smoothstep(mix(float(0.5), float(0.545), close), mix(float(0.6), float(0.555), close), big.g.mul(0.7).add(mid.g.mul(0.3)).add(flake.mul(0.16))) as unknown as F, runs = smoothstep(0.5, 0.85, texture(noise, vec2(along.mul(0.053).add(mid.g.mul(0.012)), p.y.mul(0.011))).b).mul(smoothstep(0.42, 0.62, mix(big.g, mid.r, 0.45))).mul(select(flat, float(0), float(1))) as unknown as F;
  const worn = (v: V): V => v.mul(mix(vec3(1.06, 1.05, 1.03), vec3(0.6, 0.6, 0.56), stain)).mul(runs.mul(0.42).oneMinus()).mul(mid.a.mul(0.16).add(0.92)).mul(pores) as unknown as V;
  let c = color(HEX[0]) as unknown as V; for (let i = 1; i < HEX.length; i++) c = select(as.greaterThan(i - 0.5), color(HEX[i]), c) as unknown as V;
  if (palette) {
    const paints = commonList(palette.map((v) => new THREE.Vector3(...[v >> 16, (v >> 8) & 255, v & 255].map((x) => Math.min(0.85, (x / 255) ** 2 * LIFT)))), 'vec3');
    const paint = paints.element(floor(t.y.add(0.5)).toInt()) as unknown as V, home = as.greaterThan(63.5).and(as.lessThan(79.5)), back = as.greaterThan(79.5);
    // homes: storeys of 3 m, and a window to every 2.9 m or so of wall. Its number along the wall comes with the corner
    const up = p.y.div(3).sub(as.sub(64).div(12)) as unknown as F, storey = floor(up), high = fract(up).mul(3), un = floor(t.z), across = fract(t.z) as unknown as F, own = floor(t.w.add(0.5)), dice = hash(un.add(storey.mul(17)).add(own.mul(31))) as unknown as F;
    const soft = max(fwidth(p.y), 0.02) as unknown as F, side = (fwidth(t.z) as unknown as F).max(0.004), box = (x: F, a: number, b: number, w: F): F => smoothstep(float(a).sub(w), float(a).add(w), x).mul(smoothstep(float(b).sub(w), float(b).add(w), x).oneMinus()) as unknown as F;
    const glass = box(across, 0.2, 0.8, side).mul(box(high as unknown as F, 0.95, 2.5, soft)).mul(step(0.12, dice)), bar = max(box(across, 0.485, 0.515, side), box(high as unknown as F, 1.95, 2.02, soft)), slab = smoothstep(float(0.2), float(0.2).add(soft), high).oneMinus();
    // each house in its own lime wash, some darker than their neighbours, and where that has come off, the grey under it
    const wash = fract(own.mul(0.618)) as unknown as F, hueOf = select(wash.lessThan(0.22), vec3(1.05, 0.86, 0.6), select(wash.lessThan(0.4), vec3(0.72, 0.92, 0.84), select(wash.lessThan(0.55), vec3(1.05, 0.74, 0.64), select(wash.lessThan(0.7), vec3(0.78, 0.86, 0.98), vec3(1, 0.97, 0.88)))));
    const plaster = worn(mix(paint.mul(hueOf).mul(hash(own.mul(7).add(11)).mul(0.42).add(0.66)), vec3(0.2, 0.195, 0.18), patch.mul(0.55)) as unknown as V);
    // at some windows a cooler under the sill with its drip, at some a cage of flat iron before the glass
    const kindOf = hash(dice.mul(613).add(3)) as unknown as F, wall0 = select(flat, float(0), float(1)), cools = step(0.62, kindOf).mul(wall0), caged = step(kindOf, 0.3).mul(wall0), cooler = box(across, 0.5, 0.78, side).mul(box(high as unknown as F, 0.42, 0.86, soft)).mul(cools), grille = line((high as unknown as F).div(0.07) as unknown as F, 0.4).mul(box(across, 0.52, 0.68, side));
    const drip = box(across, 0.55, 0.72, side.add(0.03) as unknown as F).mul(box(high as unknown as F, 0, 0.42, soft)).mul(cools), sill = box(across, 0.17, 0.83, side).mul(box(high as unknown as F, 0.87, 0.95, soft)), under = box(across, 0.2, 0.8, side.add(0.04) as unknown as F).mul(smoothstep(0.05, 0.87, high)).mul(step(high, 0.87)), hood = box(across, 0.15, 0.85, side).mul(box(high as unknown as F, 2.5, 2.6, soft));
    const iron = max(line(across.div(0.075) as unknown as F, 0.2), line((high as unknown as F).div(0.38) as unknown as F, 0.09)).mul(box(across, 0.18, 0.82, side)).mul(box(high as unknown as F, 0.93, 2.52, soft)).mul(caged) as unknown as F;
    const pane = mix(vec3(0.03, 0.04, 0.05), vec3(0.1, 0.12, 0.13), hash(dice.mul(97)));
    const bare = plaster.mul(under.mul(0.3).oneMinus()).mul(drip.mul(0.4).oneMinus()), trimmed = mix(mix(bare, plaster.mul(0.62), slab), mix(plaster.mul(1.12), plaster.mul(0.45), hood), max(sill, hood));
    const glazed = mix(trimmed, mix(pane, plaster.mul(0.7), bar), glass), wall = mix(mix(glazed, vec3(0.42, 0.42, 0.38).mul(grille.mul(0.6).oneMinus()).mul(stain.mul(0.4).oneMinus()), cooler), vec3(0.09, 0.06, 0.045), iron.mul(0.85));
    let q = paint.mul(select(is(0).or(back), line(p.y.div(3.2) as unknown as F, 0.016).mul(0.22).oneMinus(), float(1))) as unknown as V;
    q = select(is(2).and(flat), paint.mul(max(line(p.x.div(0.9) as unknown as F, 0.03), line(p.z.div(0.9) as unknown as F, 0.03)).mul(0.25).oneMinus()).mul(hash(floor(p.x.div(0.9)).add(20000).add(floor(p.z.div(0.9)).mul(57))).mul(0.2).add(0.9)), q) as unknown as V;
    q = select(is(3).or(is(22)), paint.mul(line((select(flat, p.x, along) as unknown as F).div(0.5) as unknown as F, 0.3).mul(0.2).oneMinus()), q) as unknown as V;
    // glass in bands, 3.8 m a storey; and paper walls between posts. From far off the frames go dark and sink into the glass: a bright grid stood before all that was near. One office of eight still works
    const afar = smoothstep(40, 220, p.sub(cameraPosition as unknown as V).length()) as unknown as F, frames = step(0.1, fract(p.y.div(3.8))).mul(line(along.div(1.6) as unknown as F, 0.08).oneMinus()) as unknown as F;
    q = select(is(9).and(flat.not()), mix(paint.mul(afar.mul(0.55).oneMinus()), vec3(0.05, 0.07, 0.09), mix(frames, float(0.95), afar.mul(0.6)).mul(0.88)), q) as unknown as V;
    const desk = hash(floor(along.div(3.2)).add(9000).add(floor(p.y.div(3.8)).mul(37)).add(own.mul(13))) as unknown as F, office = step(0.88, desk).mul(frames).mul(select(is(9).and(flat.not()), float(1), float(0)));
    // a back wall: small windows in uneven rows, bars before them, a sill and what the rain has drawn under it; one of three is lit, a few of those cold
    const rise = fract(p.y.div(3.2)).mul(3.2) as unknown as F, cellar = hash(un.add(floor(p.y.div(3.2)).mul(23)).add(own.mul(41)).add(500)) as unknown as F, has = step(cellar, mix(float(0.18), float(0.62), step(0.45, hash(floor(p.y.div(9.6)).add(own.mul(3)).add(floor(un.div(4)).mul(19)).add(700))))).mul(wall0).mul(select(back, float(1), float(0))) as unknown as F;
    // (in every second band of storeys they are half as wide again and taller: from across a gorge the small ones alone were specks)
    const wideIt = step(0.2, hash(floor(p.y.div(12.8)).add(own.mul(5)).add(300))) as unknown as F, W0 = mix(float(0.27), float(0.432), wideIt) as unknown as F, low = mix(float(1.3), float(0.9), wideIt) as unknown as F, within = (x: F, a: F | number, b: F | number, w: F): F => smoothstep(float(a as F).sub(w), float(a as F).add(w), x).mul(smoothstep(float(b as F).sub(w), float(b as F).add(w), x).oneMinus()) as unknown as F;
    const slot = hash(un.add(own.mul(11)).add(1300)).mul(0.24).add(0.14) as unknown as F, over = across.sub(slot) as unknown as F, hole = within(over, 0, W0, side).mul(within(rise, low, 2.35, soft)).mul(has) as unknown as F, bars = max(line(over.div(0.054) as unknown as F, 0.26), box(rise, 1.72, 1.77, soft)).mul(hole) as unknown as F;
    const ledge = within(over, -0.03, W0.add(0.03) as unknown as F, side).mul(within(rise, low.sub(0.1) as unknown as F, low, soft)).mul(has), wept = within(over, 0.02, W0.sub(0.02) as unknown as F, side.add(0.03) as unknown as F).mul(smoothstep(0, 1.2, rise)).mul(step(rise, low.sub(0.1))).mul(has), burns = hash(cellar.mul(219)) as unknown as F, glow = mix(vec3(1, 0.52, 0.2), vec3(0.5, 0.78, 1), step(0.92, burns)).mul(step(0.66, burns)) as unknown as V;
    // (a wall as wide as a street was one grey sheet with specks on it: so it is houses side by side, four to six windows wide, each in its own old wash, with a pipe between two and a course at every floor)
    const plots = t.z.add(own.mul(1.7)).div(5) as unknown as F, plot = hash(floor(plots).add(own.mul(29)).add(1700)) as unknown as F, pipe = line(plots, 0.028), course = box(rise, 0, 0.16, soft), tinted = mix(vec3(0.8, 0.8, 0.84), mix(vec3(1.12, 0.96, 0.78), vec3(0.84, 1, 0.94), step(0.6, plot)), step(0.3, plot)).mul(hash(plot.mul(317)).mul(0.5).add(0.68));
    q = select(back.and(flat.not()), q.mul(tinted).mul(course.mul(0.3).oneMinus()).mul(pipe.mul(0.6).oneMinus()), q) as unknown as V;
    q = select(back, mix(mix(q.mul(wept.mul(0.38).oneMinus()), q.mul(1.25), ledge), vec3(0.03, 0.035, 0.045), hole), q) as unknown as V;
    q = select(is(11).and(flat.not()), paint.mul(line(along.div(1.5) as unknown as F, 0.08).mul(0.45).oneMinus()), q) as unknown as V;
    // what shines. A home is two windows wide, and its light is its own
    const who = hash(floor(un.div(2)).add(storey.mul(29)).add(own.mul(53)).add(7)) as unknown as F, hue = hash(who.mul(911)) as unknown as F, bright = hash(who.mul(377)), warm = mix(vec3(1, 0.5, 0.2), vec3(1, 0.7, 0.4), bright), lamp = mix(warm, vec3(0.6, 0.85, 1), step(1 - COOL, hue)).mul(bright.mul(1.5).add(0.7));
    const curtain = mix(float(1), float(0.45), step(0.6, hash(dice.mul(41)))), window = lamp.mul(curtain).mul(mix(float(0.5), float(1.25), smoothstep(1, 2.4, high))).mul(glass).mul(bar.oneMinus()).mul(step(1 - HOME, who)).mul(select(flat, float(0), float(1)));
    // A board says a shop's name (letters.ts), its corners say where on it this dot lies (src/page/cells.ts, `onBoard`). Four of ten are dark with letters of glass tube, some of them dead;
    // two are boxes with a lamp inside; the rest are only painted, and shine at no hour
    const say = letters(), no = floor(t.z.div(4)) as unknown as F, U = t.z.sub(no.mul(4)).sub(1).mul(0.5) as unknown as F, form = floor(t.w.div(4)) as unknown as F, W = t.w.sub(form.mul(4)).sub(1).mul(0.5) as unknown as F, tallOne = form.greaterThan(31.5), long = form.sub(select(tallOne, float(32), float(0))).div(6).max(1) as unknown as F;
    const count = select(long.lessThan(1.45), float(1), select(long.lessThan(2.4), float(2), float(4))) as unknown as F, run = select(tallOne, W.oneMinus(), U).clamp(0, 0.999).mul(count) as unknown as F, nth = floor(run), cell = long.div(count), size = cell.min(1).mul(0.84), alongIt = fract(run).sub(0.5).mul(cell).div(size).add(0.5) as unknown as F;
    const lx = select(tallOne, U.sub(0.5).div(size).add(0.5), alongIt) as unknown as F, ly = select(tallOne, alongIt.oneMinus(), W.sub(0.5).div(size).add(0.5)) as unknown as F, onIt = step(0, lx).mul(step(lx, 1)).mul(step(0, ly)).mul(step(ly, 1)).mul(step(0.5, form));
    // (the sheet is read once: for a board's name, or on a front for the digit painted there)
    const front = { on: select(is(8).and(flat.not()).and(form.greaterThan(0.5)).and(form.lessThan(31.5)), float(1), float(0)), U, W, long, no }, bay = bayOf(front), digit = digitAt(bay), shop = is(8);
    const ink = texture(say, select(shop, vec2(digit.which.mod(4).add(digit.x).div(4), float(1).sub(floor(digit.which.div(4)).add(8).add(digit.y.oneMinus()).div(ROWS))), vec2(float(4).sub(count).add(nth).add(lx).div(4), float(1).sub(no.mod(8).add(ly.oneMinus()).div(ROWS))))).r.mul(select(shop, digit.on, onIt)) as unknown as F, chance = hash(no.mul(17).add(form)) as unknown as F, tubes = step(chance, 0.42), boxed = step(0.8, chance), dead = step(0.8, hash(no.mul(5).add(nth).add(90)));
    const other = hash(no.mul(3).add(form.mul(7)).add(40)) as unknown as F, tube = select(other.lessThan(0.3), vec3(1, 0.36, 0.08), select(other.lessThan(0.5), vec3(1, 0.1, 0.05), select(other.lessThan(0.62), vec3(0.16, 0.8, 0.62), paint))) as unknown as V, rim = max(max(abs(U.sub(0.5)), abs(W.sub(0.5))).sub(0.46).mul(25), 0).min(1).mul(step(0.5, form)) as unknown as F;
    const plank = mix(mix(paint, vec3(luminance(paint)), 0.55).mul(0.22), vec3(0.055, 0.035, 0.025), hash(no.add(300))) as unknown as V, cream = mix(vec3(0.5, 0.42, 0.28), vec3(0.42, 0.2, 0.07), step(0.5, other)), written = select(tubes.greaterThan(0.5), mix(vec3(0.022, 0.022, 0.026), tube.mul(0.3).add(0.06), ink), select(boxed.greaterThan(0.5), mix(vec3(0.42, 0.36, 0.25), vec3(0.16, 0.02, 0.012), ink), mix(plank, cream, ink)));
    q = select(is(4), mix(written, vec3(0.05, 0.045, 0.04), rim.mul(0.8)), q) as unknown as V;
    const inside = shopFront(front, bay, paint, ink, stain, mid.r.mul(0.6).add(big.g.mul(0.4)), max(fwidth(along), fwidth(p.y))), room = inside.xyz as unknown as V, lampOn = inside.w as unknown as F;
    q = select(shop, room.mul(select(lampOn.greaterThan(0), float(0.25), float(1))), q) as unknown as V;
    const glows = select(tubes.greaterThan(0.5), tube.mul(ink).mul(dead.mul(0.95).oneMinus()).mul(4.2), mix(vec3(1, 0.7, 0.36), vec3(0.16, 0.015, 0.01), ink).mul(boxed).mul(0.55).mul(stain.mul(0.5).oneMinus()).mul(rim.oneMinus())) as unknown as V;
    const shines = select(home, window, select(back, glow.mul(hole).mul(bars.mul(0.85).oneMinus()).mul(1.1), select(is(9), lamp.mul(office).mul(0.55), select(shop, room.mul(lampOn).mul(lampOf(bay.id)).mul(4.2), select(is(4), glows, select(is(13), mix(paint, vec3(1, 0.62, 0.3), 0.4).mul(3.4), select(is(14), paint.mul(0.07), vec3(0)))))))) as unknown as V;
    m.emissiveNode = shines.mul(select(home, iron.mul(0.8).oneMinus(), float(1))).mul(lit as F) as unknown as V;
    // metal rusts, the more the thinner its paint; lanterns and shop goods stay as they are
    const metal = is(3).or(is(22)), rust = mix(vec3(0.17, 0.07, 0.03), vec3(0.26, 0.12, 0.05), mid.a), aged = worn(mix(q, rust, select(metal, patch.mul(0.45).add(runs.mul(0.3)), float(0))) as unknown as V), keeps = shop.or(is(13)).or(is(14));
    c = select(home, select(flat, worn(paint.mul(0.72) as unknown as V), wall), select(as.greaterThan(15.5), select(keeps, q, aged), c)) as unknown as V;
  } else { const a = select(flat, p.xz, vec2(along, p.y)); c = c.mul(max(line(a.x as unknown as F, 0.02), line(a.y as unknown as F, 0.02)).mul(0.28).oneMinus()) as unknown as V; }
  // bare rock in layers, damp where water runs; where it is not steep earth, dry grass and scrub in patches
  const layer = big.r.mul(3).add(p.y.mul(0.55)).add(mid.r.mul(0.9)) as unknown as F, stone = mix(vec3(0.115, 0.11, 0.1), vec3(0.235, 0.215, 0.18), abs(fract(layer).sub(0.5)).mul(2)).mul(mid.a.mul(0.5).add(0.7)).mul(runs.mul(0.25).oneMinus()).mul(stain.mul(0.35).oneMinus());
  const scrub = mix(vec3(0.062, 0.066, 0.03), vec3(0.125, 0.115, 0.055), mid.r), earth = mix(vec3(0.115, 0.088, 0.06), vec3(0.21, 0.175, 0.125), mid.g).mul(mix(mid.a, grit.g, close).mul(0.7).add(0.62)), moss = smoothstep(0.45, 0.78, normalWorld.y.add(mid.r.sub(0.5).mul(0.7)));
  // (close by the earth breaks up: pebbles lighter than it, blades of grass in the scrub, and no soft edge between the two)
  const pebble = smoothstep(0.6, 0.72, grit.g).mul(close), tuft = grit.r.sub(0.5).mul(close).mul(0.5), rough = mix(earth, scrub, smoothstep(0.47, 0.6, big.r.mul(0.45).add(mid.r.mul(0.55)).add(tuft.mul(0.5)))).mul(tuft.mul(1.5).add(1)).mul(pebble.mul(0.55).add(1));
  // from afar its thin layers melt into one flat face: so it has broad ones as well, with a shaded ledge under each and scrub on it, and clefts. In some places people have dug themselves in, and their windows are lit
  const broad = fract(big.r.mul(1.9).add(p.y.mul(0.083)).add(mid.g.mul(0.25))) as unknown as F, shelf = smoothstep(0.8, 0.94, broad).mul(smoothstep(0.94, 1, broad).oneMinus()) as unknown as F, cleft = smoothstep(0.46, 0.66, texture(noise, vec2(along.mul(0.019).add(big.g.mul(0.06)), p.y.mul(0.0045))).b) as unknown as F, face = mix(stone.mul(shelf.mul(0.55).oneMinus()).mul(cleft.mul(0.5).oneMinus()).mul(big.g.mul(0.6).add(0.72)), scrub, smoothstep(0, 0.12, broad).mul(smoothstep(0.12, 0.26, broad).oneMinus()).mul(smoothstep(0.42, 0.56, mid.r)).mul(0.8)) as unknown as V;
  const steep = select(as.equal(4), step(normalWorld.y.abs(), 0.45), float(0)) as unknown as F, room = vec2(along.div(2.7), p.y.div(3.1)), cell = floor(room), dug = hash(cell.x.add(8000).add(cell.y.mul(71))) as unknown as F, among = step(0.76, hash(floor(cell.x.div(5)).add(900).add(floor(cell.y.div(3)).mul(47)))), at = fract(room), blurX = fwidth(room.x).max(0.004), blurY = fwidth(room.y).max(0.004);
  const mouth = smoothstep(float(0.17).sub(blurX), float(0.17).add(blurX), abs(at.x.sub(0.5))).oneMinus().mul(smoothstep(float(0.19).sub(blurY), float(0.19).add(blurY), abs(at.y.sub(0.45))).oneMinus()).mul(among).mul(step(0.35, dug)).mul(steep) as unknown as F;
  m.emissiveNode = ((m.emissiveNode ?? vec3(0)) as unknown as V).add(mix(vec3(1, 0.5, 0.2), vec3(1, 0.7, 0.4), fract(dug.mul(37))).mul(mouth).mul(step(0.55, dug)).mul(0.9).mul(lit as F)) as unknown as V;
  c = select(as.equal(4), mix(mix(face, vec3(0.03, 0.03, 0.035), mouth).mul(pores), rough.mul(mix(float(1), grit.r.mul(0.4).add(grit.g.mul(0.35)).add(0.62), close)), moss), c) as unknown as V;
  m.colorNode = c;
  return m;
}
