// Brother Shek, who buries the dead of the lower city (mission 8): the body, and the canvas strap he lowers coffins with, as a thing
// of its own for the fight to lay. The script names his trade and his strap and no clothes. So: black cotton with the sleeves left off, white
// mourning cloth round the waist, trousers rolled over cloth shoes, ash on the shoulders. Lean, and strong in the arms: his wrists are what is read.
import * as THREE from 'three/webgpu';
import { float, mix, mx_noise_float, smoothstep, uniform, uv, vec3 } from 'three/tsl';
import { JACKET, singlet } from '../../hero/chest';
import { beltY, type RGB } from '../../hero/garments';
import { MAT } from '../../hero/geo';
import { laid, pad } from '../../hero/guard';
import type { Boss } from './bodies';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const COTTON = hex(0x2a2a2c), KNOT = hex(0x4a4a4c), WHITE = hex(0xd3cdbf), GREY = hex(0x4b4a48), SHOE = hex(0x23221f), HAIR = hex(0x4a4845);

export const SHEK: Boss = {
  seed: 1208, params: { sex: 0, age: 49, neck: 0.012, height: 1.82, build: -0.4, muscle: 1, skin: 0.5, legRatio: 0.1, face: { jawWidth: 0.35, chin: 0.25, cheek: 0.45, brow: 0.3, browTilt: -0.35, noseBridge: 0.2, eyeSize: -0.05, fat: -0.4 } },
  outfit: {
    coat: { col: COTTON, trim: COTTON, hem: 0.9, flare: 0, sleeve: 0.2, sash: WHITE, belt: null }, stripped: true, trousers: GREY, legs: { end: 1.42, wide: 0.014, roll: true }, boots: { col: SHOE, top: 1.96, sole: 0.009, soleCol: hex(0x8d8570) },
    bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: HAIR, style: 'short' }, held: null,
  },
  fittings: (W) => {
    singlet(W, COTTON, JACKET);
    // (its front is closed with four knots of cord, each with its loop to the side)
    const { B, gear: g } = W, s = B.s, { chest } = laid(W), top = B.chestY + 0.085 * s, low = beltY(B) + 0.09 * s;
    for (let i = 0; i < 4; i++) {
      const y = top + ((low - top) * i) / 3, skin = (p: THREE.Vector3, o: Parameters<typeof B.torsoSkin>[1]): void => { B.torsoSkin(p, o); };
      pad(g, chest(0.012 * s, y, 0.004 * s), { w: 0.026 * s, h: 0.0045 * s, n: 3, thick: 0.005 * s, mat: MAT.cloth, col: KNOT, skin, seg: 6 });
      pad(g, chest(-0.006 * s, y, 0.006 * s), { w: 0.008 * s, h: 0.008 * s, n: 2, thick: 0.009 * s, mat: MAT.cloth, col: KNOT, skin, seg: 6 });
    }
  },
};

/** the strap: five metres, as wide as a hand */
export const STRAP = { long: 5, wide: 0.095, parts: 64 } as const;
export interface Strap {
  mesh: THREE.Mesh;
  /** 1 wet: nearly black, and it shines. 0 dry: nearly white. Set `value` */ wet: { value: number };
  /** Lays its middle line. `at` writes where it is at u (0 in his right hand, 1 the free end); `across` is which way its width lies (level and square to its run if left out) */
  lay(at: (u: number, out: THREE.Vector3) => void, across?: (u: number, out: THREE.Vector3) => void): void;
}
/** Hangs on nothing: whoever plays the fight adds the mesh to the scene and lays it, every picture in which it moves */
export function shekStrap(): Strap {
  const n = STRAP.parts, w = STRAP.wide / 2, X = [-w, -w * 0.5, w * 0.5, w], pos = new Float32Array((n + 1) * 4 * 3), at2: number[] = [], idx: number[] = [], geo = new THREE.BufferGeometry();
  for (let i = 0; i <= n; i++) for (let j = 0; j < 4; j++) { at2.push(X[j] / STRAP.wide + 0.5, (i / n) * STRAP.long); if (i < n && j < 3) { const a = i * 4 + j; idx.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); } }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pos.length), 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(at2, 2)); geo.setIndex(idx);
  const wet = uniform(1), mat = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide }), at: any = uv(), x: any = at.x, y: any = at.y;
  // woven crosswise, a row of stitches along both edges, and the damp goes out of it in patches
  const weave: any = y.mul(1500).sin().mul(x.mul(140).sin()).mul(0.09), seam: any = smoothstep(0.03, 0.012, x.sub(0.5).abs().sub(0.42).abs()).mul(smoothstep(-0.2, 0.3, y.mul(420).sin()));
  const patch: any = mx_noise_float(vec3(x.mul(2), y.mul(5), 3)).mul(0.5), damp: any = smoothstep(0.25, 0.75, (wet as any).mul(1.5).sub(0.25).add(patch.mul(0.6))), worn: any = mx_noise_float(vec3(x.mul(9), y.mul(14), 7)).mul(0.12);
  const dry: any = vec3(0.62, 0.57, 0.47).mul(weave.add(worn).add(1)).mul(seam.mul(-0.3).add(1)), soaked: any = vec3(0.045, 0.04, 0.034).mul(weave.mul(2).add(worn).add(1));
  mat.colorNode = mix(dry, soaked, damp); mat.roughnessNode = mix(float(0.96), float(0.36).add(weave), damp);
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'strap'; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  const line = Array.from({ length: n + 1 }, () => new THREE.Vector3()), run = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), last = new THREE.Vector3(1, 0, 0);
  const lay: Strap['lay'] = (where, across) => {
    line.forEach((p, i) => where(i / n, p)); const P = geo.attributes.position as THREE.BufferAttribute, N = geo.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i <= n; i++) {
      run.copy(line[Math.min(n, i + 1)]).sub(line[Math.max(0, i - 1)]).normalize();
      if (across) across(i / n, side); else { side.set(run.z, 0, -run.x); if (side.lengthSq() < 1e-4) side.copy(last); }
      side.addScaledVector(run, -side.dot(run)).normalize(); if (!across && side.dot(last) < 0) side.negate(); last.copy(side); up.crossVectors(run, side).normalize(); if (up.y < 0) up.negate();
      for (let j = 0; j < 4; j++) { const k = i * 4 + j; P.setXYZ(k, line[i].x + side.x * X[j], line[i].y + side.y * X[j], line[i].z + side.z * X[j]); N.setXYZ(k, up.x, up.y, up.z); }
    }
    P.needsUpdate = N.needsUpdate = true;
  };
  // (until somebody lays it: folded over and over on itself, as he puts it away)
  lay((u, p) => { const k = u * 20, f = k - Math.floor(k); p.set(0, 0.004 + u * 0.09, (Math.floor(k) % 2 ? 1 - f : f) * 0.25 - 0.125); }, (_u, o) => { o.set(1, 0, 0); });
  return { mesh, wet: wet as unknown as { value: number }, lay };
}
