// Yun, who climbs for a living, as her portrait has her: a green vest over grey-brown sleeves, straps and a coil of rope, tape round her hands.
// One look for every mission she is in. Her head, with its green band, is a finished one: headed(body, 'yun').
import type { GangRole } from '../../hero/gang';
import type { RGB } from '../../hero/garments';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const GREEN = hex(0x2a5c57), SLEEVES = hex(0x6a6056), LEATHER = hex(0x7a6240);
export const YUN: GangRole = {
  seed: 961,
  params: { sex: 1, age: 27, height: 1.68, build: -0.1, muscle: 0.55, skin: 0.42, legRatio: 0.2, face: { jawWidth: 0, cheek: 0.3, eyeSize: 0.2, fat: 0.1 } },
  outfit: {
    coat: { col: GREEN, trim: hex(0x4a4036), hem: 0.68, flare: 0.05, sleeve: 1.75, sleeves: SLEEVES, collar: 0.015, worn: hex(0x2e2a24), sash: null, belt: LEATHER }, trousers: hex(0x2f2c2a), boots: { col: hex(0x2b2a2a), top: 1.1, sole: 0.014 },
    bracers: null, wraps: hex(0xb9a27c), scarf: null, hat: null, sword: false, hook: false, hair: { col: hex(0x17130f), style: 'bun' }, satchel: LEATHER, coil: hex(0xa88f60), held: null,
  },
};
