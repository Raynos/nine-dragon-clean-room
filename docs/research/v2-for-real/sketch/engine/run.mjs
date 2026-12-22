// node run.mjs ./file.ts [args]  : runs a scratch .ts that imports the real engine code; writes nothing in the repo
import { runnerImport } from 'vite';
const here = import.meta.dirname, t = performance.now();
const { module } = await runnerImport(new URL(process.argv[2], import.meta.url).pathname, { configFile: false, root: here, logLevel: 'error', cacheDir: here + '/.vite', resolve: { preserveSymlinks: false } });
const out = await module.run(process.argv.slice(3));
if (out !== undefined) console.log(typeof out === 'string' ? out : JSON.stringify(out, null, 1));
console.log('total ms', Math.round(performance.now() - t));
process.exit(0);
