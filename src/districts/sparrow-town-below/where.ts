// The dark stair of Sparrow Town: the storey 16 m under the first street, as straight and as long. Told like the street itself (../sparrow-town/where.ts):
// s metres south of its north end, q metres out to the drop, `up` over the city's floor there. From FROM to TO it climbs in broad low steps.
import type { V3 } from '../../look/parts/shape';
import { spot as above, FLOOR as STREET } from '../sparrow-town/where';

export const FLOOR = 87;
export const spot = (s: number, q: number, up = 0): V3 => above(s, q, FLOOR + up - STREET);
/** the steps: where they begin and end, how deep and how high each is */
export const FROM = 10, TO = 42, DEEP = 2, HIGH = .125, STEPS = (TO - FROM) / DEEP;
/** how much higher one stands at s */
export const rise = (s: number): number => Math.min(STEPS, Math.max(0, Math.floor((s - FROM) / DEEP + 1))) * HIGH;
/** the beams over the steps: their two rows, and how high over the step under them one walks on them */
export const ROWS = [-1.2, 1.2] as const, BEAMS = 3.3;
/** the posts at the open side and the cloth between them: how far out, how high */
export const POSTS = 2.34, CLOTH = 5.7;
