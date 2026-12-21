// The real people of a scene (hero/hero.ts), told each frame what the player's pose says. The mouth comes from the line's baked
// track; the small things a face does while it talks are the proof scene's (tools/hero/scene.ts).
import type * as THREE from 'three/webgpu';
import type { Mover } from '../actors/mover';
import { ACTIONS } from '../hero/anim/clips';
import type { FacePose } from '../hero/anim/face';
import type { Hero } from '../hero/hero';
import { clamp, ss } from '../hero/rng';
import type { HeroActionName, HeroState } from '../hero/state';
import type { P3 } from './data';
import type { ActorPose } from './score';

type Told = ActorPose & { talk?: number };

/** a smile narrows as the mouth works; brows lift a little on the loud beats */
export function speakingFace(face: FacePose, talks: boolean): FacePose {
  if (!talks) return face;
  const loud = clamp((face.jaw ?? 0) * 1.6, 0, 1);
  return { ...face, ...(face.smile ? { smile: face.smile * (1 - 0.35 * loud) } : {}), browUp: (face.browUp ?? 0) + 0.18 * ss(0.55, 0.95, loud) };
}
const action = (a: Told['action']): HeroState['action'] => (a && a.name in ACTIONS && a.t <= (a.for ?? ACTIONS[a.name as HeroActionName].dur) ? { name: a.name as HeroActionName, t: a.t } : null);

export class Bodies {
  private at = new Map<string, Hero>();
  constructor(private into: THREE.Object3D, private floor: (x: number, z: number) => number) {}
  add(who: string, h: Hero): void { h.ground = this.floor; this.at.set(who, h); this.into.add(h.group); }
  get(who: string): Hero | undefined { return this.at.get(who); }

  /** someone the scene moves; `null` for no more than standing there */
  act(who: string, a: Told, dt: number): void {
    this.at.get(who)?.update(dt, {
      pos: a.pos, facing: a.facing, vel: a.vel, grounded: true, mode: 'move', armed: false,
      lookAt: a.lookAt, gaze: a.gaze, action: action(a.action), face: speakingFace(a.face, a.line !== null), talk: a.talk ?? 0,
    });
  }
  /** the player's own character: their controller moves them, and in a scene their head, hands and face are the scene's */
  play(who: string, m: Mover, feet: P3, a: Told | null, dt: number, shown: boolean): void {
    const h = this.at.get(who);
    if (!h) return;
    h.group.visible = shown;
    h.update(dt, {
      pos: feet, facing: m.facing, vel: m.vel, grounded: m.grounded, mode: m.st, sprinting: m.sprinting, armed: false, hookTarget: m.zip?.a ?? null,
      ...(a ? { lookAt: a.lookAt, gaze: a.gaze, action: action(a.action), face: speakingFace(a.face, a.line !== null), talk: a.talk ?? 0 } : {}),
    });
  }
}
