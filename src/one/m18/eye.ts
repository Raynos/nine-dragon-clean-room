// Mission 18: a company watcher drone hangs in the hollow, and its light goes round the landing, there and back. Whoever stands in it for too long is found;
// whoever runs through it is not. Its lamp is made with the place, dark, so that no light comes new.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import { clamp } from '../../core/rng';
import { once } from '../m2/talks';
import { at, degOf, RAD, RING } from './where';

export const EYE = {
  /** the light goes from here (short of the sheet on the wall, so that whoever stops to read is left alone) to there (degrees), so fast (m/s), and rests at each end (s) */ from: 253, to: 281, pace: 2.6, rests: 1.6,
  /** its half width on the floor (m), and it has found him after so long in it (s) */ wide: 1.35, sure: 1.1, /** where the drone hangs: m from the middle, and over the landing's floor */ r: 16.5, high: 4.2,
} as const;
const lamp = once((game: Game) => {
  const g = new THREE.Group(), dark = new THREE.MeshStandardNodeMaterial({ color: 0x1b1f22, roughness: 0.4, metalness: 0.7 }), ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 8, 28).rotateX(Math.PI / 2), dark), eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), new THREE.MeshBasicNodeMaterial({ color: 0xdfeeff })); eye.position.y = -0.1; g.add(ring, eye); g.visible = false; g.name = 'the watcher';
  const l = new THREE.SpotLight(0xd6e8ff, 0, 16, 0.26, 0.45, 1); l.castShadow = false; l.name = "the watcher's light"; game.scene.add(g, l, l.target); return { g, l };
});
export const lampOf = (game: Game): void => { lamp(game); };
export class Eye implements Extra {
  /** where its light is (degrees), and how sure it is of him, 0 to 1 */ deg: number = EYE.to; sure = 0; found = false; private way = -1; private rest = 0; private t = 0;
  constructor(private readonly game: Game, private readonly y: number) { game.extras.add(this); const { g, l } = lamp(game); g.visible = true; l.intensity = 120; }
  tick(dt: number): void {
    this.t += dt; if ((this.rest -= dt) <= 0) { this.deg += (this.way * EYE.pace * dt) / RING.mid / RAD; if (this.deg <= EYE.from || this.deg >= EYE.to) { this.deg = clamp(this.deg, EYE.from, EYE.to); this.way = -this.way; this.rest = EYE.rests; } }
    const h = this.game.hero.pos, near = Math.abs(h.y - this.y) < 1.6 && Math.abs(degOf(h) - this.deg) * RAD * RING.mid < EYE.wide, was = this.sure; this.sure = clamp(this.sure + (near ? dt / EYE.sure : -dt / 0.5), 0, 1); if (near && was === 0) this.game.sound('tell_mark', h); if (this.sure >= 1 && !this.found) { this.found = true; this.game.sound('enemy_alert', h); }
  }
  draw(): void { const { g, l } = lamp(this.game), p = at(this.deg + 7 * Math.sin(this.t * 0.31), EYE.r, this.y + EYE.high + 0.16 * Math.sin(this.t * 1.3)), q = at(this.deg, RING.mid, this.y); g.position.set(p.x, p.y, p.z); g.rotation.y = this.t * 0.4; l.position.copy(g.position); l.target.position.set(q.x, q.y, q.z); l.color.setHex(this.sure > 0.35 ? 0xffb09a : 0xd6e8ff); }
  stop(): void { this.game.extras.delete(this); const { g, l } = lamp(this.game); g.visible = false; l.intensity = 0; }
}
