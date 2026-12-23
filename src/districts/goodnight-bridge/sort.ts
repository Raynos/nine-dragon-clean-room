// Balsa or oak: the bridge's own game, without a fight. Eight pieces of the show's furniture stand in the wind of the gap, and nobody has written down which
// are balsa. He strikes the balsa ones, as fast as he can, and lets the oak be. All are painted the same; but when a gust comes through, balsa rocks.
// The rules, and which wood each piece has now. What they look like and how they break is in furniture.ts, the round itself in sort-play.ts.
import type { Medal } from '../../life/rivets';

/** s that a blow on oak costs, and at most so many seconds for each medal. (Reckoned from the gusts, one in about 11 s; not played yet) */
export const WRONG = 8, TIMES: Readonly<Record<Medal, number>> = { bronze: 55, silver: 36, gold: 22 };
export type Wood = 'balsa' | 'oak';
/** half of them balsa, dealt anew */
export function deal(ids: readonly string[], dice: () => number): Map<string, Wood> {
  const all = [...ids]; for (let i = all.length - 1; i > 0; i--) { const k = Math.min(i, Math.floor(dice() * (i + 1))); [all[i], all[k]] = [all[k]!, all[i]!]; }
  return new Map(all.map((id, i) => [id, i < all.length / 2 ? 'balsa' : 'oak']));
}
export class Sort {
  /** s on the clock, what oak has cost and all */ t = 0; wrong = 0; private readonly down = new Set<string>(); readonly of: number;
  constructor(readonly wood: ReadonlyMap<string, Wood>) { this.of = [...wood.values()].filter((w) => w === 'balsa').length; }
  get found(): number { return this.down.size; }
  get over(): boolean { return this.found >= this.of; }
  tick(dt: number): void { if (!this.over) this.t += dt; }
  /** his blade has met this one */
  strikes(id: string): 'breaks' | 'holds' | null { const w = this.wood.get(id); if (!w || this.over || this.down.has(id)) return null; if (w === 'balsa') { this.down.add(id); return 'breaks'; } this.wrong++; this.t += WRONG; return 'holds'; }
}
/** The pieces in the gap as they are now, for the round and for whoever draws them: one for the page */
export const row: { wood: Map<string, Wood>; /** a round is on: what he strikes is told here */ struck: ((id: string) => void) | null; /** all of them whole again; the district sets it while it is there */ mend: (() => void) | null } = { wood: new Map(), struck: null, mend: null };
