// Draws a hand-built place in plain shades under its own night light (light.ts): boxes and drums, instanced by
// blocks of 24 m so what is out of sight is not drawn, and the small stuff (rails, window bars) only near by.
import * as THREE from 'three/webgpu';
import { color, dot, float, max, mix, normalWorld, positionWorld, smoothstep, texture3D, uniform, vec3 } from 'three/tsl';
import { LIT, type Part, type Shade } from './build';
import type { Night } from './light';

const TONE: Record<Shade, number> = {
  floor: 0x82868c, wall: 0xa39a8c, mass: 0x5c5850, slab: 0x8d8982, trim: 0x3b3d42, room: 0xc9c6bd, dark: 0x1b2027, metal: 0x9fa6ad, rail: 0x7d3a34, wood: 0x7a5a3e, cloth: 0xbcc0c8, red: 0xa83a2e, plant: 0x4f7a48, far: 0x6a7078, folk: 0xb7b2a6,
  warm: 0xffb765, cold: 0xdff3ff, glow: 0xff5a36, lamp: 0xffe2b0, sign: 0xffd9a0,
};
const GAIN: Partial<Record<Shade, number>> = { warm: 0.85, cold: 1.05, glow: 1.3, lamp: 2.4, sign: 1.25 };
const BLOCK = 24, FINE = 46;

export class Grey {
  readonly group = new THREE.Group();
  readonly counts = { parts: 0, meshes: 0, triangles: 0 };
  /** the night everywhere the lamps do not reach */
  readonly ambient = uniform(0.17);
  private readonly fine: { mesh: THREE.InstancedMesh; mid: THREE.Vector3 }[] = [];

  constructor(parts: readonly Part[], private readonly n: Night) {
    const unit = new THREE.BoxGeometry(1, 1, 1), drum = new THREE.CylinderGeometry(0.5, 0.5, 1, 12), shade = this.material(), lit = new THREE.MeshBasicNodeMaterial();
    const sets = new Map<string, Part[]>();
    for (const p of parts) {
      if (p.ghost) continue;
      const at = [p.x, p.y, p.z].map((v) => Math.floor(v / BLOCK)).join(), small = p.soft && !LIT.has(p.shade) && Math.max(Math.min(p.hx, p.hy), Math.min(p.hy, p.hz), Math.min(p.hx, p.hz)) < 0.07;
      const key = `${at}|${p.drum ? 'd' : 'b'}${LIT.has(p.shade) ? 'l' : small ? 'f' : 's'}`, list = sets.get(key);
      if (list) list.push(p); else sets.set(key, [p]);
    }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    for (const [key, list] of sets) {
      const kind = key.split('|')[1], geo = kind[0] === 'd' ? drum : unit, mesh = new THREE.InstancedMesh(geo, kind[1] === 'l' ? lit : shade, list.length);
      list.forEach((p, i) => {
        if (p.rot) q.set(p.rot.x, p.rot.y, p.rot.z, p.rot.w); else q.identity();
        mesh.setMatrixAt(i, m.compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(p.hx * 2, p.hy * 2, p.hz * 2)));
        // (no two neighbours quite the same, or a wall of homes is one flat sheet)
        c.set(TONE[p.shade]).multiplyScalar((GAIN[p.shade] ?? 1) * (0.9 + (Math.abs(Math.sin(p.x * 12.9 + p.y * 78.2 + p.z * 37.7) * 43758.5) % 1) * 0.2));
        mesh.setColorAt(i, c);
      });
      mesh.computeBoundingSphere();
      this.group.add(mesh);
      this.counts.parts += list.length; this.counts.meshes++; this.counts.triangles += list.length * (geo.index!.count / 3);
      if (kind[1] === 'f') this.fine.push({ mesh, mid: mesh.boundingSphere!.center.clone() });
    }
  }
  /** a plain shade under the place's own light; with `hex`, for a body that is not part of it */
  material(hex?: number): THREE.MeshBasicNodeMaterial {
    const mat = new THREE.MeshBasicNodeMaterial(), n = this.n, at = positionWorld.add(normalWorld.mul(1.1)).sub(uniform(n.min)).div(uniform(n.size));
    const light = texture3D(n.light, at, float(0)).rgb, way = texture3D(n.way, at, float(0)).rgb.sub(128 / 255).mul(2);
    const facing = max(dot(normalWorld, way), 0), open = float(1).sub(smoothstep(0, 1, way.length()));
    const sky = mix(vec3(0.55, 0.62, 0.8), vec3(0.9, 0.95, 1.1), normalWorld.y.mul(0.5).add(0.5)).mul(normalWorld.x.abs().mul(0.25).add(0.85)).mul(this.ambient);
    const lamp = light.mul(facing.mul(1.5).add(open.mul(0.35)).add(0.22));
    // (a lamp at arm's length must not burn a wall out)
    const all = sky.add(lamp.div(lamp.mul(0.35).add(1)).mul(1.15));
    mat.colorNode = hex === undefined ? all : color(hex).mul(all as any);
    return mat;
  }
  see(eye: { x: number; y: number; z: number }): void { for (const f of this.fine) f.mesh.visible = Math.hypot(f.mid.x - eye.x, f.mid.y - eye.y, f.mid.z - eye.z) < FINE; }
}

/** the Courier in grey: hat, scarf, coat, boots, sword, so a picture has its hero and its scale */
export function courier(g: Grey): THREE.Group {
  const body = new THREE.Group(), add = (geo: THREE.BufferGeometry, hex: number, x: number, y: number, z: number, rx = 0, rz = 0): void => { const m = new THREE.Mesh(geo, g.material(hex)); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); body.add(m); };
  add(new THREE.CylinderGeometry(0.2, 0.34, 0.95, 12), 0x35466e, 0, 0.86, 0); add(new THREE.CylinderGeometry(0.2, 0.21, 0.3, 12), 0x35466e, 0, 1.38, 0);
  add(new THREE.SphereGeometry(0.13, 12, 10), 0xc59a78, 0, 1.63, 0); add(new THREE.ConeGeometry(0.42, 0.24, 18), 0xc9ab74, 0, 1.79, 0); add(new THREE.CylinderGeometry(0.17, 0.2, 0.14, 12), 0xb5392b, 0, 1.5, 0);
  add(new THREE.BoxGeometry(0.2, 0.85, 0.04), 0xb5392b, -0.1, 1.12, -0.27, 0.16, 0.1); for (const s of [-0.13, 0.13]) { add(new THREE.BoxGeometry(0.16, 0.42, 0.22), 0x2b2f3a, s, 0.21, 0.02); add(new THREE.CylinderGeometry(0.065, 0.06, 0.6, 8), 0x35466e, s * 2.2, 1.16, 0, 0, s * 1.2); }
  add(new THREE.BoxGeometry(0.04, 0.95, 0.06), 0x4a3426, 0.31, 0.85, -0.12, 0.5);
  return body;
}
