// Her first cut when she means it: his sleeve is open over the arm that has no sword, and there is a dark streak on her blade.
import * as THREE from 'three/webgpu';
import type { Hero } from '../hero/hero';

const WET = [0.05, 0.004, 0.004] as const, SLIT = [0.012, 0.006, 0.006] as const;
/** how long the slit is round the arm (rad), how wide (m), how far down the upper arm (a share of it), and how slanted (rad) */
const CUT = { round: 1.15, wide: 0.011, down: 0.62, slant: 0.32 } as const;

export class Opened {
  private readonly all: THREE.Mesh[] = [];
  constructor(hers: Hero, his?: Hero) {
    const wet = new THREE.MeshStandardMaterial({ color: new THREE.Color(...WET), roughness: 0.25 }), slit = new THREE.MeshStandardMaterial({ color: new THREE.Color(...SLIT), roughness: 0.95, side: THREE.DoubleSide });
    // on both faces of the steel, from its middle to near the point, thinner to the hilt
    const s = hers.body.s;
    for (const [y, long, wide] of [[0.68, 0.17, 0.013], [0.53, 0.14, 0.007]] as const) this.add(new THREE.Mesh(new THREE.BoxGeometry(wide * s, long * s, 0.0065 * s), wet), hers.sockets.gripR, new THREE.Vector3(0, y * s, 0));
    if (!his) return;
    const { id, restPos, restQ } = his.rig, along = restPos[id.foreL].clone().sub(restPos[id.armL]).applyQuaternion(restQ[id.armL].clone().invert()), r = his.body.limbRadius('arm', CUT.down * 0.5) + 0.02 * his.body.s;
    const round = (more: number, wide: number, share: number) => new THREE.CylinderGeometry(r + more, r + more, wide, 12, 1, true, -CUT.round * share / 2, CUT.round * share);
    for (const m of [new THREE.Mesh(round(0, CUT.wide, 1), slit), new THREE.Mesh(round(0.001, CUT.wide * 0.45, 0.8), wet)]) {
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.clone().normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), CUT.slant));
      this.add(m, his.bones[id.armL], along.clone().multiplyScalar(CUT.down));
    }
  }
  private add(m: THREE.Mesh, to: THREE.Object3D, at: THREE.Vector3): void { m.position.copy(at); to.add(m); this.all.push(m); }
  close(): void { for (const m of this.all) { m.removeFromParent(); m.geometry.dispose(); (m.material as THREE.Material).dispose(); } this.all.length = 0; }
}
