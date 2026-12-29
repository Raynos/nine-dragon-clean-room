// The green door leads to the public stair. The iron door inside the lane
// belongs to the goods lift. None of the meal rounds needs a ride upstairs.
import type { Vec } from '../../../core/hook';
import { on } from '../../../districts/east-bridge/plan';
import { A, DOOR, HATCH, LANE, RAFT, ROCK, Y } from '../../../districts/four-towers/plan';
import { FIRST, spots, work } from '../../../districts/linen-walk/site';
import { MARKET } from '../../../districts/mill-roofs/plan';

const road = (x: number, z: number, y = Y): Vec => ({ x, y: y + .05, z });
const rail = (x: number, z: number) => road(x, z, FIRST);
const bridge = (s: number, a: number) => {
  const [x, y, z] = on(s, a, .05);
  return { x, y, z };
};
export const stops = {
  ...spots,
  hatch: road(HATCH.x - 1.16, LANE.z0 + 1.3, ROCK),
  gate: road(DOOR.x - 1.48, DOOR.z + .82),
  water: road(130.94, -126.06),
  hall: road(136.34, A.z, RAFT),
  book: road(137.87, LANE.z0 + 1.23, ROCK),
  turn: road(132.46, -157.12),
  cut: work[4]!.at, back: work[4]!.back!, north: rail(112.44, -207.6),
  pass: work[41]!.at, front: work[41]!.door,
  supper: rail(115.77, -201.42),
  near: work[0]!.at, side: work[0]!.back!, south: rail(112.44, -193.4), fold: work[45]!.at,
  lead: rail(124.47, -188.77), drape: rail(124.41, -176.58),
  sills: rail(109.24, -215.28),
  mark: road(130.6, -122.04), bowl: road(134.15, -135.52), spoon: road(134.08, -148.95),
  pot: road(145.68, -139.44, ROCK), rack: road(137.12, -138.4, ROCK),
  whisper: bridge(90, -1.99), eaves: bridge(61.7, -3.37), reply: bridge(8.1, -1.84),
  reel: road(146.9, -151.84, MARKET.y), cord: road(135.25, -189.05, 335.66),
  hem: road(134.7, -186.44, 335.66), tag: road(134.9, -183.41, 335.66),
  pane: road(159.5, -110.4, A.ball - .02),
} satisfies Record<string, Vec>;
export type Stop = keyof typeof stops;
