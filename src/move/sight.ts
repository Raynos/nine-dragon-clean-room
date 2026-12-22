// What is drawn in the world to help him move: the mark on his landing, the marks on hook points and on a ledge he could
// catch, and the rope. The landing's three shapes say the same as its colours: a ring, a broken ring, a cross.
import * as THREE from 'three/webgpu';
import type { Anchor, Vec } from '../core/hook';
import { clamp } from '../core/rng';
import type { Climber } from './climber';
import { edgePlace, markAt, type View } from './edge-mark';
import type { Landing } from './falls';
import { Splash } from './splash';

const COLOURS: Record<Landing, number> = { clean: 0x7dffc0, hurt: 0xffc63a, dead: 0xff3b2e };

/** `bits` arcs of a ring one metre across, or a cross */
function shape(what: Landing, grow = 0): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [], inner = 0.78 - grow, outer = 1 + grow;
  if (what === 'clean') parts.push(new THREE.RingGeometry(inner, outer, 48));
  else if (what === 'hurt') for (let i = 0; i < 4; i++) parts.push(new THREE.RingGeometry(inner, outer, 12, 1, (i * Math.PI) / 2 + 0.26 - grow, Math.PI / 2 - 0.52 + grow * 2));
  else for (const a of [Math.PI / 4, -Math.PI / 4]) parts.push(new THREE.PlaneGeometry(2.1 + grow * 2, 0.34 + grow * 2).rotateZ(a));
  const pos: number[] = [];
  for (const g of parts) { const f = g.toNonIndexed(); pos.push(...f.getAttribute('position').array); }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).rotateX(-Math.PI / 2);
}
const paint = (hex: number, opacity = 1): THREE.MeshBasicNodeMaterial => new THREE.MeshBasicNodeMaterial({ color: hex, transparent: true, opacity, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide, toneMapped: false });

export class Sight {
  readonly group = new THREE.Group();
  private readonly marks = {} as Record<Landing, THREE.Group>;
  private readonly hooks: THREE.Sprite[] = [];
  private readonly ledge = new THREE.Group();
  private readonly rope = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 5).translate(0, 0.5, 0), new THREE.MeshStandardNodeMaterial({ color: 0x2b2a27, roughness: 0.8 }));
  private readonly spot: Vec = { x: 0, y: 0, z: 0 };
  private shown = 0;
  /** the landing's mark at the picture's edge: where it is in the picture, and how much it is there and not at its place (0 to 1) */
  private readonly low = { x: 0, y: 0, k: 0 };
  private readonly turned = new THREE.Quaternion(); private readonly flat = new THREE.Quaternion();
  private t = 0;
  /** so many pictures every mark is drawn too small to see: the graphics card has it ready then, and the first one he needs is there at once */
  private warm = 40;

  readonly splash: Splash;

  /** `lit`: what lights the spray (src/move/splash.ts) */
  constructor(hookPicture: THREE.Texture, lit?: ConstructorParameters<typeof Splash>[0]) {
    this.splash = new Splash(lit); this.group.add(...this.splash.meshes);
    for (const k of ['clean', 'hurt', 'dead'] as const) {
      const g = new THREE.Group(), back = new THREE.Mesh(shape(k, 0.07), paint(0x0b0d10, 0.75)), front = new THREE.Mesh(shape(k), paint(COLOURS[k]));
      back.renderOrder = 20; front.renderOrder = 21; g.add(back, front); g.visible = false;
      this.group.add(g); this.marks[k] = g;
    }
    for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(new THREE.SpriteNodeMaterial({ map: hookPicture, transparent: true, depthTest: false, depthWrite: false, fog: false })); s.renderOrder = 19; s.visible = false; this.hooks.push(s); this.group.add(s); }
    // (a bracket along the lip, its ends turned up; a dark rim that shows on anything)
    for (const [hex, grow, order] of [[0x0b0d10, 0.05, 22], [COLOURS.clean, 0, 23]] as const) for (const [x, w, up] of [[0, 1, 0.12], [-0.5, 0.12, 0.42], [0.5, 0.12, 0.42]] as const) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w + grow * 2, up + grow * 2, 0.12 + grow * 2).translate(x, up / 2, 0), paint(hex)); bar.renderOrder = order; this.ledge.add(bar);
    }
    this.rope.castShadow = true;
    this.group.add(this.ledge, this.rope);
  }

  /** once a frame. `view`: how the lens looks; `hand`: where the rope starts */
  update(dt: number, h: Climber, view: View, aspect: number, hand: Vec, anchors: readonly Anchor[]): void {
    const { eye } = view;
    this.t += dt; this.splash.update(dt, h);
    const e = h.ending, want = e && h.drop > 3.5 && h.st !== 'glide' ? 1 : 0;
    this.shown = clamp(this.shown + (want ? dt * 6 : -dt * 8), 0, 1);
    if (e) { const k = this.shown < 0.2 ? 1 : 1 - Math.exp(-14 * dt); for (const a of ['x', 'y', 'z'] as const) this.spot[a] += (e.at[a] - this.spot[a]) * k; }
    const far = Math.hypot(this.spot.x - eye.x, this.spot.y - eye.y, this.spot.z - eye.z);
    // (out of the picture, it stands upright at the lower edge, on the side where the place is; and it slides there and back)
    const { low } = this, m = markAt(view, aspect, this.spot);
    if (this.shown < 0.2) Object.assign(low, { x: m.x, y: m.y, k: m.edge ? 1 : 0 });
    low.k = clamp(low.k + (m.edge ? dt : -dt) * 5, 0, 1);
    if (low.k > 0) { const u = 1 - Math.exp(-(m.edge ? 14 : 24) * dt); low.x += (m.x - low.x) * u; low.y += (m.y - low.y) * u; }
    const there = low.k > 0 ? edgePlace(view, aspect, { ...low, edge: true }) : null;
    if (there) this.turned.setFromEuler(new THREE.Euler(view.look.pitch + Math.PI / 2, view.look.yaw, 0, 'YXZ')).slerp(this.flat, 1 - low.k);
    for (const k of ['clean', 'hurt', 'dead'] as const) {
      const g = this.marks[k]; g.visible = this.shown > 0.02 && !!e && e.what === k;
      // never smaller in the picture than a thumbnail, never larger than the street
      const s = Math.max(1.1, far * 0.036) * (0.6 + 0.4 * this.shown) * (k === 'dead' ? 1 + 0.07 * Math.sin(this.t * 14) : 1);
      g.position.set(this.spot.x, this.spot.y + 0.06, this.spot.z); g.scale.setScalar(s); g.quaternion.copy(this.flat);
      if (there) { g.position.set(there.at.x, there.at.y, there.at.z); g.quaternion.copy(this.turned); g.scale.setScalar((s / (Math.max(1.1, far * 0.036) || 1)) * there.size); }
    }
    for (const [i, s] of this.hooks.entries()) {
      const a = anchors[i]; s.visible = !!a && h.st !== 'zip';
      if (!a) continue;
      const on = a === h.hook, d = Math.hypot(a.x - eye.x, a.y - eye.y, a.z - eye.z);
      s.position.set(a.x, a.y, a.z); s.scale.setScalar(Math.max(0.34, d * (on ? 0.05 : 0.022)) * (on && h.last ? 1.25 + 0.15 * Math.sin(this.t * 16) : 1));
      s.material.color.set(on ? 0x7dffc0 : 0xffffff); s.material.opacity = on ? 1 : 0.55;
    }
    const l = h.near; this.ledge.visible = !!l;
    if (l) { this.ledge.position.set(l.x, l.y, l.z); this.ledge.rotation.y = Math.atan2(l.nx, l.nz);
      // never thinner in the picture than a finger, however far down it is; and it beats, so the eye finds it
      this.ledge.scale.setScalar(Math.max(0.8, Math.hypot(l.x - eye.x, l.y - eye.y, l.z - eye.z) * 0.1) * (1 + 0.1 * Math.sin(this.t * 16))); }
    const z = h.zip; this.rope.visible = !!z;
    if (z) {
      const out = clamp(z.t / 0.14, 0, 1), d = new THREE.Vector3(z.a.x - hand.x, z.a.y - hand.y, z.a.z - hand.z), len = d.length();
      this.rope.position.set(hand.x, hand.y, hand.z); this.rope.scale.set(1, Math.max(0.05, len * out), 1); this.rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    }
    if (this.warm > 0 && this.group.visible) {
      this.warm--;
      for (const o of [...Object.values(this.marks), ...this.hooks.slice(0, 4), this.ledge, this.rope]) {
        o.traverse((m) => { m.frustumCulled = this.warm === 0; });
        if (!o.visible && this.warm > 0) { o.visible = true; o.scale.setScalar(1e-4); }
      }
    }
  }
}

/** a hook point: a ring with a dot, and a dark rim that shows on anything */
export function hookPicture(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = c.height = 96;
  const g = c.getContext('2d')!, ring = (r: number, w: number, col: string) => { g.beginPath(); g.arc(48, 48, r, 0, 7); g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
  ring(32, 17, '#0b0d10'); ring(32, 9, '#fff'); g.beginPath(); g.arc(48, 48, 11, 0, 7); g.fillStyle = '#0b0d10'; g.fill(); g.beginPath(); g.arc(48, 48, 7, 0, 7); g.fillStyle = '#fff'; g.fill();
  return new THREE.CanvasTexture(c);
}
