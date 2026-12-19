// Magpie, as create() is told of him: black and white, when nobody else wears the two together.
import type { Outfit } from '../hero/garments';

const BLACK = [0.006, 0.006, 0.009] as const, WHITE = [0.86, 0.87, 0.84] as const, rgb = (c: readonly [number, number, number]): [number, number, number] => [...c];
const outfit: Outfit = {
  coat: { col: rgb(BLACK), trim: rgb(WHITE), hem: 0.3, flare: 0.04, sleeve: 1.16, sleeves: rgb(WHITE), sash: rgb(WHITE), belt: null },
  trousers: rgb(BLACK), boots: { col: rgb(BLACK), top: 1.3, sole: 0.02 }, bracers: rgb(WHITE),
  scarf: { col: rgb(BLACK), tail: 0 }, hat: null, sword: false, hook: false, hair: { col: [0.008, 0.008, 0.01], style: 'bun' },
};
export const MAGPIE = { params: { height: 1.8, build: -0.7, muscle: -0.1, sex: 0, age: 23, legRatio: 0.5 }, seed: 88, outfit };
