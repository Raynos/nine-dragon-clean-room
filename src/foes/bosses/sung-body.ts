// Lady Sung, who owns the tables (mission 9): cream silk jacket to the hip, reading glasses, gold on both wrists, a short sword she pushes chips
// about with. Forty-five, upright, no hurry in her. The sleeves end in the middle of the forearm, so that the wrist is seen turning; dark
// trousers over flat shoes, for she goes over tables. What comes off her or flashes is a thing of its own: glasses, bracelets, sword.
import * as THREE from 'three/webgpu';
import { silken } from '../../hero/chest';
import { beltY, coatRing, dressRing, neckLine, overlap, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, type Skin } from '../../hero/geo';
import { cord } from '../../hero/guard';
import type { Hero } from '../../hero/hero';
import { lerp } from '../../hero/rng';
import type { Boss } from './bodies';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const CREAM = hex(0xdac9a0), EDGE = hex(0xcdb988), WINE = hex(0x5c1f28), INK = hex(0x26211f), SHOE = hex(0x1c191b), HAIR = hex(0x1b1817);

/** knots of cord down the front edge, a loop to each side; `at`: where, 0 at the collar, 1 at the belt */
export function knots(W: Wardrobe, col: RGB, at: readonly number[] = [0.07, 0.3, 0.54, 0.78]): void {
  const { B, gear: g } = W, s = B.s, top = neckLine(W) - 0.003 * s, low = beltY(B) - 0.02 * s, skin = (p: THREE.Vector3, o: Skin): void => { B.torsoSkin(p, o); };
  for (const t of at) {
    const y = lerp(top, low, t), on = (x: number, dy: number, off: number): THREE.Vector3 => { const r = dressRing(W, y + dy * s); return g.ringPoint(r, overlap(r, t, s, x * s), off * s, new THREE.Vector3()); };
    for (const side of [-1, 1]) cord(g, [on(side * 0.004, 0, 0.012), on(side * 0.016, 0.0035, 0.0115), on(side * 0.034, 0.004, 0.0105), on(side * 0.041, 0, 0.01), on(side * 0.034, -0.004, 0.0105), on(side * 0.016, -0.0035, 0.0115), on(side * 0.004, 0, 0.012)], 0.0026 * s, MAT.silk, col, skin, 5);
    cord(g, [on(0, 0.007, 0.012), on(0, 0.003, 0.016), on(0, -0.003, 0.016), on(0, -0.007, 0.012)], 0.0062 * s, MAT.silk, col, skin, 7);
  }
}

/** a sash no wider than two fingers, tied at the left with short ends */
export function narrowSash(W: Wardrobe, col: RGB): void {
  const { B, gear: g } = W, s = B.s, yb = beltY(B) - 0.012 * s, m = g.mark(), skin = (p: THREE.Vector3, o: Skin): void => { B.torsoSkin(p, o); };
  g.tube([[-0.024, 0.004], [-0.027, 0.013], [-0.019, 0.0175], [0, 0.0165], [0.019, 0.0175], [0.027, 0.013], [0.024, 0.004]].map(([d, e]) => ({ ...coatRing(B, yb + d * s, e * s), s: d })), 30, { mat: MAT.cloth, skin: (_r, _i, _a, p, o) => skin(p, o), disp: (r, i, a) => (i > 1 && i < 5 ? 0.0028 * s * Math.sin(r.s! * 300 + 2 * Math.sin(a * 3)) : 0), col: (r, i, a, o) => { const k = i % 6 ? 0.9 + 0.14 * Math.sin(r.s! * 300 + 2 * Math.sin(a * 3)) : 0.5; for (let j = 0; j < 3; j++) o[j] = col[j] * k; } });
  g.smooth(m);
  const at = (a: number, d: number, off: number): THREE.Vector3 => g.ringPoint(coatRing(B, yb + d * s), a, off * s, new THREE.Vector3()), k = 0.78;
  cord(g, [at(k, 0.017, 0.018), at(k, 0.01, 0.027), at(k, -0.01, 0.027), at(k, -0.019, 0.018)], 0.0125 * s, MAT.silk, col, skin, 8);
  for (const [da, long] of [[0.05, 0.13], [-0.06, 0.1]]) cord(g, [0, 0.3, 0.7, 1].map((u) => at(k + da * (0.3 + u), -0.012 - long * u, 0.022 + 0.004 * u)), 0.0068 * s, MAT.silk, col, skin, 6);
}

export const SUNG_BODY: Boss = {
  seed: 1209, params: { sex: 1, age: 45, neck: 0.012, height: 1.7, build: -0.12, muscle: 0.3, shoulders: 0.92, waist: 0.02, skin: 0.32, legRatio: 0.15, face: { jawWidth: 0.05, chin: 0.15, cheek: 0.45, brow: -0.1, browTilt: 0.25, noseBridge: 0.25, eyeSize: 0.05, lips: 0.05, fat: 0 } },
  outfit: {
    coat: { col: CREAM, trim: EDGE, hem: 0.83, flare: 0.045, sleeve: 1.52, wide: 1.1, pressed: true, sash: null, belt: null }, trousers: INK, legs: { end: 1.87, wide: 0.026 }, boots: { col: SHOE, top: 1.96, sole: 0.014 },
    bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: HAIR, style: 'short', cut: 'knot', grey: 0.2 }, held: null,
  },
  fittings: (W) => { silken(W, CREAM, EDGE); knots(W, WINE, [0.07, 0.3, 0.54]); narrowSash(W, WINE); },
};

export interface SungThings {
  /** on her head, and turning with it */ glasses: THREE.Group;
  /** the middle of each lens, its +z the way it looks: her left, her right */ lenses: readonly [THREE.Object3D, THREE.Object3D];
  /** one switch for both wrists */ bracelets: { visible: boolean };
  /** where the gold is on each wrist: left, right */ wrists: readonly [THREE.Group, THREE.Group];
  /** in her right hand, the blade along +y: hide it, or hang it elsewhere */ sword: THREE.Mesh;
  /** hers alone: `emissiveIntensity` makes the lenses, and the gold, catch the light */ shine: { glass: THREE.MeshStandardNodeMaterial; gold: THREE.MeshStandardNodeMaterial };
}
const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
/** hangs it on a bone, written down where it is while she stands at rest */
export function hangs(body: Hero, bone: number, o: THREE.Object3D): void {
  const { restPos, restQ } = body.rig, back = restQ[bone].clone().invert();
  o.position.sub(restPos[bone]).applyQuaternion(back); o.quaternion.premultiply(back); body.bones[bone].add(o);
}
/** For what hangs from a hand by a handle or a line (a lantern, a lead, a full cup): call it every frame, after the bones. It stands straight in the world and looks the way
 *  the body looks, whatever the hand does */
export function plumb(body: Hero, o: THREE.Object3D): void {
  if (!o.parent) return; const f = body.group.getWorldDirection(new THREE.Vector3()); o.quaternion.copy(o.parent.getWorldQuaternion(new THREE.Quaternion()).invert()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(f.x, f.z)));
}
/** a straight blade, two edges and a ridge, a small brass guard, a dark grip; `L`: how long from the guard (m), 0.55 as long as a forearm with its hand */
export function shortSword(s: number, L = 0.55): THREE.Mesh {
  const prof = [[0, 0.0165], [L * 0.65, 0.0145], [L - 0.06, 0.0125], [L, 0.0004]] as const, pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color();
  const put = (p: THREE.Vector3, h: number, k = 1): void => { pos.push(p.x, p.y, p.z); c.set(h).multiplyScalar(k); col.push(c.r, c.g, c.b); };
  // (each of the four faces has corners of its own, so the ridge and the edges are sharp)
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const b = pos.length / 3; for (const [y, w] of prof) { put(V(x * 0.0034 * Math.min(1, w / 0.012), 0.062 + y, 0), 0xb9c0c4); put(V(0, 0.062 + y, z * w), 0xe8ecec); }
    for (let i = 0; i < prof.length - 1; i++) { const a = b + i * 2; if (x * z > 0) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const add = (g: THREE.BufferGeometry, h: number, bound = 0): void => { const b = pos.length / 3, p = g.attributes.position; for (let i = 0; i < p.count; i++) put(V(p.getX(i), p.getY(i), p.getZ(i)), h, 1 + bound * Math.sin(p.getY(i) * 340)); for (let i = 0; i < g.index!.count; i++) idx.push(b + g.index!.getX(i)); };
  add(new THREE.CapsuleGeometry(0.0125, 0.1, 4, 10, 10).scale(0.85, 1, 1.1).translate(0, -0.012, 0), 0x2b1512, 0.3); add(new THREE.CylinderGeometry(0.0095, 0.012, 0.012, 14).scale(0.9, 1, 2.5).translate(0, 0.056, 0), 0xb58a3c); add(new THREE.SphereGeometry(0.016, 12, 8).scale(0.8, 0.75, 1).translate(0, -0.083, 0), 0xb58a3c);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.75 })); mesh.scale.setScalar(s); mesh.name = 'sword'; mesh.castShadow = mesh.receiveShadow = true; return mesh;
}
/** how her glasses sit (m, times the head's own scale): the lenses' middle `x`, over the head's joint `y`, `z` and how big `r`; the wire between them in its middle, and where it starts, from the lens; each arm from the hinge over the ear, `y` from the lens */
interface Fit { x: number; y: number; z: number; r: number; bridge: readonly [number, number]; from: readonly [number, number, number]; arm: readonly (readonly [number, number, number])[] }
const FITS: Readonly<Record<'built' | 'head', Fit>> = {
  built: { x: 0.0325, y: 0.043, z: 0.108, r: 0.0222, bridge: [0.0085, 0.004], from: [0.0095, 0.004, 0.001], arm: [[0.0555, 0.004, 0.1055], [0.068, 0.008, 0.094], [0.0765, 0.011, 0.05], [0.0795, 0.011, 0.002], [0.079, 0.002, -0.014], [0.0765, -0.016, -0.021]] },
  // (her finished head has closer eyes and a longer nose than the built-in one; measured on its shape)
  head: { x: 0.028, y: 0.041, z: 0.105, r: 0.019, bridge: [0.008, -0.001], from: [0.0078, 0.0045, 0], arm: [[0.0478, 0.004, 0.103], [0.0525, 0.008, 0.075], [0.056, 0.011, 0.045], [0.0725, 0.016, 0.017], [0.0768, 0.017, -0.001], [0.0775, 0.007, -0.013], [0.075, -0.012, -0.02]] },
};
/** Once, after `create`. `fit`: 'head' as soon as she wears her finished head, 'built' on the face the body brings */
export function sungThings(body: Hero, fit: keyof typeof FITS = 'built'): SungThings {
  const { rig } = body, { id, m } = rig, s = body.body.s, k = m.hk, gold = new THREE.MeshStandardNodeMaterial({ color: 0xc9983c, roughness: 0.24, metalness: 0.95, emissive: 0xffd890, emissiveIntensity: 0 });
  const glass = new THREE.MeshStandardNodeMaterial({ color: 0x0b0f11, roughness: 0.06, transparent: true, opacity: 0.16, depthWrite: false, emissive: 0xfff2d8, emissiveIntensity: 0 });
  const glasses = new THREE.Group(); glasses.name = 'glasses'; const F = FITS[fit], y = m.headY + F.y * k, z = F.z * k, X = F.x * k;
  const add = (g: THREE.BufferGeometry, mat: THREE.Material): void => { const o = new THREE.Mesh(g, mat); o.castShadow = false; glasses.add(o); }, wire = (at: THREE.Vector3[], r = 0.0011): void => { add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(at), at.length * 3, r * k, 4), gold); };
  const lens = (side: 1 | -1): THREE.Object3D => {
    const o = new THREE.Object3D(); o.position.set(side * X, y, z); o.rotation.y = side * 0.1; o.updateMatrix(); glasses.add(o);
    add(new THREE.TorusGeometry(F.r * k, 0.00125 * k, 5, 22).scale(1.06, 0.84, 1).applyMatrix4(o.matrix), gold); add(new THREE.CircleGeometry((F.r - 0.0002) * k, 20).scale(1.06, 0.84, 1).applyMatrix4(o.matrix), glass);
    // (from the hinge back over the ear, and down behind it)
    wire(F.arm.map(([x, h, d]) => V(side * x * k, y + h * k, d * k))); return o;
  };
  const lenses = [lens(1), lens(-1)] as const; const [bx, by, bz] = F.from; wire([V(-bx * k, y + by * k, z + bz * k), V(0, y + F.bridge[0] * k, z + F.bridge[1] * k), V(bx * k, y + by * k, z + bz * k)]);
  hangs(body, id.head, glasses);
  // two thin rings and a broader one on each wrist, loose, no two at the same slant
  const wrist = (sd: 'L' | 'R'): THREE.Group => {
    const g = new THREE.Group(); g.name = 'bracelets';
    for (const [t, thick, a, b] of [[1.83, 0.0021, 0.16, -0.1], [1.865, 0.0034, -0.08, 0.12], [1.9, 0.0021, 0.1, 0.17]] as const) {
      const r = body.body.limbRing('arm', sd, t), o = new THREE.Mesh(new THREE.TorusGeometry(1, thick / 0.034, 5, 20), gold), turn = new THREE.Group(); o.rotation.x = Math.PI / 2; o.scale.set(r.rx + 0.005 * s, r.rz + 0.0055 * s, 0.034 * s); o.castShadow = true;
      turn.add(o); turn.position.copy(r.c); turn.quaternion.copy(r.q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(a, 0, b))); g.add(turn);
    }
    hangs(body, id[`fore${sd}`], g); return g;
  };
  const wrists = [wrist('L'), wrist('R')] as const, sword = shortSword(s); body.sockets.gripR.add(sword);
  return { glasses, lenses, wrists, sword, shine: { glass, gold }, bracelets: { get visible() { return wrists[0].visible; }, set visible(v) { for (const w of wrists) w.visible = v; } } };
}
