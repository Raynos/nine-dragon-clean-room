// How a face can be set while somebody talks or listens, by name. A talk asks for one: `yun.feels = () => FEELS['open smile']` (one/standing.ts);
// `during` does it line by line. The mouth goes on speaking under it, the eyes blink and wander, and the face eases there and back by itself.
import type { FacePose } from '../hero/anim/face';

export const FEELS = {
  /** Yun, glad: the teeth show, the cheeks rise and narrow the eyes */
  'open smile': { smile: .82, upper: .42, jaw: .20, squint: .10, browUp: .15 },
  /** the same, and nothing said about it */
  'half smile': { smileL: .55, smileR: .25, squint: .12 },
  /** Fei, afraid for somebody: the inner ends of her brows go up and together, the mouth is closed and a little drawn down */
  worried: { browSad: .95, browDown: .28, frown: .34, press: .22, wideEyes: .15 },
} as const satisfies Record<string, FacePose>;
export type Feel = keyof typeof FEELS;

/** the feeling that belongs to the line on the screen; between them, and in every other line, `else` or a face at rest */
export const during = (line: () => string | null | undefined, by: Readonly<Record<string, Feel>>, other?: Feel) => (): FacePose | null => {
  const now = line(), f = (now && by[now]) || other; return f ? FEELS[f] : null;
};
