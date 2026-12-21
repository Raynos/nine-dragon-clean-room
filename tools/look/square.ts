// The proof scene: one corner of Dragon Gate Square (龍門廣場), about 60 by 60 m,
// built only from the look kit. The square's floor is y = 0. You arrive from the
// south over a gangway (z > 0), with stalls along the west wall, the Fook Tak
// temple to the north, the bounty wall to the east, the drop into the Throat
// beyond the east railing, and the Spire far above up the north alley.
import * as THREE from 'three/webgpu';
import { Look, BAY_W, ST, Geo, S, V3, xform, KitChunk } from '../../src/look/index';
import { dressFacade, dressBlock, dressWall, slotsFor } from '../../src/look/facade';
import { temple, bountyWall, lanternString, cableSpan, skyBridge, monorailBeam, monorailTrain, spireGeo, slab } from '../../src/look/sets';
import { rng } from '../../src/look/rng';

// the plan, on the 3.2 m bay grid
export const SQ = { x0: -11.2, x1: 17.6, z0: -44.8, z1: 0, bridgeHalf: 4.8, bridgeZ: 14.4, alleyHalf: 4.8, alleyZ: -92.8, canyonX: 49.6 };
/**
 * Where a body may stand, for the proof page's walk and for whoever places people: floors and
 * solids as [x0, z0, x1, z1]. `marks` are the spots the mockup puts people, each with a facing
 * (radians, 0 looks north): the Courier lane stands its crowd there, 1.7 m tall, to check scale.
 */
export const WALK = {
  start: [0, 6] as [number, number],
  floors: [[-11.2, -44.8, 17.6, 0], [-4.8, 0, 4.8, 38], [-4.8, -92.8, 4.8, -44.8]] as [number, number, number, number][],
  solids: [
    [-10.4, -41.4, 7.4, -30.6],   // the temple's plinth and steps
    [-2.4, -27.2, -0.6, -25.4],   // the incense burner
    [-11.2, -23.6, -6.7, -1.2],   // the west stall row
    [6.6, -15.3, 10.5, -6.4],     // the two stalls on the paving
    [10.9, -25.2, 15.9, -20.0],   // the bounty wall
  ] as [number, number, number, number][],
  marks: [
    [-6.2, -5.0, 1.57], [-6.2, -14.0, 1.57], [-6.0, -19.0, 1.57],   // at the stalls, buying
    [-9.3, -7.9, -1.57], [-9.3, -16.9, -1.57],                      // behind the counters, cooking
    [-1.5, -29.4, 0], [1.2, -28.6, 0.3], [-4.0, -27.5, -0.2],       // before the temple steps
    [12.4, -19.4, 0.72], [14.0, -19.0, 0.6],                        // reading the bounty wall
    [3.0, -10.0, 3.0], [0.5, -16.0, 0.4], [9.0, -3.0, 2.0],         // crossing the square under umbrellas
  ] as [number, number, number][],
};

/** The sky over the square and the Throat beside it: the jagged gap the Spire stands in. */
export const SKY = { rect: [-11.2, -44.8, 49.6, 14.4] as [number, number, number, number], top: 98, falloff: 95 };
export const FIELD = { min: new THREE.Vector3(-16, -4, -50), max: new THREE.Vector3(36, 30, 42) };

export interface Square {
  group: THREE.Group;
  train: THREE.Object3D;
  /** advance what moves */
  update(time: number): void;
  ground: THREE.Mesh;
}

function quadGeo(rects: [number, number, number, number][], y: number): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  for (const [x0, z0, x1, z1] of rects) {
    const b = pos.length / 3;
    pos.push(x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0);
    nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

export function buildSquare(look: Look): Square {
  const { tier, scene } = look;
  const chunk = look.kit.chunk();
  const group = new THREE.Group();
  const r = rng(260);

  // how much detail a bay gets, by its distance from where the hero can stand
  const playable = new THREE.Box3(new THREE.Vector3(SQ.x0, 0, SQ.z0), new THREE.Vector3(SQ.x1, 3, SQ.bridgeZ));
  const detail = (p: THREE.Vector3) => {
    const d = playable.distanceToPoint(p);
    return (d < tier.bayDetailDist ? 1 : 0) | (d < tier.dressDist ? 2 : 0);
  };
  const far = () => 0;

  // ---- the ground: wet paving on the square, the gangway and the alley ----
  const ground = new THREE.Mesh(quadGeo([
    [SQ.x0, SQ.z0, SQ.x1, SQ.z1],
    [-SQ.bridgeHalf, SQ.z1, SQ.bridgeHalf, SQ.bridgeZ + 26],
    [-SQ.alleyHalf, SQ.alleyZ, SQ.alleyHalf, SQ.z0],
  ], 0), look.materials.ground);
  ground.name = 'ground';
  group.add(ground);
  look.air.setOpenGround(SQ.x0, SQ.x1, SQ.z0, SQ.bridgeZ, 0);
  look.lamps.occlude(-200, -30, -200, 200, -0.01, 200);

  // ---- the blocks: west (L), north-west (BL), north-east (BR), the east tower (RT) ----
  const fl = (h: number) => Math.round(h / ST);
  // west wall, facing +x, from the gangway's gap to the north corner
  dressBlock(look, chunk, { x: SQ.x0, y: 0, z: 16, yaw: Math.PI / 2, bays: 19, floors: fl(112), seed: 1, shops: true, detail, signs: 15, relief: 2.0, vary: 6 });
  dressFacade(look, chunk, { x: SQ.x0, y: -ST * 12, z: 16, yaw: Math.PI / 2, bays: 5, floors: 12, seed: 11, detail });
  look.lamps.occlude(SQ.x0 - 30, -5, -60, SQ.x0, 200, 20);
  // north-west block, facing +z
  dressBlock(look, chunk, { x: SQ.x0, y: 0, z: SQ.z0, yaw: 0, bays: 2, floors: fl(126), seed: 2, shops: true, detail, signs: 2, relief: 1.6 });
  look.lamps.occlude(SQ.x0, -5, SQ.z0 - 40, -SQ.alleyHalf, 200, SQ.z0);
  // north-east block, facing +z
  dressBlock(look, chunk, { x: SQ.alleyHalf, y: 0, z: SQ.z0, yaw: 0, bays: 4, floors: fl(98), seed: 3, shops: true, detail, signs: 6, relief: 2.0, vary: 5 });
  look.lamps.occlude(SQ.alleyHalf, -5, SQ.z0 - 40, 40, 200, SQ.z0);
  // the alley's two walls, running north
  const alleyBays = Math.round((SQ.z0 - SQ.alleyZ) / BAY_W);
  dressFacade(look, chunk, { x: -SQ.alleyHalf, y: 0, z: SQ.z0, yaw: Math.PI / 2, bays: alleyBays, floors: fl(126), seed: 4, shops: true, detail, signs: 6 });
  dressFacade(look, chunk, { x: SQ.alleyHalf, y: 0, z: SQ.alleyZ, yaw: -Math.PI / 2, bays: alleyBays, floors: fl(98), seed: 5, shops: true, detail, signs: 6 });
  // the east tower: its west face on the square, its south face on the Throat
  const rtZ = -25.6, rtX1 = SQ.x1 + 16;
  dressBlock(look, chunk, { x: SQ.x1, y: 0, z: SQ.z0, yaw: -Math.PI / 2, bays: 6, floors: fl(105), seed: 6, shops: true, detail, signs: 10, relief: 2.0, vary: 5 });
  dressBlock(look, chunk, { x: SQ.x1, y: 0, z: rtZ, yaw: 0, bays: 5, floors: fl(105), seed: 7, detail, signs: 6, relief: 2.6, footFloors: 0, vary: 5 });
  dressFacade(look, chunk, { x: SQ.x1, y: -ST * 30, z: rtZ, yaw: 0, bays: 5, floors: 30, seed: 17, detail });
  look.lamps.occlude(SQ.x1, -5, SQ.z0, rtX1, 200, rtZ);

  // ---- the Throat: its far wall, its north end, and the faces under the square ----
  // (dressed as the city's walls are: bays from end to end, and stacked additions in slots of free air)
  slab(chunk, SQ.canyonX + 0.1, -ST * 30, -64, SQ.canyonX + 0.4, ST * 30, 38.4, 0x3a3936);
  dressWall(look, chunk, { x: SQ.canyonX, y: -ST * 30, z: -64, yaw: -Math.PI / 2, width: 102.4, floors: 60, seed: 8, clear: 1.5, slots: slotsFor(102.4, 60, 4, 8, 0) }, { detail, skin: 0.05, spare: 0.16 });
  dressFacade(look, chunk, { x: rtX1, y: -ST * 30, z: -64, yaw: 0, bays: 5, floors: 60, seed: 9, detail });
  dressBlock(look, chunk, { x: rtX1, y: -ST * 30, z: rtZ, yaw: Math.PI / 2, bays: 12, floors: 60, seed: 10, detail, relief: 3.0, vary: 8 });
  // under the square's east and south edges
  dressFacade(look, chunk, { x: SQ.x1, y: -ST * 30, z: 0, yaw: Math.PI / 2, bays: 8, floors: 30, seed: 12, detail });
  dressFacade(look, chunk, { x: SQ.bridgeHalf, y: -ST * 30, z: 0, yaw: 0, bays: 4, floors: 30, seed: 13, detail });
  dressFacade(look, chunk, { x: SQ.x0, y: -ST * 12, z: 0, yaw: 0, bays: 2, floors: 12, seed: 14, detail });
  // the gate block to the south: the covered road comes in through its arch
  const gateSkip = (bay: number, floor: number) => floor < 2 && bay >= 14 && bay <= 16;
  dressBlock(look, chunk, { x: SQ.canyonX, y: 0, z: SQ.bridgeZ, yaw: Math.PI, bays: 23, floors: fl(84), seed: 15, detail, skip: gateSkip, signs: 4, relief: 2.4, footFloors: 2, vary: 8 });
  dressFacade(look, chunk, { x: SQ.canyonX, y: -ST * 30, z: SQ.bridgeZ, yaw: Math.PI, bays: 23, floors: 30, seed: 16, detail: far });
  look.lamps.occlude(-60, -5, SQ.bridgeZ, -SQ.bridgeHalf, 200, SQ.bridgeZ + 30);
  look.lamps.occlude(SQ.bridgeHalf, -5, SQ.bridgeZ, 60, 200, SQ.bridgeZ + 30);
  look.lamps.occlude(-SQ.bridgeHalf, 7, SQ.bridgeZ, SQ.bridgeHalf, 200, SQ.bridgeZ + 30);

  // ---- the gap overhead is jagged: upper storeys built out over the square at different heights ----
  const lean = (x0: number, z0: number, x1: number, z1: number, f0: number, f1: number, face: { x: number; z: number; yaw: number; bays: number }, seed: number) => {
    slab(chunk, x0, f0 * ST - 0.5, z0, x1, f1 * ST + 0.6, z1, 0x5a5852);
    dressFacade(look, chunk, { x: face.x, y: f0 * ST, z: face.z, yaw: face.yaw, bays: face.bays, floors: f1 - f0, seed, detail: far });
  };
  lean(SQ.x0, -35.2, SQ.x0 + 4.75, -12.8, 15, 25, { x: SQ.x0 + 4.8, z: -12.8, yaw: Math.PI / 2, bays: 7 }, 31);
  lean(SQ.x0, -12.8, SQ.x0 + 2.35, 0, 21, 30, { x: SQ.x0 + 2.4, z: 0, yaw: Math.PI / 2, bays: 4 }, 32);
  lean(SQ.alleyHalf, SQ.z0, SQ.x1, SQ.z0 + 3.95, 11, 19, { x: SQ.alleyHalf, z: SQ.z0 + 4, yaw: 0, bays: 4 }, 33);
  lean(SQ.x1 - 5.55, SQ.z0, SQ.x1, rtZ, 19, 27, { x: SQ.x1 - 5.6, z: SQ.z0, yaw: -Math.PI / 2, bays: 6 }, 34);
  lean(-9.6, SQ.bridgeZ - 4.75, 6.4, SQ.bridgeZ, 9, 16, { x: 6.4, z: SQ.bridgeZ - 4.8, yaw: Math.PI, bays: 5 }, 35);
  lean(SQ.x0, SQ.z0, -SQ.alleyHalf, SQ.z0 + 2.75, 24, 33, { x: SQ.x0, z: SQ.z0 + 2.8, yaw: 0, bays: 2 }, 36);
  // and bridges thrown across it high up
  skyBridge(look, chunk, SQ.x0, 52, -22, 0, SQ.x1 - SQ.x0, 8);
  skyBridge(look, chunk, SQ.x0 + 4.8, 74, -30, 0, SQ.x1 - 5.6 - (SQ.x0 + 4.8), 9);

  // roofs and soffits the bays leave open
  slab(chunk, SQ.x0 - 20, fl(112) * ST, -60, SQ.x0, fl(112) * ST + 1, 16);
  slab(chunk, SQ.x0, fl(126) * ST, -100, -SQ.alleyHalf, fl(126) * ST + 1, SQ.z0);
  slab(chunk, SQ.alleyHalf, fl(98) * ST, -100, SQ.x1, fl(98) * ST + 1, SQ.z0);
  slab(chunk, SQ.x1, fl(105) * ST, SQ.z0, rtX1, fl(105) * ST + 1, rtZ);
  // the square's edge beams and the gangway's girders
  slab(chunk, SQ.x1 - 0.4, -1.2, rtZ, SQ.x1 + 0.3, -0.02, 0, 0x6f6c66);
  slab(chunk, SQ.bridgeHalf, -1.2, -0.4, SQ.x1 + 0.3, -0.02, 0.3, 0x6f6c66);
  slab(chunk, SQ.x0, -1.2, -0.4, -SQ.bridgeHalf, -0.02, 0.3, 0x6f6c66);
  for (const sx of [-1, 1]) slab(chunk, sx * SQ.bridgeHalf - 0.25, -1.0, 0, sx * SQ.bridgeHalf + 0.25, -0.02, SQ.bridgeZ, 0x4a2a20, S.paintedMetal);
  // the covered road inside the gate
  slab(chunk, -SQ.bridgeHalf - 0.5, 0, SQ.bridgeZ, -SQ.bridgeHalf, 7, SQ.bridgeZ + 26, 0x77746c);
  slab(chunk, SQ.bridgeHalf, 0, SQ.bridgeZ, SQ.bridgeHalf + 0.5, 7, SQ.bridgeZ + 26, 0x77746c);
  slab(chunk, -SQ.bridgeHalf, 7, SQ.bridgeZ, SQ.bridgeHalf, 7.5, SQ.bridgeZ + 26, 0x67645c);
  slab(chunk, -SQ.bridgeHalf, 0, SQ.bridgeZ + 26, SQ.bridgeHalf, 7, SQ.bridgeZ + 26.5, 0x4a4844);
  // the covered road is a street of its own: shopfronts both sides, beams and pipes overhead, lanterns down the middle
  {
    const z0 = SQ.bridgeZ, bh = SQ.bridgeHalf, n = 8;
    for (let i = 0; i < n; i++) for (const sx of [-1, 1]) {
      const m = xform(sx * bh, 0, z0 + (i + 0.5) * BAY_W, sx > 0 ? -Math.PI / 2 : Math.PI / 2);
      chunk.add(i % 4 === 3 ? 'bay.blank' : 'bay.shop', m, (i * 0.37 + (sx > 0 ? 0.2 : 0.6)) % 1, { tint: [0.8, 0.78, 0.72], lampScale: i % 2 ? 0.7 : 0 });
      chunk.add('bay.window', xform(sx * bh, ST, z0 + (i + 0.5) * BAY_W, sx > 0 ? -Math.PI / 2 : Math.PI / 2), (i * 0.61 + 0.1) % 1, { tint: [0.7, 0.7, 0.66] });
      if (i % 3 === 1) chunk.add('attach.awning', xform(sx * bh, 3.0, z0 + (i + 0.5) * BAY_W, sx > 0 ? -Math.PI / 2 : Math.PI / 2), i * 0.3 % 1, { tint: [0.8, 0.8, 0.8] });
      if (i % 2 === 0) chunk.add('attach.cables', xform(sx * bh, 3.2, z0 + (i + 0.5) * BAY_W, sx > 0 ? -Math.PI / 2 : Math.PI / 2), i * 0.17 % 1);
    }
    const tg = new Geo();
    for (let i = 0; i <= n; i += 2) { tg.hex(0x55524c).surf(S.concrete); tg.box(bh * 2, 0.5, 0.4, 0, 6.75, z0 + i * BAY_W + 0.2); }
    tg.hex(0x6a2a1c).surf(S.paintedMetal); tg.tube([V3(-2.9, 6.3, z0), V3(-2.9, 6.3, z0 + 26)], 0.16, 7);
    tg.hex(0x8f989b).surf(S.paintedMetal); tg.tube([V3(3.3, 6.45, z0), V3(3.3, 6.45, z0 + 26)], 0.1, 6); tg.tube([V3(3.0, 6.2, z0), V3(3.0, 6.2, z0 + 26)], 0.07, 6);
    chunk.addGeo(tg, undefined, 0.44);
    for (let i = 0; i < 4; i++) chunk.add('tube.light', xform((i % 2 ? 1.6 : -1.6), 6.45, z0 + 3 + i * 6, Math.PI / 2), i * 0.21, { lampScale: 1.8 });
    lanternString(look, chunk, V3(0, 6.2, z0 + 1), V3(0, 6.2, z0 + 25), 6, 0.5, 9);
    look.sign(chunk, 'store', xform(-bh + 0.25, 3.15, z0 + 4.8, Math.PI / 2), 0.6, { depth: 0.12 });
    look.sign(chunk, 'hardware', xform(bh - 0.25, 3.15, z0 + 11.2, -Math.PI / 2), 0.6, { depth: 0.12 });
    look.sign(chunk, 'barber', xform(-bh + 0.25, 3.15, z0 + 17.6, Math.PI / 2), 0.6, { depth: 0.12 });
    for (const [cx, cz] of [[-3.6, z0 + 6], [3.4, z0 + 13], [-3.3, z0 + 20]] as [number, number][]) { chunk.add('crate', xform(cx, 0, cz, 0.4), 0.3, { tint: [0.2, 0.4, 0.75] }); chunk.add('crate', xform(cx + 0.1, 0.32, cz, 0.2), 0.5, { tint: [0.7, 0.2, 0.15] }); chunk.add('stool', xform(cx + 0.9, 0, cz + 0.5), 0.4); }
  }
  look.sign(chunk, 'square', xform(0, 5.6, SQ.bridgeZ - 0.12, Math.PI), 1.0, { depth: 0.08 });
  look.sign(chunk, 'peace', xform(0, 7.6, SQ.bridgeZ - 0.14, Math.PI), 0.8, { depth: 0.08 });

  // ---- the temple, the bounty wall, the market ----
  temple(look, chunk, -1.5, 0, -36.0, 0, 1.18);
  bountyWall(look, chunk, 13.4, 0, -22.6, -0.72);
  const stallRow = (x: number, zs: number[], yaw: number, v0: number) => zs.forEach((sz, i) => {
    const seed = (i * 0.37 + 0.11 + v0 * 0.2) % 1;
    const dir = yaw > 0 ? 1 : -1; // +1: the front faces +x
    chunk.add('stall', xform(x, 0, sz, yaw), seed, { variant: (i + v0) % 3, tint: [[1, 1, 1], [1, 0.9, 0.85], [0.9, 1, 0.95]][i % 3] as [number, number, number] });
    look.lamps.occlude(Math.min(x - dir * 1.3, x + dir * 1.9), 2.35, sz - 1.6, Math.max(x - dir * 1.3, x + dir * 1.9), 2.95, sz + 1.6);
    look.lamps.occlude(Math.min(x - dir * 1.2, x - dir * 1.0), 0, sz - 1.5, Math.max(x - dir * 1.2, x - dir * 1.0), 2.6, sz + 1.5);
    for (let k = 0; k < 2; k++) chunk.add('stool', xform(x + dir * (2.3 + r.range(0, 0.6)), 0, sz + r.range(-1.2, 1.2)), r(), { tint: [1, r.range(0.8, 1), r.range(0.8, 1)] });
    if (i % 2 === 0) chunk.add('crate', xform(x + dir * 1.9, 0, sz + 1.75, r.range(0, 1)), r(), { tint: r.pick([[0.2, 0.4, 0.75], [0.7, 0.2, 0.15], [0.25, 0.55, 0.35]] as [number, number, number][]) });
  });
  // the west row, hard against the wall, and a short row out on the east side of the paving
  const stallX = SQ.x0 + 2.9;
  stallRow(stallX, [-3.4, -7.9, -12.4, -16.9, -21.4], Math.PI / 2, 0);
  stallRow(8.3, [-8.6, -13.1], Math.PI / 2, 1);
  look.sign(chunk, 'tea', xform(stallX + 1.7, 3.5, -10.2, Math.PI / 2), 1.0, { depth: 0.2 });
  look.sign(chunk, 'teahouse', xform(SQ.x0 + 0.12, 3.9, -26.4, Math.PI / 2), 0.9);
  look.sign(chunk, 'noodle', xform(8.3 + 1.7, 3.4, -10.8, Math.PI / 2), 0.9, { depth: 0.2 });
  // planters and an umbrella by the temple steps
  for (const [px, pz] of [[-7.6, -28.6], [4.6, -28.6], [-8.4, -30.4], [5.4, -30.4]] as [number, number][]) chunk.add('planter', xform(px, 0, pz, r() * 6, 1.25), r());
  chunk.add('umbrella', xform(6.9, 0, -27.0, 0.4), 0.5, { tint: [1, 0.85, 0.6] });

  // ---- the hero signs of the mockup ----
  look.sign(chunk, 'kowloon-cyan', xform(SQ.x0 + 2.0, 13.5, -5.6, Math.PI / 2), 6.0, { depth: 0.22, gain: 4 });
  chunk.add('sign.bracket', xform(SQ.x0, 16.7, -5.6, 0), 0);
  look.sign(chunk, 'wanhinglung', xform(SQ.x1 - 1.6, 16, -30.5, -Math.PI / 2), 6.2, { depth: 0.24, gain: 1.7 });
  look.sign(chunk, 'taiping', xform(SQ.x1 - 0.1, 4.6, -36.5, -Math.PI / 2), 0.8);
  look.sign(chunk, 'kowloon-red', xform(SQ.alleyHalf + 1.5, 20, SQ.z0 + 0.5, 0), 5.0, { depth: 0.2 });

  // ---- railings round the open edges, with lamps on the posts ----
  const rail = (ax: number, az: number, bx: number, bz: number, lamps = true) => {
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 2));
    const yaw = Math.atan2(-(bz - az), bx - ax);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, s = len / n / 2;
      chunk.add('railing', xform(ax + (bx - ax) * t, 0, az + (bz - az) * t, yaw, s, 1, 1), (i * 0.171 + ax * 0.07) % 1);
      if (lamps && i % 3 === 0) chunk.add('railing.lamp', xform(ax + (bx - ax) * (i / n), 1.15, az + (bz - az) * (i / n)), 0.4, { lampScale: i % 6 === 0 ? 1 : 0.6 });
    }
    chunk.add('railing.post', xform(bx, 0, bz), 0.2);
  };
  rail(SQ.x1 - 0.15, -19.5, SQ.x1 - 0.15, -0.15);
  rail(SQ.x1 - 0.15, -0.15, SQ.bridgeHalf, -0.15);
  rail(SQ.bridgeHalf - 0.12, 0, SQ.bridgeHalf - 0.12, SQ.bridgeZ);
  rail(-SQ.bridgeHalf + 0.12, SQ.bridgeZ, -SQ.bridgeHalf + 0.12, 0);
  rail(-SQ.bridgeHalf, -0.15, SQ.x0 + 0.2, -0.15);

  // ---- the rim stairs down into the Throat, along the east tower's foot ----
  slab(chunk, SQ.x1, -0.3, rtZ, SQ.x1 + 3.0, 0, -19.5, 0x77746c, S.stone);
  chunk.add('stairs', xform(SQ.x1 + 3.0 + 5.6, -ST, rtZ + 1.5, -Math.PI / 2), 0.4);
  slab(chunk, SQ.x1 + 8.6, -ST - 0.3, rtZ, SQ.x1 + 12, -ST, rtZ + 6, 0x77746c, S.stone);
  chunk.add('stairs', xform(SQ.x1 + 10.3, -2 * ST, rtZ + 6 + 5.6, Math.PI), 0.7);
  rail(SQ.x1 + 3.0, -19.5, SQ.x1 + 0.1, -19.5, false);
  chunk.add('railing.lamp', xform(SQ.x1 + 3.0, 1.15, -19.5), 0.9);

  // ---- overhead: lantern strings, loose cables, bridges, the monorail ----
  lanternString(look, chunk, V3(SQ.x0 + 0.3, 7.4, -5), V3(SQ.x1 - 0.3, 10.4, -11), 5, 1.4, 1);
  lanternString(look, chunk, V3(SQ.x0 + 0.3, 8.0, -15), V3(SQ.x1 - 0.3, 8.6, -21), 5, 1.8, 2);
  lanternString(look, chunk, V3(SQ.x0 + 0.3, 7.2, -27), V3(-8.4, 6.3, -31.2), 2, 0.3, 3);
  lanternString(look, chunk, V3(5.4, 6.3, -31.2), V3(SQ.x1 - 0.3, 7.6, -27.5), 4, 0.6, 4);
  // bare bulbs on a wire across the temple's forecourt: they light its roofs
  lanternString(look, chunk, V3(SQ.x0 + 0.3, 10.6, -28.2), V3(SQ.x1 - 0.3, 11.0, -28.6), 7, 0.9, 6, 'bulb');
  lanternString(look, chunk, V3(stallX + 1.7, 2.75, -1.8), V3(stallX + 1.7, 2.75, -23.2), 4, 0.2, 5, 'bulb');
  for (let i = 0; i < 9; i++) cableSpan(chunk, V3(SQ.x0, 11 + i * 4.5 + r.range(-1, 1), r.range(-40, -2)), V3(SQ.x1, 10 + i * 4.2 + r.range(-1, 1), r.range(-42, -26)), 40 + i);
  for (let i = 0; i < 5; i++) cableSpan(chunk, V3(-SQ.alleyHalf, 9 + i * 5, SQ.z0 - 4 - i * 6), V3(SQ.alleyHalf, 10 + i * 5, SQ.z0 - 6 - i * 6), 60 + i);
  // bridges: one low across the alley mouth, one high and deep in it, one from the east tower over the Throat
  skyBridge(look, chunk, -SQ.alleyHalf, 14, SQ.z0 - 7, 0, SQ.alleyHalf * 2, 4);
  skyBridge(look, chunk, -SQ.alleyHalf, 35, SQ.z0 - 24, 0, SQ.alleyHalf * 2, 5);
  skyBridge(look, chunk, rtX1, 17.5, -8, 0, SQ.canyonX - rtX1, 7);
  skyBridge(look, chunk, SQ.x1, 28, -33.0, Math.PI, SQ.x1 + SQ.alleyHalf, 3);
  // the monorail: out of the gate block, along the west wall above the stalls, into the north-west tower
  const railX = SQ.x0 + 4.2, railY = 22.5;
  monorailBeam(chunk, railX, railY, SQ.bridgeZ + 2, Math.PI / 2, SQ.bridgeZ + 2 - SQ.z0 + 2, [8, 24, 40, 56]);
  for (const pz of [SQ.bridgeZ + 2 - 8, SQ.bridgeZ + 2 - 24, SQ.bridgeZ + 2 - 40, SQ.bridgeZ + 2 - 56]) slab(chunk, SQ.x0, railY - 2.9, pz - 0.8, railX, railY - 1.7, pz + 0.8, 0x6a6862);
  // tanks on ledges and bridge roofs
  chunk.add('tank', xform(6, 28 + 3.5, -33.0, 0.3, 0.8), 0.2, { variant: 0 });
  chunk.add('tank', xform(12, 28 + 3.5, -33.2, 1.1, 0.7), 0.7, { variant: 1 });

  // the three balconies the first quest sends you to: white-jade marks on their rails, the only jade there is
  for (const want of [V3(SQ.x0, 9, -18), V3(SQ.x1, 12.5, -34), V3(9, 9, SQ.z0)]) {
    let best: { x: number; y: number; z: number } | null = null, bd = 1e9;
    for (const a of look.anchors) {
      if (a.module !== 'bay.balcony' || a.y < 5) continue;
      const d = Math.hypot(a.x - want.x, a.y - want.y, a.z - want.z);
      if (d < bd) { bd = d; best = a; }
    }
    if (best) chunk.add('anchor.mark', xform(best.x, best.y + 0.2, best.z, best.x < SQ.x0 + 2 ? Math.PI / 2 : best.x > SQ.x1 - 2 ? -Math.PI / 2 : 0), 0.5);
  }

  // big signs across the Throat, on the far wall: colour at a distance
  const farX = SQ.canyonX - 4.4;
  for (const [id, y, z, h] of [['restaurant', 16, -30, 9], ['inn', -6, -8, 8], ['mahjong', 30, 2, 8], ['pawn', 4, -50, 6], ['goldsmith', 42, -44, 9], ['wine', -24, -34, 7]] as [string, number, number, number][]) {
    look.sign(chunk, id, xform(farX, y, z, -Math.PI / 2), h, { depth: 0.4, lamp: false });
  }

  // ---- what the mist carries: the Throat's glow from below, the street behind the temple, the market ----
  look.air.addGlow(36, -40, -18, 0.03, 0.22, 0.27, 16);
  look.air.addGlow(0, 9, SQ.z0 - 26, 0.6, 0.2, 0.08, 7);
  look.air.addGlow(SQ.x0 + 2.2, 13.5, -5.6, 0.02, 0.14, 0.12, 4);
  // street lamps: pools on the paving, dark between
  for (const [lx, lz] of [[-5.3, -9.6], [5.6, -20.6], [-5.4, -26.0], [12.2, -3.4], [4.9, -4.2]] as [number, number][]) chunk.add('lamp.post', xform(lx, 0, lz, r() * 3), r());
  look.ground.plate.value.set(-SQ.bridgeHalf, 0, SQ.bridgeHalf, SQ.bridgeZ + 26);
  // floods on the forecourt wire, turned on the temple's roofs
  look.lamp({ x: -6.5, y: 9.6, z: -29.5, r: 1, g: 0.74, b: 0.45, power: 46, radius: 15 });
  look.lamp({ x: 3.5, y: 9.6, z: -29.5, r: 1, g: 0.74, b: 0.45, power: 46, radius: 15 });
  look.lamp({ x: -1.5, y: 3.0, z: -29.2, r: 1, g: 0.6, b: 0.3, power: 12, radius: 12 });

  // ---- the Spire, far above up the alley ----
  const spire = new Geo().add(spireGeo(250));
  chunk.addGeo(spire, xform(0, -60, -330, 0, 0.55, 1, 0.55), 0.9);

  group.add(chunk.build());

  // the train rides its beam along the west wall and through the tower
  const tchunk = look.kit.chunk();
  tchunk.addGeo(monorailTrain(), xform(0, 0, 0, Math.PI / 2), 0.3);
  const train = tchunk.build();
  train.traverse(o => { o.matrixAutoUpdate = true; });
  train.position.set(railX, railY, 0);
  group.add(train);

  scene.add(group);
  const span = 150;
  return {
    group, train, ground,
    update(time) {
      // southbound to northbound and back round: out of the gate block, into the tower
      train.position.z = 70 - ((time * 9 + 52) % span);
      train.updateMatrixWorld(true);
    },
  };
}

export type { KitChunk };
