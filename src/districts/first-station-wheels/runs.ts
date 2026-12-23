// What moves in the wheels' hall, for whoever sets it (mission 12) and whoever draws it (look.ts, first-station/doors.ts). By itself the wheels go round slowly.
export const RUNS = {
  /** how far each wheel is round (rad), as the fight has it, or by itself */ turns: null as readonly { readonly turn: number }[] | null,
  /** how far the double doors to the supper hall are open, and the back door, 0 to 1 */ open: 0, back: 0,
  /** how far the two handwheels are round, 0 to 1, and how much of the river comes down */ hands: 0, water: 0, /** how hard the pumps shake: 0 they stand, 1 they start */ pumps: 0,
  /** the lamps over the three slots, 0 to 1: an arm of that wheel is on its way */ warns: [0, 0, 0] as [number, number, number],
};
/** as it is when nobody plays in it: before the mission shut, after it open, with the river coming down */
export const rests = (done: boolean): void => { RUNS.turns = null; RUNS.open = RUNS.water = RUNS.hands = done ? 1 : 0; RUNS.back = RUNS.pumps = 0; RUNS.warns.fill(0); };
