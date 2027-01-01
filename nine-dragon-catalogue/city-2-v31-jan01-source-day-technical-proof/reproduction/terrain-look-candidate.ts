// How the city is drawn until its real look comes: every part in the colour its designer gave it, and a plain hint of what it is made of:
// boards in concrete, joints in paving, ribs in tin, rock with moss, and windows in the walls of homes. In one home of three somebody has
// a light on, always the same ones; shops, signs and lanterns shine. No lamps: what they throw is in day.ts.
//
// Fifty years of rain lie on all of it (`worn`): stains, runs down the walls, rust on metal, coolers and cages at the windows, scrub and bare earth on the rock.
//
// Cost: one material for everything, so as many draws as the plain look; five reads of the one noise picture (src/look/noise.ts) a dot, and one of the letters.
import * as THREE from 'three/webgpu';
import { abs, attribute, cameraPosition, clamp, color, float, floor, fract, fwidth, hash, luminance, max, min, mix, normalWorldGeometry, positionWorld, select, sign, smoothstep, step, texture, varying, vec2, vec3 } from 'three/tsl';
import { commonList } from '../../src/look/common';
import { receiveFilm } from '../../src/look/light/reflections';
import { bakeNoise } from '../../src/look/noise';
import { INDOORS } from '../../src/page/pieces';
import { concrete, facade, oldPaving, roofTop, slabs, streetSlabs, tinRoof, officePane, officeRoom } from './facade';
import { bayOf, digitAt, lampOf, shopFront } from './fronts';
import { ROWS, letters } from './letters';

/** without colours in the file: floors, walls, two that only tests have, and bare rock (the order of src/page/cells.ts, TONES, and the ground after them) */
const HEX = [0xa9a69c, 0x9f9b92, 0x7fae86, 0xb5705f, 0x8b8f7c];
/** all colours a little lighter than the designer's: his light is a lamp's, here it is the sky's */
const LIFT = 1.2;
/** how many of the offices with a light on have a cool one */
const COOL = 0.16;
type F = THREE.Node<'float'>; type V = THREE.Node<'vec3'>;

/** a line where `at` is a whole number, `wide` of it; from far off it fades out before it flickers. 0 none, 1 on it */
const line = (at: F, wide: number): F => { const w = fwidth(at) as unknown as F, off = abs(fract(at.sub(0.5)).sub(0.5)) as unknown as F; return smoothstep(float(wide).mul(0.5), w.add(wide * 0.5), off).oneMinus().mul(smoothstep(0.12, 0.5, w).oneMinus()) as unknown as F; };

/** A dot of the plain city, for a look of what is close by (src/look/near/slot.ts). It is asked for every dot, far ones too: `close` and `by` say how near one is */
export interface Dot {
  /** 16 and its surface; houses 64 to 79, bare back walls 80; 0 to 4 what has no paint (4 the ground) */ as: F; /** its colour as it would be without this look */ base: V; /** its designer's paint alone, unworn */ paint: V;
  /** m, on its face: x and z on level ones, along the wall and up on the others */ at: THREE.Node<'vec2'>; /** is its face a level one? */ flat: THREE.Node<'bool'>;
  /** Where on its face it lies, for its edges. Across: 0 to 1 (houses and back walls: to so many windows; boards and shops, 20 and 24: no use). High: 0 to 1, up on an upright face, along z of the box on a level one */ across: F; high: F;
  /** a number of its box's own, 0 to 255 */ own: F; /** 0 none to 1 all: broad stains, paint that has come off, what runs down a wall */ stain: F; patch: F; runs: F;
  /** 1 at 6 m, 0 at 45; and 1 at 4 m, 0 at 18 */ close: F; by: F;
  /** 0 to 1: how much of it is the land's bare rock, not earth, paving, nor a home dug into it */ rock: F;
  /** the slabs that lie on paving and old ground, wherever this dot is: a slab's own number (0 to 1), 1 in the joint between them, and which way its worn edge falls off (x and z) */ slab: { own: F; joint: F; lean: THREE.Node<'vec2'> };
  /** 1 on the floor of a room behind an open front (its `as` is that of its surface, as out of doors), 0 everywhere else */ indoors: F;
}
/** `normal`: as a material's normalNode has it, in the eye's space. What is left out stays as it was */
export type NearLook = (dot: Dot) => { colour: THREE.Node; normal?: THREE.Node; rough?: THREE.Node; metal?: THREE.Node; /** standing water, 0–1 */ film?: THREE.Node; /** light it throws back, added to what shines */ shine?: THREE.Node };
/** `lit`: how strongly all that shines does so, 0 to 1 */
export function cityWalls(palette: readonly number[] | undefined, lit: THREE.Node, near?: NearLook, retainEnabled = false, retainAmount: THREE.Node = float(0), retainStyle: THREE.Node = float(0), retainAudit = false, retainCone: THREE.Node = float(.001)): THREE.MeshStandardNodeMaterial {
  // (a hair further back than it is: whatever a district lays on the city's own floor, at the same height, lies on top. They fought for every pixel)
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.88, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }), n = abs(normalWorldGeometry), p = positionWorld, t = attribute<'vec4'>('tone', 'vec4').mul(255);
  // (the highest bit of the kind's byte is no part of the kind: it says that a corner lies at the high end of its face, src/page/cells.ts. Both are read at the corners: between two of them lies a mix)
  const byte = floor(t.x.add(0.5)) as unknown as F, end = step(127.5, byte) as unknown as F, told = floor((varying(byte.sub(end.mul(128))) as unknown as F).add(0.5)) as unknown as F, /* (48 to 63: 16 to 31, in a room. src/page/pieces.ts, INDOORS) */ indoors = step(47.5, told).mul(step(told, 63.5)) as unknown as F, as = told.sub(indoors.mul(INDOORS)) as unknown as F, high = varying(end) as unknown as F; let dye = vec3(0.5) as unknown as V;
  const flat = n.y.greaterThan(0.6), along = select(n.x.greaterThan(n.z), p.z, p.x) as unknown as F, is = (surface: number) => as.equal(16 + surface);
  // what the rain and the years left: broad stains, smaller ones, and what runs down a wall (0 none, 1 all)
  const noise = bakeNoise(), on = select(flat, p.xz, vec2(along, p.y)), askew = vec2(on.x.mul(0.81).sub(on.y.mul(0.59)), on.x.mul(0.59).add(on.y.mul(0.81))), big = texture(noise, askew.mul(0.021)), mid = texture(noise, askew.mul(0.13).add(vec2(0.31, 0.17)));
  // (and what one sees only from close by: grit, pores, small stones. Gone from 45 m on)
  const close = smoothstep(45, 6, p.sub(cameraPosition as unknown as V).length()) as unknown as F, grit = texture(noise, askew.mul(0.37).add(vec2(0.53, 0.29))), by = smoothstep(18, 4, p.sub(cameraPosition as unknown as V).length()) as unknown as F, fine = texture(noise, askew.mul(1.9).add(vec2(0.17, 0.71))), pores = mix(float(1), grit.a.mul(0.34).add(0.8), close).mul(mix(float(1), fine.a.mul(0.3).add(fine.r.mul(0.36)).add(0.68), by)) as unknown as F;
  const stain = smoothstep(0.4, 0.68, big.r.mul(0.6).add(mid.r.mul(0.4)).add(grit.g.sub(0.5).mul(close).add(fine.r.sub(0.5).mul(by)).mul(0.2))) as unknown as F, /* (close by, paint and lime come off in flakes with an edge: they were soft clouds, like a picture out of focus) */ flake = grit.r.sub(0.5).mul(close).add(fine.r.sub(0.5).mul(by).mul(0.8)) as unknown as F, patch = smoothstep(mix(float(0.5), float(0.545), close), mix(float(0.6), float(0.555), close), big.g.mul(0.7).add(mid.g.mul(0.3)).add(flake.mul(0.16))) as unknown as F, runs = smoothstep(0.5, 0.85, texture(noise, vec2(along.mul(0.053).add(mid.g.mul(0.012)), p.y.mul(0.011))).b).mul(smoothstep(0.42, 0.62, mix(big.g, mid.r, 0.45))).mul(select(flat, float(0), float(1))) as unknown as F;
  const worn = (v: V): V => v.mul(mix(vec3(1.06, 1.05, 1.03), vec3(0.6, 0.6, 0.56), stain)).mul(runs.mul(0.42).oneMinus()).mul(mid.a.mul(0.16).add(0.92)).mul(pores) as unknown as V;
  /* (the joints narrow in step with his way to them: in the picture they stay as wide from 20 m to 5 m, and grow from there on, 1.5 to 3 cm wide. So nobody sees them shrink) */
  const set = slabs({ at: p.xz, grit: grit.r, close, ...(near && { fine: clamp(p.sub(cameraPosition as unknown as V).length().div(20), 0.26, 1) }) });
  let c = color(HEX[0]) as unknown as V; for (let i = 1; i < HEX.length; i++) c = select(as.greaterThan(i - 0.5), color(HEX[i]), c) as unknown as V;
  if (palette) {
    const paints = commonList(palette.map((v) => new THREE.Vector3(...[v >> 16, (v >> 8) & 255, v & 255].map((x) => Math.min(0.85, (x / 255) ** 2 * LIFT)))), 'vec3');
    const paint = paints.element(floor(t.y.add(0.5)).toInt()) as unknown as V, home = as.greaterThan(63.5).and(as.lessThan(79.5)), back = as.greaterThan(79.5); dye = paint;
    // the fronts of homes (storeys of 3 m, a window to every 2.9 m or so of wall, whose number along the wall comes with the corner) and of bare back walls (3.2 m): facade.ts
    const up = p.y.div(3).sub(as.sub(64).div(12)) as unknown as F, tall = select(back, float(3.2), float(3)) as unknown as F, floors = select(back, p.y.div(3.2), up) as unknown as F, un = floor(t.z), across = fract(t.z) as unknown as F, own = floor(t.w.add(0.5)), side = (fwidth(t.z) as unknown as F).max(0.004), soft = max(fwidth(p.y), 0.02) as unknown as F, storey = floor(floors);
    const inside0 = p.xz.sub(normalWorldGeometry.xz.mul(.7)).div(26) as unknown as THREE.Node<'vec2'>;
    const front0 = facade({ no: un, across, storey, high: fract(floors).mul(tall), tall, own, side, soft, base: paint, patch, stain, y: p.y, along, near: by, plot: inside0 }), /* (from afar the broad stains, 10 to 30 m each, are blots over a whole street of houses) */ wall = mix(worn(front0.colour as V), (front0.colour as V).mul(.84), (front0.far as F).mul(.75)) as unknown as V;
    let q = select(is(0), concrete({ at: on, flat, own, base: paint, stain, patch, y: p.y, near: by, /* (`high` runs from 0 to 1 up a face; where nobody told its corners it stands still, and that is no step) */ tall: fwidth(p.y).div(max(fwidth(high), 1e-6)) }), paint) as unknown as V;
    q = select(is(2).and(normalWorldGeometry.y.greaterThan(0.6)), streetSlabs({ set, base: paint, slow: mid.g.mul(0.6).add(grit.g.mul(0.4)), grit: grit.r, close }), q) as unknown as V;
    q = select(is(3).or(is(22)), paint.mul(line((select(flat, p.x, along) as unknown as F).div(0.5) as unknown as F, 0.3).mul(0.2).oneMinus()), q) as unknown as V;
    q = select(is(3).and(normalWorldGeometry.y.greaterThan(0.6)), tinRoof({ at: p.xz, base: paint, stain, grit: grit.r, close }), q) as unknown as V;
    // glass in bands, 3.8 m a storey; and paper walls between posts. From far off the frames go dark and sink into the glass: a bright grid stood before all that was near. One office of eight still works
    const afar = smoothstep(40, 220, p.sub(cameraPosition as unknown as V).length()) as unknown as F, frames = step(0.1, fract(p.y.div(3.8))).mul(line(along.div(1.6) as unknown as F, 0.08).oneMinus()) as unknown as F;
    q = select(is(9).and(flat.not()), mix(paint.mul(afar.mul(0.55).oneMinus()), officePane(along, p.y, own), mix(frames, float(0.95), afar.mul(0.6)).mul(0.88)), q) as unknown as V;
    const desk = hash(floor(along.div(3.2)).add(9000).add(floor(p.y.div(3.8)).mul(37)).add(own.mul(13))) as unknown as F, office = step(0.88, desk).mul(frames).mul(select(is(9).and(flat.not()), float(1), float(0)));
    // (a strip of light has a tin lid, not a bright one)
    q = select(is(13).and(flat), paint.mul(0.16), q) as unknown as V;
    q = select(is(11).and(flat.not()), paint.mul(line(along.div(1.5) as unknown as F, 0.08).mul(0.45).oneMinus()), q) as unknown as V;
    // what shines: an office's lamps are its own
    const who = hash(floor(un.div(2)).add(storey.mul(29)).add(own.mul(53)).add(7)) as unknown as F, hue = hash(who.mul(911)) as unknown as F, bright = hash(who.mul(377)), warm = mix(vec3(1, 0.5, 0.2), vec3(1, 0.7, 0.4), bright), lamp = mix(warm, vec3(0.6, 0.85, 1), step(1 - COOL, hue)).mul(bright.mul(1.5).add(0.7));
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
    // (a strip of light as large as a door is the way into a lit room, not a lamp: how wide and high it is, its corners and the picture say together. The lamp hangs at the top, the floor is dark, and a shelf stands in there)
    const shines = select(home.or(back).and(flat.not()), front0.shine as V, select(home.or(back), vec3(0), select(is(9), lamp.mul(office).mul(0.55).mul(mix(officeRoom(along, p.y, desk), vec3(1), afar)), select(shop, room.mul(lampOn).mul(lampOf(bay.id)).mul(4.2), select(is(4), glows, /* (a strip of light shines to the side; from above one sees its lid, half a metre wide, and it burned there like a floodlight) */ select(is(13), mix(paint, vec3(1, 0.62, 0.3), 0.4).mul(select(flat, float(0.12), float(2.6))), select(is(14), paint.mul(0.07), vec3(0)))))))) as unknown as V;
    m.emissiveNode = shines.mul(lit as F) as unknown as V;
    // metal rusts, the more the thinner its paint; lanterns and shop goods stay as they are
    const metal = is(3).or(is(22)), rust = mix(vec3(0.17, 0.07, 0.03), vec3(0.26, 0.12, 0.05), mid.a), aged = worn(mix(q, rust, select(metal, patch.mul(0.45).add(runs.mul(0.3)), float(0))) as unknown as V), keeps = shop.or(is(13)).or(is(14));
    c = select(home.or(back), select(flat, worn(roofTop({ at: p.xz, own, base: paint, stain, trod: mid.r, y: p.y, soft: fwidth(p.x).add(fwidth(p.z)) }) as V), wall), select(as.greaterThan(15.5), select(keeps, q, aged), c)) as unknown as V;
  } else { const a = select(flat, p.xz, vec2(along, p.y)); c = c.mul(max(line(a.x as unknown as F, 0.02), line(a.y as unknown as F, 0.02)).mul(0.28).oneMinus()) as unknown as V; }
  // bare rock in layers, damp where water runs; where it is not steep earth, dry grass and scrub in patches
  const layer = big.r.mul(3).add(p.y.mul(0.55)).add(mid.r.mul(0.9)) as unknown as F, stone = mix(vec3(0.115, 0.11, 0.1), vec3(0.235, 0.215, 0.18), abs(fract(layer).sub(0.5)).mul(2)).mul(mid.a.mul(0.5).add(0.7)).mul(runs.mul(0.25).oneMinus()).mul(stain.mul(0.35).oneMinus());
  const scrub = mix(vec3(0.062, 0.066, 0.03), vec3(0.125, 0.115, 0.055), mid.r), earth = mix(vec3(0.115, 0.088, 0.06), vec3(0.21, 0.175, 0.125), mid.g).mul(mix(mid.a, grit.g, close).mul(0.7).add(0.62)), moss = smoothstep(0.45, 0.78, normalWorldGeometry.y.add(mid.r.sub(0.5).mul(0.7)));
  // (close by the earth breaks up: pebbles lighter than it, blades of grass in the scrub, and no soft edge between the two)
  const pebble = smoothstep(0.6, 0.72, grit.g).mul(close), tuft = grit.r.sub(0.5).mul(close).mul(0.5), rough = mix(earth, scrub, smoothstep(0.47, 0.6, big.r.mul(0.45).add(mid.r.mul(0.55)).add(tuft.mul(0.5)))).mul(tuft.mul(1.5).add(1)).mul(pebble.mul(0.55).add(1));
  // from afar its thin layers melt into one flat face: so it has broad ones as well, with a shaded ledge under each and scrub on it, and clefts. In some places people have dug themselves in, and their windows are lit
  const broad = fract(big.r.mul(1.9).add(p.y.mul(0.083)).add(mid.g.mul(0.25))) as unknown as F, shelf = smoothstep(0.8, 0.94, broad).mul(smoothstep(0.94, 1, broad).oneMinus()) as unknown as F, cleft = smoothstep(0.46, 0.66, texture(noise, vec2(along.mul(0.019).add(big.g.mul(0.06)), p.y.mul(0.0045))).b) as unknown as F, face = mix(stone.mul(shelf.mul(0.55).oneMinus()).mul(cleft.mul(0.5).oneMinus()).mul(big.g.mul(0.6).add(0.72)), scrub, smoothstep(0, 0.12, broad).mul(smoothstep(0.12, 0.26, broad).oneMinus()).mul(smoothstep(0.42, 0.56, mid.r)).mul(0.8)) as unknown as V;
  const steep = select(as.equal(4), step(normalWorldGeometry.y.abs(), 0.45), float(0)) as unknown as F, room = vec2(along.div(2.7), p.y.div(3.1)), cell = floor(room), dug = hash(cell.x.add(8000).add(cell.y.mul(71))) as unknown as F, tier = floor(cell.y.div(3)), above = tier.mul(9.3), /* (high over the city more of them, in the walls that look down on it: a quarter of the cells is lit there, and an eighth in the dome at the very top) */ among = step(smoothstep(348, 358, above).mul(-0.32).add(smoothstep(424, 434, above).mul(0.28)).add(0.76), hash(floor(cell.x.div(5)).add(900).add(tier.mul(47)))), at = fract(room), blurX = fwidth(room.x).max(0.004).mul(2.7), blurY = fwidth(room.y).max(0.004).mul(3.1);
  // (nobody digs in a grid: three or four holes side by side along a ledge that rises or falls a little, their sills on one line, at times one or two more over them, and then nothing for a stretch. src/fronts/rock.ts, rockDie, reckons the same)
  const lot = hash(floor(cell.x.div(5)).add(1300).add(tier.mul(53))) as unknown as F, plotX = fract(room.x.div(5)).mul(5), col = floor(plotX), row = floor(fract(room.y.div(3)).mul(3)), many = step(0.55, fract(lot.mul(61))).add(3), first = floor(fract(lot.mul(13)).mul(float(6).sub(many))), base = floor(fract(lot.mul(29)).mul(2)), over = floor(fract(lot.mul(7)).mul(3)), centre = first.add(many.mul(0.5)), slope = fract(lot.mul(41)).sub(0.5).mul(0.7) as unknown as F;
  const inRow = step(first, col).mul(step(col, first.add(many).sub(0.5))).mul(step(abs(row.sub(base)), 0.5)), onTop = step(first.add(0.5), col).mul(step(col, first.add(over).add(0.5))).mul(step(abs(row.sub(base).sub(1)), 0.5)), holes = inRow.add(onTop).mul(step(0.08, dug)).mul(among).mul(steep).toVar() as unknown as F;
  const kind = fract(dug.mul(67)), isDoor = step(kind, 0.1).toVar() as unknown as F, halfX = select(kind.lessThan(0.1), float(0.4), select(kind.lessThan(0.4), float(0.33), select(kind.lessThan(0.8), float(0.46), float(0.6)))).toVar() as unknown as F, halfY = select(kind.lessThan(0.1), float(0.925), select(kind.lessThan(0.4), float(0.43), select(kind.lessThan(0.8), float(0.59), float(0.5)))).toVar() as unknown as F;
  const aside = col.add(0.5).sub(centre), sills = slope.mul(aside).add(1.5), midX = float(1.35).sub(aside.mul(0.25)).add(fract(dug.mul(211)).sub(0.5).mul(0.2)), midY = mix(sills.add(fract(dug.mul(157)).sub(0.5).mul(0.3)).sub(0.59).add(halfY), min(sills.add(0.125), float(2)), isDoor), offX = at.x.mul(2.7).sub(midX).toVar() as unknown as F, offY = at.y.mul(3.1).sub(midY).toVar() as unknown as F;
  const mouth = smoothstep(halfX.sub(blurX), halfX.add(blurX), abs(offX)).oneMinus().mul(smoothstep(halfY.sub(blurY), halfY.add(blurY), abs(offY)).oneMinus()).mul(holes) as unknown as F;
  // (the ledge they sit along: a pale lip, and shade under it that ends where the group ends)
  const run = plotX.sub(centre) as unknown as F, under0 = fract(room.y.div(3)).mul(9.3).sub(base.mul(3.1)).sub(slope.mul(run).add(0.68)).sub(mid.r.sub(0.5).mul(0.5)) as unknown as F, along0 = smoothstep(many.mul(0.5).add(0.35), many.mul(0.5).sub(0.2), abs(run)).mul(among).mul(steep) as unknown as F, brow = smoothstep(-0.02, 0.02, under0).mul(smoothstep(0.1, 0.05, under0)).mul(along0) as unknown as F, gloom = smoothstep(-0.7, -0.02, under0).mul(step(under0, -0.01)).mul(along0).mul(0.6) as unknown as F;
  // (close by each is a window, not a lit square: a frame with a bar across and one up, curtains drawn back, and a rim of masonry where they broke through)
  // (and it sits 40 cm deep in the wall, from 40 m on: his line of sight is carried on into a box behind the opening, and meets the pane at its back, or before that one of its sides, the sill or the lintel. It has to hold from the air, where nothing is built)
  const sight = p.sub(cameraPosition).normalize() as unknown as V, N = normalWorldGeometry, faced = max(abs(sight.dot(N)), 0.12) as unknown as F, dig = (near ? smoothstep(40, 26, p.sub(cameraPosition as unknown as V).length()) : float(0)) as unknown as F, into = float(0.4).div(faced).mul(dig) as unknown as F;
  // (only what runs along the wall counts: on a leaning or slanting face the way inward would shift the pane as well)
  const wx = step(abs(N.z), abs(N.x)) as unknown as F, moveX = mix(sight.x, sight.z, wx).add(mix(N.x, N.z, wx).mul(faced)).mul(into).div(halfX) as unknown as F, moveY = sight.y.add(N.y.mul(faced)).mul(into).div(halfY) as unknown as F, fromX = offX.div(halfX) as unknown as F, fromY = offY.div(halfY) as unknown as F;
  const inX = fromX.add(moveX) as unknown as F, inY = fromY.add(moveY) as unknown as F, hitX = float(1).sub(fromX.mul(sign(moveX))).div(max(abs(moveX), 0.0001)) as unknown as F, hitY = float(1).sub(fromY.mul(sign(moveY))).div(max(abs(moveY), 0.0001)) as unknown as F, deep = clamp(min(hitX, hitY), 0, 1) as unknown as F, reveal = step(min(hitX, hitY), 1).mul(step(0.001, dig)) as unknown as F;
  const sides = vec3(0.2, 0.185, 0.16).mul(grit.a.mul(0.4).add(0.75)).mul(select(hitX.lessThan(hitY), float(0.6), select(moveY.greaterThan(0), float(0.3), float(1.15)))).mul(deep.mul(0.5).oneMinus()) as unknown as V;
  // (what the real one has from 22 m on, so that nothing changes when it comes in: a bar across and in a broad one a bar up, a net curtain, before fewer than half a drawn one from the left as he sees it; in a door boards, and a small pane)
  const barX = max(float(0.035), blurX) as unknown as F, barY = max(float(0.035), blurY) as unknown as F, bars = max(max(smoothstep(barY, barY.mul(1.6), abs(inY.sub(0.38).mul(halfY))).oneMinus(), smoothstep(barX, barX.mul(1.6), abs(inX.mul(halfX))).oneMinus().mul(step(0.8, kind))).mul(float(0.035).div(max(barX, barY))), step(min(halfX.mul(abs(inX).oneMinus()), halfY.mul(abs(inY).oneMinus())), 0.05).mul(dig)).mul(isDoor.oneMinus()) as unknown as F;
  const fromLeft = inX.mul(mix(sign(N.z), sign(N.x).negate(), wx)).mul(0.5).add(0.5) as unknown as F, pull = fract(dug.mul(91)) as unknown as F, veil = step(0.55, pull).mul(step(fromLeft, floor(pull.mul(7).add(0.5)).mul(0.8 / 7))) as unknown as F, cloth = mix(vec3(0.55, 0.36, 0.18), mix(vec3(0.45, 0.14, 0.09), vec3(0.25, 0.36, 0.32), step(0.5, fract(dug.mul(17)))), step(0.4, fract(dug.mul(31)))) as unknown as V;
  const behind0 = mix(mix(vec3(1, 0.6, 0.31), vec3(1, 0.83, 0.62), step(0.5, fract(dug.mul(37)))), mix(vec3(0.62, 0.86, 1), vec3(1, 0.24, 0.12), step(0.6, fract(dug.mul(83)))), step(0.88, fract(dug.mul(113)))).mul(mix(vec3(1, 0.84, 0.65), cloth.mul(0.72), veil.mul(isDoor.oneMinus()))) as unknown as V;
  const peep = step(abs(inX), 0.5).mul(step(0.3, inY)).mul(step(inY, 0.78)) as unknown as F, boards = smoothstep(0.03, 0.06, abs(fract(inX.mul(2)).sub(0.5)).sub(0.5).abs()).mul(close).add(close.oneMinus()).mul(0.5).add(0.5) as unknown as F, dye3 = fract(dug.mul(53)).mul(3), leaf = select(dye3.lessThan(1), vec3(0.075, 0.125, 0.09), select(dye3.lessThan(2), vec3(0.17, 0.07, 0.045), vec3(0.08, 0.11, 0.135))).mul(boards) as unknown as V, shows = mix(bars.oneMinus(), peep, isDoor) as unknown as F, inHole = mix(mix(vec3(0.03, 0.03, 0.035), vec3(0.12, 0.085, 0.05), bars), mix(leaf, vec3(0.03, 0.03, 0.035), peep), isDoor) as unknown as V;
  const masonry = step(max(abs(offX).sub(halfX), abs(offY).sub(halfY)), grit.r.sub(0.5).mul(0.1).mul(close).add(0.12)).mul(holes).mul(mouth.oneMinus()) as unknown as F;
  /* (and what has run down from its sill) */ const drop = offY.add(halfY).negate() as unknown as F, wept = step(0, drop).mul(smoothstep(0.75, 0, drop)).mul(smoothstep(0, 0.1, at.y)).mul(smoothstep(halfX.mul(1.15), halfX.mul(0.6), abs(offX))).mul(runs.mul(0.5).add(0.5)).mul(holes).mul(close).mul(near ? 0.7 : 0) as unknown as F;
  // (and the rock round it is hewn away, dark where it was cut. A lamp hangs beside every second door: a point from afar, and light on the rock round it)
  const cut = smoothstep(0.42, 0.14, max(abs(offX).sub(halfX), abs(offY).sub(halfY)).add(grit.r.sub(0.5).mul(0.16).mul(close))).mul(holes).mul(mouth.oneMinus()) as unknown as F;
  const lampX = offX.sub(select(midX.lessThan(1.35), float(0.7), float(-0.7))) as unknown as F, lampY = offY.sub(0.75) as unknown as F, fromLamp = vec2(lampX, lampY).length() as unknown as F, dot0 = max(blurX, blurY).max(0.05) as unknown as F, hangs0 = isDoor.mul(step(fract(dug.mul(23)), 0.4999)).mul(holes) as unknown as F;
  const pool = smoothstep(1.1, 0, fromLamp).pow(2).mul(smoothstep(0, 0.12, at.x)).mul(smoothstep(1, 0.88, at.x)).mul(smoothstep(1, 0.88, at.y)) as unknown as F, bulb = vec3(1, 0.62, 0.3).mul(smoothstep(dot0.mul(1.5), dot0.mul(0.6), fromLamp).mul(clamp(float(0.16).div(dot0), 0, 1)).mul(2.4)).add(face.mul(vec3(1, 0.6, 0.3)).mul(pool).mul(1.6)).mul(hangs0) as unknown as V;
  m.emissiveNode = ((m.emissiveNode ?? vec3(0)) as unknown as V).add(behind0.mul(fract(dug.mul(29)).mul(0.65).add(0.35)).mul(mouth).mul(mix(shows, deep.mul(0.2).add(0.03).mul(mix(float(1), float(0.3), isDoor)), reveal)).mul(step(0.39, dug)).mul(0.72).mul(lit as F)).add(bulb.mul(lit as F)) as unknown as V;
  // (level ground is no meadow in a walled city: old paving, with earth where it has gone)
  const bare = rough.mul(mix(float(1), grit.r.mul(0.4).add(grit.g.mul(0.35)).add(0.62), close)) as unknown as V, paved = oldPaving({ set, earth: bare, slow: big.r.mul(0.5).add(mid.r.mul(0.5)), grit: grit.r, close }), level = paved.w.mul(step(0.985, normalWorldGeometry.y)) as unknown as F;
  // (and the rock breaks up close by: thin beds with a pale upper edge and shade below each, and cracks across them)
  const bed = fract(p.y.mul(1.25).add(mid.r.mul(2.2)).add(grit.r.mul(0.5))) as unknown as F, lip = smoothstep(0.8, 0.95, bed).mul(smoothstep(0.95, 1, bed).oneMinus()), under = smoothstep(0.22, 0, bed), crack = smoothstep(0.035, 0, abs(texture(noise, vec2(along.mul(0.23).add(grit.g.mul(0.06)), p.y.mul(0.11))).g.sub(0.5))) as unknown as F;
  const hewn = face.mul(lip.mul(0.5).sub(under.mul(0.4)).sub(crack.mul(0.45)).mul(close).add(1)).mul(mix(float(1), fine.a.mul(0.6).add(0.7), by)) as unknown as V, built = mix(hewn.mul(cut.mul(0.6).oneMinus()).mul(gloom.oneMinus()).mul(brow.mul(0.7).add(1)), vec3(0.2, 0.185, 0.16).mul(grit.a.mul(0.5).add(0.75)), masonry) as unknown as V;
  c = select(as.equal(4), mix(mix(built.mul(wept.oneMinus()), mix(inHole, sides, reveal), mouth).mul(pores), mix(bare, (paved.xyz as unknown as V).mul(pores), level), moss), c) as unknown as V;
  // Opt-in FAR-only art treatment for source LAND=4; no geometry or emissive changes.
  // The attribute is tagged only on the original append-only steep terrain primitive
  // in non-near cells. Exact original rock aperture, fixture, ledge and moss guards.
  if (retainEnabled && !near) {
    const mark = attribute<'float'>('retainingLand', 'float') as unknown as F;
    const ray = p.sub(cameraPosition as unknown as V) as unknown as V;
    const distance = ray.length() as unknown as F;
    const faceCos = abs(ray.dot(normalWorldGeometry as unknown as V).div(max(distance, .01))) as unknown as F;
    const footprint = distance.mul(retainCone as F).div(faceCos.max(.20)) as unknown as F;
    const fade = smoothstep(75, 140, distance) as unknown as F;
    const isNativeSteep = mark.greaterThan(.5).and(steep.greaterThan(.5)).and(as.equal(4));
    // Intentionally hold entire source hole cells (not merely mouth), and
    // the current stone brow/gloom pixels. No false openings, lights, fixtures.
    const safe = isNativeSteep.and(holes.equal(0)).and(mouth.equal(0)).and(masonry.equal(0)).and(cut.equal(0)).and(wept.equal(0)).and(brow.equal(0)).and(gloom.equal(0)).and(hangs0.equal(0)).and(distance.greaterThan(75)).and(moss.lessThan(.82));
    // Original native lots are 5*2.7m along, and 3*3.1m tall. Stone
    // banding follows this exact tier phase; never introduces any window.
    const tp = fract(p.y.div(9.3)) as unknown as F, xp = fract(along.div(13.5)) as unknown as F;
    const yAA = footprint.div(9.3).clamp(.018,.38) as unknown as F, xAA = footprint.div(13.5).clamp(.018,.38) as unknown as F;
    const tierSignal = smoothstep(.08,.48,yAA).oneMinus() as unknown as F;
    const pierSignal = smoothstep(.10,.50,xAA).oneMinus() as unknown as F;
    const buttressDist = min(xp, xp.oneMinus()) as unknown as F;
    const buttress = smoothstep(.065,xAA.add(.065),buttressDist).oneMinus().mul(pierSignal) as unknown as F;
    const buttressEdge = smoothstep(.07,.19, buttressDist).mul(smoothstep(.29,.20,buttressDist)).mul(pierSignal) as unknown as F;
    const plinth = smoothstep(.015,.09,tp).mul(smoothstep(.27,.13,tp)).mul(tierSignal) as unknown as F;
    const cap = smoothstep(.77,.89,tp).mul(smoothstep(.995,.95,tp)).mul(tierSignal) as unknown as F;
    const sillShadow = smoothstep(.66,.78,tp).mul(smoothstep(.90,.82,tp)).mul(tierSignal) as unknown as F;
    const bay = smoothstep(.19,.39,tp).mul(smoothstep(.75,.55,tp)).mul(tierSignal) as unknown as F;
    const oldSandstone = mix(vec3(.175,.156,.128),vec3(.130,.150,.152),big.g) as unknown as V;
    const retainingShade = clamp(float(1.08).add(buttress.mul(.22)).sub(buttressEdge.mul(.19)).sub(plinth.mul(.30)).add(cap.mul(.51)).sub(sillShadow.mul(.39)).add(bay.mul(.14)), .55, 1.82) as unknown as F;
    const aggregate = mix(c.mul(1.16),oldSandstone.mul(mid.r.mul(.39).add(.81)).mul(runs.mul(.23).oneMinus()),.42) as unknown as V;
    const retained = aggregate.mul(retainingShade) as unknown as V;
    // Alternate purely geological weathered courses, still at native tier
    // scale, intentionally softer than architectural masonry.
    const slowBed = fract(p.y.div(13.5).add(big.r.mul(.18))) as unknown as F;
    const largeStrata = smoothstep(.10,.30,slowBed).mul(smoothstep(.87,.63,slowBed)).mul(smoothstep(.1,.5,footprint.div(13.5)).oneMinus()) as unknown as F;
    const geology = mix(c.mul(1.1), mix(vec3(.17,.12,.084),vec3(.12,.17,.15),big.r).mul(mid.a.mul(.40).add(.78)), .36).mul(float(.84).add(largeStrata.mul(.61))) as unknown as V;
    const target = mix(retained,geology,clamp(retainStyle as F,0,1)) as unknown as V;
    const amount = select(safe,fade.mul(retainAmount as F).mul(moss.oneMinus()),float(0)) as unknown as F;
    c = mix(c,target,amount) as unknown as V;
    // Independent guard raster mode: same original geometry and exact shader
    // safety predicates, all opaque, fixed saturated marker from emissive only.
    if (retainAudit) {
      m.colorNode = vec3(0) as typeof m.colorNode;
      m.emissiveNode = select(safe,vec3(0,4,0),select(isNativeSteep,vec3(4,0,4),vec3(0,0,4))) as unknown as V;
      return m;
    }
  }
  if (!near) { m.colorNode = c; return m; }
  const made = near({ as, base: c, paint: dye, at: on as unknown as Dot['at'], flat: flat as unknown as Dot['flat'], across: t.z as unknown as F, high, own: floor(t.w.add(0.5)) as unknown as F, stain, patch, runs, close, by, rock: select(as.equal(4), moss.oneMinus().mul(max(max(mouth, masonry), wept).oneMinus()), float(0)) as unknown as F, slab: { own: set.one, joint: set.joint, lean: set.lean } as unknown as Dot['slab'], indoors });
  m.colorNode = made.colour as typeof m.colorNode; if (made.normal) m.normalNode = made.normal as typeof m.normalNode; if (made.rough) m.roughnessNode = made.rough as typeof m.roughnessNode; if (made.metal) m.metalnessNode = made.metal as typeof m.metalnessNode; if (made.shine) m.emissiveNode = ((m.emissiveNode ?? vec3(0)) as unknown as V).add(made.shine as unknown as V) as unknown as V;
  if (made.film) receiveFilm(m, made.film);
  return m;
}
