// The street door of mission 2's terminus, at the end of the lane under the rails, where they go into the rock. What he saw on the platform is here
// again: white tiles with a dark band, green iron posts, the plate, and the clock that stands at twenty to seven for ever.
import * as THREE from 'three/webgpu';
import { clockHands, openStation, type StationName } from '../../look/catalogue/station';
import { Green } from '../../look/green/green';
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import plateUrl from '../../screens/art/m2-terminus.webp?url';
import { STAINED } from './again';
import { FOOT } from './card';

/** the middle of its door on the ground; it looks east, down the lane */
export const DOOR = { x: -196.5, z: -0.7, turn: 90 } as const;
const TILES: Paint = { scan: 'tile-white', tint: [0.95, 0.93, 0.86], grime: 0.9, wet: 0.3 }, BAND: Paint = { scan: 'tile-brown', tint: [0.7, 1.2, 1], grime: 0.6, wet: 0.4 }, IRON: Paint = { scan: 'metal-green', tint: [0.8, 1, 0.8], grime: 0.7, wet: 0.5 }, DARK: Paint = { scan: 'plain', tint: [0.01, 0.01, 0.012], wet: 0.1 }, STEP: Paint = { scan: 'concrete-stained', tint: [0.8, 0.77, 0.72], grime: 0.8, wet: 0.4 }, LIP: Paint = { scan: 'plain', tint: [0.62, 0.5, 0.2], wet: 0.2 };
/** half the front, half the door, the door's height and the front's; how deep the stair goes in before it turns away */
const HALF = 5.15, WAY = 2.3, HIGH = 3.5, TOP = 6.6, DEEP = 3.4;
const place = (x: number, y: number, z: number): V3 => [DOOR.x + z, FOOT + y, DOOR.z - x];
/** what stands before it: along the front, out from it, turned */
const PUT: readonly (readonly [StationName, number, number, number])[] = [['post-clock', 3.6, 2.4, 0], ['station-bench', -4, 0.5, 0], ['station-bench', 4.3, 0.5, 0], ['litter-bin', -2.8, 0.35, 0], ['ticket-office', -4.2, 3.3, 60], ['platform-cart', 4.4, 3.6, -30], ['fuchsia', 2.8, 0.4, 0]];

export function station(b: Block): void {
  const s = b.walls; s.at([DOOR.x, FOOT, DOOR.z], DOOR.turn, () => {
    for (const k of [-1, 1]) {
      const x0 = k < 0 ? -HALF : WAY, x1 = k < 0 ? -WAY : HALF; s.box([x0, 0, -0.5], [x1, HIGH, 0], TILES); s.box([x0 - 0.01, 2.55, -0.45], [x1 + 0.01, 2.95, 0.025], BAND); s.box([x0, 0, -0.4], [x1, 0.4, 0.05], BAND);
      s.box([k < 0 ? -WAY - 0.4 : WAY, 0, -DEEP], [k < 0 ? -WAY : WAY + 0.4, HIGH + 1.6, -0.5], TILES); s.box([k * WAY - 0.02, 2.55, -DEEP], [k * WAY + 0.02, 2.95, 0], BAND);
      // a post of green iron with two arms, and a lamp on each
      const x = k * 3.05; s.tube([[x, 0, 1.3], [x, 4.3, 1.3]], 0.085, IRON, 10); s.box([x - 0.16, 0, 1.14], [x + 0.16, 0.5, 1.46], IRON, { bevel: 0.03 });
      for (const e of [-1, 1]) { s.tube([[x, 3.4, 1.3], [x + e * 0.35, 3.95, 1.3], [x + e * 0.8, 4.25, 1.3]], 0.045, IRON, 8); s.tube([[x + e * 0.8, 4.25, 1.3], [x + e * 0.8, 3.95, 1.3]], 0.02, IRON, 5); s.tube([[x + e * 0.8, 3.76, 1.3], [x + e * 0.8, 3.96, 1.3]], 0.19, IRON, 12, true); s.tube([[x + e * 0.8, 3.7, 1.3], [x + e * 0.8, 3.76, 1.3]], 0.13, { scan: 'plain', tint: [1, 0.78, 0.46], glow: 0.5 }, 12, true); }
      s.lamp({ at: [x, 3.6, 1.3], colour: [1, 0.74, 0.44], power: 46, reach: 12, kind: 'lamp' });
      // the handrail
      s.tube([[k * (WAY - 0.16), 0.95, 0.1], [k * (WAY - 0.16), 0.95 + 1.62, -DEEP + 0.2]], 0.03, IRON, 6);
    }
    s.box([-HALF, HIGH, -0.5], [HALF, TOP, 0], TILES); s.box([-HALF - 0.12, TOP - 0.35, -0.6], [HALF + 0.12, TOP, 0.14], STAINED, { bevel: 0.03 }); s.box([-HALF, HIGH - 0.02, -0.3], [HALF, HIGH + 0.22, 0.06], BAND);
    s.box([-2.56, 4.74, 0], [2.56, 6.1, 0.1], IRON, { bevel: 0.02 });
    // the canopy on its iron, and its roof
    s.box([-3.9, 4.5, 0], [3.9, 4.58, 1.9], { scan: 'roof-tin', tint: [0.7, 0.85, 0.75], grime: 0.8, wet: 0.8 }); s.box([-3.9, 4.36, 1.82], [3.9, 4.6, 1.92], IRON);
    s.box([-HALF, 4.2, -DEEP], [HALF, 4.4, -0.5], STAINED);
    // the stair up to the platform: it goes in, and turns away in the dark
    const N = 10, h = 0.18, d = (DEEP - 0.2) / N; for (let i = 0; i < N; i++) { s.box([-WAY, 0, -DEEP], [WAY, h * (i + 1), -0.1 - i * d], STEP); s.box([-WAY, h * (i + 1) - 0.03, -0.1 - i * d - 0.06], [WAY, h * (i + 1) + 0.004, -0.1 - i * d + 0.004], LIP); }
    s.quad([-WAY, 0, -DEEP + 0.02], [WAY, 0, -DEEP + 0.02], [WAY, 5, -DEEP + 0.02], [-WAY, 5, -DEEP + 0.02], DARK); s.lamp({ at: [0, 3.2, -1.6], colour: [1, 0.76, 0.48], power: 30, reach: 7, kind: 'lamp' });
  });
}
export async function stationThings(): Promise<THREE.Object3D[]> {
  const [props, map] = await Promise.all([openStation(), new THREE.TextureLoader().loadAsync(plateUrl)]), g = new Green(); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  for (const [name, x, z, turn] of PUT) g.at(place(x, 0, z), DOOR.turn + turn, () => props.put(g, name)); const all: THREE.Object3D[] = [props.mesh(g)];
  const [, x, z] = PUT[0]!, h = clockHands('post-clock', 6, 40); h.group.position.set(...place(x, 0, z)); h.group.rotation.y = DOOR.turn * Math.PI / 180; all.push(h.group);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.25), new THREE.MeshBasicNodeMaterial({ map, color: 0xb9b2a4 })); plate.position.set(...place(0, 5.42, 0.12)); plate.rotation.y = Math.PI / 2; plate.name = 'Night Market Terminus'; all.push(plate);
  return all;
}
/** its front on both sides of the door, the dark at the stair's end, and what stands before it */
export const stationSolids = (): { x: number; y: number; z: number; hx: number; hy: number; hz: number; tone: 'wall' }[] => {
  const box = (x: number, z: number, hx: number, hz: number, high: number): { x: number; y: number; z: number; hx: number; hy: number; hz: number; tone: 'wall' } => { const p = place(x, high / 2, z); return { x: p[0], y: p[1], z: p[2], hx: hz, hy: high / 2, hz: hx, tone: 'wall' }; };
  return [box(-(HALF + WAY) / 2, -0.25, (HALF - WAY) / 2, 0.25, TOP), box((HALF + WAY) / 2, -0.25, (HALF - WAY) / 2, 0.25, TOP), box(0, -0.9, WAY, 0.6, 5), box(3.6, 2.4, 0.2, 0.2, 3), box(-4, 0.5, 0.9, 0.3, 0.6), box(4.3, 0.5, 0.9, 0.3, 0.6), box(-4.2, 3.3, 0.9, 0.9, 2.6), box(3.05, 1.3, 0.15, 0.15, 4), box(-3.05, 1.3, 0.15, 0.15, 4)];
};
