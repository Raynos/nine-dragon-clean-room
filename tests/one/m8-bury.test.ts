// What the owner decides about the burying is one line each (src/one/m8/answers.ts): whoever he names, all eight are there, and nobody stands in the
// coffin, in another or in the way.
import { expect, it } from 'vitest';
import { ANSWERS, MOURNERS } from '../../src/one/m8/answers';
import { BIER, placed } from '../../src/one/m8/bury';

const all = Object.keys(MOURNERS) as (keyof typeof MOURNERS)[];
it.each([[ANSWERS.nearest], [['yun']], [['fong', 'fei']], [['wu', 'rain', 'fei', 'fong']], [['shek', 'yun', 'king']]] as [typeof ANSWERS.nearest][])('%s nearest: everybody has a place of his own', (nearest) => {
  const { near, behind } = placed(nearest), men = [...near, ...behind]; expect(men.map((m) => m.name).sort()).toEqual([...all].sort()); expect(near.map((m) => m.name)).toEqual([...nearest]);
  for (const m of men) { expect(Math.abs(m.z - BIER.z), m.name).toBeGreaterThan(1); for (const o of men) if (o !== m) expect(Math.hypot(o.x - m.x, o.z - m.z), `${m.name} and ${o.name}`).toBeGreaterThan(0.6); }
});
