// What Yun and he say on the wall. He may climb as fast as he can: a stretch opens when he is there, and their words come behind him in
// order. What belongs to a place (the burnt stair, the ledge) goes before what is still left from below. No line is cut off for it, and
// no question is parted from its answer. Only the roof waits for them, and not for long.
import type { Game } from '../../../pages/one/types';
import { LINES } from '../../talk/book';
import { isSaid } from '../../talk/lines';

export type Stretch = 'carried' | 'burnt' | 'fair' | 'alone';
type Says = Pick<Game, 'said' | 'saying' | 'enter'>;
const SCENE = { carried: 'wall', burnt: 'burnt-stair', fair: 'fair', alone: 'ledge' } as const satisfies Record<Stretch, string>, ORDER = ['carried', 'burnt', 'fair', 'alone'] as const;
/** a line, and the one that has to come right behind it */
const PAIRS = [['wall', 'left', 'trains'], ['wall', 'back', 'street']] as const;
/** on the roof at most so long (s); and from so late on nobody begins another line, or a question with its answer, because it would be cut off */
export const ROOF = 10, LAST = 5, LAST_QUESTION = 2.5;
/** a breath between two scenes (s): shorter than the one between two lines, or the scene that is on would go on first */
const BREATH = 0.2;

const linesOf = (scene: string): string[] => LINES.m2.scenes.find((s) => s.id === scene)!.lines.filter(isSaid).map((l) => l.id);

export class ClimbWords {
  private on: string | null = null; private readonly been = new Set<Stretch>(); private roof = 0; /** nobody has spoken for so long (s) */ private still = 0;
  constructor(private readonly game: Says) {}
  /** from the very foot */
  anew(): void { this.on = null; this.been.clear(); this.roof = this.still = 0; }
  private over(scene: string): boolean { return linesOf(scene).every((l) => this.game.said(scene, l)); }
  /** what is to be said, by scene, the first first: those he has been to in this climb, or has heard a part of before he came back */
  private left(at: Stretch): string[] {
    const till = ORDER.slice(0, ORDER.indexOf(at) + 1).filter((s) => s === at || this.been.has(s) || linesOf(SCENE[s]).some((l) => this.game.said(SCENE[s], l)));
    // (the stair he has passed still goes before the rest from below: the question about the fight comes after the fire)
    const first: readonly Stretch[] = at === 'alone' ? ['alone', 'burnt'] : ['burnt'];
    return [...first.filter((s) => till.includes(s)), ...till.filter((s) => !first.includes(s))].map((s) => SCENE[s]).filter((s) => !this.over(s));
  }
  /** once a tick, on the stretch he is on */
  tick(dt: number, at: Stretch): void {
    this.been.add(at); this.still = this.game.saying ? 0 : this.still + dt; const next = this.left(at)[0] ?? null;
    if (next && next !== this.on && (!this.on || this.still >= BREATH) && !this.asked) this.on = next;
    // (said every time: after a fall the page has shut the scene)
    if (this.on) this.game.enter(this.on);
  }
  /** a question stands there without its answer */
  private get asked(): boolean { return PAIRS.some(([s, q, a]) => s === this.on && this.game.said(s, q) && !this.game.said(s, a)); }
  /** he is up: may the roof's scene begin? */
  ready(dt: number): boolean {
    this.roof += dt; const [scene] = this.left('alone'); if (!scene || this.roof >= ROOF) return true;
    const next = linesOf(scene).find((l) => !this.game.said(scene, l)), late = PAIRS.some(([s, q]) => s === scene && q === next) ? LAST_QUESTION : LAST;
    return this.roof >= late && !this.game.saying && !this.asked;
  }
}
