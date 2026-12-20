// Plan for the laundry derrick above the Goods Yard. As with the street,
// all named places use metres relative to Dragon Gate Square.
import type { Mover } from '../../actors/mover';
import type { Anchor } from '../../core/hook';
import type { Ride, RideSpec } from '../../core/rides';
import { PIGEON_ARCADE, STREET } from '../../look/street-plan';
import { SQUARE_Y, world } from '../../ground/atlas';
import { awning, line, pendant, supper, tree, X, Z } from './streets';
import type { Build, P3 } from '../build';

export const RACK = {
  id: 'laundry-rack',
  hookId: 'rack-ring',
  ring: [-1.66, 2.97, 1.86],
  stops: ['Goods Yard', 'Pigeon Roofs'],
  practice: [-90.5, 0, -46.4],
  timed: [-90.5, 0, -44.6],
  crank: [-90, 0, -41],
  low: [-86.5, 0.12, -48.5],
  high: [-79.3, 14, -40],
  landing: [-79.3, 14, -36.8],
  radio: [-88, 14, -32],
  ladder: [-83, 14, -37],
  foot: [-83, 0, -39.2],
} as const;
const pos = ([x, y, z]: P3) => ({ x, y: SQUARE_Y + y, z });

export function rackRide(): RideSpec & { hoist: P3 } {
  const [a, b] = [pos(RACK.low), pos(RACK.high)];
  // Run out from under the end of the stair gallery before rising past
  // its parapet, then arrive level with the radio terrace.
  return {
    id: RACK.id, hoist: RACK.ring, kind: 'lift', corners: [
      a, pos([-84, 6, -48.5]), pos([-80.7, 11.4, -45.15]), b,
    ], radius: 1.5,
    stops: [{ id: RACK.stops[0], at: a, doors: [0] }, { id: RACK.stops[1], at: b, doors: [1] }],
    car: {
      hx: 1.6, hz: 1.8,
      boxes: [
        { x: 0, y: -0.11, z: 0, hx: 1.6, hy: 0.11, hz: 1.8 },
        { x: 0, y: 0.47, z: -1.75, hx: 1.6, hy: 0.47, hz: 0.05 },
        { x: 1.55, y: 0.47, z: 0, hx: 0.05, hy: 0.47, hz: 1.8 },
      ],
      doors: [
        { x: -1.55, y: 0.47, z: 0, hx: 0.05, hy: 0.47, hz: 1.8 },
        { x: 0, y: 0.47, z: 1.75, hx: 1.6, hy: 0.47, hz: 0.05 },
      ],
    },
  };
}

// A live target for both the pull and its final vault. Register this after
// combat has installed its own targets so both feed the normal aim picker.
export function rackHook(hero: Mover, ride: Ride): Anchor {
  const car = ride.cars[0], other = hero.moreHooks;
  const [dx, dy, dz] = RACK.ring;
  const hold: Anchor = {
    id: RACK.hookId,
    get x() { return car.pose.x + dx; },
    get y() { return car.pose.y + dy; },
    get z() { return car.pose.z + dz; },
    land: {
      get x() { return car.pose.x - 0.21; },
      get y() { return car.pose.y; },
      get z() { return car.pose.z + 0.25; },
    },
  };
  hero.moreHooks = (eye) => {
    const prior = other(eye);
    return ride.aboard === null && eye.x > -96 && eye.x < -70 && eye.z > -58 && eye.z < -32
      ? [...prior, hold] : prior;
  };
  return hold;
}

// Two elevated fighting positions. Both have a three-metre-deep
// landing and a usable passage underneath. The front faces the fight.
export const LOFTS = [
  { id: 'yard-deck', x: -81.6, y: 0, z: -54.22, top: 4, reach: 1 },
  { id: 'pigeon-loft', x: -82.5, y: 14, z: -23.77, top: 17, reach: -1 },
] as const;

export const FREIGHT = [
  [-90.58, 0, -54.45, 2], [-89.27, 0, -54.43, 1],
  [-90.61, 0, -38.78, 1], [-77.17, 0, -54.82, 2],
  [-75.78, 0, -54.79, 1], [-89.04, 14, -23.76, 2],
  [-87.75, 14, -23.79, 1], [-73.25, 14, -23.22, 1],
] as const;

export function goodsYard(b: Build) {
  // The far side of each pier stays off the centreline of the roof
  // passage. Its face includes the projecting sill below Shan's towel.
  const { start, piers, depth, span, floors, height } = PIGEON_ARCADE;
  const base=SQUARE_Y+STREET.top;
  for (const z of piers) b.box('metal', [start-.4,start+depth], [base,base+floors*height],
    [z-span/2,z+span/2], { ghost:true });
  // The pigeon shutters sit under the roof landing.
  b.screen([-85.87, -79.13], [SQUARE_Y + 14, SQUARE_Y + 16.56], [-23.47, -22.29]);
  // Real guards keep a walking player out of both moving mechanisms.
  b.box('metal', [-92, -90.96], [SQUARE_Y, SQUARE_Y + 3.6], [-42.95, -39.05], { ghost: true });
  b.box('metal', [-76.08, -74.42], [SQUARE_Y, SQUARE_Y + 20.67], [-48.51, -46.79], { ghost: true });
  b.box('wood', [-91.99, -91.63], [SQUARE_Y, SQUARE_Y + 3.14], [-47.53, -43.47], { ghost: true });
  for (const { id, x, z, y, top, reach } of LOFTS) {
    b.box('wood', [x - 4.16, x + 4.16], [SQUARE_Y + top - 0.26, SQUARE_Y + top], [z - 1.57, z + 1.57], { ghost: true });
    // The offset shoulder can miss a thin corner while a sightline
    // to the Courier's head cuts across it. Allow for the projecting eye.
    b.screen([x - 4.25, x + 4.25], [SQUARE_Y + top - .34, SQUARE_Y + top + .08],
      [z - reach * 1.62, z + reach * 1.824], true);
    if (id === 'pigeon-loft') {
      // Lower the camera pivot by the shutters and let the boom rise out
      // under the lip. A flat stop here can pin a high shoulder to the
      // back of the hat. Keep the real platform, hook and perches as drawn.
      const angle=.335, y0=SQUARE_Y+top-.775;
      b.box('metal',[x-3.575,x+3.575],[y0,y0+.256],[z-1.725,z+.265],{
        soft:true,ghost:true,veil:'fixed',
        rot:{ x:Math.sin(angle/2), y:0, z:0, w:Math.cos(angle/2) },
      });
    }
    for (const d of [-1, 1]) b.screen([x + d * 3.63, x + d * 4.28], [SQUARE_Y + top - .34, SQUARE_Y + top + .08],
      [z + reach * 1.69, z + reach * 2.15], true);
    for (const d of [-1, 1]) for (const t of [-1, 1]) {
      const px = x + d * 3.94, pz = z + t * 1.39;
      b.box('metal', [px - 0.092, px + 0.092], [SQUARE_Y + y, SQUARE_Y + top], [pz - 0.092, pz + 0.092], { ghost: true });
      // Column foot plates and the compound brace sit outside the post.
      b.screen([px - .154, px + .154], [SQUARE_Y + y, SQUARE_Y + top], [pz - .155, pz + .155]);
      b.screen([px - d * .77, px + d * .175], [SQUARE_Y + top - 1.04, SQUARE_Y + top],
        [pz - .155, pz + .155]);
    }
    b.hook(id, world([x, top + 0.19, z + reach * 1.75]), world([x, top, z + reach * 0.13]));
    pendant(b, [x + 2.8, top - 0.25, z], 'amber', 0.3, 10, 3.8);
  }
  for (const [x, y, z, n] of FREIGHT) b.box('wood', [x - 0.62, x + 0.62], [SQUARE_Y + y, SQUARE_Y + y + n * 0.96],
    [z - 0.59, z + 0.59], { ghost: true });
  // The foot of the kick-down ladder and both lower doors stay clear.
  awning(b, Z(-91.87, 1), -45.51, 3.74, 4.36, 0, 1.03);
  pendant(b, [-91.06, 3.5, -47.03], 'amber', 0.36, 14, 4.5);
  line(b, [-90.8, 9.4, -54.61], [-74.33, 9.4, -54.62], 9);
  b.box('wood', [-85.84, -79.16], [SQUARE_Y + 14, SQUARE_Y + 16.53], [-23.38, -22.3], { ghost: true });
  awning(b, X(-22.23, -1), -82.5, 20.43, 8.27, 1, 2.4);
  tree(b, -74.46, 14, -25.66, 4.5);
  supper(b, -77.01, 14, -23.73, 0.58);
  // Don't occupy the radio porch on the west wall.
  b.pot(-89.19, SQUARE_Y + 14, -29.43, 1.19);
  b.pot(-89.21, SQUARE_Y + 14, -28.46, 0.87);
  b.hook('rack-landing', [-79.3, SQUARE_Y + 14.22, -38.36], [-79.3, SQUARE_Y + 14, -36.8]);
}
