// The market's road and Porters' Row stay a little damp: the lamps lie in it as long warm lines (src/look/light/lines.ts), weak ones, for the stone must stay
// readable. The neon signs are left out: one pink tube coloured half the road.
import { lines, strongest } from '../../look/light/lines';
import type { Lamp } from '../../look/parts/shape';

const WARM = [1, .66, .36] as const;
/** for `damp`: the lamps in the world's metres */
export const shine = (lamps: readonly Lamp[], phone: boolean): ReturnType<typeof lines> => lines(strongest(lamps.filter((l) => l.kind !== 'sign' && l.colour[1] > .4), phone ? 6 : 14).map((l) => ({ ...l, colour: WARM, power: l.power * .2 })));
