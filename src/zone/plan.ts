// How much there is, in every band of levels: part 3.2 of docs/research/v2-for-real/plan/zone.md. The shares in
// districts/ add up to this, and the pay is checked against it.
export const BANDS = [[1, 3], [4, 6], [7, 9], [10, 12], [13, 15], [16, 18], [19, 20]] as const;
export const COUNTS = {
  shares: [5, 3, 3, 3, 3, 4, 3],
  missions: [3, 3, 3, 3, 3, 3, 2],
  sides: [4, 4, 4, 4, 5, 5, 4],
  jobs: [12, 7, 7, 7, 14, 12, 8],
  // (the start square has no boss of its own)
  heads: [4, 3, 3, 3, 4, 4, 3],
  camps: [12, 10, 11, 11, 19, 19, 16],
  groups: [8, 6, 6, 6, 11, 10, 8],
  elites: [2, 2, 2, 3, 4, 4, 4],
  rares: [2, 2, 2, 2, 2, 2, 2],
  events: [1, 1, 1, 1, 1, 1, 1],
} as const;
/** foes standing, by the plan's count of 395 in 98 camps and 115 in 55 groups */
export const IN_CAMP = 4, IN_GROUP = 2;
export const bandOf = (level: number): number => BANDS.findIndex(([, to]) => level <= to);
