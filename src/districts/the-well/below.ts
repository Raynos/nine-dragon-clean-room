// What stands under The Well's street on the stair up from the low bridge.
import { RAD } from './where';

/** The two rings the stair passes on its way up from the low bridge are the bare city's: a railing along their inner side from landing to landing, by angles, and m under this street */
export const BELOW = ([[59.6, 86.6, -33], [-30.4, -3.4, -15]] as const).flatMap(([from, to, y]) => Array.from({ length: 5 }, (_, i) => { const wide = (to - from) / 5; return { y, deg: from + wide * (i + 0.5), half: 33.4 * Math.tan(wide / 2 * RAD), r: 33.4 }; }));
