// Windows: one quad of glass, and behind it a room that is not there. The ray from
// the eye is cut against a box in the wall's own frame (interior mapping, bible
// 4.12), so every window shows a lit room with depth and parallax for no geometry:
// walls, floor, a ceiling lamp, furniture on the back wall, curtains and blinds
// in the pane. Seeded per instance: lit or dark, lamp colour, room size, dressing.
import * as THREE from 'three/webgpu';
import {
  attribute, positionWorld, normalWorldGeometry, cameraPosition, uv, vec2, vec3, float, step, smoothstep, mix, min, max,
  dot, normalize, hash, abs, fract, floor, sin, texture, clamp, length, exp,
} from './tsl';
import type { LookCtx } from './surface';

type N = any;

/** A unit quad facing +z, centred on x, standing on y = 0. Scale it to the pane. */
export function glassQuad(): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(1, 1);
  g.translate(0, 0.5, 0);
  return g;
}

export function makeGlassMaterial(ctx: LookCtx): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial();
  const seed = attribute('aSeed', 'float');
  const data = attribute('aData', 'vec4'); // pane width, height, mullions across, lit bias
  const W = data.x, H = data.y;
  const h1 = hash(seed.mul(9173.3).add(1)), h2 = hash(seed.mul(5501.7).add(2)), h3 = hash(seed.mul(3307.1).add(3)), h4 = hash(seed.mul(1201.9).add(4));
  const uvn = uv();
  const Ng = normalWorldGeometry;
  const T = normalize(vec3(Ng.z, 0, Ng.x.negate()).add(vec3(1e-5, 0, 0)));
  const Vw = normalize(positionWorld.sub(cameraPosition));
  // the ray in the wall's frame: x across, y up, z into the room
  const dir = vec3(dot(Vw, T), Vw.y, dot(Vw, Ng).negate().max(0.02));
  const o = vec3(uvn.x.mul(W), uvn.y.mul(H), 0);
  // the room: wider than the pane, a sill below, a head above
  const side = h2.mul(1.4).add(0.5), sill = float(0.95), head = h3.mul(0.5).add(0.25);
  const D = h4.mul(2.4).add(2.4);
  const lo = vec3(side.negate(), sill.negate(), 0), hi = vec3(W.add(side), H.add(head), D);
  const pos = mix(lo, hi, step(0, dir));
  const inv = float(1).div(mix(dir.sub(1e-4), dir.add(1e-4), step(0, dir)));
  const tv = pos.sub(o).mul(inv);
  const t = min(tv.x, min(tv.y, tv.z));
  const hit = o.add(dir.mul(t));
  const onBack = step(tv.z, min(tv.x, tv.y).add(1e-4));
  const onSide = step(tv.x, min(tv.y, tv.z)).mul(float(1).sub(onBack));
  const onFloorCeil = float(1).sub(onBack).sub(onSide).max(0);
  const onFloor = onFloorCeil.mul(step(dir.y, 0));
  const onCeil = onFloorCeil.sub(onFloor);

  // wall colour: the mint, cream, pink and blue of old flats
  const pal = h1.mul(4);
  const wc = mix(mix(vec3(0.42, 0.56, 0.47), vec3(0.62, 0.56, 0.42), smoothstep(0.8, 1.2, pal)),
    mix(vec3(0.6, 0.44, 0.42), vec3(0.4, 0.5, 0.6), smoothstep(2.8, 3.2, pal)), smoothstep(1.8, 2.2, pal));
  // furniture on the back wall: a cabinet, a doorway, a picture, a shelf line
  const bx = hit.x.add(side).div(W.add(side.mul(2))), by = hit.y.add(sill).div(H.add(head).add(sill));
  const cabX = h3.mul(0.5).add(0.08);
  const cab = step(cabX, bx).mul(step(bx, cabX.add(0.3))).mul(step(by, h2.mul(0.25).add(0.3)));
  const doorX = fract(h3.add(0.55));
  const door = step(doorX, bx).mul(step(bx, doorX.add(0.2))).mul(step(by, 0.72));
  const pic = step(abs(bx.sub(fract(h1.mul(3.3)))), 0.07).mul(step(abs(by.sub(0.68)), 0.09));
  const shelf = step(abs(by.sub(0.52)), 0.012).mul(step(h4, 0.5));
  let back: N = mix(wc, vec3(0.2, 0.12, 0.07), cab);
  back = mix(back, vec3(0.05, 0.045, 0.04), door.mul(step(0.4, h2)));
  back = mix(back, vec3(0.75, 0.1, 0.06), pic); // a red almanac or a door god
  back = mix(back, vec3(0.12, 0.08, 0.05), shelf);
  const floorC = mix(vec3(0.2, 0.13, 0.09), vec3(0.3, 0.3, 0.28), step(0.5, h4));
  let room: N = back.mul(onBack).add(wc.mul(0.9).mul(onSide)).add(floorC.mul(onFloor)).add(wc.mul(0.5).add(0.22).mul(onCeil));
  // the room's own lamp: a tube or a bulb under the ceiling
  const lampP = vec3(W.mul(h2.mul(0.8).add(0.1)), H.add(head).sub(0.12), D.mul(h1.mul(0.4).add(0.3)));
  const ld = hit.sub(lampP);
  const tube = step(0.76, h3); // fluorescent tubes are long across the room
  const dl = length(vec3(ld.x.mul(mix(float(1), float(0.45), tube)), ld.y, ld.z));
  const lampCol = mix(mix(vec3(1.0, 0.56, 0.2), vec3(1.0, 0.72, 0.4), step(0.3, h4)), mix(vec3(0.72, 1.0, 0.86), vec3(0.85, 0.93, 1.0), step(0.8, h4)).mul(0.75), tube);
  const lampI = h1.mul(1.3).add(1.0);
  const lit = lampCol.mul(lampI).div(dl.mul(dl).add(0.9));
  const bulb = exp(dl.mul(dl).mul(-60)).mul(onCeil).mul(5);
  // a television throws a cold flicker in some
  const tvOn = step(0.82, h2);
  const tvP = vec3(W.mul(0.5), float(0.1), D.sub(0.3));
  const tvd = length(hit.sub(tvP));
  const tvFl = sin(ctx.time.mul(7.3).add(seed.mul(60))).mul(sin(ctx.time.mul(3.1).add(seed.mul(17)))).mul(0.35).add(0.65);
  const tvL = vec3(0.35, 0.55, 1.0).mul(tvOn).mul(tvFl).mul(1.1).div(tvd.mul(tvd).add(0.7));
  // a red altar lamp low on the back wall in a few
  const altarOn = step(0.86, h3);
  const ad = length(hit.sub(vec3(W.mul(0.8), float(-0.2), D)));
  const altar = vec3(1.0, 0.07, 0.03).mul(altarOn).mul(1.6).div(ad.mul(ad).mul(6).add(0.25));
  room = room.mul(lit.add(tvL).add(altar)).add(lampCol.mul(bulb));

  // in the pane: curtains from one side, or blinds, or a dirty film
  const kind = floor(fract(h4.mul(7.3)).mul(5));
  const curtain = step(abs(kind.sub(1)), 0.5).add(step(abs(kind.sub(3)), 0.5)).add(step(abs(kind.sub(4)), 0.5));
  const cEdge = h2.mul(0.7).add(0.25);
  const fromLeft = step(0.5, h1);
  const cu = mix(uvn.x, uvn.x.oneMinus(), fromLeft);
  // (a shop's front is open: nothing hangs in it)
  const cCover = curtain.mul(step(cu, cEdge)).mul(step(data.w, 0.45));
  const folds = sin(cu.mul(W).mul(38).add(sin(uvn.y.mul(5)).mul(1.5))).mul(0.22).add(0.78);
  const cCol = mix(vec3(0.75, 0.62, 0.42), mix(vec3(0.5, 0.2, 0.18), vec3(0.3, 0.42, 0.45), step(0.5, h3)), step(0.4, h2));
  const blind = step(abs(kind.sub(2)), 0.5);
  const slat = step(fract(uvn.y.mul(H).mul(14)), 0.62);
  const bCover = blind.mul(slat).mul(step(h3.mul(0.5).add(0.1), uvn.y)); // lowered from the top
  // light through cloth: the room's mean glow, tinted
  const glow = lampCol.mul(lampI).mul(0.3);
  let pane: N = mix(room, cCol.mul(glow).mul(folds), cCover);
  pane = mix(pane, vec3(0.8, 0.78, 0.7).mul(glow).mul(0.7), bCover);
  // mullions drawn in the pane when the bay has no frame geometry (the far LOD)
  const nm = data.z;
  const mu = fract(uvn.x.mul(nm));
  const bars = step(0.5, nm).mul(max(step(mu, 0.035), step(0.965, mu)).max(step(abs(uvn.y.sub(0.66)), 0.014)).max(step(uvn.y, 0.02)).max(step(0.98, uvn.y)));
  // grime on the glass: heavier low and at the edges, streaked
  const gn = texture(ctx.noise, vec2(uvn.x.mul(W).mul(0.9), uvn.y.mul(H).mul(0.25)).add(seed.mul(13.7)));
  const film = clamp(gn.b.mul(0.5).add(gn.r.mul(0.3)).add(smoothstep(0.35, 0.0, uvn.y).mul(0.25)), 0, 1);
  const clear = mix(float(1), float(0.45), film);

  // lit or dark: more dark flats than lit ones, by seed and the bay's own bias
  // whole stairwells sleep while others are awake: the share lit drifts across a wall
  const wp = vec2(positionWorld.x.add(positionWorld.z), positionWorld.y);
  const awake = texture(ctx.noise, wp.mul(0.011)).g.sub(0.5).mul(ctx.day.field ? 0.2 : 0.9);
  // (in a city by openness the deep is lit all day: few rooms are dark)
  const on = step(fract(h1.mul(3.7).add(h3)), data.w.add(ctx.day.field ? 0.8 : 0.62).add(awake));
  const dim = mix(float(ctx.day.field ? 0.1 : 0.03), float(1), on);
  const inside = pane.mul(clear).mul(dim).mul(float(1).sub(bars));

  mat.colorNode = mix(vec3(0.015, 0.018, 0.02), vec3(0.06, 0.06, 0.055), max(bars, film.mul(0.5)));
  mat.roughnessNode = mix(float(0.05), float(0.5), max(bars, film.mul(0.6)));
  mat.metalnessNode = float(0);
  // (by openness a lit room must stand against daylight in the street: its lamp is seen as the eye sees it, not as the film does)
  mat.emissiveNode = inside.mul(2.3).mul(ctx.day.kept(positionWorld, 0.12)).mul(ctx.day.field ? mix(vec3(1), vec3(3.2, 2.6, 1.9), ctx.day.k).mul(mix(float(1), float(0.4), step(0.45, data.w))) : vec3(1));
  (mat as N).receivedShadowNode = ctx.day.received;
  return mat;
}
