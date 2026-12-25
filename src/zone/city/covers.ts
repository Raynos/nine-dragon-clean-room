// Roofs that are only drawn, of cloth, tin and matting: no body and no wall to the light, so the rain's map (look/light/roofs.ts) knew nothing of them, and it rained through. Here they are, for the rain alone.
// Found and written by tools/zone/covers.mjs into covers/<city>.json: where something flat is drawn with a floor under it, and no box at its height or over it.

/** low x and z, high x and z, the height: tenths of a metre in the city's own axes */
export type Cover = readonly [x0: number, z0: number, x1: number, z1: number, y: number];
const FILES = import.meta.glob<readonly Cover[]>('./covers/*.json', { import: 'default' }), /** m */ THICK = .1;
export const coverBoxes = (rows: readonly Cover[]): Float32Array => Float32Array.from(rows.flatMap(([x0, z0, x1, z1, y]) => [x0 / 10, y / 10 - THICK, z0 / 10, x1 / 10, y / 10, z1 / 10]));
/** null: none are written for this city, or they did not come: then it rains through as before */
export const coversOf = async (city: string): Promise<Float32Array | null> => { const get = FILES[`./covers/${city}.json`]; return get ? get().then(coverBoxes, () => null) : null; };
