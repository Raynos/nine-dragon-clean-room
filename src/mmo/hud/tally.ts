// What men of one name bring, in one line of the log: nine guards were nine equal lines, and what lay between them was pushed out.
export interface Tally { readonly from: string; men: number; xp: number; coins: number }
/** s without another of that name, and the next one begins a line of his own */
export const APART = 20;
/** the parts of its line: one man as before, "+20 experience  +3 coins  Baton guard"; several by their name first, "Baton guard x7  +140 experience  +21 coins" */
export function tells({ from, men, xp, coins }: Tally): { who: string; xp: string; coins: string; first: boolean } {
  return { who: men > 1 ? `${from} x${men}` : from, xp: `+${xp} experience`, coins: coins ? `+${coins} coins` : '', first: men > 1 };
}

/** what stands over the name of a job, a side story or a mission when it begins or ends */
export function titled(n: { what: 'new' | 'done' | 'failed'; of?: 'mission' | 'story' }): string {
  const word = n.of === 'mission' ? 'Mission' : n.of === 'story' ? 'Story' : 'Contract'; return n.what === 'new' ? `New ${word.toLowerCase()}` : `${word} ${n.what}`;
}
