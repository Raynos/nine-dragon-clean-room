// What one sees from all over the city, however far off its street is: a look that is always there. A street's own look goes when he is 130 m away. Keep it small: everybody pays for it in every picture.
import { tall } from '../../districts/foundry-homes/chimneys';
import { tall as wheel } from '../../districts/village-wheel/tall';
import type { Card, Looks } from './district';

export const SKYLINE = 'skyline';
/** its box is the whole city: he is never away from it */
export const skylineCard: Card = { id: SKYLINE, number: 0, name: '', spots: {}, box: { min: { x: -250, y: 0, z: -250 }, max: { x: 250, y: 500, z: 250 } } };
/** null as long as nothing of it stands */
export function skylineOf(): Looks | null { const high = tall(), big = wheel(); return high || big ? { look: { shapes: { ...high?.shapes, ...big?.shapes }, movers: big?.movers ?? [] }, things: high?.things ?? [], draw: (dt) => { high?.draw(dt); }, solids: [], lamps: [], ground: { solids: [] } } : null; }
