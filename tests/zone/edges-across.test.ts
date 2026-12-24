// No unseen edge stands across a floor one walks on. An edge belongs over a rail with a drop behind it. When the west end of Goodnight Bridge was laid beside the Hanging Village, one of the
// village's stayed where the drop had been, in the middle of the new terrace: nobody came off the bridge, and the arrow led him to and fro (24 December 2026).
import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import { all } from './follows';

const DIR = `src/zone/city/edges/${now.city}/`, /** m to either side of it, and how far apart in height the two floors may lie */ ASIDE = .75, LEVEL = .35;
it.each(readdirSync(DIR))('%s', (file) => {
  const across: string[] = [];
  for (const row of JSON.parse(readFileSync(DIR + file, 'utf8')) as [number, number, number, number, number, number][]) {
    const [x, y, z, half, , turn] = row, t = turn * Math.PI / 180, along = [Math.cos(t), -Math.sin(t)] as const, out = [Math.sin(t), Math.cos(t)] as const, n = Math.max(2, Math.round(half * 4)); let open = 0;
    for (let i = 0; i <= n; i++) {
      const s = (i / n * 2 - 1) * (half - .1), px = x + along[0] * s, pz = z + along[1] * s, side = (e: number, foot: number) => all.nearest({ x: px + out[0] * e, y: foot, z: pz + out[1] * e }, .45);
      /* (its middle hangs a good metre over the floor its rail stands on) */ if ([1.1, 1.6, .6].some((d) => { const a = side(ASIDE, y - d), b = side(-ASIDE, y - d); return a && b && Math.abs(a.y - b.y) < LEVEL && Math.abs(a.y - y + d) < .5 && all.lineClear(a, b); })) open++;
    }
    // (the end of one may reach a hand's breadth on to a way beside its rail)
    if (open > n / 2) across.push(`${JSON.stringify(row)}: floor on both sides at ${open} of ${n + 1} places`);
  }
  expect(across).toEqual([]);
}, 60_000);
