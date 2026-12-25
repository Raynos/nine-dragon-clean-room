// What men of one name bring, in one line of the log: nine guards were nine equal lines, and what lay between them was pushed out.
export interface Tally { readonly from: string; men: number; xp: number; coins: number }
/** s without another of that name, and the next one begins a line of his own */
export const APART = 20;
/** One more line of that name: another man, or the same one paid twice. A head is paid as a strong man and then as what he is, and there is one of him only: it said 'Tsang x2' */
export const adds = (t: Tally, xp: number, bosses: readonly (string | undefined)[]): void => { if (!bosses.includes(t.from)) t.men++; t.xp += xp; };
/** the parts of its line: one man as before, "+20 experience  +3 coins  Baton guard"; several by their name first, "Baton guard x7  +140 experience  +21 coins" */
export function tells({ from, men, xp, coins }: Tally): { who: string; xp: string; coins: string; first: boolean } {
  return { who: men > 1 ? `${from} x${men}` : from, xp: `+${xp} experience`, coins: coins ? `+${coins} coins` : '', first: men > 1 };
}

/** what stands over the name of a job, a side story or a mission when it begins or ends */
export function titled(n: { what: 'new' | 'done' | 'failed' | 'rests'; of?: 'mission' | 'story' }): string {
  /* (its next part waits for a mission: "Story done" stood over it, and it had only begun) */ if (n.what === 'rests') return 'Goes on later';
  const word = n.of === 'mission' ? 'Mission' : n.of === 'story' ? 'Story' : 'Contract'; return n.what === 'new' ? `New ${word.toLowerCase()}` : `${word} ${n.what}`;
}
/** Under the name of a side story that is over, or rests: the one the arrow goes on to, and how far it is; or how many he could begin now. (After each one only the main quest was left in the tracker,
 *  and that others waited stood in the log alone). `key` opens the log; none on glass */
export function others(n: { what: string; of?: string }, quests: readonly { kind: string; state: string }[], key: string, next: { name: string; far: number } | null = null): string | null {
  if (n.of !== 'story' || (n.what !== 'done' && n.what !== 'rests')) return null; if (next) return `Next: ${next.name}, ${next.far} m. Main quest${key ? `: ${key}` : ' in the log'}`;
  const all = quests.filter((q) => q.kind === 'side' && q.state === 'new').length; return all ? `${all} more ${all === 1 ? 'story' : 'stories'} in the log${key ? `: ${key}` : ''}` : null;
}
