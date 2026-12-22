// The goals on the screen: the one that stands over the story, at the top, and under it what to do now (Quests.says). A step that
// shows none leaves the place empty. After a talk that was skipped, the one line that he must know stands there for a while.
import type { Quests } from './quests';
import './goal-line.css';

/** s that a skipped talk's line stays */
export const STAYS = 7;
const bare = (s: string): string => s.replace(/\.$/, '');

export class GoalLine {
  readonly root = document.createElement('div');
  private was = ''; private line = ''; private left = 0;
  constructor(private readonly quests: Pick<Quests, 'says'>, home: HTMLElement = document.body) { this.root.className = 'goals'; this.root.setAttribute('role', 'status'); home.append(this.root); }
  /** what stands there after a skip. Where it is the goal itself, the goal lights up instead of standing there twice */
  flash(text: string): void { this.line = bare(text); this.left = STAYS; }
  /** once a frame; `hidden`: a talk, a scene or a menu has the screen */
  draw(dt: number, hidden = false): void {
    if (!hidden) this.left -= dt;
    if (this.left <= 0) this.line = '';
    const { standing, now } = this.quests.says(), rows = lines(standing, now, this.line), is = `${hidden}|${JSON.stringify(rows)}`;
    if (is === this.was) return;
    this.was = is;
    this.root.hidden = hidden || !rows.length;
    this.root.replaceChildren(...rows.map(({ text, how }) => Object.assign(document.createElement('p'), { textContent: text, className: how })));
  }
}
export type Row = { text: string; how: 'stands' | 'now' | 'lit' };
/** never the same words twice */
export function lines(standing: readonly string[], now: string | null, flash: string): Row[] {
  const rows: Row[] = standing.map((text) => ({ text: bare(text), how: 'stands' }));
  if (now && !rows.some((r) => r.text === bare(now))) rows.push({ text: bare(now), how: 'now' });
  const same = rows.find((r) => r.text === bare(flash));
  if (same) same.how = 'lit'; else if (flash) rows.push({ text: bare(flash), how: 'lit' });
  return rows;
}
