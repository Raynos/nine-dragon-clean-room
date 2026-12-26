// What one sees from all over the city, however far off its street is: a look that is always there. A street's own look goes when he is 130 m away. Keep it small: everybody pays for it in every picture.
import { tall } from '../../districts/foundry-homes/chimneys';
import { COVERS as GOODNIGHT } from '../../districts/goodnight-bridge/high';
import { COVERS as DOOR } from '../../districts/skyline/lit-door';
import { theatreAfar } from '../../districts/red-door/afar';
import { COVERS as THEATRE } from '../../districts/red-door/afar-where';
import { tall as wheel } from '../../districts/village-wheel/tall';
import type { Box, Card, Looks } from './district';
import { COVERS as LINE, cabins } from './line-cabins';
import { shapesOf } from './shapes';

export const SKYLINE = 'skyline';
/** The city's plain boxes in whose place a landmark stands (src/districts/skyline/shapes.ts): a line for each */
const COVERS: readonly Box[] = [...GOODNIGHT, ...DOOR, ...THEATRE, ...LINE];
/** its box is the whole city: he is never away from it */
export const skylineCard: Card = { id: SKYLINE, number: 0, name: '', spots: {}, box: { min: { x: -250, y: 0, z: -250 }, max: { x: 250, y: 500, z: 250 } }, covers: COVERS };
/** `done`: is that mission over? Asked in every picture, for one that takes something away for good */
export async function skylineOf(o: { phone: boolean; done?: (mission: string) => boolean }): Promise<Looks> { const still = await shapesOf(SKYLINE, o), high = tall(), big = wheel(), theatre = theatreAfar(o); return { ...still, look: { shapes: { ...high?.shapes, ...big?.shapes, ...still.look.shapes }, movers: [...big?.movers ?? [], ...theatre.movers, /* (it stands still: one draw with what moves) */ { shape: cabins(o.phone), at: (_, m) => m }] }, things: [...high?.things ?? [], ...theatre.things], draw: (dt) => { high?.draw(dt); theatre.draw(); } }; }
