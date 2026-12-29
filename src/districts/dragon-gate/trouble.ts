// Dragon Gate Square is his home: nobody fights there. Now and then a pickpocket runs down the west lane, between the stalls and the railing.
import { gateAt } from '../../zone/neighbourhood/dragon-gate/day';
import { passer, type TroubleAt } from '../../zone/open/trouble';

/** the lane's middle from north to south. Its free width is 2 m; whoever walks there with crates keeps to the stalls' side */
export const trouble: TroubleAt = {
  chase: (scene, thief) => gateAt(scene)?.thiefAt(thief),
  from: { x: -11.5, z: 99.5, yaw: 0 }, spots: [], ends: [0.5, 47], floor: () => 250, half: 1, man: passer(1507, [0.1, 0.11, 0.08], 48), thief: passer(1512, [0.12, 0.05, 0.05], 19) };
