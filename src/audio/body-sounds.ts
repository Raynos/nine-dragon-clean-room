// What his body sounds like as he goes about: steps, landings, the hook, the umbrella. Read off his state once a frame, so it needs
// nothing from whoever moves him (actors/mover.ts, move/climber.ts), and a bot sounds like a person.
import type { MoveState } from '../actors/mover';
import { clamp, lerp } from '../core/rng';
import type { LoopId, PlayOpts, SfxId } from './types';

export interface Moves { readonly st: MoveState; readonly grounded: boolean; readonly vel: { x: number; y: number; z: number }; readonly pos: { x: number; y: number; z: number }; /** what he carries, 0 nothing .. 1 all he can (kit/carry.ts): his steps are louder and deeper, and every landing is a hard one */ readonly heavy?: number; /** where he stands: the ground under him says what it is made of */ readonly place?: { readonly phys: Under } }
/** core/physics.ts, as far as steps need it */
export interface Under { below(x: number, y: number, z: number, max: number): { t: number; floor?: Ground } | null }
export interface Out { play(id: SfxId, o?: PlayOpts): void; loop(id: LoopId, gain: number, pitch?: number): void }
export type Ground = 'stone' | 'wood' | 'metal' | 'tile' | 'wet' | 'dirt';
/** What he stands on, by the piece under his feet: stone where the piece does not say. `rains`: does rain fall on this spot? Then it is wet, whatever it is made of */
export function underfoot(h: Pick<Moves, 'pos' | 'place'>, rains?: (x: number, y: number, z: number) => boolean): Ground {
  const { x, y, z } = h.pos;
  return rains?.(x, y + 0.1, z) ? 'wet' : h.place?.phys.below(x, y + 0.3, z, 1)?.floor ?? 'stone';
}
/** a drop from here on is a hard landing (m) */
const HARD = 4;

export class BodySounds {
  private left = 0; private was: MoveState = 'move'; private down = true; private top: number; private wind = 0;
  /** `rains`: does rain fall on this spot? For a page with weather */
  constructor(private readonly hero: Moves, private readonly out: Out, private readonly rains?: (x: number, y: number, z: number) => boolean) { this.top = hero.pos.y; }
  update(dt: number): void {
    const { hero: h, out } = this, load = h.heavy ?? 0, pace = Math.hypot(h.vel.x, h.vel.z), falls = !h.grounded && (h.st === 'move' || h.st === 'dive' || h.st === 'stun' || h.st === 'airdash');
    if (h.st !== this.was) {
      if (h.st === 'zip') { out.play('grapple_fire'); out.play('grapple_hit', { delay: 0.12 }); out.play('grapple_zip', { delay: 0.18, volume: 0.8 }); }
      if (h.st === 'glide') out.play('umbrella_open');
      if (this.was === 'glide') out.play('umbrella_close', { volume: 0.7 });
      this.was = h.st;
    }
    // (he falls from the highest point since he last had hold of something)
    if (falls) this.top = Math.max(this.top, h.pos.y);
    else {
      const drop = this.top - h.pos.y;
      if (h.grounded && !this.down && drop > 0.4) { const hard = drop > HARD || load > 0.2; out.play(hard ? 'land_heavy' : 'land', { volume: drop > HARD ? 1 : Math.min(1, 0.5 + 0.12 * drop + 0.4 * load) }); this.left = 0.6; }
      this.top = h.pos.y;
    }
    this.down = h.grounded;
    if ((h.grounded && h.st === 'move' && pace > 1) || h.st === 'wallrun') {
      this.left -= pace * dt;
      if (this.left <= 0) { this.left = h.st === 'wallrun' ? 1.3 : lerp(1.1, 2.1, clamp(pace / 9, 0, 1)); out.play(`step_${h.st === 'wallrun' ? 'stone' : underfoot(h, this.rains)}`, { volume: h.st === 'wallrun' ? 0.9 : 0.5 + 0.5 * load, pitch: 1 - 0.22 * load }); }
    }
    this.wind += ((falls ? clamp(-h.vel.y / 45, 0, 0.6) : 0) - this.wind) * (1 - Math.exp(-4 * dt));
    out.loop('wind', this.wind, 1 + 0.5 * this.wind); out.loop('glide', h.st === 'glide' ? 0.5 : 0);
  }
}
