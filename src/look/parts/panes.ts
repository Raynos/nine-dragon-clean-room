// Windows and open shop fronts: a flat pane, and behind it a room that is not there. The line of sight is cut against a
// box behind the pane, so the room shifts as you walk past. Its back wall is one of eight painted rooms or six painted
// shops, its side walls are that picture again, mirrored and darker, and floor and ceiling carry on from its edge. All panes of a place are one mesh.
import * as THREE from 'three/webgpu';
import { glassWater } from './glass-water';
import { hash2 } from '../../core/rng';
import { resident } from './resident';
import { opposite } from './opposite';
import { twin } from '../one-text';
import { Fn, attribute, cameraPosition, cameraViewMatrix, clamp, dot, exp, float, floor, fract, hash, luminance, max, min, mix, normalize, normalWorldGeometry, positionWorld, sin, smoothstep, step, texture, uv, vec2, vec3, vec4 } from '../tsl';
import { grad } from './grad';
import type { Pane } from './shape';
import type { Weather } from '../scans/material';
import { pictureAt } from '../pictures';
import roomsUrl from '../painted/rooms.ktx2?url';
import neighboursUrl from '../painted/neighbours.ktx2?url';
import probesUrl from '../painted/probes.ktx2?url';
import shopsUrl from '../painted/shops.ktx2?url';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

/** `room` of a pane: 0 to 7 are the painted rooms, 8 to 13 the painted shops */
export const ROOMS = { kitchen: 0, living: 1, workshop: 2, bedroom: 3, noodles: 4, herbs: 5, corridor: 6, mahjong: 7, roast: 8, goods: 9, tea: 10, repairs: 11, tailor: 12, noodleShop: 13 } as const;
/** added to `room` of a home: close by a net curtain hangs in its window. (Not in others: the temple's windows over the market are looked through from the title) */
export const NETTED = 16;

interface Pictures { rooms: THREE.Texture; shops: THREE.Texture; neighbours?: THREE.Texture; probes?: THREE.Texture }

export async function roomPictures(): Promise<Pictures> {
  const [rooms, shops, neighbours, street] = await Promise.all([pictureAt(roomsUrl), pictureAt(shopsUrl), pictureAt(neighboursUrl), pictureAt(probesUrl)]);
  for (const t of [rooms, shops]) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; }
  rooms.name = 'Painted • rooms'; shops.name = 'Painted • shops';
  const probes = (street as THREE.CompressedTexture).isCompressedTexture ? street : undefined;
  if (probes) { probes.name = 'The street opposite'; probes.colorSpace = THREE.SRGBColorSpace; }
  else street.dispose();
  // If decoding failed, don't put a rectangle of the fallback colour behind a window.
  if (!(neighbours as THREE.CompressedTexture).isCompressedTexture) {
    neighbours.dispose();
    return { rooms, shops, probes };
  }
  neighbours.name = 'The neighbours';
  neighbours.colorSpace = THREE.NoColorSpace;
  return { rooms, shops, neighbours, probes };
}

export function paneMesh(panes: readonly Pane[]): THREE.BufferGeometry {
  const n = panes.length, p = new Float32Array(n * 12), normal = new Float32Array(n * 12), t = new Float32Array(n * 8), data = new Float32Array(n * 16), tint = new Float32Array(n * 12), index: number[] = [];
  const homes = new Uint8Array(n * 16), probes = new Uint8Array(n * 16);
  panes.forEach((q, i) => {
    // Don't identify a flat by the brightness of its lamps. Every
    // dark window would have the same curtains and the same stains.
    const [x,y,z] = q.at.map((m) => Math.round(m * 100));
    const seed = hash2(x, z, y) * 0x1000000;
    const home = [seed & 255, Math.round(255 * (q.who ?? 0)), (seed >> 8) & 255, seed >> 16];
    const [r, u] = [q.right, q.up], out = [r[1] * u[2] - r[2] * u[1], r[2] * u[0] - r[0] * u[2], r[0] * u[1] - r[1] * u[0]];
    [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([a, b], k) => {
      for (let c = 0; c < 3; c++) { p[i * 12 + k * 3 + c] = q.at[c] + r[c] * a * q.wide + u[c] * b * q.tall; normal[i * 12 + k * 3 + c] = out[c]; tint[i * 12 + k * 3 + c] = (q.colour ?? [1, 1, 1])[c]; }
      homes.set(home, i * 16 + k * 4);
      if (q.probe) probes.set(q.probe, i * 16 + k * 4);
      t.set([a, b], i * 8 + k * 2); data.set([q.wide, q.tall, q.room, q.lit], i * 16 + k * 4);
    });
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(normal, 3)); g.setAttribute('uv', new THREE.BufferAttribute(t, 2));
  g.setAttribute('aHome', new THREE.BufferAttribute(homes, 4, true));
  g.setAttribute('aProbe', new THREE.BufferAttribute(probes, 4, true));
  g.setAttribute('aPane', new THREE.BufferAttribute(data, 4)); g.setAttribute('aTint', new THREE.BufferAttribute(tint, 3)); g.setIndex(index);
  return g;
}

/** `day`, by day alone: the sky a pane mirrors, for the way it looks (read inside an Fn) */
export function paneMaterial(pictures: Pictures, noise: THREE.Texture, sky: Weather, day?: (way: N) => N): THREE.MeshStandardNodeMaterial {
  return day ? glazed(pictures, noise, sky, day) : twin([paneMaterial, pictures, noise, sky], () => glazed(pictures, noise, sky));
}
function glazed(pictures: Pictures, noise: THREE.Texture, sky: Weather, day?: (way: N) => N): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial();
  mat.name = 'Panes';
  const pane: N = attribute('aPane', 'vec4'), tint: N = attribute('aTint', 'vec3'), at: N = uv(), W: N = pane.x, H: N = pane.y, code: N = floor(pane.z.add(.5)), /* 16 and more: a home that wants a net curtain close by (NETTED) */ netted: N = step(15.5, code), which: N = code.sub(netted.mul(16)), shop: N = step(7.5, which);
  const n: N = normalWorldGeometry, across: N = normalize(vec3(n.z, 0, n.x.negate()).add(vec3(1e-5, 0, 0))), eye: N = normalize(positionWorld.sub(cameraPosition));
  const home: N = attribute('aHome', 'vec4');
  const seed: N = mix(home.x, fract(pane.w.mul(97.31)), step(.0001, pane.w)), h1: N = hash(seed.mul(9173).add(1)), h2: N = hash(seed.mul(5501).add(2)), h3: N = hash(seed.mul(3307).add(3));
  // the room behind: a little wider and taller than the pane, 2.2 to 3.4 m deep (a shop 2.6)
  const dir: N = vec3(dot(eye, across), eye.y, max(dot(eye, n).negate(), .03)), from: N = vec3(at.x.mul(W), at.y.mul(H), 0);
  const water: N = sky.runoff ? glassWater(from.xy, pane.xy, home.xz, sky.wet.mul(shop.oneMinus()), sky.runoff) : vec4(0);
  const spare: N = mix(h1.mul(.5).add(.35), float(.12), shop), deep: N = mix(h2.mul(1.2).add(2.2), float(2.4), shop), under: N = mix(float(.75), float(.1), shop), over: N = mix(float(.45), float(.25), shop);
  const lo: N = vec3(spare.negate(), under.negate(), 0), hi: N = vec3(W.add(spare), H.add(over), deep);
  const wall: N = mix(lo, hi, step(0, dir)), long: N = wall.sub(from).div(mix(min(dir, -1e-4), max(dir, 1e-4), step(0, dir)));
  const t: N = min(long.x, min(long.y, long.z)), hit: N = from.add(dir.mul(t)), inward: N = clamp(hit.z.div(deep), 0, 1);
  // where that is on the painted back wall. The sides fold out from the picture's edges
  const back: N = hit.xy.sub(lo.xy).div(hi.xy.sub(lo.xy)), fold: N = float(1).sub(inward).mul(.16), flank: N = float(1).sub(inward).mul(.6), side: N = step(long.x, min(long.y, long.z)), lid: N = step(long.y, min(long.x, long.z));
  const flat: N = vec2(mix(back.x, mix(flank, float(1).sub(flank), step(.5, back.x)), side), mix(back.y, mix(fold, float(1).sub(fold), step(.5, back.y)), lid));
  // (every other room the other way round: eight pictures are few for a whole city, and in a tower's front the same one stands twice beside itself. A shop has writing in it)
  const turned: N = step(.5, hash(seed.mul(7177).add(4))).mul(shop.oneMinus()), seenAt: N = vec2(mix(flat.x, flat.x.oneMinus(), turned), flat.y);
  const cell: N = mix(vec2(4, 2), vec2(2, 3), shop), id: N = which.sub(shop.mul(8)), col: N = id.mod(cell.x), row: N = floor(id.div(cell.x));
  const inset: N = clamp(seenAt.sub(water.xy.mul(.023)), .012, .988), place: N = vec2(inset.x.add(col).div(cell.x), inset.y.add(cell.y.sub(1).sub(row)).div(cell.y));
  // (the picture jumps at the folds: its sharpness is taken from the pane, not from there)
  const picture = (of: THREE.Texture): N => grad(of, place, at.mul(.4).div(cell));
  const painted: N = mix(picture(pictures.rooms).rgb, picture(pictures.shops).rgb, shop);
  const room: N = painted.mul(painted.mul(1.6).add(1)).mul(mix(float(1), float(.42).add(inward.mul(.5)), max(side, lid)));
  // curtains in some flats, drawn part of the way; their folds glow with the room's light
  const kind: N = h3.mul(5).floor(), drawn: N = step(kind, 1.5).mul(shop.oneMinus()), edge: N = h1.mul(.75).add(.2), x: N = mix(at.x, at.x.oneMinus(), step(.5, h2));
  const cloth: N = drawn.mul(smoothstep(edge, edge.add(.015), x).oneMinus()), folds: N = sin(x.mul(W).mul(41).add(sin(at.y.mul(4)).mul(1.4))).mul(.25).add(.72);
  const dye: N = mix(vec3(.62, .4, .2), mix(vec3(.5, .16, .1), vec3(.28, .4, .36), step(.6, h1)), step(.45, h2));
  const blind: N = step(3.5, kind).mul(shop.oneMinus()).mul(step(h1.mul(.7).add(.1), at.y)), slat: N = smoothstep(.12, .3, fract(at.y.mul(H).mul(16)));
  const inside = pictures.neighbours ? resident(pictures.neighbours, room, home, from, dir, hit.z, W, sky.seconds ?? float(0)) : room;
  let seen: N = mix(inside, dye.mul(folds).mul(.5), cloth);
  seen = mix(seen, vec3(.5, .4, .26).mul(slat).mul(.5), blind);
  // (nobody stands before a home and looks into a room that is only a picture: from some 13 m on a net curtain takes over, thin at first and whole at 9. What is behind it still moves a little)
  const net: N = netted.mul(smoothstep(13, 9, positionWorld.sub(cameraPosition).length())).mul(shop.oneMinus()).mul(max(cloth, blind).oneMinus()), weave: N = sin(at.x.mul(W).mul(29).add(sin(at.y.mul(3)).mul(1.1))).mul(.16).add(.84);
  seen = mix(seen, vec3(.62, .43, .24).mul(weave).mul(at.y.mul(-.35).add(1)).mul(.42), net.mul(.86));
  const dust: N = texture(noise, vec2(at.x.mul(W).mul(.7), at.y.mul(H).mul(.2)).add(seed)).r, soil: N = clamp(dust.mul(.5).add(smoothstep(.0, .3, at.y).oneMinus().mul(.35)), 0, .8).mul(mix(float(1), float(.3), shop));
  const film: N = soil.mul(water.w.mul(.52).oneMinus());
  // lit is 0 for a dark flat; the rest are dimmer or brighter by it
  // (and only so many homes are awake at this hour; a shop keeps its light)
  const lit: N = pane.w.mul(sky.power).mul(sky.home ? max(shop, step(fract(h2.mul(41.3).add(h3.mul(7.9))), sky.home)) : float(1));
  mat.colorNode = mix(vec3(.012, .014, .016), vec3(.05, .047, .04), film).mul(shop.oneMinus());
  mat.roughnessNode = mix(mix(float(.055), float(.45), film).mul(water.z.mul(.65).oneMinus()), float(1), shop);
  // Every pane stands upright. Its tangent frame is already here for the room ray.
  if (sky.runoff) mat.normalNode = cameraViewMatrix.transformDirection(n.add(across.mul(water.x)).add(vec3(0,water.y,0)));
  mat.metalnessNode = float(0);
  const glassy: N = shop.oneMinus();
  mat.emissiveNode = seen.mul(tint).mul(lit).mul(film.mul(.6).oneMinus()).mul(mix(float(5.5), float(6.5), shop));
  if (day) {
    // by day a curtain is seen from outside, and glass is as bright as the sky it mirrors
    const own = mat.emissiveNode as N;
    mat.colorNode = mix(mat.colorNode as N, mix(dye, vec3(.5, .4, .26).mul(slat), blind), max(cloth, blind).mul(.5).mul(glassy));
    mat.emissiveNode = Fn(() => { const way: N = eye.sub(n.mul(dot(eye, n).mul(2))), face: N = float(1).sub(clamp(dot(eye, n).negate(), 0, 1)); return own.add(day(way).mul(face.mul(face).mul(face).mul(face).mul(.85).add(.09)).mul(film.oneMinus()).mul(glassy)); })();
  }
  if (sky.cut) {
    // the power is out: one flat in fifteen has a candle, a seventh of a lit room
    const candle: N = step(fract(h1.mul(71.7).add(h3.mul(13.3))), .067).mul(sky.cut.oneMinus()).mul(glassy);
    mat.emissiveNode = (mat.emissiveNode as N).add(room.mul(vec3(1, .52, .18)).mul(candle.mul(.15 * 5.5)));
  }
  if (pictures.probes && !day) {
    const local = from.xy.sub(pane.xy.mul(.5));
    mat.emissiveNode = opposite(pictures.probes,mat.emissiveNode,dir,local,film,sky,water);
  }
  void exp; void luminance;
  return mat;
}
