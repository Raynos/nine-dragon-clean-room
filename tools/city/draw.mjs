// Writes the plan's drawings as SVG: node tools/city/draw.mjs [folder]
// For PNGs: rsvg-convert -w 1400 x.svg -o x.png
// Default folder: .vite/drawings. Prints how the cube is shared out.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';

const here = join(import.meta.dirname, '../../src/city');
const out = resolve(process.argv[2] ?? join(here, '../../.vite/drawings'));
const vite = await createServer({ root: here, configFile: false, logLevel: 'error', cacheDir: join(here, '../../.vite/draw'), server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true } });
try {
  const { PLAN } = await vite.ssrLoadModule('/plan.ts');
  const { drawings } = await vite.ssrLoadModule('/svg.ts');
  const { CityQuery } = await vite.ssrLoadModule('/query.ts');
  mkdirSync(out, { recursive: true });
  for (const [name, svg] of Object.entries(drawings(PLAN))) writeFileSync(join(out, name), svg);

  const q = new CityQuery(PLAN);
  const count = {};
  let n = 0, district = 0;
  for (let x = -248; x < 250; x += 4) for (let y = 2; y < 500; y += 4) for (let z = -248; z < 250; z += 4) {
    const s = q.at(x, y, z);
    count[s.fill] = (count[s.fill] ?? 0) + 1;
    if (s.district) district++;
    n++;
  }
  console.log(`Drawings in ${out}`);
  for (const [k, v] of Object.entries(count).sort((a, b) => b[1] - a[1])) console.log(`${k.padEnd(10)} ${((v / n) * 100).toFixed(2)} %`);
  console.log(`inside a District volume: ${((district / n) * 100).toFixed(1)} %`);
} finally {
  await vite.close();
}
