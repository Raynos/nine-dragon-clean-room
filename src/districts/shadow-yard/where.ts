// Where things lie in the shadow players' yards, east of the floating market and of the lantern makers. City metres. One house stands in the middle: on its northern wall hangs the sheet of the
// play, and on its southern one a second sheet, where whoever walks before the lamp sees himself as tall as the house.
import { STREET } from '../riverside/where';
import type { House, P } from '../lantern-yard/where';

export const Y = STREET + .03;
const house = (x: number, z: number, hx: number, hz: number, yaw: number, top: number): House => ({ x, z, hx, hz, yaw, top });
export const HOUSES = {
  play: house(19.7, -78.41, 5.75, 3.17, 0, 82), west: house(6.56, -76.82, 5.21, 3.86, -.1, 79), river: house(3.12, -90.74, 5.37, 4.35, .157, 79), north: house(17.86, -97.01, 4.84, 4.48, -.1, 79), kitchen: house(29.7, -95.6, 4.9, 4.4, .1, 73),
  tall: house(39.4, -84.9, 4.1, 4.5, 0, 88), east: house(33.1, -75.6, 5.8, 4.1, -.1, 76), low: house(29.7, -63.6, 5.5, 3.2, -.1, 76), corner: house(14.76, -59.08, 5.72, 3.89, 0, 85),
} as const;
/** The stage before the northern wall: its middle, the wall it stands at, how far out the sheet hangs, half the sheet and half the whole width with the wings, and the sheet's lower and upper edge over the paving */
export const STAGE = { x: 19.7, wall: -81.62, out: 1.15, half: 3.7, wings: 5.7, low: 1.5, high: 6.6 } as const;
/** the plane of the sheet the puppets are played against */ export const PLAY = STAGE.wall - STAGE.out;
/** The other sheet, before the southern wall and its bays, which come 1.8 m out of it (`wall`): its middle, its plane, half its width and its edges; and the lamp on its stand that throws one's own shadow on it */
export const SELF = { x: 19.7, z: -72.95, wall: -74.94, half: 5.2, low: .12, high: 7.2 } as const, LAMP = { x: 19.7, y: 1.05, z: -65.4 } as const;
/** benches for those who watch: they look to the stage, that is to the south */
export const ROWS: readonly (readonly [x: number, z: number, turn: number])[] = [[16.6, -86.7, 0], [19.7, -86.5, 0], [22.8, -86.7, 0], [17.8, -88.5, 0], [21.2, -88.5, 0]];
/** the bench of the puppet makers, and the frame on which finished ones hang */
export const BENCH = { x: 30.4, z: -71.25, turn: 6 } as const, RACK = { x: 10.6, z: -94, turn: 0, long: 3 } as const;
/** what the lamps are filled from */ export const OIL = [[35.6, -70, .34], [35.1, -69.2, .3], [34.7, -70.2, .3]] as const;
/** the fences: where the yards end, or something else begins */
export const FENCES: readonly (readonly [P, P])[] = [[[8.8, -95.4], [13.3, -95.2]], [[22.4, -92.6], [25.1, -92]], [[35.4, -80.4], [37, -79.4]], [[38.7, -71.2], [38.2, -70.4]], [[36.4, -67.7], [35.4, -66.2]], [[20.5, -63.2], [21, -63.3]], [[23.9, -63.7], [24.4, -63.8]]];
