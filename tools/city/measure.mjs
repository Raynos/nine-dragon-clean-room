// Prints how much of a maze each District is: node tools/city/measure.mjs. The numbers are explained in measure.ts.
import { join } from 'node:path';
import { createServer } from 'vite';

const here = join(import.meta.dirname, '../../src/city');
const vite = await createServer({ root: join(here, '..'), configFile: false, logLevel: 'error', cacheDir: join(here, '../../.vite/draw'), server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true } });
try {
  const { PLAN } = await vite.ssrLoadModule('/city/plan.ts');
  const { measure } = await vite.ssrLoadModule('/city/measure.ts');
  const all = measure(PLAN), row = (c) => `| ${c.join(' | ')} |`, sum = (k) => all.reduce((s, m) => s + m[k], 0);
  console.log(row(['#', 'District', 'St', 'Dead', 'Junc', 'Lvl', 'See', 'Pl', '>12', 'Foot', 'Other']));
  console.log(row(['-:', '---', '-:', '-:', '-:', '-:', '-:', '-:', '-:', '-:', '-:']));
  for (const m of all) console.log(row([m.n, m.name, `${m.streets}+${m.lanes}`, m.deadEnds, m.junctions, m.levels, m.sight, m.places, m.wide, m.onFoot, m.other]));
  console.log(row(['', 'All', `${sum('streets')}+${sum('lanes')}`, sum('deadEnds'), sum('junctions'), sum('levels'), Math.round(sum('sight') / all.length), sum('places'), sum('wide'), sum('onFoot'), sum('other')]));
  console.log();
  for (const m of all) console.log(row([m.n, m.name, m.next.map((k) => `${k.n}: ${k.turns}/${k.choices}`).join(', ')]));
  const go = all.flatMap((m) => m.next), mean = (k) => (go.reduce((s, g) => s + g[k], 0) / go.length).toFixed(1);
  console.log(`\n${go.length} ways: ${mean('turns')} turns, ${mean('choices')} junctions, ${mean('metres')} m on average; most turns ${Math.max(...go.map((g) => g.turns))}, most junctions ${Math.max(...go.map((g) => g.choices))}; ${(sum('metres') / 1000).toFixed(1)} km of street`);
} finally {
  await vite.close();
}
