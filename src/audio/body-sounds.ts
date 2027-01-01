// Read the same feet the player sees after the animator solves its last pose.
// A movement test without a rig still uses distance.
import type { MoveState } from '../actors/mover';
import { M } from '../metrics';
import { canvasRate } from '../core/canvas-roof';
import { clamp, lerp } from '../core/rng';
import type { LoopId, PlayOpts, SfxId, Vec3 } from './types';
import { Effort } from './effort';
import { ClimbSounds, type Face, type Points } from './climb';
import { Canopy } from '../move/canopy';

/** Position of the wooden handle and seconds to contact with the belt.
 * On the opposite hip, how far the blade has come out (1 = point clear). */
export interface Fold {
  readonly at: Vec3; readonly left: number;
  readonly mouth?: Vec3; readonly exposed?: number;
}

export interface Moves {
  readonly st: MoveState; readonly grounded: boolean;
  readonly vel: Vec3; readonly pos: Vec3; readonly facing?: number;
  /** Carried mass as a fraction of capacity. */
  readonly heavy?: number;
  readonly zip?: { readonly a: Vec3; readonly t: number } | null;
  readonly wall?: Face | null;
  readonly lip?: (Face & Vec3 & { grade?: number }) | null;
  readonly place?: { readonly phys: Under };
}
export interface Under {
  below(x: number, y: number, z: number, max: number): { t: number; floor?: Ground; canvas?: number } | null;
  cast?(x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number): { floor?: Ground; t?: number; ny?: number } | null;
}
export interface Out { play(id: SfxId, o?: PlayOpts): void; loop(id: LoopId, gain: number, pitch?: number, pan?: number): void }
export type Ground = 'stone' | 'wood' | 'metal' | 'tile' | 'wet' | 'dirt';
type Side = 'L' | 'R';
type Rain = (x: number, y: number, z: number) => boolean;
/** World positions of the balls of the feet, as in hero/anim/animator.ts. */
export type FootPlants = Readonly<Record<Side, Vec3 & {
  readonly planted: boolean;
  /** Ball height at push-off and the tread found during the swing. */
  readonly fy?: number; readonly up?: boolean; readonly down?: boolean;
}>>;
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
  private taut = false;
  private planted = 3; private settle = 0;
  private readonly swing = { L:0, R:0 };
  private sink = 0;
  private readonly last: Vec3;
  private readonly effort: Effort;
  private readonly climb: ClimbSounds;
  private readonly canopy = new Canopy();
  private rainLeft = .084;
  private crook = -1;
  private steel = -1;
  get breath() { return this.effort.breath; }
  constructor(private readonly hero: Moves, private readonly out: Out, private readonly rains?: Rain, mouth?: () => Vec3) {
    this.top = hero.pos.y;
    this.last = { ...hero.pos };
    this.effort = new Effort(out,mouth);
    this.climb = new ClimbSounds(out, rains);
    this.effort.reset(hero);
  }

  /** On the first grounded picture the airborne legs may still be tucked up
   * or left at the take-off. The capsule already knows where it landed. */
  private contact(foot: FootPlants[Side], side: Side, speed: number, load: number, drop: number, onStep?: (event: Footfall) => void, sink = 0): void {
    const { hero: h, out } = this, landing = drop > 0;
    const at = landing && !foot.planted ? h.pos : foot;
    const { x, z } = at, from = at.y + .15;
    const hit = h.place?.phys.below(x, from, z, .65);
    if (h.place && !hit && !landing) return; // the boot over the edge carries no weight
    const pos = hit ? { x, y: from - hit.t, z } : { x: h.pos.x, y: h.pos.y, z: h.pos.z };
    const surface = hit?.floor ?? 'stone';
    const wet = surface === 'wet' || !!this.rains?.(pos.x, pos.y + .1, pos.z);
    // The grounded controller has a small downward velocity even on
    // level stone. Read the change of support from this boot's two
    // contacts instead. The same leg covers two steps. Impact velocity
    // scales with the square root of the height that the legs absorb.
    const change = landing ? 0 : (foot.fy ?? foot.y) - foot.y;
    const brake = foot.down ? Math.sqrt(clamp((change - .04) / 1.1, 0, 1)) : 0;
    const climb = foot.up ? Math.sqrt(clamp((-change - .04) / 1.1, 0, 1)) : 0;
    const strike = sink ? .29 + .103*sink : .59 + .085*drop;
    const strength = clamp(landing ? strike + .3 * load : .24 + .064 * speed + .35 * load + .23 * brake + .045 * climb, 0, 1);
    // The same contact drives the street even with the sound switched off.
    onStep?.({ pos, side, surface, wet, strength, landing, speed, facing: h.facing ?? Math.atan2(h.vel.x, h.vel.z) });
    const pitch = (side === 'L' ? 1.015 : .985) - .18 * load - (landing ? .1 : 0) - .085 * brake + .035 * climb;
    const volume = (.23 + .92 * strength) * (landing ? .69 : 1 + .53 * brake + .29 * climb);
    // At the hem he lands on the bar. Between ties he hears more
    // cloth, deepest just as the sheet starts pulling against the boot.
    const free = hit?.canvas ?? 0;
    out.play(`step_${surface}`, { pos, volume: volume * (1 - .73 * free), pitch, spread: .66 });
    if (free > .01) {
      const rate = canvasRate(wet ? 1 : 0);
      out.play('canvas-give', { pos, volume: volume * free * (wet ? .74 : 1),
        delay: .82 / rate, pitch: pitch * Math.sqrt(rate / canvasRate(0)), spread: .79 });
    }
    // On a wet plank the wood still sounds under the expelled water.
    if (wet && surface !== 'wet') out.play('step_wet', { pos, volume: volume * .56, delay: .013, pitch, spread: 1.25 });
    if (!landing) this.effort.stride(h, speed);
  }

  /** The hook, its bite across the gap and the reel on this arm are three
   * different sources. An interrupted throw never gets the last two. */
  private cable(wrist?: Vec3): void {
    const { hero: h, out } = this;
    if (h.st !== 'zip') {
      if (this.taut) out.play('grapple_release', { pos: wrist, volume: .72, pitch: .91 });
      this.taut = false;
      return;
    }
    if (this.was !== 'zip') {
      out.play('grapple_fire', { pos: wrist });
      if (!h.zip) { // a simulation reporting only movement modes
        out.play('grapple_hit', { delay: M.grappleWindup });
        out.play('grapple_zip', { delay: M.grappleWindup + .06, volume: .8 });
      }
    }
    if (this.taut || !h.zip || h.zip.t < M.grappleWindup) return;
    this.taut = true;
    const { x, y, z } = h.zip.a, from = wrist ?? h.pos;
    const distance = Math.hypot(x - from.x, y - from.y, z - from.z);
    out.play('grapple_hit', { pos: { x, y, z }, delay: distance / 343, volume: 1.35 });
    out.play('grapple_zip', { pos: wrist, delay: .012, volume: .92, pitch: 1.1 - .21 * clamp(distance / M.grappleRange, 0, 1) });
  }

  private followsRain = false;
  /** A live rain simulation can give the position of the actual hit.
   * Otherwise sample an opening over the courier's shoulder. */
  catchRain(): (at: Vec3, radius: number) => void {
    this.followsRain = true;
    return (at, radius) => {
      if (this.hero.st === 'glide') this.tap(at, radius);
    };
  }
  private tap(at: Vec3, radius: number): void {
    this.out.play('umbrella-rain', {
      pos: { x: at.x, y: at.y, z: at.z },
      volume: .73 + .29 * this.canopy.flow, pitch: 1.21 - radius * .41,
    });
  }

  private umbrella(dt: number, cut: boolean, yaw: number): void {
    const { hero, out, canopy } = this;
    if (cut || hero.st !== 'glide') {
      canopy.fold();
      this.rainLeft = .084;
      out.loop('glide', 0);
      return;
    }
    const flex = canopy.open(dt, hero.vel);
    const { x, z } = hero.pos, y = hero.pos.y + 2.58;
    const { flow, load, bow } = canopy;
    // A turn loads the leading edge before the shaft has swung back.
    // Project it on the listener's right, even when looking back at him.
    const sx = hero.vel.x * .076 + canopy.lagX * .32, sz = hero.vel.z * .076 + canopy.lagZ * .32;
    const pan = clamp(sx * Math.cos(yaw) - sz * Math.sin(yaw), -1, 1);
    out.loop('glide', .052 + .312 * flow + .073 * load + .09 * bow, .73 + .412 * flow + .096 * load - .12 * bow, pan);
    if (flex) {
      out.play('umbrella-strain', {
        pos: { x: x - canopy.lagX * .55, y, z: z - canopy.lagZ * .55 },
        volume: .51 + .47 * canopy.snap, pitch: 1.075 - canopy.snap * .179 - .085 * canopy.strike,
      });
    }
    if (!this.followsRain && this.rains && (this.rainLeft -= dt) <= 0) {
      this.rainLeft += (.21 + .257 * Math.random()) / (1 + flow * .37);
      const angle = Math.random() * Math.PI * 2, r = .76 * Math.sqrt(Math.random());
      if (this.rains(x, y, z)) this.tap({ x: x + r * Math.cos(angle), y: y - .26 * r * r, z: z + r * Math.sin(angle) }, r / .76);
    }
  }

  /** Omit feet on a simulation with no rig. Pass null while a film owns the pose. */
  update(dt: number, feet?: FootPlants | null, onStep?: (event: Footfall) => void, wrist?: Vec3, yaw = 0, climb?: Points, fold?: Fold): void {
    const { hero: h, out } = this, load = h.heavy ?? 0, pace = Math.hypot(h.vel.x, h.vel.z), falls = !h.grounded && (h.st === 'move' || h.st === 'dive' || h.st === 'stun' || h.st === 'airdash' || h.st === 'vault');
    const mask = feet ? (feet.L.planted ? 1 : 0) | (feet.R.planted ? 2 : 0) : 3;
    const changed = mask & ~this.planted;
    this.planted = mask;
    const cut = feet === null || (feet && Math.hypot(h.pos.x - this.last.x, h.pos.y - this.last.y, h.pos.z - this.last.z) > 3);
    this.last.x = h.pos.x; this.last.y = h.pos.y; this.last.z = h.pos.z;
    if (cut) { this.top = h.pos.y; this.down = h.grounded; this.settle = 0; this.effort.reset(h); }
    const push = (!h.grounded && this.down && h.st === 'move' && h.vel.y > 3) ||
      (this.was !== h.st && (h.st === 'dodge' || h.st === 'airdash' || h.st === 'vault' || h.st === 'mantle'));
    const hauled = this.was === 'vault';
    if (cut) this.taut = false; else this.cable(wrist);
    if (h.st !== this.was) {
      // Both recorded openings crest 100–120 ms in. The ribs spring
      // out between 154 and 318 ms, after the handle clears his head.
      if (h.st === 'glide') out.play('umbrella_open', { delay: .13 });
      if (this.was === 'glide' && !cut) {
        if (fold) out.play('umbrella-fold', { pos: fold.at });
        else out.play('umbrella_close', { volume: .7 });
      }
      this.was = h.st;
    }
    // The brush of the jacket precedes the wooden click by 120 ms.
    // Follow the actual closing pose so another move cancels the cue.
    const left = cut || !fold ? -1 : fold.left;
    if (this.crook > .12 && left <= .12 && left >= 0 && fold)
      out.play('umbrella-belt', { pos: fold.at });
    this.crook = left;
    // Follow the hilt, not the landing clock. A cut or an interrupted
    // draw cancels the rest. Returning to guard cannot draw it twice.
    const exposed = fold?.exposed;
    if (cut || !fold?.mouth || exposed === undefined) this.steel = -1;
    else if (this.steel >= 0 || exposed <= 0) {
      const { x, y, z } = fold.mouth;
      if (this.steel < .045 && exposed >= .045)
        out.play('jian_slide', { pos: { x, y, z } });
      if (this.steel < 1 && exposed >= 1)
        out.play('jian_free', { pos: { x, y, z } });
      this.steel = Math.max(this.steel, exposed);
    }
    this.settle -= dt;
    // The umbrella takes the long drop. On the first grounded tick,
    // downward velocity has already been replaced by the ground stick.
    // Keep just the last unsupported speed for his knees and soles.
    const sink = !cut && h.grounded && this.sink>.65 ? this.sink : 0;
    this.sink = !cut && !h.grounded && h.st==='glide' ? Math.max(0,-h.vel.y) : 0;
    // He falls from the highest point since he last had hold of something.
    let landing = 0;
    if (falls) this.top = Math.max(this.top, h.pos.y);
    else {
      const drop = sink ? sink*sink/(2*M.gravityDown) : this.top - h.pos.y;
      if (h.grounded && !this.down && (sink || drop > (hauled ? .16 : .4))) {
        landing = drop;
        const hard = drop > HARD || load > .2;
        const level = sink ? .16 + .117*sink : .5 + .12*drop;
        out.play(hard ? 'land_heavy' : 'land', { volume: drop > HARD ? 1 : Math.min(1, level + .4 * load) });
        this.left = .6; this.settle = .11;
      }
      this.top = h.pos.y;
    }
    this.down = h.grounded;
    if (feet && !cut) this.effort.update(dt, h, pace, push, landing);
    const plant = this.climb.plant(h, dt, !!cut, climb?.lead);
    // A boot already in flight still takes his weight when he brakes.
    // Let the carried speed fade during swing, then spend it once on
    // contact. A jump, cut or interrupted step clears both feet.
    const walking = feet && !cut && !plant && h.grounded && h.st === 'move' && this.settle <= 0;
    const side = changed === 1 ? 'L' : changed === 2 ? 'R' : feet && feet.L.y < feet.R.y ? 'L' : 'R';
    const fade = walking && (mask !== 3 || changed) ? Math.exp(-9*dt) : 0;
    const speed = Math.max(pace,this.swing[side]*fade);
    this.swing.L = walking && !feet.L.planted ? Math.max(.72*pace,this.swing.L*fade) : 0;
    this.swing.R = walking && !feet.R.planted ? Math.max(.72*pace,this.swing.R*fade) : 0;
    if (plant && climb?.lead) {
      this.contact({ ...climb.lead, planted: true }, 'R', plant, load, 0, onStep);
      this.settle = .11;
    } else if (feet && !cut && (landing || (changed && walking && speed > .4))) {
      this.contact(feet[side], side, speed, load, landing, onStep, sink);
    }
    this.climb.update(h, dt, !!cut, climb);
    if ((feet === undefined && h.grounded && h.st === 'move' && pace > 1) || (h.st === 'wallrun' && !cut && !climb)) {
      this.left -= pace * dt;
      if (this.left <= 0) { this.left = h.st === 'wallrun' ? 1.3 : lerp(1.1, 2.1, clamp(pace / 9, 0, 1)); out.play(`step_${h.st === 'wallrun' ? 'stone' : underfoot(h, this.rains)}`, { volume: h.st === 'wallrun' ? 0.9 : 0.5 + 0.5 * load, pitch: 1 - 0.22 * load }); }
    }
    const rush = this.taut ? .48 * clamp(Math.hypot(pace, h.vel.y) / M.topSpeed, 0, 1) : falls ? clamp(-h.vel.y / 45, 0, .6) : 0;
    this.wind += (rush - this.wind) * (1 - Math.exp(-(this.taut ? 8 : 4) * dt));
    out.loop('wind', this.wind, 1 + 0.5 * this.wind);
    this.umbrella(dt, !!cut, yaw);
  }
}
