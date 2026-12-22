// The old city's surface on one wall, only to set the new one beside it under the same lamps (the proof of row L2).
// It goes when the old city goes.
import * as THREE from 'three/webgpu';
import { uniform } from '../tsl';
import { Geo, S, type SurfaceId } from '../geo';
import { bakeNoise } from '../noise';
import { LampField } from '../lamps';
import { Day } from '../day';
import { lookTier } from '../tier';
import { TIERS } from '../../render/tier';
import { makeKitMaterial } from '../surface';
import type { Lamp } from '../parts/shape';
import type { ScanSet } from '../scans/scans';

/** the old surface nearest to a scanned one */
export const oldOf = (s: ScanSet): SurfaceId => s.id === 'metal-shutter' || s.id === 'metal-sheet' || s.id === 'roof-tin' ? S.corrugated : s.id === 'metal-flaking' ? S.bareMetal
  : ({ concrete: S.concrete, tile: S.tile, plaster: S.plaster, metal: S.paintedMetal, timber: S.timber, paving: S.stone, roofing: S.roofTile, rock: S.stone } as Record<string, SurfaceId>)[s.kind];

export function todaysWall(set: ScanSet, wide: number, tall: number, floor: boolean, lit: readonly Lamp[]): THREE.Mesh {
  const tier = lookTier(TIERS.desktop), noise = bakeNoise(), time = uniform(0), lamps = new LampField(new THREE.Vector3(-20, -4, -20), new THREE.Vector3(20, 20, 20), 1);
  // it gets the soft light it was made for, baked from the same lamps
  for (const l of lit) lamps.add({ x: l.at[0], y: l.at[1], z: l.at[2], r: l.colour[0], g: l.colour[1], b: l.colour[2], power: l.power, radius: l.reach });
  lamps.bake();
  const g = new Geo().color(set.mean[0], set.mean[1], set.mean[2]).surf(oldOf(set)), v = (x: number, y: number): THREE.Vector3 => floor ? new THREE.Vector3(x, 0, tall / 2 - y) : new THREE.Vector3(x, y, 0);
  g.quad(v(-wide / 2, 0), v(wide / 2, 0), v(wide / 2, tall), v(-wide / 2, tall));
  const geo = g.build(), n = geo.getAttribute('position').count, fill = (k: number, value: number): THREE.BufferAttribute => new THREE.BufferAttribute(new Float32Array(n * k).fill(value), k);
  geo.setAttribute('aSeed', fill(1, .37)); geo.setAttribute('aTint', fill(3, 1)); geo.setAttribute('aData', fill(4, 1));
  return new THREE.Mesh(geo, makeKitMaterial({ tier, noise, lamps, day: new Day(noise, time, false), time, wet: uniform(1), isGL: false }));
}
