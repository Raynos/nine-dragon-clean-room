import type { Roost } from './flight';

// Surveyed centres of the top tube, with clear air in front of each.
// Keep district building modules out of the city's opening path.
export const roosts: readonly Roost[] = [
  // West side of the light well, across the walkway from the kite stall.
  {name:'dragon-gate', at:{x:-9.01,y:251.202,z:112}, yaw:Math.PI/2,
    depth:7.1, feet:[0,-4.1,-3.25,-2.41,-1.29,.93,1.87,2.68,3.75,4.62]},
  // Between stalls across the road from the darkroom.
  {name:'west-market', at:{x:-215.5574,y:251.302,z:154.2625}, yaw:1.433811,
    depth:6.1, feet:[0,-1.24,-.72,.83,1.61]},
  // Above the bird market's gorge and below the arcade.
  {name:'bird-market', at:{x:189.358,y:125.223,z:208.603}, yaw:-1.543092,
    depth:6.7, feet:[0,-4.37,-2.97,-2.22,-1.54,1.23,2.06]},
  // The high lip on Uncle Sang's street.
  {name:'engine-row', at:{x:-223.23,y:451.212,z:-152.72}, yaw:1.578259,
    depth:6, feet:[0,-6.64,-5.75,-4.32,-3.34,-1.04,.92,1.79]},
];
