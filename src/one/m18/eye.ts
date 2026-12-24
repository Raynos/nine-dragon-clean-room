// Mission 18: a company watcher drone hangs in the hollow, and its light goes round the landing, there and back. Whoever stands in it for too long is found;
// whoever runs through it is not. Its lamp is made with the place, dark, so that no light comes new.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clamp } from '../../core/rng';
import { once } from '../m2/talks';
import { at, degOf, RAD, RING, up } from './where';

export const EYE = {
  /** the light goes from here (short of the sheet on the wall, so that whoever stops to read is left alone) to there (degrees), so fast (m/s), and rests at each end (s) */ from: 253, to: 281, pace: 2.6, rests: 1.6,
  /** its half width on the floor (m), and it has found him after so long in it (s) */ wide: 1.35, sure: 1.1, /** where the drone hangs: m from the middle, and over the landing's floor */ r: 16.5, high: 4.2,
} as const;
/** In the city no lamp comes new into the scene: there its light is a pale round on the floor, and one of the lamps a closed place has (`eyeAt`) */
export const lampless = new WeakSet<Game>();
const lamp = once((game: Game) => {
  const g = new THREE.Group(), dark = new THREE.MeshStandardNodeMaterial({ color: 0x1b1f22, roughness: 0.4, metalness: 0.7 }), ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 8, 28).rotateX(Math.PI / 2), dark), eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), new THREE.MeshBasicNodeMaterial({ color: 0xdfeeff })); eye.position.y = -0.1; g.add(ring, eye); g.visible = false; g.name = 'the watcher';
  const l = new THREE.SpotLight(0xd6e8ff, 0, 16, 0.26, 0.45, 1); l.castShadow = false; l.name = "the watcher's light"; if (!lampless.has(game)) { game.scene.add(g, l, l.target); return { g, l, round: null }; }
  const pale = new THREE.MeshBasicNodeMaterial({ color: 0xd6e8ff, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending }), round = new THREE.Mesh(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2), pale); round.scale.set(1.15, 1, 1.35); round.visible = false; round.name = "the watcher's round"; game.scene.add(g, round); return { g, l, round };
});
export const lampOf = (game: Game): void => { lamp(game); };
/** its light, for a closed place that burns by lamps of its own; null: it isn't there */
export const eyeAt = (game: Game): { at: Vec; colour: readonly [number, number, number]; power: number } | null => { const { g, l, round } = lamp(game); if (!g.visible || !round) return null; const { x, y, z } = round.position; return { at: { x, y: y + 1.5, z }, colour: [l.color.r, l.color.g, l.color.b], power: 9 }; };
export class Eye implements Extra {
  /** where its light is (degrees), and how sure it is of him, 0 to 1 */ deg: number = EYE.to; sure = 0; found = false; private way = -1; private rest = 0; private t = 0;
  constructor(private readonly game: Game, private readonly y: number) { game.extras.add(this); const { g, l } = lamp(game); g.visible = true; l.intensity = 120; }
  tick(dt: number): void {
    this.t += dt; if ((this.rest -= dt) <= 0) { this.deg += (this.way * EYE.pace * dt) / RING.mid / RAD; if (this.deg <= EYE.from || this.deg >= EYE.to) { this.deg = clamp(this.deg, EYE.from, EYE.to); this.way = -this.way; this.rest = EYE.rests; } }
    const h = this.game.hero.pos, near = Math.abs(h.y - up(this.y)) < 1.6 && Math.abs(degOf(h) - this.deg) * RAD * RING.mid < EYE.wide, was = this.sure; this.sure = clamp(this.sure + (near ? dt / EYE.sure : -dt / 0.5), 0, 1); if (near && was === 0) this.game.sound('tell_mark', h); if (this.sure >= 1 && !this.found) { this.found = true; this.game.sound('enemy_alert', h); }
  }
  draw(): void { const { g, l, round } = lamp(this.game), p = at(this.deg + 7 * Math.sin(this.t * 0.31), EYE.r, this.y + EYE.high + 0.16 * Math.sin(this.t * 1.3)), q = at(this.deg, RING.mid, this.y); g.position.set(p.x, p.y, p.z); g.rotation.y = this.t * 0.4; l.position.copy(g.position); l.target.position.set(q.x, q.y, q.z); l.color.setHex(this.sure > 0.35 ? 0xffb09a : 0xd6e8ff); if (round) { round.visible = true; round.position.set(q.x, q.y + 0.03, q.z); round.rotation.y = -this.deg * RAD; (round.material as THREE.MeshBasicNodeMaterial).color.copy(l.color); } }
  stop(): void { this.game.extras.delete(this); const { g, l, round } = lamp(this.game); g.visible = false; l.intensity = 0; if (round) round.visible = false; }
}
