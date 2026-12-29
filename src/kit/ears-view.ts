// The dark, drawn (K4b): the lights go down to nearly nothing, and what is heard is there to be seen: rings on the floor, a
// small white cloud, and a thin mark at the edge of the picture on the side a blow comes from. Sound is never the only clue.
// Cost: two draws, and no light of its own: the room's own lights are turned down.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import type { Ears, Ring } from './ears';
import { EARS } from './ears';
import { Many } from './hazard-view';
import { Sounds } from './sounds';

/** what is left of the light: he can just be told from the floor */
const LEFT = 0.022;
const STEP = new THREE.Color(0.5, 0.75, 0.95), MINE = new THREE.Color(0.16, 0.14, 0.12), LANDS = new THREE.Color(1.6, 1.3, 0.8), BREATH = new THREE.Color(0.75, 0.82, 0.9);

export class EarsView {
  private readonly rings = new Many(new THREE.RingGeometry(0.94, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicNodeMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 90);
  private readonly puffs = new Many(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshBasicNodeMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 40);
  private readonly lights: { l: THREE.Light; was: number; sent?: number }[] = [];
  private readonly edges: Record<'left' | 'right' | 'back', HTMLElement>;
  private readonly m = new THREE.Matrix4(); private readonly c = new THREE.Color();
  private readonly wall?: { colour: THREE.Color; was: THREE.Color; sent: THREE.Color };
  private readonly off: () => void;
  private stopped = false;
  constructor(private readonly ears: Ears, private readonly scene: THREE.Scene) {
    scene.add(this.rings.mesh, this.puffs.mesh);
    scene.traverse((o) => { if ((o as THREE.Light).isLight) this.lights.push({ l: o as THREE.Light, was: (o as THREE.Light).intensity }); });
    const colour = scene.background;
    if (colour instanceof THREE.Color) this.wall = { colour, was: colour.clone(), sent: colour.clone() };
    const edge = (css: string): HTMLElement => { const e = document.createElement('i'); e.style.cssText = `position:fixed;pointer-events:none;opacity:0;background:#cfe6ff;border-radius:2px;${css}`; document.body.append(e); return e; };
    this.edges = { left: edge('left:10px;top:34%;width:3px;height:32%'), right: edge('right:10px;top:34%;width:3px;height:32%'), back: edge('left:36%;bottom:10px;height:3px;width:28%') };
    this.off = ears.onRing((r) => this.hear(r));
  }
  stop(): void {
    if (this.stopped) return;
    this.stopped = true; this.off();
    for (const edge of Object.values(this.edges)) edge.remove();
    // A scene change may already have installed its own light and backdrop.
    for (const { l, was, sent } of this.lights) if (l.intensity === sent) l.intensity = was;
    const wall = this.wall;
    if (wall && this.scene.background === wall.colour && wall.colour.equals(wall.sent)) wall.colour.copy(wall.was);
    for (const { mesh } of [this.rings, this.puffs]) {
      mesh.removeFromParent(); mesh.dispose(); mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
  }
  private hear(r: Ring): void {
    const s = Sounds.now;
    if (r.kind === 'step') s?.play('step_stone', { pos: r.at, volume: 1.1 * r.loud, pitch: 0.82 });
    if (r.kind === 'breath') s?.play('dodge', { pos: r.at, volume: 0.5 * r.loud, pitch: 0.5 });
  }
  draw(dt: number, _feet: Vec): void {
    const { ears, rings, puffs, m, c } = this, k = ears.k; void dt;
    if (this.stopped) return;
    for (const light of this.lights) light.sent = light.l.intensity = light.was * (1 - (1 - LEFT) * k);
    const wall = this.wall;
    if (wall && this.scene.background === wall.colour) wall.colour.copy(wall.sent.copy(wall.was).multiplyScalar(1 - 0.985 * k));
    rings.begin(); puffs.begin();
    for (const r of ears.rings) {
      const u = r.t / EARS.lasts, fade = (1 - u) ** 1.6 * r.loud * Math.max(k, r.kind === 'lands' ? 0.4 : 0);
      if (r.kind === 'breath') {
        // out of the mouth, up and wider, and gone
        for (let i = 0; i < 3; i++) { const v = Math.min(1, u * 1.5 + i * 0.12), z = 0.03 + 0.085 * v; puffs.add(m.makeScale(z, z * 0.8, z).setPosition(r.at.x + 0.06 * (i - 1), r.at.y + 0.22 * v, r.at.z), c.copy(BREATH).multiplyScalar(0.2 * (1 - v) * k)); }
        continue;
      }
      const size = r.kind === 'lands' ? 0.4 + 2.4 * u : 0.16 + (r.kind === 'mine' ? 1.1 : 1.35) * r.loud * (1 - (1 - u) ** 2);
      rings.add(m.makeScale(size, 1, size).setPosition(r.at.x, r.at.y - (r.kind === 'lands' ? 1.2 : 0) + 0.02, r.at.z), c.copy(r.kind === 'step' ? STEP : r.kind === 'mine' ? MINE : LANDS).multiplyScalar(fade));
    }
    rings.end(); puffs.end();
    const on = { left: 0, right: 0, back: 0 };
    for (const { side, near } of ears.marks) { const a = Math.abs(side), at = a > 2.35 ? 'back' : a < 0.5 ? null : side > 0 ? 'left' : 'right'; if (at) on[at] = Math.max(on[at], 0.35 + 0.65 * near); }
    for (const at of ['left', 'right', 'back'] as const) this.edges[at].style.opacity = String(on[at]);
  }
}
