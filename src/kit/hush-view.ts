// Without a sound, drawn and heard (K4b): forty machines that breathe, each with a small lamp that is green on the click and
// blue between, a man's lamp and what it finds, and a ring on the floor for every noise he makes: thin and grey when the
// click was over it, red when somebody may hear it. Sound is never the only clue.
// Cost: four draws, and one light for each watch, without a shadow.
import { attribute, materialColor, normalView, positionViewDirection } from 'three/tsl';
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import { Crowd } from './crowd';
import { Many } from './hazard-view';
import { HUSH, type Hush } from './hush';
import { Sounds } from './sounds';

const GREEN = new THREE.Color(0.05, 1.3, 0.3), BLUE = new THREE.Color(0.04, 0.12, 0.3), GREY = new THREE.Color(0.2, 0.26, 0.28), RED = new THREE.Color(1.5, 0.22, 0.08);
interface Ring { at: Vec; far: number; covered: boolean; t: number }

export class HushView {
  private readonly rings = new Many(new THREE.RingGeometry(0.975, 1, 56).rotateX(-Math.PI / 2), glow(), 24);
  private readonly lamps: Many;
  private readonly crowd: Crowd;
  private readonly beams: { light: THREE.SpotLight; cone: THREE.Mesh }[];
  private readonly live: Ring[] = [];
  private readonly m = new THREE.Matrix4(); private readonly c = new THREE.Color(); private readonly q = new THREE.Quaternion(); private readonly e = new THREE.Euler();
  /** `machines`: where their small lamps are; `dim`: how much of the room's own light is left */
  constructor(private readonly hush: Hush, private readonly scene: THREE.Scene, private readonly machines: readonly Vec[], who: string, dim = 0.16) {
    scene.traverse((o) => { if ((o as THREE.Light).isLight) (o as THREE.Light).intensity *= dim; });
    if (scene.background instanceof THREE.Color) scene.background.multiplyScalar(dim * 0.3);
    this.lamps = new Many(new THREE.BoxGeometry(0.09, 0.05, 0.09), new THREE.MeshBasicNodeMaterial(), machines.length || 1);
    this.crowd = new Crowd(who);
    scene.add(this.rings.mesh, this.lamps.mesh, this.crowd.group);
    this.beams = hush.watches.map(() => {
      const light = new THREE.SpotLight(0xffe2b0, 60, HUSH.lamp + 2, HUSH.half, 0.35, 1.4), cone = beam();
      scene.add(light, light.target, cone);
      return { light, cone };
    });
    hush.onEvent((e) => {
      const s = Sounds.now;
      if (e.type === 'click') { s?.play('xp_tick', { volume: 1.6, pitch: 0.55 }); }
      else if (e.type === 'noise') { this.live.push({ at: e.at, far: e.far, covered: e.covered, t: 0 }); if (e.what === 'glass') s?.play('step_stone', { pos: e.at, volume: e.covered ? 0.25 : 1.2, pitch: 1.9 }); if (e.what === 'slips' || e.what === 'down') s?.play(e.what === 'slips' ? 'land_heavy' : 'land', { pos: e.at, volume: e.covered ? 0.2 : 0.9 }); }
      else if (e.type === 'turns') s?.play('step_stone', { pos: e.watch.pos, volume: 1.2, pitch: 0.8 });
      else if (e.type === 'taken') s?.play('dodge', { pos: e.watch.pos, volume: 0.4, pitch: 0.5 });
    });
  }
  draw(dt: number): void {
    const { hush, m, c, rings, lamps } = this;
    rings.begin();
    for (let i = this.live.length - 1; i >= 0; i--) {
      const r = this.live[i]; if ((r.t += dt) > 0.8) { this.live.splice(i, 1); continue; }
      const u = r.t / 0.8, size = r.far * (1 - (1 - u) ** 2.2);
      rings.add(m.makeScale(size, 1, size).setPosition(r.at.x, r.at.y + 0.03, r.at.z), c.copy(r.covered || r.far < HUSH.walk ? GREY : RED).multiplyScalar((1 - u) * (r.covered ? 0.5 : 1)));
    }
    rings.end(); lamps.begin();
    // the breath in rises, the click is green, and it goes out again
    const k = hush.click ? 1 : 0, breath = 0.5 + 0.5 * Math.cos(hush.at * Math.PI * 2);
    for (const p of this.machines) lamps.add(m.makeScale(1 + k * 0.5, 1 + k * 0.5, 1 + k * 0.5).setPosition(p.x, p.y, p.z), k ? c.copy(GREEN) : c.copy(BLUE).multiplyScalar(0.6 + 1.6 * breath));
    lamps.end();
    this.crowd.draw(hush.watches.map((w) => ({ x: w.pos.x, y: w.pos.y, z: w.pos.z, facing: w.facing, stance: w.st === 'looks' ? 'torch' : 'ready', reel: w.st === 'held' ? 0.55 : 0, lie: w.st === 'down' ? 1 : 0 })), dt);
    hush.watches.forEach((w, i) => {
      const { light, cone } = this.beams[i], y = w.pos.y + 1.3, s = Math.sin(w.facing), k2 = Math.cos(w.facing);
      light.visible = cone.visible = w.up;
      light.position.set(w.pos.x + s * 0.3, y, w.pos.z + k2 * 0.3); light.target.position.set(w.pos.x + s * 6, w.pos.y + 0.2, w.pos.z + k2 * 6);
      cone.position.copy(light.position); cone.quaternion.copy(this.q.setFromEuler(this.e.set(0.17, w.facing, 0, 'YXZ')));
      (cone.material as THREE.MeshBasicNodeMaterial).color.setRGB(1, 0.85 - 0.6 * w.sure, 0.6 - 0.5 * w.sure);
    });
  }
}
function glow(k = 1): THREE.MeshBasicNodeMaterial { return new THREE.MeshBasicNodeMaterial({ transparent: true, opacity: k, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); }
/** light in the air: bright at the lamp, and nothing at all a few metres on */
function beam(): THREE.Mesh {
  const far = HUSH.lamp * 0.62, g = new THREE.ConeGeometry(Math.tan(HUSH.half * 0.8) * far, far, 28, 8, true).translate(0, -far / 2, 0).rotateX(-Math.PI / 2), p = g.getAttribute('position'), c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.fill(0.16 * (1 - Math.min(1, Math.abs(p.getZ(i)) / far)) ** 2, i * 3, i * 3 + 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  // (seen along its side it is thin air: the rim of a cone is never a line)
  const m = glow(); m.colorNode = materialColor.mul(attribute('color', 'vec3')).mul(normalView.dot(positionViewDirection).abs().pow(2.5));
  return new THREE.Mesh(g, m);
}
