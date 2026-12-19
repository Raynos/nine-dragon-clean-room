/** The rides: the Throat Lift, the monorail, the cable car and the 9:40. */
import { end, link } from './make';
import type { DistrictId, Link, RideLine, Station, Vec3 } from './types';

const stop = (line: Station['line'], name: string, at: Vec3, on: string, door: Vec3): Station =>
  ({ id: `${line}/${on.split('/')[0]}`, name, line, district: on.split('/')[0] as DistrictId, at, door, on });

const LIFT: readonly Station[] = [
  stop('throat-lift', "Throat's Foot", [55, 15, -30], 'throats-foot/tunnel', [55, 15, -22]),
  stop('throat-lift', 'Ghost Station', [57, 80, -38], 'ghost-station/rim', [57, 80, -32]),
  stop('throat-lift', 'Sparrow Town', [58, 145, -43], 'sparrow-town/tile-helix', [62, 145, -36]),
  stop('throat-lift', 'Pear Garden', [64, 215, -46], 'pear-garden/lift-way', [64, 215, -40]),
  stop('throat-lift', 'Dragon Gate Square', [64, 260, -46.5], 'dragon-gate-square/square', [64, 260, -41]),
  stop('throat-lift', 'Kite Village', [69, 350, -53], 'kite-village/kite-ring', [72, 350, -46]),
  stop('throat-lift', 'Spire Foot', [70, 440, -58], 'spire-foot/lip-walk', [72, 440, -52]),
];

const SQUARE_STOP = stop('monorail', 'Dragon Gate Square', [105, 285, -32], 'dragon-gate-square/rim-balcony', [102, 285, -22]);
const TOWER_STOP = stop('monorail', 'Through-Tower Station', [-16, 286, -182], 'through-tower-station/platform', [-20, 286, -182]);
const MARKET_STOP = stop('monorail', 'West Market', [-132, 285, 20], 'west-market/station-way', [-137, 285, 22]);
const STEPS_STOP = stop('monorail', 'Eighteen Steps', [56, 284, 200], 'eighteen-steps/funicular-walk', [48, 280, 196]);

/** Track runs dead straight this far each way from a stop: half a train, and the start of the bend after it. */
const STRAIGHT = 19;
const straight = (s: Station, dx: number, dz: number): [Vec3, Vec3, Vec3] => {
  const l = Math.hypot(dx, dz) / STRAIGHT, at = (k: number): Vec3 => [+(s.at[0] + (k * dx) / l).toFixed(2), s.at[1], +(s.at[2] + (k * dz) / l).toFixed(2)];
  return [at(-1), s.at, at(1)];
};

const CABLE: readonly Station[] = [
  stop('cable-car', 'Hanging Wall', [101, 285, 190], 'hanging-wall/cable-station', [108, 285, 190]),
  stop('cable-car', 'Water Tower Village', [80, 345, 178], 'water-tower-village/tank-ring', [84, 346, 162]),
];

const NINE_FORTY: readonly Station[] = [
  stop('the-940', 'Ghost Station', [-44, 66, -69], 'ghost-station/platform-west', [-44, 66.7, -61.3]),
  stop('the-940', 'Furnace Ward', [-176, 69, -12], 'furnace-ward/foundry-row', [-168, 69, -4]),
];

export const RIDES: readonly RideLine[] = [
  {
    id: 'throat-lift', name: 'The Throat Lift', loop: false, needs: ['liftRuns'],
    path: LIFT.map((s) => s.at), stations: LIFT,
  },
  {
    id: 'monorail', name: 'The monorail', loop: true, radius: 22, needs: [],
    path: [
      ...straight(SQUARE_STOP, -8, -6), [56, 285, -55], [26, 285, -62], [0, 285, -96], [-14, 286, -130],
      ...straight(TOWER_STOP, 0, -1), [-16, 286, -214], [-46, 285, -238], [-112, 283, -214], [-156, 282, -156], [-150, 283, -112], [-130, 284, -60],
      ...straight(MARKET_STOP, 0, 1), [-130, 286, 70], [-96, 287, 136], [-40, 287, 190], [10, 286, 212],
      ...straight(STEPS_STOP, 1, 0), [96, 286, 222], [170, 288, 224], [232, 287, 178], [240, 286, 60], [200, 285, 14], [134, 285, -12],
    ],
    stations: [SQUARE_STOP, TOWER_STOP, MARKET_STOP, STEPS_STOP],
  },
  {
    id: 'cable-car', name: 'The Tank Well cable car', loop: false, needs: [],
    path: CABLE.map((s) => s.at), stations: CABLE,
  },
  {
    // Leaves the dead platforms west, loops north of Furnace Ward and comes in by the chimney stack.
    id: 'the-940', name: 'The 9:40', loop: false, radius: 18, needs: ['trainRuns'],
    path: [NINE_FORTY[0].at, [-82, 66, -66], [-150, 66, -62], [-200, 67, -60], [-224, 68, -38], [-214, 69, -16], NINE_FORTY[1].at],
    stations: NINE_FORTY,
  },
];

/** Each hop of a ride as a Link, lower end first, so Connections can name it. */
export const RIDE_LINKS: readonly Link[] = RIDES.flatMap((ride) => {
  const kind = ride.id === 'throat-lift' ? 'lift' : ride.id === 'cable-car' ? 'cable-car' : 'train';
  const n = ride.stations.length;
  return Array.from({ length: ride.loop ? n : n - 1 }, (_, i): Link => {
    const s = ride.stations[i], t = ride.stations[(i + 1) % n];
    const from = ride.path.indexOf(s.at);
    const to = ride.path.indexOf(t.at);
    const between = to > from
      ? ride.path.slice(from, to + 1)
      : [...ride.path.slice(from), ...ride.path.slice(0, to + 1)];
    const [a, b, mid] = s.door[1] <= t.door[1] ? [s, t, between] : [t, s, [...between].reverse()];
    return link(`${ride.id}:${s.district}:${t.district}`, `${ride.name}, ${s.name} to ${t.name}`, kind,
      end(a.on, a.door), mid, end(b.on, b.door),
      { needs: [...ride.needs], well: ride.id === 'throat-lift' ? 'throat' : ride.id === 'cable-car' ? 'tank-well' : undefined });
  });
});
