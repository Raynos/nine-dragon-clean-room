// Two small things that stay with the two at the gate: the page of the lifts' log, which he holds out to her, and the cut on her left cheek, which she has
// from the last part of the fight on.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { LampArm } from '../../drains/flame';
import type { Hero } from '../../hero/hero';
import { GATE_YARD, cityOf } from './where';

/** the page (m), and how far over his hand its middle is */
const PAGE = { wide: 0.19, high: 0.27, over: 0.15 } as const;
/** a clerk's hand, line after line, with the empty column on the right that says it all; under it her sister's picture of four seals */
function log(g: CanvasRenderingContext2D): void {
  g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, 380, 540); g.strokeStyle = '#8d8064'; g.lineWidth = 2; for (let y = 60; y < 330; y += 27) { g.beginPath(); g.moveTo(22, y); g.lineTo(358, y); g.stroke(); } for (const x of [22, 96, 250, 358]) { g.beginPath(); g.moveTo(x, 34); g.lineTo(x, 330); g.stroke(); }
  g.strokeStyle = '#2c2a33'; g.lineWidth = 3.2; g.lineCap = 'round'; for (let i = 0; i < 10; i++) for (const [x, to] of [[32, 84], [108, 160 + ((i * 47) % 76)]]) { g.beginPath(); g.moveTo(x, 78 + i * 27); for (let k = x; k < to; k += 6) g.lineTo(k + 6, 78 + i * 27 + 5 * Math.sin(k * 1.7 + i * 2.3)); g.stroke(); } g.strokeStyle = '#a3322b'; g.lineWidth = 5; for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(286, 74 + i * 27); g.lineTo(322, 74 + i * 27); g.stroke(); }
  g.fillStyle = '#2f3942'; g.fillRect(40, 354, 300, 160); for (let i = 0; i < 4; i++) { const x = 82 + i * 72; g.fillStyle = '#6f7b80'; g.fillRect(x - 30, 366, 60, 136); g.fillStyle = '#c43a2c'; g.beginPath(); g.arc(x, 432, 21, 0, 7); g.fill(); g.strokeStyle = '#f0c9a8'; g.lineWidth = 4; g.strokeRect(x - 9, 423, 18, 18); }
}
/** The page in his right hand. `out`: he holds it out to `to`; it takes him a moment, up and down again */
export class Shown implements Extra {
  out = false; private up = 0; private readonly arm: LampArm; private readonly ring = new THREE.Vector3(); private readonly mesh: THREE.Mesh | null = null;
  constructor(private readonly game: Game, private readonly to: Vec) {
    this.arm = new LampArm(game.him); if (typeof document === 'undefined') return; const c = document.createElement('canvas'); c.width = 380; c.height = 540; log(c.getContext('2d')!); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const sheet = new THREE.PlaneGeometry(PAGE.wide, PAGE.high, 8, 10), p = sheet.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.35 * p.getX(i) ** 2 - 0.22 * (p.getY(i) / PAGE.high) ** 2 * PAGE.high); sheet.computeVertexNormals();
    this.mesh = new THREE.Mesh(sheet, new THREE.MeshStandardMaterial({ map, roughness: 0.9, side: THREE.DoubleSide })); this.mesh.castShadow = true; this.mesh.visible = false; cityOf(game).add(this.mesh);
  }
  tick(): void { /* it only shows */ }
  /** after his body is posed */
  draw(dt: number): void {
    this.up = Math.max(0, Math.min(1, this.up + (this.out ? dt : -dt) * 4)); this.arm.hold(dt, this.out, this.ring, true); const { mesh, ring, to } = this; if (!mesh) return;
    mesh.visible = this.up > 0.2; mesh.position.set(ring.x, ring.y + 0.05 + PAGE.over, ring.z); const at = GATE_YARD.to(to.x, to.y, to.z); mesh.rotation.set(0, Math.atan2(at.x - ring.x, at.z - ring.z), 0);
  }
  stop(): void { if (!this.mesh) return; const { geometry, material } = this.mesh; this.mesh.removeFromParent(); geometry.dispose(); (material as THREE.MeshStandardMaterial).map?.dispose(); (material as THREE.Material).dispose(); }
}

/** the cut in the head's own measure (m; the eyes are at y 0, z is forward, her left is +x): from here to there, how wide it gapes, and how far down it has bled */
const CUT = { from: [0.028, -0.043], to: [0.06, -0.026], gape: 0.0022, ran: 0.03 } as const;
/** a strip that lies on the skin: every point of it is looked for on her own face */
function laid(skin: THREE.BufferGeometry, n: number, m: number, at: (u: number, v: number) => readonly [number, number], off: number): THREE.BufferGeometry | null {
  const face = new THREE.Mesh(skin, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(), pos: number[] = [], index: number[] = [], way = new THREE.Vector3(-0.35, 0, -1).normalize();
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const [x, y] = at(i / n, j / m); ray.set(new THREE.Vector3(x, y, 0.05).addScaledVector(way, -0.12), way); const hit = ray.intersectObject(face, false)[0]; if (!hit) return null; pos.push(...hit.point.addScaledVector(way, -off).toArray()); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); return g;
}
/** The cut on her finished head, in every size the head has. Says how to show it and how to take it away */
export function cutOn(her: Hero): (on: boolean) => void {
  const all: THREE.Mesh[] = [], heads = new Set<THREE.Skeleton>(), own = new Set<THREE.Object3D>(her.bones);
  her.group.traverse((o) => {
    const mesh = o as THREE.SkinnedMesh; if (!mesh.isSkinnedMesh || own.has(mesh.skeleton.bones[0]) || heads.has(mesh.skeleton)) return; heads.add(mesh.skeleton); const { from, to, gape, ran } = CUT, line = (u: number): [number, number] => [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u + 0.0012 * Math.sin(u * 9)];
    // (the blood first, then the cut on top of it)
    for (const [colour, rough, off, n, at] of [[0x5c0a0a, 0.35, 0.0005, 16, (u: number, v: number) => { const [x, y] = line(0.12 + 0.7 * u); return [x - 0.002 * v, y - v * ran * Math.max(0.06, Math.sin(u * 14) ** 6 * (1 - 0.5 * u))] as const; }], [0x2a0304, 0.25, 0.0008, 20, (u: number, v: number) => { const [x, y] = line(u); return [x, y + (v - 0.5) * 2 * gape * Math.sin(Math.PI * u) ** 0.6] as const; }]] as const) {
      const g = laid(mesh.geometry, n, 5, at, off); if (!g) continue; const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: colour, roughness: rough, side: THREE.DoubleSide })); m.visible = false; mesh.skeleton.bones[1].add(m); all.push(m);
    }
  });
  return (on) => { for (const m of all) m.visible = on; };
}
