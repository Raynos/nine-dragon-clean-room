// Mission 20: where the point of a sword leaves the water, or comes back to it. That is the one sign of the seniors' fight and of the last duel: the point that lifts
// first strikes first. A ring that runs out, bright enough to be seen at the edge of the picture and on a phone, and a note for each hand.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { once } from '../m2/talks';

export const RING = { many: 6, /** it runs so long (s), so wide (m); one of a point that comes back is so much smaller */ lives: 0.7, wide: 0.85, back: 0.45 } as const;
interface One { mesh: THREE.Mesh; mat: THREE.MeshBasicNodeMaterial; t: number; size: number }
export class Water implements Extra {
  private readonly all: One[] = []; private n = 0;
  constructor(private readonly game: Game) {
    const geo = new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), near = new THREE.RingGeometry(0.5, 0.56, 40).rotateX(-Math.PI / 2); game.extras.add(this);
    for (let i = 0; i < RING.many; i++) { const mat = new THREE.MeshBasicNodeMaterial({ color: 0xffffff, transparent: true, depthWrite: false, opacity: 0 }), mesh = new THREE.Mesh(geo, mat); mesh.add(new THREE.Mesh(near, mat)); mesh.visible = false; mesh.name = 'a ring in the water'; game.scene.add(mesh); this.all.push({ mesh, mat, t: 9, size: 1 }); }
  }
  /** `lifts`: the point leaves the water, and somebody will strike; false: it comes to rest in it */
  ring(at: Vec, y: number, lifts: boolean, hand: 'right' | 'left' = 'right'): void { const o = this.all[this.n++ % RING.many]!; o.t = 0; o.size = lifts ? 1 : RING.back; o.mat.color.setHex(lifts ? (hand === 'left' ? 0xffc9a0 : 0xdff1ff) : 0x9fb4c4); o.mesh.position.set(at.x, y + 0.012, at.z); this.game.sound(lifts ? (hand === 'left' ? 'duel_touch' : 'duel_point') : 'rustle', at); }
  draw(dt: number): void { const { phone } = this.game as { phone?: boolean }; for (const o of this.all) { o.t += dt; const k = o.t / RING.lives; o.mesh.visible = k < 1; if (k < 1) { const w = (0.08 + RING.wide * (phone ? 1.4 : 1) * o.size * (1 - (1 - k) ** 2)); o.mesh.scale.set(w, 1, w); o.mat.opacity = 0.75 * (1 - k); } } }
  stop(): void { for (const o of this.all) { o.t = 9; o.mesh.visible = false; } }
}
export const waterOf = once((game: Game) => new Water(game));
