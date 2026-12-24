// One page server for everybody, on the working tree as it is. Nobody's edit reloads a page that is open.
//
//   node tools/pages.mjs       says its address, http://localhost:47353, and starts it if it does not run
//
// It ends by itself when nobody has asked it for anything for half an hour, so nobody has to close it. A server of your own is
// needed only for another commit or for files outside the repository: start that one in your run, and end it there.
import { spawn } from 'node:child_process';
import { statSync } from 'node:fs';
import { readdir, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { store, TAG } from './made/store.mjs';

const ROOT = resolve(import.meta.dirname, '..'), PORT = Number(process.env.PAGES_PORT ?? 47353), IDLE = Number(process.env.PAGES_IDLE ?? 1800) * 1000;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const answers = async (port) => { try { return (await (await fetch(`http://localhost:${port}/__shared`, { signal: AbortSignal.timeout(20_000) })).text()) === ROOT; } catch { return false; } };

/** its address; it is started if it does not run */
export async function shared(port = PORT) {
  if (!(await answers(port))) {
    const { ROOM_PLACE: _, ...env } = process.env;                              // (it outlives the run that starts it)
    spawn(process.execPath, [import.meta.filename, '--serve'], { cwd: ROOT, stdio: 'ignore', detached: true, env: { ...env, PAGES_PORT: String(port) } }).unref();
    for (let i = 0; !(await answers(port)); i++) { if (i > 90) throw new Error(`no page server on port ${port}: is it somebody else's?`); await pause(1000); }
  }
  return `http://localhost:${port}`;
}

/** Every file is given out as it lies on the disk now. Each time one is asked for, it is looked whether it changed since Vite read it, and then Vite reads it again.
 *  Vite's own watch did that before and missed files that were put in place of the old one, as tools/ship.mjs and most editors do: after two hours 23 of 2,082 were old ones,
 *  and the city stood without people (23 December 2026, 04:02). It also kept the server from answering, for each file had a listener. There is no watch any more. */
export function asOnDisk(root) {
  const read = new Map(), lists = new Set(), fileOf = (id) => id.split('?')[0], mine = (file) => file.startsWith(`${root}/`) && !file.includes('/node_modules/'), sign = (s) => `${s.mtimeMs} ${s.size} ${s.ino}`;
  // (what a list by a pattern, import.meta.glob, may hold: only the names count)
  const names = async () => (await Promise.all(['src', 'story', 'districts', 'pages'].map((d) => readdir(join(root, d), { recursive: true }).catch(() => [])))).flat().sort().join('\n'); let had = null;
  return { name: 'as-on-disk', enforce: 'pre',
    load(id) { const file = fileOf(id); if (mine(file)) try { read.set(file, sign(statSync(file))); } catch { read.delete(file); } return null; },
    transform(code, id) { if (code.includes('import.meta.glob')) lists.add(fileOf(id)); },
    configureServer(server) {
      const again = (file) => { const { moduleGraph } = server.environments.client; for (const m of moduleGraph.getModulesByFile(file) ?? []) moduleGraph.invalidateModule(m); };
      server.middlewares.use(async (ask, say, next) => {
        try {
          const path = decodeURIComponent(fileOf(ask.url)), file = path.startsWith('/@fs/') ? path.slice(4) : join(root, 'pages', path);
          if (/\/$|\.html$/.test(path)) { const now = await names(); if (had !== null && had !== now) for (const list of lists) again(list); had = now; }
          else if (read.has(file)) { const now = await stat(file).then(sign, () => ''); if (read.get(file) !== now) { read.delete(file); again(file); } }
        } catch { /* (an address nobody can read: Vite says so) */ }
        next();
      });
    } };
}

async function serve() {
  const { createServer, loadConfigFromFile, mergeConfig } = await import('vite'), env = { command: 'serve', mode: 'development' };
  // (what the workers have worked out once is kept, and read by every later start: made/store.mjs)
  let last = Date.now(); const kept = store({ sources: ROOT }), own = { name: 'shared', transformIndexHtml: () => (TAG ? [{ tag: 'script', children: TAG, injectTo: 'head-prepend' }] : []),
    configureServer(server) { server.middlewares.use((ask, say, next) => { if (ask.url === '/__shared') return say.end(ROOT); last = Date.now(); if (!kept(ask, say)) next(); }); } };
  const config = mergeConfig((await loadConfigFromFile(env, join(ROOT, 'vite.pages.config.ts'))).config, {
    configFile: false, plugins: [own, asOnDisk(ROOT)], cacheDir: join(ROOT, '.vite/shared'),
    server: { port: PORT, strictPort: true, host: 'localhost', hmr: false },
  });
  /* (mergeConfig leaves out what is null: so it watched all the same, and a change of many files at once made everybody's pages wait up to 43 s. asOnDisk looks at each file when it is asked for) */ config.server.watch = null;
  const server = await createServer(config);
  await server.listen(); setInterval(() => { if (Date.now() - last > IDLE) void server.close().then(() => process.exit(0)); }, 5000);
}

if (import.meta.main) { if (process.argv[2] === '--serve') await serve(); else console.log(await shared()); }
