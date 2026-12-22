// What he can see of who looks for him: a sign over each guard's head, at the edge of the picture when the guard is outside it, and one
// line that says how it stands and for how long. Reads the chase and changes nothing.
import type { Chase, End } from './chase';
import type { Guard } from './guard';
import './marks.css';

/** where a point is in the picture: 0 to 1 across and down, and whether it lies ahead */
export type Project = (x: number, y: number, z: number) => { x: number; y: number; ahead: boolean };
const LINE: Readonly<Record<string, string>> = { fetched: 'Somebody has gone for the guards', called: 'Guards are on their way', hunt: 'They see you', search: 'They are looking for you', held: 'They have you', behind: 'They walk behind you', fight: '', leaving: '', quiet: '' };
/** what is said for a moment when it is over */
const ENDS: Readonly<Record<End, string>> = { away: 'You lost them', left: 'You are out of their streets', caught: 'You are square with them', tired: 'They let you run', settled: 'It is settled', 'seen off': '' };
/** a guard farther off than this is marked at the edge only when he sees him (m) */
const NEAR = 30;
export class Marks {
  readonly el = document.createElement('div'); private readonly line = document.createElement('p'); private readonly bar = document.createElement('i'); private readonly signs = new Map<Guard, HTMLElement>();
  private over = ''; private since = 0;
  constructor(private readonly chase: Chase) { chase.on((h) => { if (h.type === 'over') { this.over = ENDS[h.how]; this.since = performance.now(); } }); this.el.className = 'guards'; const box = document.createElement('div'); box.className = 'state'; this.line.setAttribute('role', 'status'); box.append(this.line, this.bar); this.el.append(box); }
  draw(project: Project, him: { x: number; y: number; z: number }): void {
    const { chase, signs } = this, quiet = chase.phase === 'leaving' || chase.phase === 'quiet', done = quiet && performance.now() - this.since < 4000 ? this.over : '', text = done || LINE[chase.phase]; this.el.classList.toggle('over', !!done); if (this.line.textContent !== text) this.line.textContent = text;
    this.el.dataset.phase = chase.phase; this.bar.style.transform = `scaleX(${chase.on_ ? chase.gives / chase.patience : 0})`; this.bar.style.opacity = chase.on_ ? '1' : '0';
    for (const g of chase.guards) {
      const cares = chase.on_ || g.sees, far = Math.hypot(g.pos.x - him.x, g.pos.y - him.y, g.pos.z - him.z), p = project(g.pos.x, g.pos.y + 2.05, g.pos.z), inside = p.ahead && p.x > 0.03 && p.x < 0.97 && p.y > 0.05 && p.y < 0.95;
      let s = signs.get(g); if (!cares || (!inside && !g.sees && far > NEAR)) { if (s) s.hidden = true; continue; }
      if (!s) { s = document.createElement('span'); this.el.append(s); signs.set(g, s); } s.hidden = false; s.className = g.sees ? 'sees' : g.sure > 0.15 ? 'nearly' : 'looks'; const word = g.sees ? '!' : '?'; if (s.textContent !== word) s.textContent = word; s.style.setProperty('--sure', String(g.sees ? 1 : g.sure));
      // (behind him it is at the bottom, on the side to turn to)
      let { x, y } = p; if (!inside) { let dx = x - 0.5, dy = y - 0.5; if (!p.ahead) { dx = -dx; dy = Math.abs(dy) + 0.5; } const k = 0.44 / Math.max(Math.abs(dx), Math.abs(dy), 1e-3); x = 0.5 + dx * k; y = 0.5 + dy * k; s.classList.add('edge'); }
      s.style.left = `${x * 100}%`; s.style.top = `${y * 100}%`; s.style.scale = inside ? String(Math.max(0.55, Math.min(1, 9 / far + 0.35))) : '1';
    }
    for (const [g, s] of signs) if (!chase.guards.includes(g)) { s.remove(); signs.delete(g); }
  }
}
