// node tools/v3/supply-paths.mjs --write   regenerates the walking strips from the current city
// node tools/v3/supply-paths.mjs           checks every strip against today's standing scenery
import { runnerImport } from 'vite';
import { resolve } from 'node:path';
const { module: { trace } } = await runnerImport(resolve('tools/v3/supply-paths.ts'), { configFile: false, logLevel: 'error' });
trace(process.argv.includes('--write'), process.argv.includes('--survey'));
