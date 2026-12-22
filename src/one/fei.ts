// Fei as the cast sheet has her: a quilted coat the colour of rust, worn at the hem, its cuffs turned back, wrapped hands, canvas shoes with pale soles, and
// on a strap the box she flies her drones with. One person for every mission she is in. Her head is another file's business (faces/heads/fei).
import type { GangRole } from '../hero/gang';
import type { RGB } from '../hero/garments';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
export const FEI: GangRole = {
  seed: 931, params: { sex: 1, age: 22, height: 1.6, build: -0.5, muscle: 0.1, skin: 0.36, legRatio: 0.2, face: { jawWidth: -0.4, cheek: 0.3, eyeSize: 0.4, fat: -0.1, noseLen: -0.2 } },
  outfit: {
    coat: { col: hex(0x8c4424), trim: hex(0x3a2a22), hem: 0.56, flare: 0.1, sleeve: 1.72, collar: 0.022, wide: 1.22, cuffs: hex(0x6b3820), worn: hex(0x2b2019), sash: null, belt: null },
    trousers: hex(0x2d2b2d), boots: { col: hex(0x3a3633), top: 1.12, sole: 0.03, soleCol: hex(0xb9ae98) }, wraps: hex(0x2f2925), satchel: hex(0x4a3524),
    bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: hex(0x17130f), style: 'bun' }, held: null,
  },
};
