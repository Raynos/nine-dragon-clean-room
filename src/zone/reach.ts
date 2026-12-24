/** Up to this level a place that keeps its own meets him as written. It is 7 since seven missions could be played, and stays so while they open anew one by one in the city; it may
 *  never be below the last one that is open (INSIDE in pages/one/missions.ts; tests/zone/reach.test.ts) */
export const STORY = 13;
/** a place above what the story reaches is felt as a danger, and can still be won: so many levels above him at the most */
export const OVER = 3;
/** The level its people have for him in a place that keeps its own (`fixed`). As written, once the main story leads that high; until then nobody there is more than `OVER` above him */
export const metAt = (written: number, his: number, story: number = STORY): number => (story >= written ? written : Math.min(written, his + OVER));
/** everywhere else gangs come down to his level. But one written at least `gap` levels above him stays one above, so that a high district can be felt: two were too many (the slower player lost one fight in three).
 *  A gang with an elite in it stays at his level, unless it is `hard`: one level more was too much for both players.
 *  Not for a beginner, and so nowhere in the districts of the first three missions */
export const BITE = { his: 4, gap: 3 } as const;
export const bites = (written: number, his: number): boolean => his >= BITE.his && written - his >= BITE.gap;
/** the level such a gang has for him. One that is `hard` (Camp) is one above him anyway */
export const matched = (written: number, his: number, hard = false, elite = false): number => Math.min(written, his + (hard || (!elite && bites(written, his)) ? 1 : 0));
