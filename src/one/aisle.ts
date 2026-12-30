// The passengers enter as little groups. After Tao gives Zhen's name the
// conversations at the back of the car dry up. Nobody has to step yet.
import { Vector3 } from 'three/webgpu';
import type { Vec } from '../core/hook';
import { hash2 } from '../core/rng';

type Target = 'young' | 'pail' | 'tao' | 'sword' | 'chief' | 'bag' | 'window' | 'other' | null;
type Glances = readonly [Target, Target, Target, Target, Target];

// In seat order (CAR in crowds.ts). Ho greets him, offers the bucket,
// Tao answers, the sergeant speaks, then the whole car recognises Tao.
const RIDERS: readonly Glances[] = [
  ['young', 'pail', 'sword', 'chief', 'tao'], // the old woman later points out the hatch
  [null, 'other', 'young', 'chief', 'tao'],
  ['other', 'pail', 'tao', 'chief', 'chief'],
  [null, null, 'tao', 'tao', 'tao'],
  ['young', 'pail', 'sword', 'chief', 'tao'],
  ['tao', 'tao', 'sword', 'tao', 'tao'],
  ['other', 'pail', 'tao', 'chief', 'tao'], // with the pack
  ['bag', 'pail', 'other', 'chief', 'tao'], // with the shopping bag
  ['window', 'window', 'young', 'chief', 'tao'],
  ['young', 'other', 'tao', 'tao', 'chief'],
  ['window', 'window', 'window', 'chief', 'tao'],
  ['other', 'other', 'other', 'chief', 'tao'], // still talking at the far end
  ['other', 'other', 'young', 'other', 'chief'],
  ['young', 'pail', 'sword', 'chief', 'tao'],
  ['tao', 'young', 'tao', 'chief', 'tao'],
  ['other', 'pail', 'tao', 'other', 'tao'],
  ['other', 'pail', 'sword', 'chief', 'tao'], // the child and the adult on the bench
  [null, 'young', 'tao', 'chief', 'tao'],
];
const PAIR = [0, 2, 1, 3, 4, 5, 7, 6, 8, 0, 10, 12, 11, 13, 14, 16, 15, 17];

interface Rider { pos: Vec; seat?: number; look: Vec | null; gaze?: Vec | null }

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
  get quiet(): boolean { return this.line === 'other' && this.since > .38; }

  constructor(people: readonly Rider[]) {
    this.faces = people.map((p, i) => ({ ...p.pos, y: p.seat ? 1.18 : i === 16 ? 1.03 : 1.52 }));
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
  direct(p: Rider, i: number, dt: number): boolean {
    const row = RIDERS[i];
    if (!row || !this.line) return false;
    const time = this.since - .10 - .44 * hash2(i, 63);
    if (time < 0) return true;
    const cue = this.line === 'evening' ? (this.offered && time > 1.38 ? 1 : 0)
      : this.line === 'fit' ? 2 : time > 1.28 + .33 * hash2(i, 53) ? 4 : 3;
    const aim = row[cue], target = aim === 'other' ? this.faces[PAIR[i]!]! : aim ? this[aim] : null;
    if (p.gaze !== target) { p.gaze = target; this.at[i] = .07 + .07 * hash2(i, 26); }
    else if ((this.at[i] -= dt) <= 0) p.look = target;
    return true;
  }
}
