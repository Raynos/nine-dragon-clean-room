// Read the same feet the player sees after the animator solves its last pose.
// A movement test without a rig and a run up a wall still use distance.
import type { MoveState } from '../actors/mover';
import { clamp, lerp } from '../core/rng';
import type { LoopId, PlayOpts, SfxId, Vec3 } from './types';
import { Effort } from './effort';

export interface Moves {
  readonly st: MoveState; readonly grounded: boolean;
  readonly vel: Vec3; readonly pos: Vec3; readonly facing?: number;
  /** Carried mass as a fraction of capacity. */
  readonly heavy?: number;
  readonly place?: { readonly phys: Under };
}
export interface Under { below(x: number, y: number, z: number, max: number): { t: number; floor?: Ground } | null }
export interface Out { play(id: SfxId, o?: PlayOpts): void; loop(id: LoopId, gain: number, pitch?: number): void }
export type Ground = 'stone' | 'wood' | 'metal' | 'tile' | 'wet' | 'dirt';
type Side = 'L' | 'R';
type Rain = (x: number, y: number, z: number) => boolean;
/** World positions of the balls of the feet, as in hero/anim/animator.ts. */
export type FootPlants = Readonly<Record<Side, Vec3 & { readonly planted: boolean }>>;
export interface Footfall {
  /** Point on the supporting floor. Safe for a listener to keep. */
  pos: Vec3; side: Side; surface: Ground; wet: boolean;
  /** 0 to 1. A landing gives a single contact even when both feet come down. */
  strength: number; landing: boolean; speed: number; facing: number;
}
export function underfoot(h: Pick<Moves, 'pos' | 'place'>, rains?: Rain): Ground {
  const { x, y, z } = h.pos;
  return rains?.(x, y + 0.1, z) ? 'wet' : h.place?.phys.below(x, y + 0.3, z, 1)?.floor ?? 'stone';
}
/** A drop from here on is a hard landing (m). */
const HARD = 4;

export class BodySounds {
  private left = 0; private was: MoveState = 'move'; private down = true; private top: number; private wind = 0;
  private planted = 3; private settle = 0;
  private readonly last: Vec3;
  private readonly effort: Effort;
  constructor(private readonly hero: Moves, private readonly out: Out, private readonly rains?: Rain) {
    this.top = hero.pos.y;
    this.last = { ...hero.pos };
    this.effort = new Effort(out);
    this.effort.reset(hero);
  }

  /** On the first grounded picture the airborne legs may still be tucked up
   * or left at the take-off. The capsule already knows where it landed. */
  private contact(feet: FootPlants, changed: number, speed: number, load: number, drop: number, onStep?: (event: Footfall) => void): void {
    const { hero: h, out } = this, landing = drop > 0;
    const side = changed === 1 ? 'L' : changed === 2 ? 'R' : feet.L.y < feet.R.y ? 'L' : 'R';
    const foot = feet[side];
    const at = landing && !foot.planted ? h.pos : foot;
    const { x, z } = at, from = at.y + .15;
    const hit = h.place?.phys.below(x, from, z, .65);
    if (h.place && !hit && !landing) return; // the boot over the edge carries no weight
    const pos = hit ? { x, y: from - hit.t, z } : { x: h.pos.x, y: h.pos.y, z: h.pos.z };
    const surface = hit?.floor ?? 'stone';
    const wet = surface === 'wet' || !!this.rains?.(pos.x, pos.y + .1, pos.z);
    const strength = clamp(landing ? .59 + .085 * drop + .3 * load : .24 + .064 * speed + .35 * load, 0, 1);
    // The same contact drives the street even with the sound switched off.
    onStep?.({ pos, side, surface, wet, strength, landing, speed, facing: h.facing ?? Math.atan2(h.vel.x, h.vel.z) });
    const pitch = (side === 'L' ? 1.015 : .985) - .18 * load - (landing ? .1 : 0);
    const volume = (.23 + .92 * strength) * (landing ? .69 : 1);
    out.play(`step_${surface}`, { pos, volume, pitch, spread: .66 });
    // On a wet plank the wood still sounds under the expelled water.
    if (wet && surface !== 'wet') out.play('step_wet', { pos, volume: volume * .56, delay: .013, pitch, spread: 1.25 });
    if (!landing) this.effort.stride(h, speed);
  }

  /** Omit feet on a simulation with no rig. Pass null while a film owns the pose. */
  update(dt: number, feet?: FootPlants | null, onStep?: (event: Footfall) => void): void {
    const { hero: h, out } = this, load = h.heavy ?? 0, pace = Math.hypot(h.vel.x, h.vel.z), falls = !h.grounded && (h.st === 'move' || h.st === 'dive' || h.st === 'stun' || h.st === 'airdash');
    const mask = feet ? (feet.L.planted ? 1 : 0) | (feet.R.planted ? 2 : 0) : 3;
    const changed = mask & ~this.planted;
    this.planted = mask;
    const cut = feet === null || (feet && Math.hypot(h.pos.x - this.last.x, h.pos.y - this.last.y, h.pos.z - this.last.z) > 3);
    this.last.x = h.pos.x; this.last.y = h.pos.y; this.last.z = h.pos.z;
    if (cut) { this.top = h.pos.y; this.down = h.grounded; this.settle = 0; this.effort.reset(h); }
    const push = (!h.grounded && this.down && h.st === 'move' && h.vel.y > 3) ||
      (this.was !== h.st && (h.st === 'dodge' || h.st === 'airdash' || h.st === 'vault' || h.st === 'mantle'));
    if (h.st !== this.was) {
      if (h.st === 'zip') { out.play('grapple_fire'); out.play('grapple_hit', { delay: 0.12 }); out.play('grapple_zip', { delay: 0.18, volume: 0.8 }); }
      if (h.st === 'glide') out.play('umbrella_open');
      if (this.was === 'glide') out.play('umbrella_close', { volume: 0.7 });
      this.was = h.st;
    }
    this.settle -= dt;
    // He falls from the highest point since he last had hold of something.
    let landing = 0;
    if (falls) this.top = Math.max(this.top, h.pos.y);
    else {
      const drop = this.top - h.pos.y;
      if (h.grounded && !this.down && drop > .4) {
        landing = drop;
        const hard = drop > HARD || load > .2;
        out.play(hard ? 'land_heavy' : 'land', { volume: drop > HARD ? 1 : Math.min(1, .5 + .12 * drop + .4 * load) });
        this.left = .6; this.settle = .11;
      }
      this.top = h.pos.y;
    }
    this.down = h.grounded;
    if (feet && !cut) this.effort.update(dt, h, pace, push, landing);
    if (feet && !cut && (landing || (changed && h.grounded && h.st === 'move' && pace > .4 && this.settle <= 0))) {
      this.contact(feet, changed, pace, load, landing, onStep);
    }
    if ((feet === undefined && h.grounded && h.st === 'move' && pace > 1) || h.st === 'wallrun') {
      this.left -= pace * dt;
      if (this.left <= 0) { this.left = h.st === 'wallrun' ? 1.3 : lerp(1.1, 2.1, clamp(pace / 9, 0, 1)); out.play(`step_${h.st === 'wallrun' ? 'stone' : underfoot(h, this.rains)}`, { volume: h.st === 'wallrun' ? 0.9 : 0.5 + 0.5 * load, pitch: 1 - 0.22 * load }); }
    }
    this.wind += ((falls ? clamp(-h.vel.y / 45, 0, 0.6) : 0) - this.wind) * (1 - Math.exp(-4 * dt));
    out.loop('wind', this.wind, 1 + 0.5 * this.wind); out.loop('glide', h.st === 'glide' ? 0.5 : 0);
  }
}
