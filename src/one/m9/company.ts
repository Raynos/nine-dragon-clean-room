// The company's lift, going up in the distance past the end of the last street: what he told the forty in mission 7 comes back here, once and without a word.
//   'wave'   it passes as ever, and the man with the beard lifts his hat to him     'home'   they all go up in fishermen's hats, and none of them smiles
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';

/** where it goes up, from where to where and how fast (m, m/s), its floor, and how many of the forty stand at the glass */
export const COMPANY = { x: 3, z: 25, from: -24, to: 40, pace: 2.1, half: 2.7, deep: 1.5, high: 2.7, riders: 9, /** the man with the beard, and at what height he lifts his hat (m), for so long (s) */ beard: 4, lifts: 0.4, long: 1.7 } as const;
export const COMPANY_LIFT = 'the company lift';
/** built with the street, dark and far down till it is sent */
export function companyLift(): THREE.Group {
  const g = new THREE.Group(), { half: X, deep: Z, high: H } = COMPANY, steel = new THREE.MeshStandardNodeMaterial({ color: 0x2c3034, roughness: 0.5, metalness: 0.6 }), glow = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(1.5, 1.32, 1.02) }), straw = new THREE.MeshStandardNodeMaterial({ color: 0x3a2c16, roughness: 1 });
  const add = (o: THREE.BufferGeometry, m: THREE.Material): void => { const it = new THREE.Mesh(o, m); it.frustumCulled = false; g.add(it); };
  add(new THREE.BoxGeometry(2 * X + 0.3, 0.22, 2 * Z + 0.3).translate(0, -0.11, 0), steel); add(new THREE.BoxGeometry(2 * X + 0.3, 0.3, 2 * Z + 0.3).translate(0, H + 0.15, 0), steel); for (const x of [-X, -X / 3, X / 3, X]) add(new THREE.BoxGeometry(0.09, H, 0.09).translate(x, H / 2, Z), steel);
  // (its back wall is lit, and they stand before it)
  add(new THREE.BoxGeometry(2 * X, H, 0.06).translate(0, H / 2, -Z), glow); add(new THREE.BoxGeometry(2 * X - 0.4, 0.05, 2 * Z - 0.4).translate(0, H - 0.03, 0), glow); add(new THREE.CylinderGeometry(0.03, 0.03, 90, 6).translate(-X + 0.4, 45 + H, 0), steel); add(new THREE.CylinderGeometry(0.03, 0.03, 90, 6).translate(X - 0.4, 45 + H, 0), steel);
  const hats = new THREE.InstancedMesh(new THREE.ConeGeometry(0.31, 0.2, 18), straw, COMPANY.riders); hats.name = 'hats'; hats.frustumCulled = false; g.add(hats); g.name = COMPANY_LIFT; g.position.set(COMPANY.x, -300, COMPANY.z); g.rotation.y = Math.PI; /* (its glass to the street) */ return g;
}
/** where the rider stands in it */
export const rider = (i: number): Vec => ({ x: -COMPANY.half + 0.35 + (i * (2 * COMPANY.half - 0.7)) / (COMPANY.riders - 1), y: 0, z: 0.75 - (i % 2) * 0.55 + (hash2(i, 4) - 0.5) * 0.2 });

export class Goes {
  y: number = COMPANY.from; private since = -1; readonly tall: number[] = Array.from({ length: COMPANY.riders }, () => 1.68);
  constructor(readonly g: THREE.Object3D | undefined, readonly how: 'wave' | 'home') {}
  get over(): boolean { return this.y >= COMPANY.to; }
  /** 0 to 1: how far his hat is off his head */
  get lifted(): number { const { since } = this, u = since / COMPANY.long; return since < 0 || u >= 1 ? 0 : Math.min(1, Math.sin(u * Math.PI) * 1.5); }
  tick(dt: number): void { this.y = Math.min(COMPANY.to, this.y + COMPANY.pace * dt); if (this.how === 'wave' && this.y >= COMPANY.lifts && this.since < COMPANY.long) this.since = Math.max(0, this.since) + dt; this.draws(); }
  private draws(): void {
    const { g } = this; if (!g) return; g.position.y = this.over ? -300 : this.y; const hats = g.getObjectByName('hats') as THREE.InstancedMesh, m = new THREE.Matrix4();
    for (let i = 0; i < COMPANY.riders; i++) { const p = rider(i), on = this.how === 'home' || i === COMPANY.beard, k = i === COMPANY.beard ? this.lifted : 0; m.makeRotationX(-0.5 * k).setPosition(p.x - 0.22 * k, on ? this.tall[i]! - 0.07 + 0.42 * k : -200, p.z + 0.12 * k); hats.setMatrixAt(i, m); } hats.instanceMatrix.needsUpdate = true;
  }
}
