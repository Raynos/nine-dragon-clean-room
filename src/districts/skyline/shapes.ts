// What one sees from all over the city, however far off its street is, as far as it stands still (src/zone/city/skyline.ts): drawn in a worker, like any district's. One line for each landmark. What it stands in place of has a line in skyline.ts.
import type { Shapes } from '../../zone/city/shapes';
import { tall as goodnight } from '../goodnight-bridge/tall';
import { litDoor } from './lit-door';

/** its shape's name, and what draws it: everywhere the same near and far, so it is the street that leaves it out. For a phone in few triangles */
const LANDMARKS = { 'goodnight bridge, high': goodnight, 'lit door': litDoor } as const;
export const shapes: Shapes = ({ phone }) => { const all = Object.entries(LANDMARKS).map(([name, draw]) => ({ name, ...draw(phone) })); return { look: { shapes: Object.fromEntries(all.map(({ name, shape }) => [name, shape])) }, solids: all.flatMap((q) => q.solids), lamps: [], prints: [], ground: { solids: [] } }; };
