// The second street of the White Wards: the turn below the clinic, from the bridge in the west (bay -12) up to the head of the eastern one (bay -2).
// Here the breath of the street above is made: in two rooms stand four great pumps, and the glass pipe along every front begins at them. Whatever is
// measured is in a bay's own metres (where.ts). Beside them somebody makes arms and legs.
import { ROOMS } from '../../look/parts/panes';
import type { Paint, Shape } from '../../look/parts/shape';
import type { Front, Kit } from './front';
import { CLOTH, L, W } from './paint';
import { bare } from './room';

export const BELOW: readonly Front[] = [
  { bay: -12, kind: 'gate', seed: 31 }, { bay: -11, kind: 'pane', cloth: CLOTH.rose, room: ROOMS.tailor, seed: 32 }, { bay: -10, kind: 'yard', seed: 33 }, { bay: -9, kind: 'yard', seed: 34 }, { bay: -8, kind: 'pane', cloth: CLOTH.blue, room: ROOMS.workshop, seed: 35 },
  { bay: -7, kind: 'open', cloth: CLOTH.straw, seed: 36 }, { bay: -6, kind: 'room', seed: 37 }, { bay: -5, kind: 'room', seed: 38 }, { bay: -4, kind: 'pane', cloth: CLOTH.white, room: ROOMS.goods, seed: 39 }, { bay: -3, kind: 'room', seed: 40 }, { bay: -2, kind: 'pane', cloth: CLOTH.rose, room: ROOMS.noodles, seed: 41 },
];
/** The pumps, two in each room. `still`: that one has been taken apart, and its bellows lie on the plate */
export interface Pump { bay: number; x: number; z: number; still?: true }
export const PUMPS: readonly Pump[] = [{ bay: -10, x: -1.58, z: -4.2 }, { bay: -10, x: 1.58, z: -4.2, still: true }, { bay: -9, x: -1.58, z: -4.2 }, { bay: -9, x: 1.58, z: -4.2 }];

const BRASS: Paint = { scan: 'plain', tint: [0.62, 0.42, 0.16], metal: 1, wet: 0.55 }, TIMBER: Paint = { ...W.wood, tint: [1.7, 1.15, 0.7] };
/** both pumps' pipes come together under the ceiling and go out over the door into the one along the fronts */
function mains({ s, glow }: Kit, both: boolean): void {
  const glass: Paint = { scan: 'plain', tint: [1, 1, 1] }, y = 4.16, x = -0.5;
  for (const q of [-1, 1]) { const px = q * 1.58, on = both || q < 0; (on ? glow.air : s).tube([[px, 3.38, -4.2], [px, y - 0.12, -4.2], [px + (x - px) * 0.08, y, -4.1], [x, y, -2.7]], on ? 0.06 : 0.07, on ? glass : W.iron, 8); s.tube([[px, 3.36, -4.2], [px, 3.5, -4.2]], 0.12, BRASS, 12, true); }
  glow.air.tube([[x, y, -2.7], [x, y, 0.02], [x, y + 0.1, 0.13], [x, 4.92, 0.15]], 0.075, glass, 8); for (const z of [-2.7, -1.4, -0.2]) s.tube([[x, y, z - 0.05], [x, y, z + 0.05]], 0.11, BRASS, 12, true); s.tube([[x, 4.87, 0.15], [x, 4.97, 0.15]], 0.11, BRASS, 10, true);
}
/** a lamp on a cord: the tubes under the ceiling leave the fronts of the pumps black */
const hung = (s: Shape, x: number, z: number, top: number, y: number, power: number): void => { s.tube([[x, top, z], [x, y + 0.15, z]], 0.008, W.black, 4); s.tube([[x, y + 0.15, z], [x, y, z]], 0.16, W.jade, 12, true); s.lamp({ at: [x, y - 0.1, z], colour: L.home, power, reach: 5.5, kind: 'room', inside: true }); };
/** the rooms themselves. Pumps, boards, bottles and what the crew has piled up are out of the art set (props.ts) */
export const WITHIN: Readonly<Record<number, (k: Kit) => void>> = {
  // two pumps, and one of them has not drawn breath since the crew came
  [-10]: (k) => { bare(k.s, k.glow.cold, { deep: 5.9, high: 4.5, lit: 1.5 }); hung(k.s, 0.35, -2.1, 4.5, 2.75, 9); mains(k, false); },
  [-9]: (k) => { bare(k.s, k.glow.cold, { deep: 5.9, high: 4.5, lit: 2 }); hung(k.s, 0.35, -2.1, 4.5, 2.75, 12); mains(k, true); },
  // whoever makes arms and legs: a counter, behind it what waits for its owner
  [-7]: ({ s, glow }) => {
    bare(s, glow.cold, { deep: 4.6, warm: true }); s.box([-2.05, 0.03, -1.55], [1.2, 0.88, -1.0], W.wood, { bevel: 0.02 }); s.box([-2.12, 0.88, -1.62], [1.27, 0.95, -0.93], TIMBER, { bevel: 0.015 });
    s.tube([[-0.9, 3.3, -1.2], [-0.9, 2.35, -1.2]], 0.008, W.black, 4); s.tube([[-0.9, 2.35, -1.2], [-0.9, 2.2, -1.2]], 0.13, W.jade, 12, true); s.lamp({ at: [-0.9, 2.1, -1.2], colour: L.home, power: 10, reach: 4.5, kind: 'room', inside: true });
  },
};
/** what of it stands in his way: bay, x0, x1, height, z0, z1 */
export const STANDING: readonly (readonly [bay: number, x0: number, x1: number, y: number, z0: number, z1: number])[] = [
  /* the bed on wheels before the white door (props.ts) */ [13, -2.45, -0.25, 0.95, 3.24, 4.2],
  ...PUMPS.map((p) => [p.bay, p.x - 0.86, p.x + 0.86, 3.4, p.z - 0.72, p.z + 0.72] as const), [-10, -2.8, 2.8, 4.4, -6.15, -5.87], [-9, -2.8, 2.8, 4.4, -6.15, -5.87], [-10, -0.5, 0.7, 0.75, -3.4, -2.75], [-10, -2.35, -1.55, 0.9, -2.6, -0.6], [-9, 1.9, 2.6, 1.45, -2.2, -1.2],
  [-7, -2.12, 1.27, 0.95, -1.62, -0.93], [-7, -2.4, 2.4, 3.3, -4.85, -4.5], [-7, 1.7, 2.6, 1, -3.9, -2.2],
];
