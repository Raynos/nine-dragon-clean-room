// What he does when somebody is after him, and how often: cuts, thrusts, a parry tapped or held, which way he dodges, the hook, the skills, and what the
// bosses taught him. It only listens and counts. The numbers are true, and they are his: they lie in the hero's own save (parts/habits.ts).
import { COUNTER, WEAPONS } from '../combat/data';
import type { Fight } from '../combat/fight';
import { SKILLS, TECHNIQUES } from '../combat/skills';
import type { MoveEvent } from '../moves/moves';
import type { HabitsSave } from './parts/habits';

/** a parry held for longer than this (s) is one he holds */
export const HOLDS = 0.3;
/** so many of the last things he did are remembered in their order */
const ROW = 12;
/** what a blow of his is called here, by the move's own id. One that isn't in it is a lesson's, and says so itself */
const NAMES = new Map<string, string>([[COUNTER.id, 'counter'], ...TECHNIQUES.map((id): [string, string] => [SKILLS[id].move.id, `skill-${id}`])]);
for (const w of Object.values(WEAPONS)) if (w.kind === 'melee') { for (const m of w.lights) NAMES.set(m.id, m.id.endsWith('thrust') ? 'thrust' : 'cut'); NAMES.set(w.heavy.id, 'heavy'); }

export class Habits {
  /** what the blow that is on its way, or landed last, is called: whoever is hit by it may ask */ blow = 'cut';
  /** the last things he did in a fight, in their order */ readonly row: string[] = []; private ears: ((what: string) => void)[] = [];
  private jumps: number; private dodged = -1; private held = 0; private hung = false; private readonly layers = new WeakSet<object>();
  constructor(private readonly save: HabitsSave, private readonly fight: Fight) {
    this.jumps = fight.hero.jumps;
    fight.on((e) => {
      if (e.type === 'swing') { const name = NAMES.get(e.move); this.blow = name ?? `lesson-${e.move}`; if (name) this.does(name); } else if (e.type === 'guard') this.does('parry');
      else if (e.type === 'yank') this.does('hook'); else if (e.type === 'fire') this.does('shot'); else if (e.type === 'drop_strike') this.does('drop');
    });
  }
  /** hears of each as he does it; what it gives back ends that */
  on(f: (what: string) => void): () => void { this.ears = [...this.ears, f]; return () => { this.ears = this.ears.filter((x) => x !== f); }; }
  private does(what: string): void { if (!this.fight.fighting) return; this.save.did[what] = (this.save.did[what] ?? 0) + 1; this.row.push(what); if (this.row.length > ROW) this.row.shift(); for (const f of this.ears) f(what); }
  /** after the fight's own tick. `parry`: s that button has been down */
  tick(parry = 0): void {
    const { hero, moves } = this.fight;
    // A borrowed lesson gives way to the same school each time. Listen once
    // per layer, and let a temporary one go when its encounter ends.
    if (moves && !this.layers.has(moves) && 'on' in moves) { this.layers.add(moves); (moves as unknown as { on(f: (e: MoveEvent) => void): void }).on((e) => { if (e.type === 'did') this.does(`lesson-${e.id}`); }); }
    if (hero.jumps > this.jumps) this.does('jump'); this.jumps = hero.jumps;
    const d = hero.dodging; if (d >= 0 && (this.dodged < 0 || d < this.dodged)) this.does(`dodge-${this.way()}`); this.dodged = d;
    if (hero.zip && !this.hung) this.does('hook'); this.hung = !!hero.zip;
    if (parry > HOLDS && this.held <= HOLDS) this.does('hold'); this.held = parry;
  }
  /** as he sees it himself, in his own picture */
  private way(): 'left' | 'right' | 'back' | 'forward' {
    const { hero: { vel }, look: { yaw } } = this.fight, s = Math.sin(yaw), c = Math.cos(yaw), right = vel.x * c - vel.z * s, ahead = -(vel.x * s + vel.z * c);
    return Math.abs(right) > Math.abs(ahead) ? (right > 0 ? 'right' : 'left') : ahead > 0 ? 'forward' : 'back';
  }
}
/** what he does most, the first of them most often */
export const most = (save: HabitsSave, n = 3): (readonly [what: string, times: number])[] => Object.entries(save.did).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n);
