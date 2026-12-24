// Where the things of the art sets stand along the spiral and on its three floors, and which of them are in his way. No picture is asked for here: the worker reads it too (shapes.ts).
import type { HumStreetName } from '../../look/catalogue/hum-street';
import hum from '../../look/catalogue/hum-street.json';
import type { WorkshopName } from '../../look/catalogue/workshop';
import shop from '../../look/catalogue/workshop.json';

export type Name = HumStreetName | WorkshopName;
/** in a bay's own metres; `turn` 0 has its front out to the hollow */
export type Put = readonly [bay: number, name: Name, x: number, y: number, z: number, turn: number];
const SEATS = [[-1.35, -2.42], [.75, -2.42], [-1.35, -4.42], [.75, -4.42]] as const, sewers = (bay: number): Put[] => SEATS.map(([x, z], i): Put => [bay, 'repair-stool', x, 0, z, i * 40]);
export const PUT: readonly Put[] = [
  // they who sew
  [-89, 'umbrella-tub', -2.42, 0, .42, 0], [-92, 'desk-fan', 1.6, 0, -3.4, -70], [-93, 'repair-stool', .3, 0, .5, 20], [-95, 'umbrella-tub', .42, 0, .4, 0], ...[-98, -99, -101, -102].flatMap(sewers), [-98, 'desk-fan', 1.55, 0, -5.4, -30], [-101, 'desk-fan', 1.55, 0, -5.4, -30], [-97, 'repair-stool', 1.4, 0, -3.4, 0], [-100, 'extractor', 1.2, 3.1, -5.8, 0], [-103, 'umbrella-tub', -2.3, 0, -.7, 0],
  [-97, 'repair-stool', 2.5, 0, 10.6, 10], [-97, 'mending-frame', -4.3, 0, 9.2, 40], [-97, 'umbrella-tub', -4.7, 0, 12.4, 0],
  // they who mend what hums
  [-104, 'meter', .45, 1.35, .02, 0], [-105, 'utility-cabinet', -2.1, 0, .45, 0], [-106, 'speaker', .45, 2.35, .16, 0], [-107, 'junction-boxes', .4, .9, .02, 0], [-108, 'switch-cabinet', .45, 0, .24, 0], [-109, 'receiver', -.35, .96, -2.02, 8], [-109, 'speaker', 1.65, 0, -1.3, -40], [-109, 'speaker', 1.65, .56, -1.3, -34], [-110, 'parts-cabinet', 1.65, .02, -3.2, -90], [-110, 'bench-fan', 1, .88, -5.4, -20], [-110, 'repair-stool', -.75, 0, -4.4, 0], [-110, 'task-lamp', -1.75, .88, -5.35, 0], [-110, 'cable-drum', 1.5, 0, -1.5, 40],
  [-111, 'radio', -1.3, .88, -.02, 6], [-111, 'umbrella-tub', .42, 0, .4, 0], [-112, 'junction-boxes', .45, .9, .02, 0], [-114, 'cable-drum', -2.2, 0, .75, 20], [-115, 'transformer', -1.9, 0, .55, 0], [-116, 'meter', .45, 1.4, .02, 0], [-117, 'cable-drum', .2, 0, -5.2, 70], [-117, 'cable-coil', 1.2, 0, -2.2, 0], [-118, 'cable-drum', -.4, 0, -4.9, 15], [-118, 'cable-coil', -1.7, 0, -1.4, 0], [-118, 'utility-cabinet', 1.7, 0, -2.4, -90], [-119, 'switch-cabinet', .45, 0, .24, 0],
  [-112, 'transformer', -5.8, 0, 8, 90], [-112, 'cable-drum', -5.6, 0, 9.6, 10], [-112, 'utility-cabinet', 5.9, 0, 14.6, -90],
  // they who bend glass
  [-120, 'umbrella-tub', .42, 0, .4, 0], [-121, 'meter', .45, 1.35, .02, 0], [-123, 'repair-stool', .35, 0, .5, 0], [-124, 'transformer', -2, 0, .55, 0], [-126, 'junction-boxes', .4, .9, .02, 0], [-127, 'workbench', 1.55, 0, -3.9, -90], [-127, 'repair-stool', .75, 0, -4.2, 0], [-127, 'desk-fan', 1.6, 0, -1.5, -60], [-129, 'switch-cabinet', .45, 0, .24, 0], [-130, 'cable-drum', -2.1, 0, .75, 10],
  [-127, 'transformer', -5.3, 0, 12.7, 90], [-127, 'switch-cabinet', 4.2, 0, 13.4, -90], [-127, 'cable-drum', 3.7, 0, 7.8, 30], [-127, 'repair-stool', 1.8, 0, 9.6, 0],
];
type Sizes = Readonly<Record<string, { size: readonly number[] }>>;
const SIZE: Sizes = { ...(hum.props as unknown as Sizes), ...(shop.props as unknown as Sizes) };
/** hung on a wall, on a table, or so slight that he pushes past */
const SLIGHT: ReadonlySet<string> = new Set(['cable-coil', 'umbrella-tub', 'desk-fan', 'repair-stool', 'bench-fan', 'task-lamp']);
export const stops = (): { bay: number; at: readonly [number, number, number]; half: readonly [number, number, number]; turn: number }[] => PUT.filter(([, name, , y]) => y < .1 && !SLIGHT.has(name)).map(([bay, name, x, y, z, turn]) => { const [w, h, d] = SIZE[name]!.size as [number, number, number]; return { bay, at: [x, y + h / 2, z], half: [w / 2, h / 2, d / 2], turn }; });
