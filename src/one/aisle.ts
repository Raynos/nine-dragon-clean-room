// The passengers enter as little groups. After Tao gives Zhen's name the
// conversations at the back of the car dry up. Nobody has to step yet.
import { Vector3 } from 'three/webgpu';
import type { Vec } from '../core/hook';
import { hash2 } from '../core/rng';
import type { FacePose } from '../hero/anim/face';

// A number is another seat. Friends and family watch each other too.
type Target = 'young' | 'pail' | 'tao' | 'sword' | 'chief' | 'bag' | 'window' | number | null;
/** Ho greets Tao, offers the bucket, Tao answers, the sergeant speaks,
 * and the passengers recognise Tao. */
export type Glances = readonly [Target, Target, Target, Target, Target];
interface Rider { who: { kind?: string }; pos: Vec; seat?: number; look: Vec | null; gaze?: Vec | null; expression?: FacePose | null }

// Face eases in and out of these. Times start when each rider turns,
// after the stagger below. Leave long holds to the ordinary idle pose.
const smile = { smileL: .49, smileR: .20, squint: .24, browUpL: .17 };
const amused = { smileL: .14, smileR: .31, squint: .14, browUpR: .21 };
const startled = { browUp: .39, wideEyes: .36, jaw: .09 };
const worried = { browSad: .41, jaw: .066, wideEyes: .12 };
const careful = { browSad: .18, press: .32, squint: .08 };
const listens = { browUpL: .26, browUpR: .13, jaw: .042 };
const bird = { smile: .27, squint: .11, browUp: .17 };
function reaction(i: number, cue: number, t: number, canary: boolean): FacePose | null {
  if (canary) return bird;
  if (cue === 1 && t < 2.3 && i === 7) return listens;
  if (cue === 2) {
    // She checks his response before letting the joke show.
    if (i === 6 && t > .37 && t < 1.55) return smile;
    if (i === 7 && t > .78 && t < 1.68) return amused;
    if (i === 0 && t > .54 && t < 1.57) return careful;
  }
  if (cue === 3 && t < .8) {
    if (i === 6 || i === 11) return startled;
    if (i === 7 || i === 8) return listens;
  }
  if (cue === 4) {
    // At the name the porter looks back at Tao. The shopper takes longer.
    if (i === 6 && t < 2.15) return listens;
    if (i === 7 && t < 3.14) return worried;
    if ((i === 0 || i === 13) && t < 2.61) return careful;
  }
  return null;
}

export class Aisle {
  readonly young = new Vector3(0, 1.58, 1.9);
  readonly chief = new Vector3(-1.15, 1.81, .9);
  readonly pail = new Vector3(.32, 1.29, 2.5);
  private readonly tao = new Vector3();
  private readonly sword = new Vector3();
  private readonly bag = new Vector3(-.72, .72, -1.85);
  private readonly window = new Vector3(4, 1.78, -2);
  private readonly faces: Vec[];
  private readonly at: number[];
  private line: string | null = null;
  private since = 0;
  private offered = false;
  get waiting(): number | null { return this.line === 'evening' ? this.since : null; }
  get quiet(): boolean { return this.line === 'other' && this.since > .38; }
  get officer(): number | null { return this.line === 'other' ? this.since : null; }
  get reply(): number | null { return this.line === 'fit' ? this.since : null; }
  canary?: Vec;

  constructor(people: readonly Rider[]) {
    this.faces = people.map(p => ({ ...p.pos, y: p.seat ? 1.18 : p.who.kind === 'child' ? 1.03 : 1.52 }));
    this.at = people.map(() => 0);
  }

  hear(line: string | null, dt: number, spoken: number, hero: Vec): void {
    if (line !== this.line) { this.line = line; this.since = 0; this.offered = false; }
    this.since += dt;
    this.offered ||= spoken > .57 || this.since > 1.72;
    this.tao.set(hero.x, hero.y + 1.5, hero.z);
    this.sword.set(hero.x - .25, hero.y + .85, hero.z - .12);
  }

  /** Start with a dart of the eyes. The head follows a fraction later.
   * The target stays attached to the moving hand or face between cues. */
  direct(p: Rider, i: number, dt: number, row: Glances): boolean {
    if (!this.line) return false;
    const time = this.since - .10 - .44 * hash2(i, 63);
    if (time < 0) return true;
    const cue = this.line === 'evening' ? (this.offered && time > 1.38 ? 1 : 0)
      : this.line === 'fit' ? 2 : time > 1.28 + .33 * hash2(i, 53) ? 4 : 3;
    const looksUp = i === 0 && this.quiet && this.since > .55 && this.since < 1.13 && this.canary;
    p.expression = reaction(i, cue, time, !!looksUp);
    const aim = row[cue], target = looksUp || (typeof aim === 'number' ? this.faces[aim]! : aim ? this[aim] : null);
    if (p.gaze !== target) { p.gaze = target; this.at[i] = .07 + .07 * hash2(i, 26); }
    else if ((this.at[i] -= dt) <= 0) p.look = target;
    return true;
  }
}
