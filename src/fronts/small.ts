// What of a house front one sees only from close by: bars, brackets, cables, the goods on a counter. From 26 m on they are thinner than a dot, and nobody draws them. A district that has a shape
// for such things (src/zone/rooms/open/near.ts) hands it over here before it draws its houses, and takes it back after; without one everything goes into the one shape, as before.
import type { Shape } from '../look/parts/shape';
import { besides } from '../zone/rooms/open/near';

export const small: { into: Shape | null } = { into: null };
/** where small things go, at the place where `s` is drawing. Ask again after every `at` */
export const aside = (s: Shape): Shape => (small.into ? besides(s, small.into) : s);
