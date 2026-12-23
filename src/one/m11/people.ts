// Three from behind the gate, for missions 11 and 12: Mrs Au, who keeps the list, and Kit, who holds the lamp; and for 11 the sergeant in the pit. Bodies and clothes alone; their heads
// come from src/faces when they are there (`mrs-au`, `kit`, `m11-sergeant`).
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
/** forty-five, broad, the company's slate with one pale band; he holds on to his order */
export const SERGEANT: GangRole = {
  seed: 1103, params: { sex: 0, age: 45, height: 1.77, build: 0.25, muscle: 0.4, skin: 0.45, face: { jawWidth: 0.35, chin: 0.2, brow: 0.3, browTilt: -0.15, noseLen: 0.1 } },
  outfit: { ...none, coat: { col: hex(0x3b444d), trim: hex(0xb9b6a6), hem: 0.86, flare: 0.02, sleeve: 1.72, collar: 0.035, sash: null, belt: hex(0x1d1f22) }, trousers: hex(0x2b3037), boots: { col: hex(0x17181a), top: 1.3, sole: 0.035 }, hair: { col: hex(0x1c1a19), style: 'short', grey: 0.2 } },
};
