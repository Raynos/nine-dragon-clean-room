// These are feet on the near side of each counter. Stand zero belongs to
// the fair baskets, the first counter to the pot run and the round table
// at the centre of the square to the meal rail.
import { card, FOOT } from '../../../districts/kitchen-line/card';
import { TOPS } from '../../../districts/kitchen-line/plan';
import { HIGH } from '../../../districts/meal-rail/site';

export const site = card.id;
export const foot = (x: number, z: number, y = FOOT) => ({ x, y: y + .04, z });
export const stops = {
  pot: foot(-179, .88), strip: foot(-184.74, 5.53),
  // Look back along the wire at the corner, before the narrow row
  // between the high house and the cook's canvas.
  ticket: foot(-184.97, 3.69),
  gate: foot(-171.19, -12.1), yard: foot(-168.62, -22.15),
  leaf: foot(-182.51, -3.27), clock: foot(-194.77, -5.31),
  lids: foot(-168.22, -28.60), joint: foot(-171.85, -5.15),
  air: foot(-171.37, -6.89, TOPS.low), other: foot(-171.4, 6.76, TOPS.low),
  // The plain hoist has a 1.8 m button at (-165.6, -6.9).
  cord: foot(-163.24, -7.11, TOPS.low),
  sheet: foot(-175.14, -35.16), returns: foot(65.86, -1.76, HIGH),
};
