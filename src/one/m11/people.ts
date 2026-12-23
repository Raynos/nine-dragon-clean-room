// Two of the queue behind the gate, for missions 11 and 12: Mrs Au, who keeps the list, and Kit, who holds the lamp. Bodies and clothes alone; their heads
// come from src/faces when they are there (`mrs-au`, `kit`).
import type { RGB } from '../../hero/garments';
import type { GangRole } from '../../hero/gang';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const none = { bracers: null, scarf: null, hat: null, sword: false, hook: false, held: null } as const;
/** sixty, slight, a buttoned coat closed to the chin; grey hair pinned up */
export const MRS_AU: GangRole = {
  seed: 1101, params: { sex: 1, age: 60, height: 1.56, build: -0.4, muscle: 0.1, skin: 0.4, legRatio: -0.05, face: { jawWidth: -0.1, chin: 0.15, cheek: 0.4, brow: 0.15, fat: -0.35, eyeSize: -0.05, noseLen: 0.1 } },
  outfit: { ...none, coat: { col: hex(0x3f4c46), trim: hex(0x2b332f), hem: 0.62, flare: 0.05, sleeve: 1.72, collar: 0.05, sash: null, belt: null }, trousers: hex(0x2c2d31), boots: { col: hex(0x231f1d), top: 1.1, sole: 0.02 }, hair: { col: hex(0x86857f), style: 'bun', grey: 0.6 } },
};
/** nine, narrow, in a jacket that was somebody else's */
export const KIT: GangRole = {
  seed: 1102, params: { sex: 1, age: 9, height: 1.28, build: -0.7, muscle: -0.4, skin: 0.41, headScale: 1.17 },
  outfit: { ...none, coat: { col: hex(0xa5682c), trim: hex(0x5b3a1f), hem: 0.7, flare: 0.08, sleeve: 1.86, collar: 0.02, wide: 1.28, sash: null, belt: null }, trousers: hex(0x3a4150), boots: { col: hex(0x3b3430), top: 1.06, sole: 0.025 }, hair: { col: hex(0x15110e), style: 'short' } },
};
