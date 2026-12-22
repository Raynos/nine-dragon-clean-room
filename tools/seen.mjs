// Look round a test ground once from every place in it, and write which cells show from where.
//
//   node tools/timing.mjs --busy -- node tools/seen.mjs blocks [--with 6]
//   node tools/timing.mjs --busy -- node tools/seen.mjs <a city's file>.json      writes <the same>.seen beside it
//
// writes pages/walk/seen/<ground>.seen, with so many processes (6). It is a heavy job, so it takes its place in the timing queue.
//
// 4,096 places in a whole city: 440 s with six processes on a busy Mac. Run it again when a ground has changed.
import { fork } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { setPriority } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { runnerImport } from 'vite';

setPriority(19); // (behind everybody's tests)
const ROOT = resolve(import.meta.dirname, '..'), OUT = join(ROOT, 'pages/walk/seen'), args = process.argv.slice(2), id = args[0], files = { blocks: 'blocks' };
const city = id?.endsWith('.json') ? resolve(id) : null;
if (!city && !files[id]) { console.error(`Name one ground: ${Object.keys(files).join(', ')}`); process.exit(1); }
const at = args.indexOf('--with'), many = at < 0 ? 6 : Number(args[at + 1]), part = process.env.SEEN_PART;
if (part !== undefined) {
  const load = async (file) => (await runnerImport(join(ROOT, file), { configFile: false, root: ROOT, logLevel: 'error' })).module;
  const { bakeGroundSeen } = await load('src/far/bake-ground.ts'), ground = city
    ? { make: async () => (await load('src/page/pieces.ts')).cityOf(JSON.parse(readFileSync(city, 'utf8'))) }
    : (await load(`src/page/grounds/${files[id]}.ts`)).grounds.find((g) => g.id === id);
  const bits = await bakeGroundSeen(ground, Number(part), many); process.send(Buffer.from(bits).toString('base64'), () => process.exit(0));
} else {
  const t = performance.now(), parts = await Promise.all(Array.from({ length: many }, (_, n) => new Promise((done, no) => { let got; const p = fork(import.meta.filename, args, { env: { ...process.env, SEEN_PART: String(n) } }); p.on('message', (m) => { got = Buffer.from(m, 'base64'); }); p.on('exit', (code) => (got ? done(got) : no(new Error(`part ${n} ended with ${code}`)))); })));
  const all = Buffer.alloc(parts[0].length); for (const p of parts) for (let i = 0; i < all.length; i++) all[i] |= p[i];
  mkdirSync(OUT, { recursive: true }); writeFileSync(city ? city.replace(/\.json$/, '.seen') : join(OUT, `${id}.seen`), all);
  console.log(`${basename(id)}: ${(all.length / 1024).toFixed(0)} KB in ${((performance.now() - t) / 1000).toFixed(0)} s with ${many} processes`);
}
