/** The level of the last mission he can play so far (tests/zone/reach.test.ts holds it to SEEN in pages/one/missions.ts) */
export const STORY = 7;
/** a place above what the story reaches is felt as a danger, and can still be won: so many levels above him at the most */
export const OVER = 3;
/** The level its people have for him in a place that keeps its own (`fixed`). As written, once the main story leads that high; until then nobody there is more than `OVER` above him */
export const metAt = (written: number, his: number, story: number = STORY): number => (story >= written ? written : Math.min(written, his + OVER));
