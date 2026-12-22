// What Yun and he say on the wall. He may climb as fast as he can: a stretch opens when he is there, and their words come behind him.
// No line is cut off for it, and no question is parted from its answer. Only the roof waits for them, and not for long: what does not fit
// any more is left out, but never what the story comes back to later (MUST). So that comes early, before the small talk.
import type { Game } from '../../../pages/one/types';
import { LINES } from '../../talk/book';
import { isSaid, kept } from '../../talk/lines';
import { readFor } from '../../talk/moving';

export type Stretch = 'carried' | 'burnt' | 'fair' | 'alone';
type Says = Pick<Game, 'said' | 'saying' | 'enter'> & Partial<Pick<Game, 'says'>>;
/** a line, and the one that has to come right behind it */
const PAIRS = [['wall', 'left', 'trains'], ['wall', 'back', 'street'], ['burnt-stair', 'candles', 'names']] as const;
/** what may never be lost, by scene and line: the script marks it itself (`later` in story/lines/m2.json) */
export const MUST: readonly (readonly [string, string])[] = LINES.m2.scenes.filter((s) => ['wall', 'burnt-stair', 'fair', 'ledge'].includes(s.id)).flatMap((s) => kept(s).map((l) => [s.id, l] as const));
/** on the roof at most so long (s), and so much longer if one of those is still to be said */
export const ROOF = 10, MORE = 8;
/** a breath between two scenes (s): shorter than the one between two lines, or the scene that is on would go on first */
const BREATH = 0.2;
/** a line and the breath after it (s), with room for a voice that is slower than whoever reads it */
const lasts = (scene: string, ...lines: string[]): number => LINES.m2.scenes.find((s) => s.id === scene)!.lines.filter(isSaid).filter((l) => lines.includes(l.id)).reduce((sum, l) => sum + 0.6 + 1.1 * readFor(l.text), 0);

export class ClimbWords {
  private on: string | null = null; private readonly been = new Set<Stretch>(); private roof = 0; /** nobody has spoken for so long (s) */ private still = 0;
  /** she says the fifty-eight by themselves: there is no time for the candles */ private lone = false;
  /** he is so fast that she does not say sorry for her question */ private hurry = false;
  constructor(private readonly game: Says, private readonly more = MORE) {}
  /** from the very foot */
  anew(): void { this.on = null; this.been.clear(); this.roof = this.still = 0; this.lone = this.hurry = false; }
  private has(scene: string, line: string): boolean { return this.game.said(scene, line); }
  /** the scene whose words come next */
  private next(at: Stretch): string | null {
    const up = this.roof > 0, begun = this.been.has('carried') || this.has('wall', 'legs');
    if (begun && !up && !this.has('wall', 'trains')) return 'wall';
    if (!this.has('fair', 'fair')) return 'fair';
    if (!this.has('fair', 'sorry') && this.on === 'fair' && !this.hurry) return 'fair';
    if (at === 'alone' && !this.has('ledge', 'there') && (!up || this.on === 'ledge')) return 'ledge';
    if (at !== 'carried' && !this.has('burnt-stair', 'names')) return this.lone ? null : 'burnt-stair';
    return begun && !this.has('wall', 'street') ? 'wall' : null;
  }
  /** a question stands there without its answer */
  private get asked(): boolean { return PAIRS.some(([s, q, a]) => s === this.on && this.has(s, q) && !this.has(s, a)); }
  /** once a tick, on the stretch he is on */
  tick(dt: number, at: Stretch): void {
    const { game } = this; this.been.add(at); this.still = game.saying ? 0 : this.still + dt; if (this.lone && this.still > 1) this.lone = false;
    // (while she asks it, one sees how fast he is)
    if (!this.has('fair', 'fair')) this.hurry = at === 'fair' || at === 'alone';
    // (up there, without the time for both lines about the fire, the one that matters)
    if (this.roof && !game.saying && !this.lone && this.has('fair', 'fair') && !this.has('burnt-stair', 'candles') && !this.has('burnt-stair', 'names') && this.roof + lasts('burnt-stair', 'candles', 'names') > ROOF && game.says) {
      this.lone = true; this.on = null; game.enter(null); game.says('m2/burnt-stair.names'); return;
    }
    const next = this.next(at); if (next !== this.on && (!this.on || this.still >= BREATH) && !this.asked) { this.on = next; if (!next) game.enter(null); }
    // (said every time: after a fall the page has shut the scene)
    if (this.on) game.enter(this.on);
  }
  /** he is up: may the roof's scene begin? */
  ready(dt: number): boolean {
    this.roof += dt; const scene = this.next('alone');
    // (what is said at the foot is not waited for by whoever begins higher up)
    if (MUST.some(([s, l]) => !this.has(s, l) && (s !== 'wall' || scene === s))) return this.roof >= ROOF + this.more;
    if (!scene || this.roof >= ROOF) return !this.game.saying || this.roof >= ROOF + this.more;
    // (nobody begins a line, or a question with its answer, that would be cut off)
    const line = LINES.m2.scenes.find((s) => s.id === scene)!.lines.filter(isSaid).find((l) => !this.has(scene, l.id))!.id, answer = PAIRS.find(([s, q]) => s === scene && q === line)?.[2] ?? '';
    return this.roof + lasts(scene, line, answer) > ROOF && !this.game.saying && !this.asked;
  }
}
