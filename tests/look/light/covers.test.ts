// Roofs that are only drawn (cloth, tin, matting) keep the rain off too, and change nothing else.
import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import now from '../../../pages/city/now.json';
import { Boxes } from '../../../src/look/light/boxes';
import { rainsAt, roofsRound } from '../../../src/look/light/roofs';
import { coverBoxes, type Cover } from '../../../src/zone/city/covers';

const DIR = new URL('../../../src/zone/city/covers/', import.meta.url), rows = JSON.parse(readFileSync(new URL(`${now.city}.json`, DIR), 'utf8')) as Cover[];
const none = new Boxes(new Float32Array(0)), covers = new Boxes(coverBoxes(rows));

it('are written for the city that is out', () => { expect(readdirSync(DIR)).toContain(`${now.city}.json`); expect(rows.length).toBeGreaterThan(300); expect(rows.every(([x0, z0, x1, z1, y]) => x0 < x1 && z0 < z1 && Number.isFinite(y))).toBe(true); });
it('keep the stage of Mask Yard dry, where it rained through the red cloth', () => {
  const stage = [125, 193.6, 8.5] as const; expect(rainsAt(roofsRound(none, ...stage, [0, 0]), ...stage)).toBe(true); expect(rainsAt(roofsRound([none, covers], ...stage, [0, 0]), ...stage)).toBe(false);
});
it('let it rain beside a roof as before', () => { const own = new Boxes([0, 0, 0, 10, .2, 10]), roof = new Boxes([0, 5, 0, 4, 5.1, 4]), m = roofsRound([own, roof], 5, 1, 5, [0, 0]); expect(rainsAt(m, 2, 1, 2)).toBe(false); expect(rainsAt(m, 8, 1, 8)).toBe(true); });
