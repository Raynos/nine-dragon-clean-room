// The grey world of the climbing page: every box in one draw, with a metre drawn on it, so that a height can be counted.
// Test ground only. Nothing of it is anybody's look.
import * as THREE from 'three/webgpu';
import { attribute, float, fract, fwidth, mix, normalWorld, positionWorld, smoothstep, vec3 } from 'three/tsl';
import type { PlaceGeo, Tone } from '../core/place';
import type { BoxCol } from '../core/physics';
import type { Catches, CatchGeo } from './catches';

const TONES: Record<Tone, number> = { floor: 0x9a9b95, wall: 0x6f757a, pass: 0x3f8f6a, fail: 0xa2483c };
const SKY = 0xb9c8d2, HOLD = 0xf0a81c, CLOTH = [0xb8452f, 0x2f6f8f, 0x8a6a2c] as const;

/** a grid of lines one metre apart, and a stronger one every ten, on whichever face it is */
function ruled(base: THREE.Node): THREE.Node<'vec3'> {
  const line = (p: THREE.Node<'float'>, step: number, wide: number) => {
    const u = p.div(step), w = fwidth(u), d = fract(u.sub(0.5)).sub(0.5).abs();
    // (far away, where a line is thinner than a pixel, it goes)
    return float(1).sub(smoothstep(float(wide / step), float(wide / step).add(w.mul(1.2)), d)).mul(float(1).sub(smoothstep(float(0.12), float(0.5), w)));
  };
  const p = positionWorld, n = normalWorld.abs(), flat = smoothstep(float(0.5), float(0.6), n.y), alongX = smoothstep(float(0.5), float(0.6), n.x);
  const u = mix(p.x, p.z, alongX), v = mix(p.y, p.z, flat);
  const one = line(u, 1, 0.012).max(line(v, 1, 0.012)), ten = line(v, 10, 0.07).max(line(u, 10, 0.03));
  const c = vec3(base as THREE.Node<'vec3'>);
  return mix(mix(c, c.mul(0.72), one), c.mul(0.34), ten);
}

export class Grey {
  readonly scene = new THREE.Scene();
  readonly sun = new THREE.DirectionalLight(0xffe6c4, 3.1);
  private readonly cloths: { mesh: THREE.Mesh; id: string; t: number }[] = [];
  private readonly moving = new Map<string, THREE.Group>();
  private readonly boxGeo = new THREE.BoxGeometry(1, 1, 1);

  constructor(shadow = 2048) {
    const s = this.scene, sky = new THREE.Color(SKY);
    s.background = sky; s.fog = new THREE.Fog(sky, 90, 620);
    s.add(new THREE.HemisphereLight(0xd5e6f2, 0x6d655a, 1.7));
    const sun = this.sun;
    sun.castShadow = true; sun.shadow.mapSize.setScalar(shadow); sun.shadow.normalBias = 0.05; sun.shadow.bias = -0.0003;
    Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 190 });
    s.add(sun, sun.target);
  }

  boxes(list: readonly (BoxCol & { tone: Tone })[]): THREE.InstancedMesh {
    const geo = this.boxGeo.clone(), n = list.length, tint = new Float32Array(n * 3), c = new THREE.Color();
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.9, metalness: 0 });
    m.colorNode = ruled(attribute('tint', 'vec3'));
    const mesh = new THREE.InstancedMesh(geo, m, n), at = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (const [i, b] of list.entries()) {
      if (b.rot) q.set(b.rot.x, b.rot.y, b.rot.z, b.rot.w); else q.identity();
      mesh.setMatrixAt(i, at.compose(new THREE.Vector3(b.x, b.y, b.z), q, new THREE.Vector3(b.hx * 2, b.hy * 2, b.hz * 2)));
      c.set(TONES[b.tone]).toArray(tint, i * 3);
    }
    geo.setAttribute('tint', new THREE.InstancedBufferAttribute(tint, 3));
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    return mesh;
  }

  build(geo: PlaceGeo, catches: CatchGeo): void {
    this.scene.add(this.boxes(geo.solids));
    for (const l of geo.labels) this.scene.add(this.label(l.text, l.x, l.y, l.z, l.turn ?? 0));
    // marked holds: a bar every 45 cm, and the same colour everywhere
    const bars: BoxCol[] = [];
    for (const h of catches.holds ?? []) for (let y = h.y0 + 0.5, i = 0; y < h.y1 - 0.1; y += 0.45, i++) for (const side of [-1.3, -0.45, 0.45, 1.3]) {
      const off = side + (i % 2 ? 0.2 : -0.2), wide = h.nx !== 0;
      bars.push({ x: h.x + h.nx * 0.04 + h.nz * off, y, z: h.z + h.nz * 0.04 - h.nx * off, hx: wide ? 0.05 : 0.14, hy: 0.035, hz: wide ? 0.14 : 0.05 });
    }
    if (bars.length) { const m = this.boxes(bars.map((b) => ({ ...b, tone: 'pass' as const }))); m.material = new THREE.MeshStandardNodeMaterial({ color: HOLD, roughness: 0.6 }); this.scene.add(m); }
    for (const [i, s] of (catches.softs ?? []).entries()) {
      const m = new THREE.MeshStandardNodeMaterial({ color: s.kind === 'net' ? 0x20313a : CLOTH[i % CLOTH.length], roughness: 0.9, side: THREE.DoubleSide });
      if (s.kind === 'net') { const p = positionWorld.xz.mul(4), w = fwidth(p), d = fract(p).sub(0.5).abs(), l = smoothstep(float(0.4), float(0.4).add(w.x.max(w.y)), d.x.max(d.y)); m.transparent = true; m.opacityNode = l.max(0.12); }
      const mesh = new THREE.Mesh(this.boxGeo, m);
      mesh.position.set(s.x, s.y, s.z); mesh.scale.set(s.hx * 2, s.hy * 2, s.hz * 2); mesh.castShadow = mesh.receiveShadow = true;
      this.scene.add(mesh); this.cloths.push({ mesh, id: s.id, t: 0 });
    }
    for (const w of catches.waters ?? []) {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w.x1 - w.x0, w.z1 - w.z0).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ color: 0x1d5a78, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.78 }));
      mesh.position.set((w.x0 + w.x1) / 2, w.top, (w.z0 + w.z1) / 2); mesh.rotation.y = w.yaw ?? 0; this.scene.add(mesh);
    }
  }

  /** something that moves by itself: boxes about its own middle, put where `move` says */
  mover(id: string, list: readonly (BoxCol & { tone: Tone })[]): void {
    const g = new THREE.Group(); g.add(this.boxes(list)); this.scene.add(g); this.moving.set(id, g);
  }
  move(id: string, at: { x: number; y: number; z: number }, q: { x: number; y: number; z: number; w: number }): void {
    const g = this.moving.get(id); if (g) { g.position.set(at.x, at.y, at.z); g.quaternion.set(q.x, q.y, q.z, q.w); }
  }

  private label(text: string, x: number, y: number, z: number, turn: number): THREE.Mesh {
    const c = document.createElement('canvas'), g = c.getContext('2d')!, px = 72;
    g.font = `600 ${px}px system-ui, sans-serif`;
    c.width = Math.ceil(g.measureText(text).width) + 40; c.height = px + 36;
    g.font = `600 ${px}px system-ui, sans-serif`; g.fillStyle = '#14181b'; g.textBaseline = 'middle'; g.fillText(text, 20, c.height / 2 + 4);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(c.width / 95, c.height / 95), new THREE.MeshBasicNodeMaterial({ map, transparent: true, depthWrite: false }));
    mesh.position.set(x, y, z); mesh.rotation.y = turn;
    return mesh;
  }

  /** cloths that broke fold down and go; mended, they are back */
  update(dt: number, catches: Catches): void {
    for (const c of this.cloths) {
      const x = catches.softs.find((o) => o.s.id === c.id)!;
      c.t = x.broken ? Math.min(1, c.t + dt * 2.2) : 0;
      const s = x.s; c.mesh.visible = c.t < 1;
      c.mesh.position.y = s.y - 2.4 * c.t * c.t; c.mesh.rotation.x = 1.1 * c.t; c.mesh.scale.x = s.hx * 2 * (1 - 0.35 * c.t);
    }
  }
  follow(p: { x: number; y: number; z: number }): void {
    // (in whole steps of the shadow's own pixels, or its edges swim)
    const g = 52 / 2048 * 8, x = Math.round(p.x / g) * g, y = Math.round(p.y / g) * g, z = Math.round(p.z / g) * g;
    this.sun.target.position.set(x, y, z); this.sun.position.set(x + 42, y + 78, z + 56);
  }
}
