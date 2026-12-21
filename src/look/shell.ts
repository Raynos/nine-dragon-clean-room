// The grey city at night, for no draws: one material for the city's own cell meshes and far shells
// (world/mesh.ts: position, normal, and `tint` whose fourth byte is the tone). Walls get stained
// concrete and a grid of windows, some of them lit, that settles to its mean glow far off, so a
// distant tower glitters and never goes dark. Floors are wet stone. Both take the lamp field.
import * as THREE from 'three/webgpu';
import { TONES } from '../world/mesh';
import { FAR_CODED, FAR_STEP } from './far';
import type { LookCtx } from './surface';
import { abs, attribute, cameraPosition, exp, length, float, floor, fract, fwidth, hash, max, min, mix, mod, normalWorldGeometry, positionWorld, sin, smoothstep, step, texture, uniform, vec2, vec3 } from './tsl';

type N = any;

export interface Shell {
  material: THREE.MeshStandardNodeMaterial;
  /** x0, z0, x1, z1 and, in hideY, from and to: the grey block inside this box is not drawn (a set piece stands there) */
  hide: N;
  hideY: N;
  /** the two colours most lit windows take: the District's own */
  warm: N;
  cool: N;
  /** how bright lit windows are */
  windows: N;
}

/**
 * `cut`: the old city, parts of which are cut away (a set piece's box, the sky opened over a place). A city with nothing to
 * cut must say so: a shader that may drop a pixel makes the card shade the walls behind walls as well.
 */
export function makeShellMaterial(ctx: LookCtx, cut = true): Shell {
  const m = new THREE.MeshStandardNodeMaterial();
  // (TSL's hash takes a whole number that is not below zero: half the city lies west or north of the world's middle,
  // and a coded wall counts its storeys down from its top)
  const hsh = (x: N): N => hash(abs(x).add(3));
  const hide = uniform(new THREE.Vector4(1e6, 1e6, 1e6, 1e6)), hideY = uniform(new THREE.Vector2(0, 0)), windows = uniform(1.15);
  const tint: N = attribute('tint', 'vec4'), p: N = positionWorld, ng: N = normalWorldGeometry, n: N = abs(ng);
  // (a far tower's wall has measures where its colour would be: far.ts)
  const coded = step(FAR_CODED - 0.5, tint.w.mul(255)), tone = tint.w.mul(255).sub(coded.mul(FAR_CODED));
  const tintC = mix(tint.xyz, vec3(0.59, 0.53, 0.45), coded);
  const below = tint.x.mul(255 * FAR_STEP), fromA = tint.y.mul(255 * FAR_STEP);
  // (the two ends' measures add up to the wall's length, the same at every point but for the last bit: rounded, or
  // a hash of it would differ from one pixel to the next)
  const len = floor(tint.y.add(tint.z).mul(255).add(0.5)).mul(FAR_STEP);
  const is = (t: (typeof TONES)[number]): N => float(1).sub(step(0.5, abs(tone.sub(TONES.indexOf(t)))));
  const flat = step(0.5, n.y);
  const wall = is('wall').mul(float(1).sub(flat));

  // ---- walls: a window to most bays of 2 m by a storey; a quarter of them lit ----
  // A coded wall is cut into towers of about 18 m and bays of about 2 m that fit it from end to end, and its storeys
  // are counted down from its own top; any other wall goes by its place in the world.
  const u = mix(mix(p.x, p.z, step(0.5, n.x)), fromA, coded);
  const segW = mix(float(18), len.div(max(float(1), floor(len.div(18).add(0.5)))), coded);
  const nBay = max(float(1), floor(segW.div(2).add(0.5))), bayW = segW.div(nBay);
  const bay = vec2(u.div(bayW), mix(p.y.div(3.5), below.div(-3.5), coded)), cell = floor(bay), at = fract(bay);
  const fw = max(fwidth(bay.x), fwidth(bay.y));
  const h1 = hsh(cell.x.mul(17.13).add(cell.y.mul(311.7)).add(floor(p.x.add(p.z).div(16)).mul(7.7)));
  const h2 = fract(h1.mul(91.7)), h3 = fract(h1.mul(37.3)), h4 = fract(h1.mul(53.1));
  // windows are grouped, so a tower reads as a building and not as scattered dots. A tower is 18 m of wall
  // (9 bays): it is dark, lived in or bright as a whole; it has one lit stairwell; some of its floors are lit
  // from end to end and some are dark; some carry a sign four storeys tall; some have ribbon windows.
  const perp = mix(p.z, p.x, step(0.5, n.x));
  const tw = floor(u.div(segW)), tk = tw.mul(31.7).add(floor(perp.div(18)).mul(57.3)).add(len.mul(coded).mul(3.17));
  const t1 = hsh(tk), t2 = hsh(tk.add(11.3)), t3 = hsh(tk.add(23.9)), t4 = hsh(tk.add(41.1));
  const dens = mix(mix(float(0.04), float(0.2), step(0.28, t1)), float(0.44), step(0.78, t1));
  const fl = hsh(tk.add(cell.y.mul(7.31)));
  const brightFloor = step(0.9, fl).mul(step(0.28, t1)), darkFloor = float(1).sub(step(0.16, fl));
  const col9 = cell.x.sub(tw.mul(nBay));
  const stair = float(1).sub(step(0.5, abs(col9.sub(floor(t2.mul(nBay))))));
  const signBay = float(1).sub(step(0.5, abs(col9.sub(floor(t3.mul(nBay)))))).mul(step(0.6, t4)).mul(float(1).sub(stair));
  const sign = signBay.mul(float(1).sub(step(3.5, mod(cell.y.add(floor(t3.mul(12))), 12))));
  const ribbon = step(0.62, t2);
  const x0 = mix(float(0.16), float(0.03), ribbon);
  const room = step(x0, at.x).mul(step(at.x, float(1).sub(x0))).mul(step(0.26, at.y)).mul(step(at.y, 0.74)).mul(max(step(0.3, h1), ribbon));
  const slit = step(0.36, at.x).mul(step(at.x, 0.64)).mul(step(0.05, at.y)).mul(step(at.y, 0.95));
  const frame = mix(room, slit, stair).mul(float(1).sub(sign));
  // a curtain or a blind part of the way down, a bar up the middle, the lamp near the ceiling
  const blind = step(at.y, h3.mul(0.3).add(0.5));
  const bar = float(1).sub(step(abs(at.x.sub(0.5)), 0.018));
  const far = smoothstep(0.25, 0.8, fw);
  const seenY = float(1).sub(smoothstep(0.5, 1.6, fwidth(bay.y))), seenX = float(1).sub(smoothstep(0.5, 1.6, fwidth(bay.x)));
  const pane = mix(frame, float(0.23), far);
  const on = max(max(step(float(1).sub(dens), h4).mul(float(1).sub(darkFloor)), brightFloor), stair);
  const near = frame.mul(on).mul(mix(blind.mul(0.6).add(0.4).mul(bar), float(1), stair)).mul(mix(float(0.5), float(1), at.y));
  // far off the panes merge, but the tower keeps its own brightness, its bright floors and its stairwell
  const mean = dens.mul(0.26).mul(float(1).sub(darkFloor.mul(seenY))).add(brightFloor.mul(0.3).mul(seenY)).add(stair.mul(0.14).mul(seenX));
  const lit = mix(near, mean, far);
  const warm = uniform(new THREE.Color(1.0, 0.6, 0.26)), cool = uniform(new THREE.Color(0.5, 0.82, 1.0)), red = vec3(1.0, 0.3, 0.24);
  const mine = mix(warm, cool, step(0.6, t3)), theirs = mix(cool, warm, step(0.6, t3));
  const room1 = mix(mix(mine, theirs, step(0.82, h2)), red, step(0.96, h2)).mul(h2.mul(0.5).add(0.6));
  const glowNear = mix(mix(room1, mix(cool, vec3(1.0, 0.95, 0.85), 0.5), brightFloor), vec3(0.72, 1.0, 0.84), stair);
  const glow = mix(glowNear, mix(mine, vec3(0.72, 1.0, 0.84), stair.mul(seenX).mul(0.6)).mul(0.9), far);
  // the sign: a lit board down four storeys, broken where its characters would be
  const board = step(0.14, at.x).mul(step(at.x, 0.86)).mul(mix(step(0.1, at.y).mul(step(at.y, 0.9)).mul(h2.mul(0.5).add(0.5)), float(0.6), far));
  const signLit = sign.mul(mix(board, float(0.6).mul(seenX), far));
  const signCol = mix(mix(vec3(1.0, 0.16, 0.12), vec3(0.15, 0.9, 1.0), step(0.3, t1)), mix(vec3(1.0, 0.22, 0.7), vec3(1.0, 0.68, 0.18), step(0.8, t1)), step(0.55, t1));
  const block = hsh(floor(p.y.div(14)).mul(13.1).add(floor(u.div(14)).mul(3.7))).mul(0.34).add(0.66);
  const detail = float(1).sub(smoothstep(0.1, 0.36, fw));
  const stain = texture(ctx.noise, vec2(u.mul(0.09), p.y.mul(0.011))).r;
  const storey = float(1).sub(smoothstep(0.0, 0.04, min(at.y, float(1).sub(at.y)))).mul(float(1).sub(far));
  const dayP = ctx.day.at(p);
  // ---- by day a tower is painted and lived in. Three kinds, a tower at a time: flats with a balcony to every pair of
  // bays (a tiled parapet, the room dark behind, washing, plants over the rail), a wall of framed windows (awnings,
  // shutters, flower boxes, air conditioners) and a works block (a ribbon of glass over a coloured band, fins). Every
  // storey has its slab's edge and the shade under it; a tower ends in a coping, and some in a garden that hangs
  // over, or two storeys of glass; a tall one has an open garden floor every ten storeys. ----
  const R = (v: N, a: N | number, b: N | number): N => step(a, v).mul(step(v, b));
  const cream = vec3(0.66, 0.55, 0.34), ochre = vec3(0.66, 0.41, 0.14), jade = vec3(0.27, 0.5, 0.4), coral = vec3(0.7, 0.31, 0.2), blue = vec3(0.34, 0.46, 0.58);
  const paint0 = mix(mix(mix(cream, ochre, step(0.3, t4)), blue, step(0.5, t4)), mix(jade, coral, step(0.84, t4)), step(0.66, t4));
  const paint = paint0.mul(t2.mul(0.16).add(0.82)).mul(block.mul(0.2).add(0.8)).mul(stain.mul(0.3).add(0.76));
  const trim = paint0.mul(0.35).add(vec3(0.5, 0.47, 0.4));
  const th = hsh(tk.add(5.7));
  const tile = mix(mix(vec3(0.08, 0.36, 0.33), vec3(0.62, 0.55, 0.38), step(0.3, th)), mix(vec3(0.52, 0.11, 0.07), vec3(0.64, 0.42, 0.07), step(0.8, th)), step(0.58, th));
  const ty = hsh(tk.add(71.9)), isA = step(ty, 0.45), isC = step(0.8, ty);
  const glassD = mix(vec3(0.025, 0.035, 0.05), vec3(0.12, 0.2, 0.3), at.y.mul(0.6));
  // the wall of windows (and the plain bays of the flats)
  const winB = R(at.x, 0.22, 0.78).mul(R(at.y, 0.3, 0.76)).mul(step(0.1, h1));
  const frameB = R(at.x, 0.17, 0.83).mul(R(at.y, 0.22, 0.81)).mul(step(0.1, h1));
  const crossB = max(step(abs(at.x.sub(0.5)), 0.02), step(abs(at.y.sub(0.6)), 0.012));
  const curtain = step(float(0.76).sub(h3.mul(0.34)), at.y).mul(step(h4, 0.45));
  const awnOn = step(0.68, h2).mul(step(0.1, h1)), awn = awnOn.mul(R(at.x, 0.12, 0.88)).mul(R(at.y, 0.72, 0.88));
  const awnCol = mix(mix(vec3(0.6, 0.1, 0.06), vec3(0.08, 0.3, 0.42), step(0.35, h3)), mix(vec3(0.72, 0.5, 0.08), vec3(0.12, 0.4, 0.2), step(0.8, h3)), step(0.6, h3)).mul(step(0.5, fract(u.mul(3.2))).mul(0.3).add(0.75));
  const awnShade = awnOn.mul(R(at.x, 0.12, 0.88)).mul(R(at.y, 0.52, 0.72));
  const boxB = step(0.7, h4).mul(step(0.1, h1)).mul(R(at.x, 0.2, 0.8)).mul(R(at.y, 0.2, float(0.27).add(sin(at.x.mul(47).add(h1.mul(30))).mul(0.035).add(0.035)))).mul(detail);
  const boxCol = mix(vec3(0.1, 0.3, 0.07), mix(vec3(0.7, 0.1, 0.3), vec3(0.8, 0.55, 0.1), step(0.5, h2)), step(0.72, hsh(floor(at.x.mul(14)).add(h1.mul(91)))));
  const acB = step(h4, 0.2).mul(step(0.1, h1)).mul(R(at.x, 0.56, 0.86)).mul(R(at.y, 0.06, 0.2)).mul(detail);
  const acCol = mix(vec3(0.62, 0.62, 0.58), vec3(0.12, 0.13, 0.14), R(at.x, 0.62, 0.74).mul(R(at.y, 0.085, 0.175)));
  const shutB = step(0.5, t3).mul(step(0.1, h1)).mul(max(R(at.x, 0.08, 0.17), R(at.x, 0.83, 0.92))).mul(R(at.y, 0.3, 0.76));
  let colB: N = mix(paint, trim, frameB);
  colB = mix(colB, mix(glassD, mix(vec3(0.6, 0.55, 0.42), vec3(0.3, 0.42, 0.5), step(0.5, h2)).mul(0.8), curtain.mul(0.9)).mul(float(1).sub(crossB.mul(0.5))), winB);
  colB = mix(colB, tile.mul(fract(at.y.mul(22)).mul(0.25).add(0.8)), shutB);
  colB = colB.mul(float(1).sub(awnShade.mul(0.45)));
  colB = mix(mix(mix(colB, awnCol, awn), boxCol, boxB), acCol, acB);
  let glass: N = winB.mul(float(1).sub(curtain)).mul(float(1).sub(awn)).mul(float(1).sub(shutB));
  // the flats: a balcony to a pair of bays
  const pair = u.div(bayW.mul(2)), pc = floor(pair), px = fract(pair);
  const hA = hsh(pc.mul(17.13).add(cell.y.mul(311.7)).add(tk)), hA2 = fract(hA.mul(91.7)), hA3 = fract(hA.mul(37.3));
  const stack = max(step(0.5, mod(pc.add(floor(t2.mul(2))), 2)), step(0.5, t3)).mul(isA);
  const inX = R(px, 0.05, 0.95);
  const parA = R(at.y, 0.06, 0.38).mul(inX), openA = R(at.y, 0.38, 0.94).mul(inX);
  const doorA = R(px, 0.14, 0.36).mul(R(at.y, 0.38, 0.86)), winA = R(px, 0.48, 0.86).mul(R(at.y, 0.5, 0.84));
  const deepA = mix(paint.mul(0.5), glassD, max(doorA, winA)).mul(float(1).sub(smoothstep(0.5, 0.94, at.y).mul(0.6)));
  const slat = mix(float(1), step(0.3, fract(px.mul(18))).mul(0.3).add(0.72), step(0.5, th));
  const lx = px.mul(7), lf = fract(lx), hl = hsh(floor(lx).mul(3.7).add(hA.mul(53)));
  const wash = openA.mul(step(0.5, hA2)).mul(R(lf, 0.14, 0.86)).mul(R(at.y, float(0.62).sub(hl.mul(0.18)), 0.8)).mul(step(0.3, hl)).mul(detail);
  const washCol = mix(mix(vec3(0.75, 0.74, 0.7), vec3(0.62, 0.12, 0.1), step(0.5, hl)), mix(vec3(0.16, 0.3, 0.6), vec3(0.76, 0.6, 0.14), step(0.86, hl)), step(0.68, hl));
  const lump = sin(px.mul(41).add(hA.mul(40))).mul(0.5).add(0.5).mul(sin(px.mul(17).add(hA3.mul(20))).mul(0.4).add(0.6));
  const p0 = hA.mul(0.5).add(0.05);
  const plantA = step(0.42, hA3).mul(R(px, p0, p0.add(0.4))).mul(R(at.y, float(0.3).sub(lump.mul(0.18)), float(0.4).add(lump.mul(0.2)))).mul(detail);
  const plantCol = mix(mix(vec3(0.09, 0.3, 0.07), vec3(0.2, 0.42, 0.08), lump), vec3(0.72, 0.08, 0.34), step(0.84, hA3).mul(step(0.45, lump)));
  let colA: N = mix(paint, deepA, openA);
  colA = mix(colA, tile.mul(slat).mul(mix(float(1), float(1.35), R(at.y, 0.345, 0.38))), parA);
  colA = mix(mix(colA, washCol, wash), plantCol, plantA);
  // the works block
  const ribC = R(at.y, 0.42, 0.82), mullC = step(0.44, abs(fract(at.x.mul(2)).sub(0.5))), finC = step(at.x, 0.07);
  let colC: N = mix(paint, tile.mul(mix(float(1), float(0.8), step(abs(at.y.sub(0.24)), 0.012))), R(at.y, 0.06, 0.42));
  colC = mix(colC, mix(glassD, trim.mul(0.5), mullC), ribC);
  colC = mix(colC.mul(mix(float(1), fract(at.y.mul(40)).mul(0.5).add(0.5), R(at.y, 0.82, 0.94))), trim, finC);
  let near3: N = mix(mix(colB, colA, stack), colC, isC);
  glass = mix(mix(glass, openA.mul(max(doorA, winA)).mul(float(1).sub(wash)), stack), ribC.mul(float(1).sub(mullC)).mul(float(1).sub(finC)), isC);
  // the stair's own column of slits
  near3 = mix(near3, mix(trim.mul(0.9), glassD, slit), stair);
  glass = mix(glass, slit, stair);
  // every storey: the slab's edge, and the shade under the one above
  near3 = mix(near3, trim, step(at.y, 0.06)).mul(float(1).sub(smoothstep(0.86, 1.0, at.y).mul(0.4)));
  glass = glass.mul(step(0.06, at.y));
  // a tower's own edges: a pier each side and the dark joint between two towers, and a rain pipe
  const sx = fract(u.div(segW)).mul(segW), edge = min(sx, segW.sub(sx));
  const pier = step(edge, 0.42), pipe = R(sx, 0.62, 0.74).mul(step(0.4, t1));
  near3 = mix(near3, trim.mul(float(1).sub(step(edge, 0.07).mul(0.6))), pier);
  near3 = mix(near3, vec3(0.16, 0.17, 0.17), pipe.mul(detail));
  glass = glass.mul(float(1).sub(pier)).mul(float(1).sub(pipe));
  // an open garden floor every ten storeys of a coded tower
  const gardenF = coded.mul(step(0.45, hsh(tk.add(17.3)))).mul(float(1).sub(step(0.5, abs(mod(cell.y.negate().add(floor(t1.mul(7))), 10).sub(9))))).mul(step(cell.y, -3.5));
  const leafN = texture(ctx.noise, vec2(u.mul(0.13), cell.y.mul(0.37))).g;
  const gOpen = R(at.y, 0.08, 0.92).mul(step(0.1, at.x)), gLeaf = step(at.y, leafN.mul(0.75).add(0.08)).mul(step(0.08, at.y));
  const gCol = mix(mix(trim, vec3(0.04, 0.05, 0.05), gOpen), mix(vec3(0.08, 0.28, 0.07), vec3(0.24, 0.46, 0.1), fract(leafN.mul(9))), gLeaf);
  near3 = mix(near3, gCol, gardenF.mul(float(1).sub(pier)));
  glass = glass.mul(float(1).sub(gardenF));
  // the crown of a coded tower
  const crownH = hsh(tk.add(9.1)), top2 = coded.mul(step(0.62, hsh(tk.add(13.7)))).mul(step(below, 7)).mul(float(1).sub(pier));
  const pentG = R(at.y, 0.12, 0.86).mul(float(1).sub(step(0.46, abs(fract(at.x.mul(2)).sub(0.5)))));
  near3 = mix(near3, mix(trim.mul(1.1), glassD, pentG), top2);
  glass = mix(glass, pentG, top2);
  const coping = coded.mul(step(below, 0.55)), copeShade = coded.mul(R(below, 0.55, 1.0));
  near3 = mix(near3, trim.mul(1.12), coping).mul(float(1).sub(copeShade.mul(0.45)));
  const hangN = texture(ctx.noise, vec2(u.mul(0.045), tk.mul(0.013))).r, hangF = texture(ctx.noise, vec2(u.mul(0.4), below.mul(0.3))).g;
  const hang = coded.mul(step(0.5, crownH)).mul(step(below, smoothstep(0.45, 0.72, hangN).mul(2.3).mul(hangF.mul(0.7).add(0.5))));
  near3 = mix(near3, mix(mix(vec3(0.045, 0.17, 0.045), vec3(0.14, 0.31, 0.07), hangF), vec3(0.6, 0.08, 0.3), step(0.88, crownH).mul(step(0.74, hangF))), hang);
  glass = glass.mul(float(1).sub(coping)).mul(float(1).sub(hang));
  // far off: the same tower in its paint, its bands while a storey can still be told, its own share of glass
  const bandLow = step(at.y, 0.4);
  const meanBand = mix(mix(mix(paint.mul(0.82), paint.mul(0.92), bandLow), mix(paint.mul(0.5), tile, bandLow), max(stack, isC.mul(0.9))), trim, pier.mul(seenX));
  const meanFlat = mix(paint.mul(0.8), tile.mul(0.8).add(paint.mul(0.2)), max(isA.mul(0.3), isC.mul(0.4)));
  const meanCol = mix(meanFlat, mix(meanBand, gCol, gardenF.mul(0.7)), seenY);
  const dayWall = mix(near3, mix(meanCol, mix(trim, vec3(0.08, 0.22, 0.06), hang), max(coping, hang).mul(seenY)), far);
  const dayGlass = glass.mul(float(1).sub(far));
  // by night: stained concrete and its panes
  const concrete = tintC.mul(0.42).mul(block).mul(stain.mul(0.6).add(0.55)).mul(float(1).sub(storey.mul(0.45)));
  // (where day meets night up a tower's side the panes are the day's: two layouts over one another read as a fault)
  const dayOn = smoothstep(0.0, 0.15, dayP), paneDay = mix(glass, float(0.23), far);
  const nightWall = mix(concrete, vec3(0.018, 0.022, 0.028), mix(max(pane, sign.mul(float(1).sub(far))), paneDay, dayOn));
  const wallCol = mix(nightWall, dayWall, dayP);

  // ---- floors: wet stone in 2 m flags; treads where it slopes ----
  const jd = min(abs(fract(p.x.div(2)).sub(0.5)), abs(fract(p.z.div(2)).sub(0.5)));
  const joint = float(1).sub(smoothstep(0.0, 0.012, jd)).mul(float(1).sub(smoothstep(0.02, 0.2, fwidth(p.x).add(fwidth(p.z)))));
  const slab = hsh(floor(p.x.div(2)).mul(5.3).add(floor(p.z.div(2)).mul(71.7))).mul(0.3).add(0.7);
  // a floor that slopes is a stair: a dark riser every 17.5 cm of height, a worn light nosing over it
  const slope = float(1).sub(step(0.9965, ng.y)), tr = fract(p.y.div(0.175));
  const riser = float(1).sub(smoothstep(0.0, 0.3, tr)).mul(slope), nose = smoothstep(0.82, 0.97, tr).mul(slope);
  const wet = smoothstep(0.38, 0.62, texture(ctx.noise, vec2(p.x.mul(0.031), p.z.mul(0.031))).r);
  const paved = tintC.mul(mix(float(0.15), float(0.075), wet)).mul(mix(float(1), float(3.2), dayP)).mul(slab).mul(float(1).sub(joint.mul(0.7).mul(float(1).sub(slope)))).mul(float(1).sub(riser.mul(0.75))).mul(nose.mul(0.9).add(1));
  // a side that is no wall (a deck's edge, a link's flank, a pier): stained panels 2.4 m high, a seam every 4 m
  const sd = min(abs(fract(p.y.div(2.4)).sub(0.5)), abs(fract(u.div(4)).sub(0.5)).mul(1.6));
  const seam = float(1).sub(smoothstep(0.0, 0.012, sd)).mul(float(1).sub(far));
  const streak = texture(ctx.noise, vec2(u.mul(0.35), p.y.mul(0.02))).r;
  const other = tintC.mul(mix(float(0.15), float(0.6), dayP)).mul(stain.mul(0.7).add(0.35)).mul(streak.mul(0.5).add(0.6)).mul(float(1).sub(seam.mul(0.6)));
  // the underside of a deck: concrete in coffers between beams 4 m apart, a run of pipes along it; not paving
  const bx = abs(fract(p.x.div(4)).sub(0.5)), bz = abs(fract(p.z.div(4)).sub(0.5));
  const beam = max(step(0.44, bx), step(0.44, bz)), lip = max(R(bx, 0.4, 0.44), R(bz, 0.4, 0.44)).mul(float(1).sub(beam));
  const run = mix(p.z, p.x, step(0.5, hsh(floor(p.x.div(40)).add(floor(p.z.div(40)).mul(13)))));
  const pipes = max(R(fract(run.div(8)), 0.3, 0.32), R(fract(run.div(8)), 0.34, 0.375)).mul(float(1).sub(far));
  const soffit = mix(tintC.mul(mix(float(0.12), float(0.3), dayP)).mul(stain.mul(0.5).add(0.6)).mul(beam.mul(0.35).add(0.75)).mul(float(1).sub(lip.mul(0.45))), vec3(0.2, 0.09, 0.05), pipes);
  const underS = step(ng.y, -0.5);
  // (a bed of green or a tree on a far roof is a piece in a leaf's colour: no flags on it)
  const leafy = is('piece').mul(step(tint.x.add(0.06), tint.y)).mul(step(tint.z.add(0.04), tint.y)).mul(dayP);
  const leaves = tint.xyz.mul(texture(ctx.noise, vec2(p.x.add(p.y), p.z.sub(p.y)).mul(0.21)).g.mul(0.9).add(0.45));
  const col = mix(mix(mix(mix(other, paved, flat), soffit, underS), leaves, leafy), wallCol, wall);
  // haze by distance, by day: a tower 300 m off is a third of the way to the sky's own blue, and its paint that much paler
  const haze = float(1).sub(exp(length(cameraPosition.sub(p)).mul(-0.0014))).mul(dayP).mul(wall.mul(0.5).add(0.5));
  m.colorNode = col.mul(float(1).sub(haze.mul(0.8)));

  const night = float(1).sub(dayP);
  const fill = ctx.lamps.fill(p, ng).mul(ctx.day.lamps(p)).add(ctx.lamps.skyLight(p, ng).mul(night)).add(ctx.day.bounceAt(p, ng));
  // by day a window is dark glass that takes the sky; its lamp is a trace
  const lampOn = mix(float(1), float(0.06), dayP);
  m.emissiveNode = ctx.day.horizon.mul(vec3(0.95, 0.83, 0.72)).mul(haze).mul(0.62).add(col.mul(fill).mul(float(1).sub(haze.mul(0.6)))).add(glow.mul(lit).mul(mix(float(1), mix(glass, float(1), far), dayOn)).mul(wall).mul(windows).mul(lampOn)).add(signCol.mul(signLit).mul(wall).mul(windows).mul(1.3).mul(lampOn)).add(tint.xyz.mul(is('shop')).mul(0.5).mul(lampOn));
  const glassR = dayGlass.mul(wall).mul(dayP);
  m.roughnessNode = mix(mix(float(0.9), mix(slab.mul(0.3).add(0.3), float(0.05), wet), flat), float(0.08), glassR);
  (m as N).receivedShadowNode = ctx.day.received;
  m.metalnessNode = float(0);
  if (!cut) return { material: m, hide, hideY, windows, warm, cool };
  const inHide = step(hide.x, p.x).mul(step(p.x, hide.z)).mul(step(hide.y, p.z)).mul(step(p.z, hide.w));
  m.opacityNode = float(1).sub(inHide.mul(step(hideY.x, p.y)).mul(step(p.y, hideY.y))).mul(ctx.day.below(p));
  m.alphaTest = 0.5;
  return { material: m, hide, hideY, windows, warm, cool };
}
