// The Covered Road is one kit chunk in the placed city. Local coordinates below
// follow the stack plan. Only the game decides the absolute storey height.
import * as THREE from 'three/webgpu';
import type { KitChunk, Look } from './index';
import { Geo, S } from './geo';
import { streetCases } from './street-cases';
import { COVERED_ROAD, STREET } from './street-plan';
import { counter } from './wares';
import { freight } from './street-freight';
import { streetReturns } from './street-returns';
import { stairServices } from './stair-services';
import { streetSteel } from './street-steel';
import { streetFronts } from './street-fronts';
import { streetShop } from './street-shops';
import { playback } from './signal-shop';
import type { Vec } from '../core/hook';
import { streetWind, type ClothSection } from './street-wind';
import { deliveryGate } from './loading-gate';

export interface StreetScene {
  group: THREE.Group;
  bounds: THREE.Box3;
  update(time: number, eye: Vec): void;
}

export function dressStreet(look: Look, chunk: KitChunk, y: number): StreetScene {
  const group = new THREE.Group(), g = new Geo(), floors = new THREE.Matrix4().makeTranslation(0, y, 0);
  group.name = STREET_NAME;
  group.position.y = y;
  const bounds = new THREE.Box3(new THREE.Vector3(STREET.start, y - 0.25, -38), new THREE.Vector3(STREET.end, y + 84, -16));
  for (const b of COVERED_ROAD.boxes) {
    const { x, z, hx, hy, hz, kind } = b;
    if (kind === 'stair' || kind === 'rail') continue;
    if (kind === 'gate') {
      deliveryGate(g,look,chunk,y,b);
      continue;
    }
    if (kind === 'counter') {
      g.at(x, b.y, z); counter(g, hx, hy, hz, Math.abs(x * 0.537) % 1); g.pop();
      continue;
    }
    if (kind === 'stock') g.hex(0x604332).surf(S.timber);
    else if (kind === 'shop') g.hex(b.shade === 'floor' ? 0x857564 : 0x95806b).surf(S.tile);
    else g.hex(kind === 'soffit' ? 0x685f54 : 0x79746a).surf(S.concrete, true);
    g.box(hx * 2, hy * 2, hz * 2, x, b.y, z);
    if (kind !== 'stock') look.lamps.occlude(x - hx, y + b.y - hy, z - hz, x + hx, y + b.y + hy, z + hz);
  }
  const detail = new Geo(), cloth = new Geo();
  streetSteel(look, chunk, g, detail, y);
  stairServices(detail,look,chunk,y);
  streetReturns(detail,look,chunk,y);
  streetFronts(look, chunk, g, detail, cloth, y);
  streetCases(look, chunk, detail, y);
  const sections: ClothSection[] = [{end:cloth.vertexCount}];
  for (const shop of COVERED_ROAD.shops) {
    streetShop(look, chunk, {
      ...shop, kitchen: shop.id === 'noodles', teaService: shop.id === 'tea',
      counterX: (shop.counter.x - shop.x) * shop.out, counterZ: (shop.counter.z - shop.wall) * shop.out,
    }, y, detail, cloth);
    sections.push({end:cloth.vertexCount,shop});
  }
  const run = freight(look, chunk, g, detail, y, group), tape = playback(look,group);
  let wind: ReturnType<typeof streetWind> | undefined;
  const update = (t:number,eye:Vec) => {run(t);tape(t);wind?.(t,eye);};
  run(0); tape(0);
  chunk.addGeo(g, floors);
  chunk.addGeo(detail, floors, 0.32, [1, 1, 1], 'kit', true);
  chunk.addGeo(cloth, floors, 0.15, [1, 1, 1], 'kit', 'veil', (p,i) => {
    wind=streetWind(p,i,sections,y,look.tier.name==='phone');
  });
  return { group, bounds, update };
}

const STREET_NAME = 'covered-road';
