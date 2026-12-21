import type { Move } from './data';
import { LIFT } from './techniques';

export const COOLDOWNS = ['rise', 'reversal', 'sweep'] as const;
export const TECHNIQUES = [...COOLDOWNS, 'ultimate'] as const;
export type SkillId = typeof TECHNIQUES[number];
export interface Skill {
  id: SkillId; name: string; deed: SkillId; level: number; what: string;
  cooldown: number; move: Move;
}

export const SKILLS: Record<SkillId, Skill> = {
  rise: {
    id: 'rise', name: 'Rising Cut', deed: 'rise', level: 2, cooldown: 6,
    what: 'Draw the blade and lift a group. Tap Cut to follow, then Cut to slam.',
    move: { ...LIFT, id: 'rising cut', wind: 0.16, next: 0.3, reach: 2.9, arc: 145, poise: 3, mul: 2.1, stamina: 0 },
  },
  reversal: {
    id: 'reversal', name: 'Hook Reversal', deed: 'reversal', level: 3, cooldown: 8,
    what: 'Hook past a shield and turn back for a rear cut. Leave room behind the target.',
    move: { id: 'hook reversal', wind: 0.24, active: 0.1, next: 0.44, end: 0.54, commit: [0.1, 0.34],
      reach: 2.25, arc: 170, mul: 1.8, poise: 3, lunge: 4.8, through: 1.2, knock: 0, stop: 6, heavy: true },
  },
  sweep: {
    id: 'sweep', name: 'Lantern Sweep', deed: 'sweep', level: 4, cooldown: 10,
    what: 'Sweep a full circle and knock enemies away. Walls stop the blade.',
    move: { id: 'lantern sweep', wind: 0.28, active: 0.15, next: 0.66, end: 0.8, commit: [0.2, 0.43],
      reach: 3.8, arc: 360, mul: 2.25, poise: 4, lunge: 0, knock: 10, stop: 8, heavy: true },
  },
  ultimate: {
    id: 'ultimate', name: 'Nine Dragons', deed: 'ultimate', level: 5, cooldown: 0,
    what: 'Mix cuts, parries, close dodges, shots and techniques to charge a guard-breaking shockwave.',
    move: { id: 'nine dragons', wind: 0.36, active: 0.16, next: 0.84, end: 1, commit: [0, 0.56],
      reach: 5.6, arc: 360, mul: 4, poise: 8, lunge: 0, knock: 13, stop: 9, heavy: true },
  },
};

/** One credit per action. Three light cuts, a wide swing and ricochet all have the same group limit. */
export class Techniques {
  readonly left = { rise: 0, reversal: 0, sweep: 0 };
  charge = 0;
  queued: SkillId | null = null;
  private until = 0;
  private recent: string[] = [];
  tick(dt: number): void {
    for (const id of COOLDOWNS) this.left[id] = Math.max(0, this.left[id] - dt);
    if ((this.until -= dt) <= 0) this.queued = null;
  }
  ready(id: SkillId, level: number): boolean {
    return level >= SKILLS[id].level && (id === 'ultimate' ? this.charge >= 1 : this.left[id] <= 0);
  }
  queue(id: SkillId, seconds: number): void { this.queued = id; this.until = seconds; }
  spend(id: SkillId): void {
    this.queued = null;
    if (id === 'ultimate') { this.charge = 0; this.recent.length = 0; }
    else this.left[id] = SKILLS[id].cooldown;
  }
  credit(id: string, level: number, amount = 0.13): void {
    if (level < SKILLS.ultimate.level || this.charge >= 1 || this.recent[0] === id) return;
    this.charge = Math.min(1, this.charge + (this.recent.includes(id) ? amount * 0.45 : amount));
    this.recent.unshift(id); this.recent.length = Math.min(3, this.recent.length);
  }
  clear(): void { this.spend('ultimate'); for (const id of COOLDOWNS) this.left[id] = 0; }
}
