// Two people who are in more than one district: Mr Tai and the old woman from the court (src/one/stories/sunken-court; a week later at Station Road's noodle cart).
import type { Outfit, RGB } from '../../hero/garments';
import type { Role } from '../../zone/stories/story';

export const INK: RGB = [.03, .032, .038], SHOE: RGB = [.02, .018, .018];
export const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * .6) as unknown as RGB, hem, flare: .04, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: SHOE, top: 1.1, sole: .012 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
/** Mr Tai's own face, whatever he has on */
export const HIS = { sex: 0, age: 55, height: 1.6, build: .05, muscle: -.3, skin: .43, headScale: 1.05, face: { cheek: .2, fat: .15, jawWidth: -.15, chin: -.2, brow: -.1, noseLen: .1 } } as const;
/** the old woman who waits for the programme to go on */
export const OLD_WOMAN: Role = { seed: 9181, params: { sex: 1, age: 81, height: 1.46, build: -.3, muscle: -.4, skin: .42, headScale: 1.07, face: { fat: -.15, cheek: .15, jawWidth: -.3, chin: -.2, brow: -.3 } }, outfit: wears([.34, .1, .12], .66, 1.8, { col: [.62, .61, .6], style: 'bun' }) };
