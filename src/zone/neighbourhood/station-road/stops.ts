// Public approaches. The station queue stands east of Kai. The rail is
// free of the race marshal, the view and both occupied benches.
import { pastry } from '../../../districts/moon-yard/site';

const road = (x: number, z: number) => ({x,y:250.17,z});
export const stops = {
  kai: road(182.094,13.488), clock: road(177.669,4.459),
  paste: road(187.158,24.72), hands: road(208.963,92.057),
  crossing: road(216.33,161.91), tin: pastry.approach,
  steps: road(187.8,11.7), jamb: {x:191.34,y:251.43,z:12.32},
  back: {x:197.3,y:251.43,z:11.96},
  queue: road(184.72,21.84), point: road(181.65,21.1),
  hook: road(187.3,23.2), punch: {x:187.76,y:259.62,z:18.73},
  seats: road(182.802,16.909), stair: road(92.9,-102.629),
  reply: {x:71.792,y:215.13,z:-165.472},
  hatch: {x:196.32,y:250.08,z:133.209},
};
