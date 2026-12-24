// The rules of elephant chess, for the game that hangs over the chess yard: a test plays it through and lets no move pass that a player at the board would not.
// A board is 90 letters, file 0 to 8 and rank 0 to 9 (rank * 9 + file). Capitals sit below the river: K general, A guard, E elephant, H horse, R chariot, C cannon, P soldier. A dot is an empty point.
export const START = 'RHEAKAEHR..........C.....C.P.P.P.P.P..................p.p.p.p.p.c.....c..........rheakaehr';
export type Move = readonly [from: number, to: number];
const red = (p: string): boolean => p >= 'A' && p <= 'Z', on = (f: number, r: number): boolean => f >= 0 && f < 9 && r >= 0 && r < 10;
const ORTHO = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const, DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
/** where the piece on `at` may go, if one doesn't ask whether its general is safe after it */
export function reach(b: string, at: number): number[] {
  const p = b[at]!, own = red(p), f = at % 9, r = (at - f) / 9, out: number[] = []; if (p === '.') return out;
  const put = (x: number, y: number): void => { if (on(x, y)) { const q = b[y * 9 + x]!; if (q === '.' || red(q) !== own) out.push(y * 9 + x); } }, home = (y: number): boolean => (own ? y < 5 : y > 4), palace = (x: number, y: number): boolean => x > 2 && x < 6 && (own ? y < 3 : y > 6);
  switch (p.toUpperCase()) {
    case 'K': for (const [i, j] of ORTHO) if (palace(f + i, r + j)) put(f + i, r + j); break;
    case 'A': for (const [i, j] of DIAG) if (palace(f + i, r + j)) put(f + i, r + j); break;
    case 'E': for (const [i, j] of DIAG) if (on(f + 2 * i, r + 2 * j) && home(r + 2 * j) && b[(r + j) * 9 + f + i] === '.') put(f + 2 * i, r + 2 * j); break;
    case 'H': for (const [i, j] of ORTHO) if (on(f + i, r + j) && b[(r + j) * 9 + f + i] === '.') for (const k of [-1, 1]) put(f + 2 * i + (i ? 0 : k), r + 2 * j + (j ? 0 : k)); break;
    case 'P': put(f, r + (own ? 1 : -1)); if (!home(r)) { put(f - 1, r); put(f + 1, r); } break;
    default: for (const [i, j] of ORTHO) { let over = false; for (let x = f + i, y = r + j; on(x, y); x += i, y += j) { const q = b[y * 9 + x]!; if (p.toUpperCase() === 'R') { put(x, y); if (q !== '.') break; } else if (!over) { if (q === '.') put(x, y); else over = true; } else if (q !== '.') { if (red(q) !== own) put(x, y); break; } } }
  }
  return out;
}
export const after = (b: string, [from, to]: Move): string => { const a = [...b]; a[to] = a[from]!; a[from] = '.'; return a.join(''); };
/** is the general of that side under attack, or do both generals see each other */
export function threatened(b: string, isRed: boolean): boolean {
  const k = b.indexOf(isRed ? 'K' : 'k'), other = b.indexOf(isRed ? 'k' : 'K'); if (k < 0) return true;
  if (other >= 0 && k % 9 === other % 9) { let free = true; for (let i = Math.min(k, other) + 9; i < Math.max(k, other); i += 9) if (b[i] !== '.') free = false; if (free) return true; }
  for (let i = 0; i < 90; i++) if (b[i] !== '.' && red(b[i]!) !== isRed && reach(b, i).includes(k)) return true; return false;
}
export const moves = (b: string, isRed: boolean): Move[] => { const all: Move[] = []; for (let i = 0; i < 90; i++) if (b[i] !== '.' && red(b[i]!) === isRed) for (const to of reach(b, i)) if (!threatened(after(b, [i, to]), isRed)) all.push([i, to]); return all; };
