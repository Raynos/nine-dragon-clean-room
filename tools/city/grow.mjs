// Grows the back lanes again and writes strata/back-lanes.ts: node tools/city/grow.mjs <seed>
// The lanes stand as they are now: growing them again moves walls in every District, dressed ones too. (Last seed: 2)
// It throws away hand edits in that file; move what you want to keep into its District's own file first.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';

if (!process.argv[2]) throw new Error('This moves walls all over the city. Give a seed if you mean it.');
const here = join(import.meta.dirname, '../../src/city');
const vite = await createServer({ root: join(here, '..'), configFile: false, logLevel: 'error', cacheDir: join(here, '../../.vite/draw'), server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true } });
try {
  const { BARE } = await vite.ssrLoadModule('/city/plan.ts');
  const { grow } = await vite.ssrLoadModule('/city/grow.ts');
  const g = grow(BARE, process.argv[2]);
  const row = (o) => `      ${JSON.stringify(o)},`;
  const part = (m) => Object.entries(m).map(([d, l]) => `    '${d}': [\n${l.map(row).join('\n')}\n    ],`).join('\n');
  writeFileSync(join(here, 'strata/back-lanes.ts'), `/** Back lanes and courts in the Mass between and inside the Districts. Grown by tools/city/grow.mjs, then edited by hand. */
import type { Grown } from '../grow';

export const BACK: Grown = {
  lanes: {
${part(g.lanes)}
  },
  courts: {
${part(g.courts)}
  },
};
`);
  const all = Object.values(g.lanes).flat();
  const len = all.reduce((s, l) => s + l.path.slice(1).reduce((t, p, i) => t + Math.hypot(p[0] - l.path[i][0], p[1] - l.path[i][1], p[2] - l.path[i][2]), 0), 0);
  console.log(`${all.length} lanes, ${(len / 1000).toFixed(1)} km, ${Object.values(g.courts).flat().length} courts`);
} finally {
  await vite.close();
}
