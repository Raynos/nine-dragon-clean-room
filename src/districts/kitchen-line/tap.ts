// The cooks' tap, where the lane bends to the long tables: a standpipe over a stone trough. A gang has hung a chain with a lock on it (zone.ts); once
// they are beaten it is gone (`game.show('tap', 'open')`), and people queue with their buckets (people.ts).
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint } from '../../look/parts/shape';
import { FOOT } from './card';

/** its post, at the lane's side; the spout looks to the lane */
export const TAP = { x: -186.2, z: 17.8, turn: 105 } as const;
const STONE: Paint = { scan: 'concrete-stained', tint: [0.62, 0.62, 0.58], grime: 0.9, wet: 0.7 }, IRON: Paint = { scan: 'metal-green', tint: [0.7, 0.95, 0.75], grime: 0.8, wet: 0.6 }, WATER: Paint = { scan: 'plain', tint: [0.02, 0.05, 0.06], wet: 1 }, BRASS: Paint = { scan: 'plain', tint: [0.55, 0.38, 0.12], wet: 0.5 };
export function tap(b: Block): void {
  const s = b.walls; s.at([TAP.x, FOOT, TAP.z], TAP.turn, () => {
    for (const [x0, z0, x1, z1] of [[-0.6, -0.1, 0.6, 0.02], [-0.6, 0.62, 0.6, 0.74], [-0.6, 0.02, -0.48, 0.62], [0.48, 0.02, 0.6, 0.62]] as const) s.box([x0, 0, z0], [x1, 0.42, z1], STONE, { bevel: 0.02 });
    s.box([-0.48, 0, 0.02], [0.48, 0.3, 0.62], WATER); s.box([-0.2, 0, -0.46], [0.2, 0.5, -0.1], STONE, { bevel: 0.03 });
    s.tube([[0, 0.4, -0.28], [0, 1.5, -0.28]], 0.07, IRON, 10); s.tube([[0, 1.5, -0.28], [0, 1.62, -0.28]], 0.1, IRON, 10, true);
    s.tube([[0, 1.18, -0.28], [0, 1.2, 0.1], [0, 1.16, 0.22], [0, 1.02, 0.25]], 0.035, BRASS, 8, true); s.tube([[-0.11, 1.34, 0.02], [0.11, 1.34, 0.02]], 0.017, BRASS, 6, true); s.tube([[0, 1.18, 0.02], [0, 1.34, 0.02]], 0.017, BRASS, 6);
  });
}
const h = TAP.turn * Math.PI / 360;
export const tapSolid: Solid = { x: TAP.x + Math.sin(h * 2) * 0.14, y: FOOT + 0.8, z: TAP.z + Math.cos(h * 2) * 0.14, hx: 0.6, hy: 0.8, hz: 0.6, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }, tone: 'wall' };

/** the chain round the pipe, over the handle and down to its lock */
export class Lock {
  readonly group = new THREE.Group(); private readonly mesh: THREE.Mesh;
  constructor() {
    const links: THREE.BufferGeometry[] = [], add = (g: THREE.BufferGeometry, x: number, y: number, z: number): void => { links.push(g.translate(x, y, z)); }, LINK = 0.042;
    const row = (n: number, at: (k: number) => readonly [number, number, number], turn: (k: number) => number): void => { for (let k = 0; k < n; k++) add(new THREE.TorusGeometry(LINK, 0.012, 5, 9).scale(1.3, 1, 1).rotateX(k % 2 ? Math.PI / 2 : 0).rotateY(turn(k)), ...at(k)); };
    row(14, (k) => { const a = k / 14 * Math.PI * 2; return [Math.sin(a) * 0.14, 1.27 + Math.cos(a) * 0.05, -0.28 + Math.cos(a) * 0.14]; }, (k) => k / 14 * Math.PI * 2);
    row(6, (k) => [0.03, 1.3 - k * 0.012, -0.12 + k * 0.045], () => Math.PI / 2);
    for (let k = 0; k < 5; k++) add(new THREE.TorusGeometry(LINK, 0.012, 5, 9).scale(1, 1.3, 1).rotateY(k % 2 ? Math.PI / 2 : 0), 0.07, 1.22 - k * 0.07, 0.12);
    add(new THREE.BoxGeometry(0.17, 0.15, 0.06), 0.07, 0.8, 0.12); add(new THREE.TorusGeometry(0.05, 0.014, 6, 10, Math.PI), 0.07, 0.875, 0.12);
    this.mesh = new THREE.Mesh(mergeGeometries(links.map((g) => { const f = g.index ? g.toNonIndexed() : g; f.deleteAttribute('uv'); return f; }))!, new THREE.MeshStandardNodeMaterial({ color: 0x9a8a6c, roughness: 0.42, metalness: 0.75 }));
    this.mesh.name = 'Lock on the tap'; this.mesh.castShadow = true; this.group.add(this.mesh); this.group.position.set(TAP.x, FOOT, TAP.z); this.group.rotation.y = TAP.turn * Math.PI / 180;
  }
  end(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
