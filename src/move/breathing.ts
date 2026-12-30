import { clamp, lerp, smooth } from '../core/rng';

/** One respiratory cycle for the torso, face, eyes and close sounds.
 * Rise is the chest's position, −1 to 1. Flow is positive on the
 * intake and negative on the release. Both turn smoothly at the ends. */
export interface Breath {
  readonly rise: number;
  readonly flow: number;
  readonly effort: number;
}

export class Breathing implements Breath {
  rise = 0;
  flow = 0;
  effort = 0;
  private time = 0;
  private mix = 0;
  private next = 0;
  private span = 0;
  private filling = false;

  reset(): void {
    this.rise = this.flow = this.effort = 0;
    this.time = this.mix = this.next = this.span = 0;
    this.filling = false;
  }

  step(dt: number, demand: number, push: boolean): 'in' | 'out' | null {
    const want = clamp(demand,0,1);
    this.effort += (want-this.effort)*(1-Math.exp(-dt/(want>this.effort ? 4.3 : 5.4)));
    if (push) this.effort = Math.min(1,this.effort+.08);
    this.time += dt;
    this.next -= dt;
    let cue: 'in' | 'out' | null = null;
    if (this.next<=0) {
      // Always finish the exhale. Keep the unused fraction of a frame
      // so the sound and the motion don't drift after a long run.
      if (this.filling || this.effort>=.29) {
        this.filling = !this.filling;
        this.span = (2.59 - 1.22*this.effort)*(this.filling ? .41 : .59);
        this.next += this.span;
        cue = this.filling ? 'in' : 'out';
      } else this.next = 0;
    }
    const quiet = Math.sin(1.7*this.time);
    this.mix = clamp(this.mix + dt*(this.next>0 ? 4 : -2),0,1);
    const weight = smooth(0,1,this.mix);
    const phase = this.span ? Math.PI*clamp(this.next/this.span,0,1) : 0;
    const sign = this.filling ? 1 : -1;
    this.rise = lerp(quiet,sign*Math.cos(phase),weight);
    this.flow = sign*Math.sin(phase)*weight;
    return cue;
  }
}
