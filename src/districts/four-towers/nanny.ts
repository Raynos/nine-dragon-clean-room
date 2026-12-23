// Who Mui and her daughter are, for both places where one meets them: Let Him Sleep up here, and the soup table in the First Station.
import type { Outfit, RGB } from '../../hero/garments';
import type { Role } from '../../zone/stories/story';

export const HAIR: RGB = [.016, .013, .013], INK: RGB = [.026, .028, .034], SHOE: RGB = [.02, .018, .018];
export const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * .6) as unknown as RGB, hem, flare: .04, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: SHOE, top: 1.1, sole: .012 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
export const NANNY: Role = { seed: 9911, params: { sex: 1, age: 38, height: 1.58, build: -.15, muscle: -.05, skin: .41, headScale: 1.03, face: { cheek: .35, jawWidth: -.25, brow: -.2, fat: -.1, eyeSize: .2 } }, outfit: wears([.11, .13, .17], .74, 1.85, { col: HAIR, style: 'bun' }) };
export const DAUGHTER: Role = { seed: 9937, params: { sex: 1, age: 9, height: 1.3, build: -.5, muscle: -.4, skin: .42, legRatio: -.2, headScale: 1.15, face: { jawWidth: -.5, chin: -.3, cheek: .4, brow: -.4, fat: .3, eyeSize: .55, noseLen: -.4 } }, outfit: /* (nothing near the colour of skin: from across the hall she would stand there bare) */ wears([.04, .2, .19], .58, 1.6, { col: HAIR, style: 'short' }) };
