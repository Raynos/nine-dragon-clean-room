// The tones that all house walls and home windows of the city share, whoever draws them: the streets of the districts (dress.ts) and the fronts of V3 (src/fronts/homes.ts).
import type { Paint } from '../parts/shape';

type RGB = readonly [number, number, number];
/** the houses lie closer to each other in tone than their paint says, a little darker and bluer: what makes the wall a street is its light */
export function quiet(q: Paint): Paint { const t = (q.tint ?? [1, 1, 1]) as RGB, m = t[0] * .3 + t[1] * .55 + t[2] * .15; return { ...q, tint: t.map((v, i) => (v * .45 + m * [.93, .99, 1.08][i]! * .55) * .82) as unknown as RGB }; }
/** the light of a home: what its pane is multiplied with. Three of four are amber */
export const HOME_LIGHT: readonly RGB[] = [[1, .66, .35], [1, .75, .47], [1, .7, .4], [.79, .93, 1]];
/** how strongly it burns. `k`: 0 to 1, its own dice */
export const homeLit = (k: number): number => .45 + k * .4;
