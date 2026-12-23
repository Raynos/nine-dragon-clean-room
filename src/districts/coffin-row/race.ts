// Supper upstairs: from the noodle counter on the lower road to the tea counter on the upper one, and the short way is through three people's homes. The stair in the
// rock is too far round for hot soup. (The homes: climb.ts. Its marks lie on the way that src/kit/rooms/homes.ts climbs.)
import type { DashData, Gate } from '../../life/dash';
import type { RaceAt } from '../../life/race-posts';
import { RISE } from './climb';
import { on, out, TURN } from './where';

/** a mark's middle over the floor he comes to */
const STANDS = 1.1;
type P = { x: number; y: number; z: number };
/** Between the woman with the birdcage and the postman's last letterbox, and so far out that the road lies open before him: nearer to the rock he ran into the first home's wall */
const START = on('low', -82.9, 1.35, .05);
/** The marks: in at the first home's curtain, through the hatch into the second, up the ladder into the third, out on the upper road, and along it to the tea. `wide`: the
 *  hoop's radius; its lanterns stand .28 m further out, and a home is 2.4 m high inside. `turn` (degrees): 0 looks over the gorge, 180 into the homes, 90 along the road to the tea */
export const MARKS: readonly { at: P; r: number; wide: number; turn: number }[] = [
  { at: out(.45, 0, 3.7), r: 1.1, wide: .8, turn: 180 }, { at: out(.3, 2.7, 2.2), r: 1.1, wide: .75, turn: 0 }, { at: out(-.1, 5.32, 3.65), r: 1, wide: .7, turn: 0 },
  { at: out(-.95, RISE, 3.6), r: 1.3, wide: .8, turn: 180 }, { at: on('high', -85, 1), r: 1.5, wide: .8, turn: -90 }, { at: on('high', -79.6, 1.2), r: 1.4, wide: .75, turn: -90 },
];
export const COURSE: DashData = {
  id: 'coffin-row-supper', name: 'Supper upstairs', start: START, facing: Math.PI,
  gates: MARKS.map(({ at, r, wide, turn }): Gate => ({ at: { x: at.x, y: at.y + STANDS, z: at.z }, r, wide, yaw: TURN + turn * Math.PI / 180 })),
  /* (by keys without a fault: 9.5 s) */ medals: { gold: 13, silver: 18, bronze: 28 },
};
export const RACE: RaceAt = { course: COURSE, stands: STANDS, posts: [], /* (nobody wants a lit hoop over his bed all day) */ ahead: 2, by: COURSE.gates.map(() => null), prize: 'step-boots' };
