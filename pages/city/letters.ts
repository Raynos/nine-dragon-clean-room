// The words on the plain city's sign boards: eight shops' names of four letters, one a row, in the game's own brush face. A long board
// shows the whole name, a short one its end, which says what the shop sells. The letters come a little later than the city; until then the boards are blank.
import * as THREE from 'three/webgpu';
import { signLetters } from '../../src/look/signs';

/** the Fook Lung tavern, roast meats and noodles, incense and paper offerings, the Dragon Gate tea house, Cheung Fook cakes, Great City shoes, the Nine Dragon fish market, the Hundred Blessings pharmacy */
export const NAMES = ['福龍酒家', '燒臘麵館', '香燭紙紮', '龍門茶館', '長福餅店', '大城鞋店', '九龍魚市', '百福藥舖'] as const;
const SIZE = 96;

export function letters(): THREE.CanvasTexture {
  const canvas = Object.assign(document.createElement('canvas'), { width: SIZE * 4, height: SIZE * NAMES.length }), t = new THREE.CanvasTexture(canvas), c = canvas.getContext('2d')!;
  const paint = (): void => {
    c.fillStyle = '#000'; c.fillRect(0, 0, canvas.width, canvas.height); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${SIZE * 0.86}px "Nine Dragon Kai", serif`;
    NAMES.forEach((name, row) => [...name].forEach((letter, i) => c.fillText(letter, (i + 0.5) * SIZE, (row + 0.53) * SIZE))); t.needsUpdate = true;
  };
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.name = 'City • letters on its boards';
  void import('../../src/look/letters/signs.css').then(() => signLetters(NAMES.map((text) => ({ text, font: 'kai' as const })), (font, text) => document.fonts.load(font, text), paint)).catch(paint);
  return t;
}
