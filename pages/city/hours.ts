// The two hours of the city's page: the evening of the first mission, and noon, by which one sees everything. Numbers only, no three.js:
// the tool that works out the light beforehand (tools/city-light.ts) reads them too.
import { toSun } from '../../src/look/light/hours';

type RGB = readonly [number, number, number];
/** what the tool made: 4 m cells, the lowest corner `low`; `cells`: six pictures one after the other, a byte a cell, x first and then y: the root of the light of lamps and walls in red, green and blue, the share of open sky, and the share of the evening's and of the noon's sun that gets there */
export interface CityLightFile { cell: number; n: [number, number, number]; low: [number, number, number]; lamps: number; /** as text (base64) in the city's own file, as bytes in the smaller one */ cells: string | Uint8Array<ArrayBuffer> }
export interface Hour {
  /** the sun's light, the sky's on a face turned up, and what comes from below */ sun: RGB; sky: RGB; ground: RGB;
  /** as seen: overhead, at the skyline, round the sun, a strip of the last light along the skyline, and the air under it */ zenith: RGB; skyline: RGB; glow: RGB; strip: RGB; under: RGB; cloud: number;
  /** light lost a metre in the haze: at least so much, and so much up to 120 m; above that half of it every 130 m */ haze: readonly [number, number];
  /** share of its strength with which what shines by itself is seen: windows, signs, lanterns, and what they throw on the street */ lit: number; thrown: number; /** lamps of the low city */ far: number; /** how many times brighter than that windows and signs 160 m off and farther shine, for the sun on the walls round them drowns them; and the share of the sun that is left on walls so far off */ homes: number; dusk: number; /** the share of the sky's light that is left where none of it gets in */ least: number; /** the light that goes with him */ own: number;
  /** the picture step: times its exposure, saturation and contrast, and from where its glow begins */ lens: RGB; /** and how far its eye opens and closes with what it sees */ eye: number; glowFrom: number;
  /** the haze, row behind row: its light where no sky gets in (a share of the skyline's), how much it glows with the lamps in it, how far what burns shines through it, and how much cooler it gets with every step back; each 0 to 1 */ rows: readonly [number, number, number, number];
  /** where no sky gets in: so many times the light of the walls for whoever stands there */ folk: number;
  /** the share of its own colour a house of the city never loses in the haze, for a lens outside the city; for one inside it is nought */ kept: number;
  /** the haze before the city's own walls: how much of the last sun is in it (0.45 before all that lies outside), and how bright it is where the sky stands open (1 outside) */ walls: readonly [number, number];
}
/** towards each sun, the evening's light on walls, and the most a cell can hold */
export const SUNS = { evening: { dir: toSun({ bearing: 262, height: 11 }), colour: [9, 3.9, 1.35] as RGB }, noon: { dir: toSun({ bearing: 205, height: 58 }) }, most: 12 } as const;
export const HOURS: Record<'evening' | 'noon', Hour> = {
  // (the first mission's dusk at .2, src/look/light/one.ts; its sun stands 5 degrees higher here, or it would touch no street at all)
  evening: { sun: SUNS.evening.colour, sky: [1.46, 1.53, 2.06], ground: [0.95, 0.68, 0.56], zenith: [0.14, 0.19, 0.38], skyline: [0.5, 0.38, 0.6], glow: [1.04, 0.38, 0.11], strip: [1.88, 0.71, 0.22], under: [0.22, 0.2, 0.31], cloud: 0.8, haze: [0.001, 0.0085], lit: 1.15, thrown: 5.5, far: 0.6, homes: 3.5, dusk: 0.75, least: 0.3, own: 1.5, lens: [1.3, 1.1, 0.6], eye: 0.6, glowFrom: 2, rows: [0.36, 0.08, 1, 1], folk: 1.9, kept: 0.3, walls: [0.15, 0.45] },
  noon: { sun: [15, 13.6, 11.6], sky: [3.9, 5, 6.8], ground: [1.7, 1.6, 1.45], zenith: [0.85, 1.45, 2.6], skyline: [3, 3.3, 3.7], glow: [0.6, 0.55, 0.45], strip: [0, 0, 0], under: [2, 2.25, 2.6], cloud: 0, haze: [0.0006, 0.004], lit: 0.12, thrown: 0, far: 0, homes: 1, dusk: 1, least: 0.6, own: 0, lens: [1.04, 1.12, 0.5], eye: 1, glowFrom: 6, rows: [0.25, 0.3, 1, 0.6], folk: 1, kept: 0, walls: [0.45, 1] },
};
