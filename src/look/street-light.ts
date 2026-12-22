// The same daylight field, practical lights and grade for the S1 proof and play.
// +x bears 65° and +z bears 155° on the site plan. The city's 225° sun is at
// a local bearing of 250°, or [-.470, .866, .171] in these coordinates.
import * as THREE from 'three/webgpu';
import { SQUARE_Y } from '../ground/atlas';
import { onStall, STALLS } from '../places/stack/counters';
import type { Look, LookOpts } from './index';
import { DAY } from './day';
import type { PlaceInput } from './place';
import { PAVING_MIRROR } from './paving';
import { pavingContacts } from './footprints';
import { coveredRoadAt } from './street-plan';
import { Showers } from './showers';

/** m: with streets 3 m apart a cell must have its middle in one of them */
const COARSE = 2.5;
/** The field that goes with him, in cells: 96 x 36 x 96 m, 98,000 cells,
 * 1.6 MB in both textures. A third of its height is under his feet. */
const ROUND = { cell: 1.5, x: 64, y: 24, z: 64, under: 8 };
/** it moves when he is so many cells off its middle, on the level and in height */
const OFF = 6, OFF_UP = 3;
type Point = { x: number; y: number; z: number };
const corner = (at: Point): THREE.Vector3 => {
  const c = ROUND.cell, whole = (v: number, by: number) => Math.round(v / (c * by)) * c * by;
  return new THREE.Vector3(whole(at.x, 8) - ROUND.x / 2 * c, whole(at.y, 4) - ROUND.under * c, whole(at.z, 8) - ROUND.z / 2 * c);
};

export function fieldRound(at: Point): { fieldMin: THREE.Vector3; fieldMax: THREE.Vector3; fieldCell: number } {
  const fieldMin = corner(at), { cell: c, x, y, z } = ROUND;
  return { fieldMin, fieldMax: new THREE.Vector3(x * c, y * c, z * c).add(fieldMin), fieldCell: c };
}
/** Once a frame with his feet, for a field made by fieldRound. True: it moved, and only what came in was baked. */
export function followField(lamps: Look['lamps'], at: Point): boolean {
  const { min, cell: c } = lamps;
  if (Math.abs(at.x - min.x - ROUND.x / 2 * c) <= OFF * c && Math.abs(at.z - min.z - ROUND.z / 2 * c) <= OFF * c && Math.abs(at.y - min.y - ROUND.under * c) <= OFF_UP * c) return false;
  return lamps.move(corner(at));
}

export function streetField(y: number, builds: readonly PlaceInput[], deep = false): LookOpts {
  // Bound the playable levels. A tower's crown should never force the player
  // into a coarser grid. Keep both half-float 3D textures below 13 MB combined.
  const min = new THREE.Vector3(-120, y - 6, -44), max = new THREE.Vector3(-36, y + 32, -14);
  for (const b of builds) for (const p of b.parts) {
    if (p.ghost || p.soft || p.hy > 1.5 || p.hx < 1 || p.hz < 1 || (p.shade !== 'floor' && p.shade !== 'slab')) continue;
    min.x = Math.min(min.x, p.x - p.hx - 9); max.x = Math.max(max.x, p.x + p.hx + 9);
    min.y = Math.min(min.y, p.y - 8); max.y = Math.max(max.y, p.y + 17);
    min.z = Math.min(min.z, p.z - p.hz - 9); max.z = Math.max(max.z, p.z + p.hz + 9);
  }
  const span = max.clone().sub(min);
  let cell = 1.5;
  while (Math.ceil(span.x / cell) * Math.ceil(span.y / cell) * Math.ceil(span.z / cell) > 800000) cell += 0.25;
  // Cells this coarse would light one street through the floor of the next.
  // Keep them fine and carry a smaller field with the player: followField.
  if (cell > COARSE) {
    const round = fieldRound(new THREE.Vector3((min.x + max.x) / 2, y, (min.z + max.z) / 2));
    min.copy(round.fieldMin); max.copy(round.fieldMax); cell = round.fieldCell;
  } else max.copy(span).divideScalar(cell).ceil().multiplyScalar(cell).add(min);
  const streets = [...builds, { parts: coveredRoadAt(y).boxes }];
  return {
    fieldMin: min, fieldMax: max, fieldCell: cell, byOpenness: true, mirrorLayer: PAVING_MIRROR, groundY: y + 0.03,
    footprints: pavingContacts(streets, y, deep ? [y - 44, y - 60] : []), showers: new Showers(streets),
    // The lamp field carries distant lights. Keep two of the ten live lights
    // on the actor, including in the main pass after the mirror is drawn.
    tweak: { lights: 10, clustered: false },
  };
}

/** Opaque envelopes for the bake. Never fill a doorway with its ghost collider
 * or turn a balcony rail, a curtain or a flight of steps into a solid wall. */
export function streetOcclusion(look: Look, builds: readonly PlaceInput[]): void {
  for (const b of builds) for (const p of b.parts) {
    if (p.ghost || p.rot || p.drum || p.shade === 'bars' || p.shade === 'rail' || p.shade === 'cloth' || p.shade === 'plant') continue;
    if (p.soft && p.home === undefined && p.shade !== 'wall' && p.shade !== 'mass' && p.shade !== 'slab') continue;
    if (+(p.hx > 0.82) + +(p.hy > 0.82) + +(p.hz > 0.82) < 2) continue;
    look.lamps.occlude(p.x - p.hx, p.y - p.hy, p.z - p.hz, p.x + p.hx, p.y + p.hy, p.z + p.hz);
  }
}

/** The two circuits of Feed 08 and the spill of their lamps. */
export const FEED_AREA = new THREE.Box3(new THREE.Vector3(-119,SQUARE_Y-6,-56),new THREE.Vector3(-18,SQUARE_Y+19,-13));

export function lightStreet(look: Look, sun: number): void {
  const { day, lamps } = look;
  day.setSun(250, DAY.sun.height);
  day.gold(0.2);
  day.haze.value = 0.006;
  lamps.opening.gain.value = 0;
  lamps.gain.value = look.tier.name === 'phone' ? 0.77 : 0.71;
  // The hood lights under the six hand-painted workshop signs. These share
  // the resident light field and its existing budget of nearby lamps.
  for (const s of STALLS) {
    const cool = s.id === 'fong' || s.id === 'pang';
    look.lamp({ ...onStall(s,-.26,.295,1.96), r: cool ? .65 : 1, g: cool ? .89 : .74, b: cool ? 1 : .45, power: 4.8, radius: 2.65 });
  }
  lamps.daylight = { dir: day.sunDir.value.clone(), color: [...DAY.ground], k: sun, left: 0.36, city: true, circuit: FEED_AREA };
}

/** The visibility of the sky at the eye changes the adaptation, never the sun. */
export function adaptStreet(look: Look, sun: THREE.DirectionalLight, from: THREE.Vector3, ease: number, adaptation: number): number {
  const eye = look.camera.position, k = look.day.k.value;
  const open = THREE.MathUtils.smoothstep(look.lamps.skyAtPoint(eye.x, eye.y, eye.z), 0.025, 0.55);
  const a = THREE.MathUtils.lerp(adaptation, open, ease);
  sun.target.position.copy(eye);
  sun.position.copy(eye).add(from);
  sun.target.updateMatrixWorld();
  if (look.post) {
    look.post.metering.value = .36 + .64 * k;
    look.post.exposure.value += (1 - a) * k * (look.tier.name === 'phone' ? 0.38 : 0.27);
    look.post.depth.value *= 0.5;
    look.post.bloomNode.threshold.value = 1.1 + 0.32 * k;
    look.post.bloomNode.strength.value = 0.38;
  }
  return a;
}
