// Ren Tao as he is drawn: what the mover did, told to the animated body (src/hero). Cost: about 1.1 ms a frame (measured in the page while others worked).
import { Vector3 } from 'three/webgpu';
import { create, type Hero } from '../hero/hero';
import { HIM } from '../hero/him';
import type { HeroState } from '../hero/state';
import type { Climber } from '../move/climber';
import type { Vec } from '../core/hook';

export class Body {
  readonly hero: Hero;
  private zipT = 0;
  constructor(phone: boolean) { this.hero = create(HIM.params, HIM.seed, phone ? 'heroPhone' : 'hero'); }
  get group(): Hero['group'] { return this.hero.group; }
  private readonly at = new Vector3();
  /** where his rope starts */
  hand(feet: Vec): Vec { return this.hero.sockets.hook ? this.hero.sockets.hook.getWorldPosition(this.at) : { x: feet.x, y: feet.y + 1.4, z: feet.z }; }
  /** `feet`: where he is between two ticks */
  draw(m: Climber, feet: Vec, dt: number, shown: boolean): void {
    const state: HeroState = {
      pos: feet, facing: m.facing, vel: m.vel, grounded: m.grounded, mode: m.st === 'dead' ? 'dive' : m.st, sprinting: m.sprinting, armed: false, travelling: true,
      hookTarget: m.zip?.a ?? null, action: null, wall: m.wall ? { up: m.wall.up, side: m.wall.side } : null,
      lip: m.lip ? { x: m.lip.x, y: m.lip.y, z: m.lip.z, over: m.over } : null, teeter: !!m.edge,
    };
    this.zipT = m.zip ? this.zipT + dt : 0;
    if (m.zip && this.zipT < 0.3) state.action = { name: 'hookFire', t: this.zipT };
    this.hero.update(dt, state);
    this.hero.group.visible = shown && m.st !== 'dead';
  }
}
