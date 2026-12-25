// How many helpers (workers) may be alive at once. A computer has as many as there is work for: up to 17 while the city loaded, 25 December 2026. Each has a script, lists and a heap of its own, and on
// a phone that was 320 MB at the very moment when all else was largest too. So there they take turns: one at a time, whoever is needed most goes first, and each goes as soon as its work is done.
// Beside them only stand, on a phone: two decoders of pictures (src/draw/idle.ts), one who makes heads (src/town/tailoring.ts), one for the light (src/look/light/light.ts).
//
//   const gives = takesTurn(RANKS.shapes, () => { ... open it ... });      // at once on a computer. On a phone when it is its turn
//   gives();                                                               // it has gone, or is no longer wanted. Whoever forgets this stops all the others

/** set by the page before anything loads */
export const HANDS = { phone: false };
/** the lower goes first */
export const RANKS = { shapes: 0, people: 1, sounds: 2, tiles: 3, music: 4 } as const;
interface Wants { rank: number; go(): void }
let on: Wants | null = null; const waits: Wants[] = [];
const next = (): void => { if (on || !waits.length) return; let best = 0; for (const [i, w] of waits.entries()) if (w.rank < waits[best]!.rank) best = i; on = waits.splice(best, 1)[0]!; on.go(); };
export function takesTurn(rank: number, go: () => void): () => void {
  if (!HANDS.phone) { go(); return () => undefined; } const me: Wants = { rank, go }; waits.push(me); next();
  return () => { const i = waits.indexOf(me); if (i >= 0) { waits.splice(i, 1); return; } if (on === me) { on = null; next(); } };
}
/** does somebody wait who should go before this one? Whoever has long work asks between two pieces of it */
export const isWanted = (rank: number): boolean => waits.some((w) => w.rank < rank);
