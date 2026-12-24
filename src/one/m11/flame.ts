// The lamp he carries through the eleventh mission: the flame's rules from the drains, his arm that holds it out, and where it is when he has put it down.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { Air, Lamp, type AirPlan } from '../../drains/air';
import { closedOf, type Glow } from '../../drains/closed';
import { LampArm, LampView } from '../../drains/flame';
import { once } from '../m2/talks';
import { riverAir } from './river';

export class Carried implements Extra {
  /** its flame: his own, or the drains' game's */ lamp = new Lamp(); /** false: somebody else's rules burn it */ rules = true; /** it lies or hangs there and not in his hand (the ring's place) */ down: Vec | null = null; /** it lies on its side, and still turns (rad) */ side = 0; /** the air it burns in */ air: Air;
  private readonly view: LampView; private readonly arm: LampArm; private readonly ring = new THREE.Vector3();
  constructor(private readonly game: Game, plan: AirPlan) { this.air = new Air(plan); /* (its light is one of the four that burn in the room: one of its own in the scene would have every shader written anew) */ this.view = new LampView(); this.view.group.remove(this.view.light); game.scene.add(this.view.group); this.arm = new LampArm(game.him); }
  private get at(): Vec { const p = this.game.hero.pos; return this.down ? { ...this.down, y: this.down.y - 0.25 } : { x: p.x, y: p.y + 1.25, z: p.z }; }
  /** somebody who means him harm is near: he needs that hand */
  get busy(): boolean { const { fight } = this.game, p = fight.hero.pos; return fight.foes.some((f) => f.alive && !f.yielded && Math.hypot(f.pos.x - p.x, f.pos.z - p.z) < 6 && Math.abs(f.pos.y - p.y) < 2.5); }
  tick(dt: number): void { if (!this.rules) return; const here = this.air.at(this.at); this.lamp.tick(dt, here); if (this.lamp.canLight(here, !this.busy)) this.lamp.light(); }
  draw(dt: number): void {
    const { game, down, ring } = this; this.arm.hold(dt, !down && game.hero.st === 'move' && !this.busy, ring, game.camera.aspect < 0.8);
    if (down) ring.set(down.x, down.y, down.z); this.view.draw(this.lamp, ring, dt); this.view.group.rotation.set(0, this.side * 3, this.side ? 1.45 : 0);
  }
  /** what it throws on the walls */
  get glow(): Glow { const { light, group } = this.view, { r, g, b } = light.color; return { at: V(group.position.x, group.position.y + 0.14, group.position.z), colour: [r, g, b], power: light.intensity * BRIGHT }; }
  stop(): void { this.lamp.out(); this.view.group.removeFromParent(); }
}
/** a lamp of the room is weaker than one of three's own, and reaches less far */ const BRIGHT = 2.2, V = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** the one of this place, made as it opens */
export const carried = once((game: Game) => { const c = new Carried(game, riverAir(false)); game.extras.add(c); closedOf(game).glows.push(() => c.glow); return c; });
