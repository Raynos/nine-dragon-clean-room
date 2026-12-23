// The city round a street on the test ground, so that a picture shows where one is: ?place=kit&city=terrace#<plan>.
// round-terrace.bin holds the large blocks of the planned city (join 8b115fed) round the Red Door Theatre, without the terrace and the front that
// the kit draws: 18 bytes each, x and z from the terrace's middle and y in 2 cm, half sizes in 1 cm, the turn, the kind (../towers/clothe.ts), a colour.
// Mission 6's first scenes have it too, by its evening sun: `air` (src/look/terrace/terrace.ts).
import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { clothe, type Piece } from '../towers/clothe';
import { towers, type Towers } from '../towers/mesh';
import type { Lamp } from '../parts/shape';
import type { StreetPlan } from '../street/plan';
import terrace from './round-terrace.bin?url';

const LISTS: Readonly<Record<string, { file: string; x: number; z: number }>> = { terrace: { file: terrace, x: 166, z: 47 } };

const v = (x: number, y: number, z: number) => uniform(new THREE.Vector3(x, y, z));
export async function neighbours(name: string, plan: StreetPlan, lamps: readonly Lamp[] = [], air?: Towers['air']): Promise<THREE.Mesh> {
  const list = LISTS[name]; if (!list) throw new Error(`there is no city round ${name}`); const answer = await fetch(list.file); if (!answer.ok) throw new Error(`the city round ${name} answered ${answer.status}`); const d = new DataView(await answer.arrayBuffer()), i16 = (o: number): number => d.getInt16(o, true);
  const blocks = Array.from({ length: d.byteLength / 18 }, (_, i): Piece => { const o = i * 18; return { x: list.x + i16(o) / 50, y: i16(o + 2) / 50, z: list.z + i16(o + 4) / 50, hx: i16(o + 6) / 100, hy: i16(o + 8) / 100, hz: i16(o + 10) / 100, yaw: i16(o + 12) / 10000, kind: d.getUint8(o + 14) as Piece['kind'], hue: [d.getUint8(o + 15) / 255, d.getUint8(o + 16) / 255, d.getUint8(o + 17) / 255] }; }), line = plan.way.map((p): readonly [number, number, number] => [p.at[0], p.at[1] + 1.7, p.at[2]]);
  const more = clothe(blocks, line, { near: 75, reach: 170, clear: 9 });
  // (evening: a little blue from above, the shops' warm light from below, no sun; the page's own haze lies over it afterwards)
  const mesh = towers([...blocks, ...more], { line, /* the street's own strong lamps and signs light the walls beside it */ lamps: lamps.filter((l) => l.power >= 20 && l.kind !== 'room').map((l) => ({ x: l.at[0], y: l.at[1], z: l.at[2], hy: .5, hue: l.colour })), place: (at, own) => own.add(at.xyz), far: (c) => c, air: air ?? { lit: uniform(.8), power: uniform(1), sky: v(.13, .17, .26), ground: v(.2, .12, .065), sun: v(0, 0, 0), way: v(0, 1, 0), rim: uniform(1e6) } });
  console.log(`${blocks.length} blocks of the city and ${more.length} on them`); return mesh;
}
