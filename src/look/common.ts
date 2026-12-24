// Values that are the same for everything drawn in one pass: the light of the hour, the haze, the wind, the seconds, the table of the nearest lamps.
//
// `uniform()` alone puts a value into each object's own buffer. three.js then compares the whole list for every single draw, and sends all of it again if one number
// moved, which the seconds do in every picture; a list (`uniformArray`) it sends for every draw even if nothing in it moved. In the shared group both happen once a pass.
//
// Not for a value that differs from one object to the next (`onObjectUpdate`), nor for one changed between two draws of the same pass.
import { renderGroup, uniform, uniformArray } from 'three/tsl';

/** (`shared=0` in the address sends all of it for every thing again, to compare. In the first view that was 550 writes and 925 KB a picture, and is 327 and 434 KB: 23 December 2026) */
const ON = !/[?&]shared=0/.test((globalThis as { location?: { search: string } }).location?.search ?? '');

export const common = (ON ? (value: never, type?: never) => (uniform as unknown as (v: never, t?: never) => { setGroup(g: unknown): unknown })(value, type).setGroup(renderGroup) : uniform) as unknown as typeof uniform;
export const commonList = (ON ? (values: never, type?: never) => (uniformArray as unknown as (v: never, t?: never) => { setGroup(g: unknown): unknown })(values, type).setGroup(renderGroup) : uniformArray) as unknown as typeof uniformArray;
