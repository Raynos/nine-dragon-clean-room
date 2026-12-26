// Reads the theatre's windows and all that hangs on it once from the street that is drawn near by, and writes them down for the form one sees from across the gorge (src/districts/red-door/afar.ts):
//   node tools/zone/theatre-afar.mjs            writes src/districts/red-door/afar.json
// tests/districts/red-door-afar.test.ts reads them anew and says so if the street has changed since.
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const v = await createServer({ configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
try {
  const { read } = await v.ssrLoadModule('/src/districts/red-door/afar-read.ts'), all = read();
  writeFileSync('src/districts/red-door/afar.json', `{"panes":[\n${all.panes.map((r) => JSON.stringify(r)).join(',\n')}\n],"hung":[\n${all.hung.map((r) => JSON.stringify(r)).join(',\n')}\n]}\n`);
  console.log(`${all.panes.length} windows, ${all.hung.length} things on the walls`);
} finally { await v.close(); }
