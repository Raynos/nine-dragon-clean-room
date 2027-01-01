// The things in the film of the first defeat (scenes/c03.ts): the slice of straw, the market's three signs, his line, the glass.
// All of it is worked out from the scene's own time, so any moment can be drawn by itself. In the scene's frame.
import * as THREE from 'three/webgpu';
import { throughBrim } from './brim';
import type { Worn } from '../faces/worn';
import type { Hero } from '../hero/hero';
import type { P3 } from '../scene/data';
import { BITES, PICKS, ROUND, SIGNS, SLICE, STRAW, T3 } from './scenes/c03';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** the letters as bent glass: a white core in a glow of their colour */
function letters(han: string, w: number, h: number, color: number): THREE.CanvasTexture {
  const c = document.createElement('canvas'), n = han.length; c.width = 256 * n; c.height = Math.round((c.width * h) / w); const x = c.getContext('2d')!, css = `#${color.toString(16).padStart(6, '0')}`, size = Math.min(230, c.height * 0.86);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.font = `900 ${size}px "Nine Dragon Kai", "Songti TC", "PingFang TC", "Noto Serif CJK TC", serif`;
  [...han].forEach((s, i) => { const at = (i + 0.5) * 256, y = c.height * 0.52; x.shadowColor = css; x.shadowBlur = 34; x.fillStyle = css; x.fillText(s, at, y); x.shadowBlur = 0; x.lineWidth = 3; x.strokeStyle = '#fff1e4'; x.strokeText(s, at, y); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** the piece of his hat: split bamboo, two layers of it, bent as the brim is (m) */
function straw(): THREE.Mesh {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!; x.fillStyle = '#5b4526'; x.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 2; k++) { x.save(); x.translate(64, 64); x.rotate(k ? 0.75 : -0.75); for (let i = -12; i < 12; i++) { x.fillStyle = `hsl(36 ${34 + (i * 7) % 12}% ${40 + ((i * 13) % 9) * 2}% / ${k ? 0.8 : 1})`; x.fillRect(i * 11, -100, 8, 200); } x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const g = new THREE.BufferGeometry(), pos: number[] = [], uv: number[] = [], idx: number[] = [], N = 10, M = 5;
  // a wedge of the brim, its point toward the crown: 11 cm along the rim, 7 cm deep
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const a = (i / N - 0.5) * 2, d = 0.07 * (1 - 0.75 * Math.abs(a)) * (j / M), at = a * 0.24, R = 0.232 - d; pos.push(Math.sin(at) * R, 0.55 * d + 0.0015 * Math.sin(i * 5 + j * 3), Math.cos(at) * R - 0.205); uv.push(i / N, j / M); }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardNodeMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.22, roughness: 0.85, side: THREE.DoubleSide }));
}
/** his scarf from far off: a red streak over him as he goes down, lit by the lamps (the scarf he wears is a hand wide, and nobody sees that from a roof) */
const TAIL = 16;
interface Sign { at: THREE.Group; tubes: THREE.MeshBasicNodeMaterial; rim: THREE.MeshBasicNodeMaterial; color: THREE.Color }
const SHARDS = 90;
/** the brim over the middle of the head (m) */
const BRIM = 0.06;

/** the light he falls through: warm, round, soft at its rim. He stands out before it to the last, wherever the market's own lamps are */
function lamp(): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicNodeMaterial> {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, a] of [[0, 1], [0.18, 0.8], [0.45, 0.3], [0.75, 0.07], [1, 0]]) g.addColorStop(at, `rgba(255,255,255,${a})`);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicNodeMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
}

export class Defeat {
  readonly group = new THREE.Group();
  private readonly signs: Sign[]; private readonly rope: THREE.Mesh; private readonly glass: THREE.InstancedMesh; private readonly fly: { p: THREE.Vector3; v: THREE.Vector3; w: THREE.Vector3 }[] = [];
  private readonly scarf: THREE.Mesh; private readonly bit = straw(); private readonly slice: THREE.Object3D; private cut = false; private readonly from = V(); private readonly was = new THREE.Quaternion(); private readonly lens = new THREE.Quaternion(); private readonly eye = V(); private readonly lamp = lamp();

  private readonly shear?: (t: number) => void;

  constructor(private readonly him: Hero, /** his finished head, whose hat it is */ private readonly head: Worn | null, private readonly boy: Hero | null, zhen: Hero) {
    const iron = new THREE.MeshStandardNodeMaterial({ color: 0x26282b, roughness: 0.6, metalness: 0.5 }), flat = new THREE.Matrix4().makeBasis(V(0, 0, 1), V(1, 0, 0), V(0, 1, 0));
    this.signs = SIGNS.map((s) => {
      const at = new THREE.Group(), color = new THREE.Color(s.color), tubes = new THREE.MeshBasicNodeMaterial({ map: letters(s.han, s.w, s.h, s.color), transparent: true, depthWrite: false }), rim = new THREE.MeshBasicNodeMaterial({ color });
      const board = new THREE.Mesh(new THREE.BoxGeometry(s.w, s.h, 0.14), iron), face = new THREE.Mesh(new THREE.PlaneGeometry(s.w * 0.94, s.h * 0.94), tubes); face.position.z = 0.1; at.add(board, face);
      // a tube round the rim, and the frame it stands in
      for (const [w, h, x, y] of [[s.w, 0.05, 0, s.h / 2], [s.w, 0.05, 0, -s.h / 2], [0.05, s.h, s.w / 2, 0], [0.05, s.h, -s.w / 2, 0]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), rim); b.position.set(x, y, 0.11); at.add(b); }
      for (const x of [-0.4, 0.4]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 5), iron); leg.position.set(x * s.w, s.h * 0.3, -2.5); at.add(leg); }
      // (on its back, its head away from the edge and a little up: it is read from the cars)
      at.quaternion.setFromRotationMatrix(flat).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.42)); at.position.set(s.x, s.y, s.z); this.group.add(at);
      return { at, tubes, rim, color };
    });
    this.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 6).translate(0, 0.5, 0), new THREE.MeshStandardNodeMaterial({ color: 0xb9b2a4, roughness: 0.7 })); this.rope.frustumCulled = false; this.group.add(this.rope);
    // (there from the start, unseen, so that nothing is made ready in the picture it is cut in)
    this.slice = head?.slice() ?? straw();
    if (head) this.shear = throughBrim(him, zhen, this.slice.position);
    head?.hat(true); this.group.add(this.slice, this.bit); this.bit.castShadow = true; this.bit.onBeforeRender = (_r, _s, eye) => { if ((eye as THREE.PerspectiveCamera).isPerspectiveCamera) eye.getWorldQuaternion(this.lens); };
    { const g = new THREE.BufferGeometry(), at = new THREE.BufferAttribute(new Float32Array(TAIL * 6), 3), idx: number[] = []; at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', at); for (let i = 0; i < TAIL - 1; i++) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); g.setIndex(idx); this.scarf = new THREE.Mesh(g, new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(0.85, 0.045, 0.03), side: THREE.DoubleSide })); this.group.add(this.scarf); }
    this.glass = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.07), new THREE.MeshBasicNodeMaterial({ color: 0xff5a3c }), SHARDS); this.glass.frustumCulled = false; this.group.add(this.glass, this.lamp);
    this.lamp.onBeforeRender = (_r, _s, eye) => { if ((eye as THREE.PerspectiveCamera).isPerspectiveCamera) { eye.getWorldQuaternion(this.lens); eye.getWorldPosition(this.eye); } };
    // (a thing nobody has seen yet isn't ready the first time it is seen: so all of it is drawn from the start, out of sight)
    this.group.traverse((o) => { o.frustumCulled = false; }); this.group.rotation.y = ROUND;
    let s = 41; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, big = SIGNS[2];
    for (let i = 0; i < SHARDS; i++) this.fly.push({ p: V(big.x + (r() - 0.5) * big.h, big.y + 0.3, big.z + (r() - 0.5) * big.w), v: V((r() - 0.5) * 5, 1 + r() * 4, (r() - 0.5) * 5), w: V(r() * 9, r() * 9, r() * 9) });
  }

  /** `t`: the scene's time; `base`: where the roof's middle is; `lit`: how far each sign is lit. After the bodies are drawn */
  draw(t: number, base: P3, lit: readonly number[]): void {
    this.group.position.set(base.x, base.y, base.z); this.group.updateMatrixWorld(true);
    this.shear?.(t);
    this.straw(t); this.tail(t); const gone = t > T3.black;
    this.signs.forEach((s, i) => {
      s.at.visible = !gone; const k = lit[i], on = k <= 0 ? 0 : k < 1 ? (Math.sin(t * 190) > 0 ? k : 0.1) : 1;
      s.tubes.color.setScalar(0.05 + 1.5 * on); s.rim.color.copy(s.color).multiplyScalar(0.04 + 1.3 * on);
    });
    // the great one goes with him: first the corner he hangs on, then all of it
    const big = this.signs[2].at, spec = SIGNS[2], n = Math.max(0, t - BITES), fall = Math.max(0, n - 0.3);
    big.position.set(spec.x - 0.3 * n, spec.y - 4.9 * fall * fall, spec.z); big.rotation.z = 0; big.quaternion.copy(this.signs[0].at.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.5 * fall, 0, Math.min(0.5, n * n * 1.6))));
    this.glass.visible = !gone;
    if (this.glass.visible) { const m = new THREE.Matrix4(), q = new THREE.Quaternion(); this.fly.forEach(({ p, v, w }, i) => { m.compose(V(p.x + v.x * fall, p.y + v.y * fall - 4.9 * fall * fall, p.z + v.z * fall), q.setFromEuler(new THREE.Euler(w.x * fall, w.y * fall, w.z * fall)), V(1, 1, 1).multiplyScalar(fall > 0 ? 1 : 1e-4)); this.glass.setMatrixAt(i, m); }); this.glass.instanceMatrix.needsUpdate = true; }
    // the lamp behind him, as the lens sees him
    { const { lamp } = this, k = gone || t > T3.ho ? 0 : Math.min(1, Math.max(0, (t - T3.off - 1.5) / 0.8)), at = this.him.sockets.head.getWorldPosition(V()).add(V(0, -0.5, 0)), way = at.clone().sub(this.eye).normalize();
      lamp.position.copy(this.group.worldToLocal(at.addScaledVector(way, 1.6))); lamp.quaternion.copy(this.group.quaternion).invert().multiply(this.lens); lamp.scale.setScalar(k > 0 ? 5.5 : 1e-3); lamp.material.color.setRGB(1.15 * k, 0.62 * k, 0.24 * k); }
    // his line: out in a tenth of a second, and then it holds
    const out = t - (BITES - 1.45); this.rope.visible = !gone && t < BITES + 0.95;
    if (out <= 0) { this.rope.position.set(0, -2, 0); this.rope.scale.setScalar(1e-4); } else if (this.rope.visible) {
      const hand = this.group.worldToLocal(this.him.sockets.gripL.getWorldPosition(V())), hook = this.group.worldToLocal(big.localToWorld(V(spec.w * 0.43, spec.h * 0.12, 0.1))), d = hook.sub(hand), l = d.length();
      this.rope.position.copy(hand); this.rope.scale.set(1, l * Math.min(1, out / 0.12), 1); this.rope.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    }
  }
  /** out of his neck and up behind him, in waves that run along it; it is there once he is far enough for it */
  private tail(t: number): void {
    const n = t - T3.off - 0.95, k = Math.min(1, Math.max(1e-3, n / 0.7)), at = this.scarf.geometry.attributes.position as THREE.BufferAttribute, neck = this.group.worldToLocal(this.him.sockets.head.getWorldPosition(V())); this.scarf.visible = t < T3.black;
    for (let i = 0; i < TAIL; i++) {
      const u = i / (TAIL - 1), a = t * 7 - u * 5, x = neck.x - k * (u * 1.1 + 0.22 * u * Math.sin(a)), z = neck.z + k * (u * 0.5 + 0.36 * u * Math.cos(a * 0.8)), y = neck.y - 0.12 + k * u * 0.9, w = 0.11 * k * (1 - 0.25 * u);
      at.setXYZ(2 * i, x, n < 0 ? -2 : y, z - w); at.setXYZ(2 * i + 1, x, n < 0 ? -2 : y, z + w);
    }
    at.needsUpdate = true;
  }
  private straw(t: number): void {
    if (t < T3.ho) this.bit.position.set(0, -2, 0);
    if (t < SLICE) { if (this.cut) this.head?.hat(true); this.cut = false; this.slice.visible = true; this.slice.position.set(0, -2, 0); return; }
    // (from where the brim of his hat is as the blade goes through it: over his left eye)
    if (!this.cut && this.head) {
      this.cut = true; const s = this.head.slice(); this.head.hat(false); this.from.copy(this.group.worldToLocal(s.position.clone())); this.was.copy(this.group.quaternion).invert().multiply(s.quaternion); this.group.add(this.slice);
    } else if (!this.cut) { const head = this.him.sockets.head; this.cut = true; this.was.copy(head.getWorldQuaternion(new THREE.Quaternion())); const yaw = Math.atan2(2 * (this.was.w * this.was.y + this.was.x * this.was.z), 1 - 2 * (this.was.x ** 2 + this.was.y ** 2)); this.was.setFromAxisAngle(V(0, 1, 0), yaw + 0.21); head.getWorldPosition(this.from).sub(this.group.position).add(V(0, BRIM, 0.205).applyQuaternion(this.was)); }
    const n = t - SLICE, { slice } = this, on = t - T3.ho;
    slice.visible = n < 2.4;
    if (on < 0) {
      // past his eyes, over and over, and off across the roof
      slice.position.copy(this.from).add(V(-0.34 * n, 0.35 * n - 1.5 * n * n, -0.62 * n)); slice.quaternion.setFromEuler(new THREE.Euler(n * 5, n * 9, n * 3)).multiply(this.was);
    } else {
      // it comes down the way a leaf does, and lies there; then it is in Ho's hand
      // (twice as large and paler than it is, and in his hand its flat side is to the lens, or nobody sees what he picks up)
      const { bit } = this; bit.scale.setScalar(2); const k = Math.min(1, on / 0.7), rock = Math.sin(k * 9) * (1 - k); bit.position.set(STRAW[0] + rock * 0.12, 0.03 + 0.42 * (1 - k) ** 1.3, STRAW[2]); bit.quaternion.setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.35 + rock * 0.6, 0, 0.8 + rock * 0.4));
      if (this.boy && t > PICKS) { this.group.worldToLocal(this.boy.sockets.gripL.getWorldPosition(bit.position)); bit.position.y += 0.06; bit.quaternion.copy(this.group.quaternion).invert().multiply(this.lens).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 - 0.35, 0.5, 0))); }
    }
  }
  /** all of it goes */
  close(): void { this.group.removeFromParent(); this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); }
}
