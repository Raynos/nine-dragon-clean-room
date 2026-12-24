// Down the first street of Sparrow Town somebody cuts plates for the gantry: some seconds of white light and a fan of sparks that goes out through the rail and falls, then he sets the torch down and looks.
// One draw; its lamp is there from the start and only flares (`live`), so nothing is lit anew.
import * as THREE from 'three/webgpu';
import type { Live } from './rivets';
import { spot } from './where';

/** where the flame meets the plate: metres along the street, out to the drop, up */
export const CUT = { x: 38.0, z: 1.88, y: .5 } as const;
const MANY = 46, EVERY = 9.5, BURNS = 5.6, FALL = 4.9;
export class Sparks {
  readonly mesh: THREE.InstancedMesh; private t = 3; private readonly at = new THREE.Matrix4(); private readonly p = new THREE.Vector3(); private readonly q = new THREE.Quaternion(); private readonly way = new THREE.Vector3(); private readonly size = new THREE.Vector3(); private readonly along = new THREE.Vector3(0, 0, 1);
  constructor() {
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(.013, .013, .075), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(10, 4.4, 1), fog: false }), MANY); this.mesh.name = 'sparks of the cutter'; this.mesh.frustumCulled = false; this.mesh.castShadow = false; this.draw(0);
  }
  /** how hard it burns now, 0 to 1 */
  private get burns(): number { const s = this.t % EVERY; return s > BURNS ? 0 : Math.min(1, s * 5, (BURNS - s) * 5); }
  draw(dt: number): void {
    this.t += dt; const now = this.t % EVERY, [x, y, z] = spot(CUT.x, CUT.z, CUT.y), [ox, , oz] = spot(CUT.x, CUT.z + 1, 0), [ax, , az] = spot(CUT.x + 1, CUT.z, 0), out = [ox - x, oz - z] as const, along = [ax - x, az - z] as const;
    for (let i = 0; i < MANY; i++) {
      // (each flies its own short bow again and again, but only sets out while it burns)
      const life = .45 + (i * 37 % 11) * .05, s = (this.t + i * .173) % life, on = now - s > 0 && now - s < BURNS, n = Math.floor((this.t + i * .173) / life) * 1.7 + i * 2.399, to = 1.5 + (i * 53 % 17) * .13, side = Math.sin(n) * 1.1, up = .5 + (Math.cos(n * 1.3) + 1) * .8;
      const vx = out[0] * to + along[0] * side, vz = out[1] * to + along[1] * side; this.p.set(x + vx * s, y + up * s - FALL * s * s, z + vz * s); this.way.set(vx, up - 2 * FALL * s, vz).normalize();
      this.mesh.setMatrixAt(i, this.at.compose(this.p, this.q.setFromUnitVectors(this.along, this.way), this.size.setScalar(on ? 1 - s / life * .7 : 0)));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  /** the flame itself, blue and white, never quite still; and what the sparks throw on the plates */
  lamps(): Live[] {
    const lamp = (at: readonly [number, number, number], colour: Live['colour'], reach: number, much: number): Live => ({ at: [...at], colour, power: 1, reach, kind: 'lamp', live: () => much * this.burns * (.8 + .2 * Math.sin(this.t * 31) * Math.sin(this.t * 17)) });
    return [lamp(spot(CUT.x, CUT.z, CUT.y + .3), [.66, .84, 1], 11, 70), lamp(spot(CUT.x, CUT.z + .7, CUT.y), [1, .55, .2], 7, 24)];
  }
  end(): void { this.mesh.geometry.dispose(); }
}
