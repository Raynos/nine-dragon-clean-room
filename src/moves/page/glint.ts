// The light that runs up his blade when what he holds is all there (the Draw, the Listen), and stays at the point until he lets go. One small
// picture that faces the lens: one draw while it is to be seen, and none else.
import * as THREE from 'three/webgpu';
import type { Draw } from '../arts/draw';
import type { Stop } from '../arts/stop';
import type { Moves } from '../moves';

/** how long it takes (s); and from where to where on the blade, from his hand (m) */
const RUNS = 0.16, FROM = 0.14, TO = 0.82;
export class Glint {
  private readonly light: THREE.Sprite;
  private readonly draws: Draw; private readonly stop: Stop;
  /** for how long it has been all there (s) */
  private t = 0;
  constructor(m: Moves, grip: THREE.Object3D) {
    this.draws = m.arts.find((a) => a.id === 'draw') as Draw; this.stop = m.arts.find((a) => a.id === 'stop') as Stop;
    const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [at, a] of [[0, 1], [0.12, 0.8], [0.35, 0.18], [1, 0]]) g.addColorStop(at, `rgba(255,238,205,${a})`);
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    this.light = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false }));
    this.light.visible = false;
    grip.add(this.light);
  }
  draw(dt: number): void {
    const on = this.draws.full || this.stop.stance === 'listen';
    this.t = on ? this.t + dt : 0;
    this.light.visible = on;
    this.light.position.y = FROM + (TO - FROM) * Math.min(1, this.t / RUNS);
    this.light.scale.setScalar(0.09 + 0.2 * Math.exp(-Math.max(0, this.t - RUNS) * 9));
  }
}
