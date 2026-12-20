// The Covered Road is one kit chunk in the placed city. Local coordinates below
// follow the stack plan. Only the game decides the absolute storey height.
import * as THREE from 'three/webgpu';
import type { KitChunk, Look } from './index';
import { Geo, S } from './geo';
import { COVERED_ROAD, STREET } from './street-plan';
import { counter } from './wares';

export interface StreetScene {
  group: THREE.Group;
  bounds: THREE.Box3;
  update(time: number): void;
}

export function dressStreet(look: Look, chunk: KitChunk, y: number): StreetScene {
  const group = new THREE.Group(), g = new Geo(), floors = new THREE.Matrix4().makeTranslation(0, y, 0);
  group.name = STREET_NAME;
  group.position.y = y;
  const bounds = new THREE.Box3(new THREE.Vector3(STREET.start, y - 0.25, -38), new THREE.Vector3(STREET.end, y + 84, -19));
  for (const b of COVERED_ROAD.boxes) {
    const { x, z, hx, hy, hz, kind } = b;
    if (kind === 'stair') continue;
    if (kind === 'counter') {
      g.at(x, b.y, z); counter(g, hx, hy, hz, Math.abs(x * 0.537) % 1); g.pop();
      continue;
    }
    if (kind === 'rail') g.hex(0x987051).surf(S.paintedMetal);
    else if (kind === 'stock') g.hex(0x604332).surf(S.timber);
    else if (kind === 'shop') g.hex(b.shade === 'floor' ? 0x857564 : 0x95806b).surf(S.tile);
    else g.hex(kind === 'soffit' ? 0x685f54 : 0x635e54).surf(S.concrete);
    g.box(hx * 2, hy * 2, hz * 2, x, b.y, z);
    if (kind !== 'rail' && kind !== 'stock') look.lamps.occlude(x - hx, y + b.y - hy, z - hz, x + hx, y + b.y + hy, z + hz);
  }
  for (const s of COVERED_ROAD.stairs) {
    const n = Math.ceil((s.y1 - s.y0) / 0.195), step = (s.x1 - s.x0) / n, rise = (s.y1 - s.y0) / n;
    for (let i = 0; i < n; i++) {
      const x = s.x0 + (i + 0.5) * step, h = s.y0 + (i + 0.5) * rise;
      g.hex(0x7a6a5d).surf(S.stone).box(Math.abs(step), 0.27, s.z1 - s.z0, x, h - 0.135, (s.z0 + s.z1) / 2);
    }
  }
  chunk.addGeo(g, floors);
  return { group, bounds, update() {} };
}

const STREET_NAME = 'covered-road';
