// Mission 18: Zhen when she is not in the fight itself: beside him on floor thirty-one, before the sixth door, in the home behind it, and from door to door
// afterwards. One body for all of it, with her finished head; the fight (quiet.ts) borrows the same one.
import type * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { angDiff, clamp } from '../../core/rng';
import { ZHEN_CLIPS, learn, type ZhenClip } from '../../duel/clips';
import type { Hero } from '../../hero/hero';
import type { HeroState } from '../../hero/state';
import { herBody } from '../m6/her';

const DT = 1 / 60, bodies = new WeakMap<Game, Hero>();
/** made once for a place, before anybody sees it */
export async function herself(game: Game): Promise<void> { if (typeof document === 'undefined' || bodies.has(game)) return; learn(); const b = await herBody(); b.group.visible = false; game.scene.add(b.group); game.light.edge?.on(b.group); bodies.set(game, b); }
/** the same body, for another part of the same game: a roof told in metres of its own */
export function lent(from: Game, to: Game): void { const b = bodies.get(from); if (b) { bodies.set(to, b); to.scene.add(b.group); } }
export const bodyOf = (game: Game): Hero | undefined => bodies.get(game);
/** back in the place's own scene, and unseen: whoever had her last is done */
export function rests(game: Game): void { const b = bodies.get(game); if (b) { game.scene.add(b.group); b.group.visible = false; if (b.sword) b.sword.visible = true; } }

/** A sword of the same make, on its own. Its steel reads numbers from `userData.own`, and a plain clone copies those dead: then the whole blade is black */
export function swordLike(own: THREE.Object3D): THREE.Object3D {
  const c = own.clone(true), from: THREE.Object3D[] = [], to: THREE.Object3D[] = []; own.traverse((o) => { from.push(o); }); c.traverse((o) => { to.push(o); }); to.forEach((o, i) => { o.userData = { ...from[i]!.userData }; o.frustumCulled = false; }); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.visible = true; return c;
}
export class Hers implements Extra {
  readonly pos: Vec; readonly st: HeroState; private way: Vec[] = []; private pace = 1.6; private turns: number; private clip: { name: ZhenClip; t: number; secs: number } | null = null;
  /** whom she looks at; the word is hers; her sword lies somewhere else; a hand on something */
  looks: (() => Vec | null) | null = null; speaks: (() => boolean) | null = null; bare = false; hand: { at: Vec; side: 'left' | 'right' } | null = null; /** and both of them on something */ holds: HeroState['contact'] | null = null;
  constructor(private readonly game: Game, at: Vec, public facing: number) { this.pos = { ...at }; this.turns = facing; this.st = { pos: { ...at }, facing, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: true, tied: true }; const b = bodies.get(game); if (b) b.group.visible = true; game.extras.add(this); }
  goes(way: readonly Vec[], facing: number, pace = 1.6): void { this.way = way.map((v) => ({ ...v })); this.turns = facing; this.pace = pace; }
  put(at: Vec, facing: number): void { this.way = []; Object.assign(this.pos, at); this.facing = this.turns = facing; }
  get walking(): boolean { return this.way.length > 0; }
  /** one of her own movements (src/duel/clips.ts), in so many seconds */
  does(name: ZhenClip | null, secs = 0.8): void { this.clip = name && name in ZHEN_CLIPS ? { name, t: 0, secs } : null; }
  /** in a film: that far into it, 0 to 1, and it stands there until it is told another */
  clipAt(name: ZhenClip | null, u = 0): void { this.clip = name ? { name, t: u, secs: 1 } : null; this.held = !!name; }
  private held = false;
  tick(): void {
    const { pos, st, way } = this, to = way[0], look = this.looks?.() ?? null; let want = look && !to ? Math.atan2(look.x - pos.x, look.z - pos.z) : this.turns; st.vel = { x: 0, y: 0, z: 0 };
    if (to) { const dx = to.x - pos.x, dz = to.z - pos.z, d = Math.hypot(dx, dz), by = Math.min(d, this.pace * DT); if (d < 0.04) way.shift(); else { pos.x += (dx / d) * by; pos.z += (dz / d) * by; pos.y = to.y; st.vel = { x: (dx / d) * this.pace, y: 0, z: (dz / d) * this.pace }; want = Math.atan2(dx, dz); } }
    const off = angDiff(this.facing, want); this.facing += clamp(off, -6 * DT, 6 * DT); if (this.clip && !this.held && (this.clip.t += DT) > this.clip.secs) this.clip = null;
  }
  draw(dt: number): void {
    const b = bodies.get(this.game); if (!b) return; const { st, pos, clip, hand } = this, look = this.looks?.() ?? null; Object.assign(st.pos, pos); st.facing = this.facing; st.lookAt = look ? { x: look.x, y: look.y + 1.5, z: look.z } : null; st.speak = this.speaks?.() ? 1 : 0; st.armed = !this.bare; st.clip = clip ? { name: clip.name, u: clamp(clip.t / clip.secs, 0, 1) } : null;
    st.contact = this.holds ? this.holds : hand ? { weight: 1, [hand.side]: { ...hand.at, curl: 0.1 }, lean: 0 } as HeroState['contact'] : undefined; if (b.sword) b.sword.visible = !this.bare; b.update(dt, st);
  }
  stop(): void { this.game.extras.delete(this); rests(this.game); }
}
