// The places in the city that have a name: the eleven of pages/city, and the spots of the districts as '<district>/<name>'.
import places from '../../../pages/city/places.json';
import type { Mark } from '../../../pages/one/types';
import { SPOTS } from './district';

const RAD = Math.PI / 180;
/** where one can start in the city */ const STARTS: Readonly<Record<string, Mark>> = Object.fromEntries(places.map(({ id, at: [x, y, z], facing }) => [id, { at: { x, y: y + 0.05, z }, facing: facing * RAD }]));
export const MARKS: Readonly<Record<string, Mark>> = { ...STARTS, ...SPOTS };
/** the nearest start, for whoever was beaten at `at`. A floor up or down counts double */
export const nearest = (at: { x: number; y: number; z: number }): Mark => { const far = ({ at: b }: Mark): number => Math.hypot(b.x - at.x, (b.y - at.y) * 2, b.z - at.z); return Object.values(STARTS).reduce((a, b) => (far(b) < far(a) ? b : a)); };
