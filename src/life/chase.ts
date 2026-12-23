// Somebody or something goes the same way beside him, and he has to be first: a basket on a rope, a boy who runs. The rival goes as fast as the next medal
// asks; once he has gold it goes as fast as his own best. The rules only: src/zone/open/chases.ts plays it, and who it is and which way he goes is a
// place's own data.
import type { Object3D } from 'three/webgpu';
import type { Vec } from '../core/hook';
import type { BaseId } from '../game/items';
import type { Clock } from '../zone/clock';
import type { Earner } from '../zone/earn';
import type { Races } from '../zone/parts/races';
import { MEDALS, medalOf, type DashEnd, type Medal } from './dash';
import { settles } from './lamps';

/** the rival in the picture: where it is now, which way it goes (rad) and how fast (m/s); `runs`: false before the start and after the end */
export interface RivalLook { readonly group: Object3D; put(at: Vec, facing: number, speed: number, dt: number, runs: boolean): void; stop(): void }
/** where he has to be: `on` is the place of it on the rival's way (which point of `way`) */
export interface Goal { /** the iron that leads there (its anchor's id): while this is next, it goes before others at hand */ iron?: string; id: string; name: string; at: Vec; r: number; on: number }
export interface ChaseAt {
  id: string; name: string; word: string; start: Vec; facing: number;
  /** what the rival is called in a sentence: 'The basket' */ rival: string;
  /** the way it goes, from corner to corner */ way: readonly Vec[];
  goals: readonly Goal[]; /** at every goal he has to be first, and not only at the last */ each: boolean;
  /** s in which the rival is at the end, for each medal; and so he has to be faster than that */ medals: Readonly<Record<Medal, number>>;
  prize: BaseId; /** `him`: where the player is, for somebody who looks at him */ look(him: () => Vec): Promise<RivalLook>;
  /** not now, something else needs the place: `on`, his side stories and the step each is at; `event`, what goes on in the street (src/zone/people.ts) */ shut?(now: { on: Readonly<Record<string, string>>; event: string | null }): boolean;
}
const OFF = 0.6, apart = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** how far each point of the way is from its beginning (m) */
export const along = (way: readonly Vec[]): number[] => { let m = 0; return way.map((p, i) => (m += i ? apart(p, way[i - 1]!) : 0)); };
/** the medal the rival runs for now; null: he has them all, and it runs his own best */
export const asks = (c: ChaseAt, best: number | undefined): Medal | null => { const has = medalOf(c, best); return MEDALS[has ? MEDALS.indexOf(has) + 1 : 0] ?? null; };

export class Chase {
  t = 0; next = 0; going = false; over: DashEnd | null = null; /** the goal at which the rival was first */ lost: Goal | null = null; readonly splits: number[] = [];
  /** s in which the rival is at the end */ readonly secs: number; private readonly far: readonly number[];
  constructor(readonly at: ChaseAt, private readonly saved: Races, private readonly earner: Earner, private readonly clock: Clock) {
    const best = saved.best[at.id], medal = asks(at, best); this.secs = medal ? at.medals[medal] : best!; this.far = along(at.way);
  }
  get ended(): boolean { return !!this.over || !!this.lost; }
  get goal(): Goal | null { return this.at.goals[this.next] ?? null; }
  /** s until the rival is at that goal, from the start */
  due(g: Goal): number { return this.secs * this.far[g.on]! / this.far.at(-1)!; }
  /** s he has left until it is where he has to be */
  get ahead(): number { const g = this.goal; return g ? this.due(g) - this.t : 0; }
  /** where the rival is, and which way it goes */
  rival(t = this.t): { at: Vec; facing: number } {
    const { far, at: { way } } = this, s = Math.min(1, Math.max(0, t / this.secs)) * far.at(-1)!, i = Math.min(way.length - 2, Math.max(0, far.findIndex((m) => m > s) - 1 + (s >= far.at(-1)! ? way.length : 0))), a = way[i]!, b = way[i + 1]!, k = Math.min(1, (s - far[i]!) / Math.max(1e-6, far[i + 1]! - far[i]!));
    return { at: { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }, facing: Math.atan2(b.x - a.x, b.z - a.z) };
  }
  /** 'goal': he has just come to one, first */
  tick(dt: number, feet: Vec): 'goal' | null {
    if (this.ended) return null; const { at } = this; if (!this.going) { if (apart(feet, at.start) < OFF) return null; this.going = true; }
    this.t += dt; const g = this.goal!, last = this.next === at.goals.length - 1;
    if (Math.abs(feet.y - g.at.y) < 1.5 && Math.hypot(feet.x - g.at.x, feet.z - g.at.z) <= g.r) { this.splits.push(this.t); this.next++; if (last) this.over = settles(at, this.t, this.splits, this.saved, this.earner, this.clock.day()); return 'goal'; }
    // (only the end counts: then he has lost once the rival is there, wherever he is himself)
    if (at.each || last ? this.t > this.due(g) : this.t > this.secs) this.lost = at.each ? g : at.goals.at(-1)!; return null;
  }
}
