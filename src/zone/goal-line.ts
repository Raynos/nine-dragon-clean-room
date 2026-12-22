// The goals on the screen: what to do now, on top, and under it, small and pale, one that stands over the whole story (Quests.says). That one is
// full size only while it is new, for then it is what to do now, and while it lights up. A step that shows none leaves the place empty. After a talk that was skipped, the one line that he must know stands there for a while.
import type { Quests } from './quests';
import './goal-line.css';

/** s that a skipped talk's line stays */
export const STAYS = 7;
const bare = (s: string): string => s.replace(/\.$/, '');

export class GoalLine {
  readonly root = document.createElement('div');
  private was = ''; private readonly lit = new Lit();
  constructor(private readonly quests: Pick<Quests, 'says'>, home: HTMLElement = document.body) { this.root.className = 'goals'; this.root.setAttribute('role', 'status'); home.append(this.root); }
  /** what stands there after a skip. Where it is the goal itself, the goal lights up instead of standing there twice */
  flash(text: string): void { this.lit.set(text); }
  /** once a frame; `hidden`: a talk, a scene or a menu has the screen */
  draw(dt: number, hidden = false): void {
    const { standing, now } = this.quests.says(), rows = lines(standing, now, this.lit.tick(hidden ? 0 : dt, standing, now)), is = `${hidden}|${JSON.stringify(rows)}`;
    if (is === this.was) return;
    this.was = is;
    this.root.hidden = hidden || !rows.length;
    this.root.replaceChildren(...rows.map(({ text, how }) => Object.assign(document.createElement('p'), { textContent: text, className: how })));
  }
}
/** The line of a skipped talk, for as long as it stands. Where it was a goal, it goes when that goal goes */
export class Lit {
  private line = ''; private left = 0; private goal = false;
  set(text: string): void { this.line = bare(text); this.left = STAYS; this.goal = false; }
  tick(dt: number, standing: readonly string[], now: string | null): string {
    const is = [...standing, now ?? ''].some((g) => bare(g) === this.line);
    this.left -= dt;
    if (this.left <= 0 || (this.goal && !is)) this.line = '';
    this.goal ||= is;
    return this.line;
  }
}
export type Row = { text: string; how: 'stands' | 'now' | 'lit' };
/** never the same words twice; what stands over the story comes last */
export function lines(standing: readonly string[], now: string | null, flash: string): Row[] {
  const top = now ? bare(now) : '', old: Row[] = standing.map(bare).filter((text) => text !== top).map((text) => ({ text, how: 'stands' })), rows: Row[] = top ? [{ text: top, how: 'now' }] : [];
  const same = [...rows, ...old].find((r) => r.text === bare(flash));
  if (same) same.how = 'lit'; else if (flash) rows.push({ text: bare(flash), how: 'lit' });
  return [...rows, ...old];
}
