// One page server for everybody, on the working tree as it is. Nobody's edit reloads a page that is open.
//
//   node tools/pages.mjs       says its address, http://localhost:47353, and starts it if it does not run
//
// It ends by itself when nobody has asked it for anything for half an hour, so nobody has to close it. A server of your own is
// needed only for another commit or for files outside the repository: start that one in your run, and end it there.
import { spawn } from 'node:child_process';
import { join, resolve } from 'node:path';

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

async function serve() {
  const { createServer, loadConfigFromFile, mergeConfig } = await import('vite'), env = { command: 'serve', mode: 'development' };
  // (without hmr Vite overlooks files that come or go: whatever collects a folder with import.meta.glob kept its first list, and on 22 December the
  //  zone's streets stood without gangs. So those that collect are read again; nothing else is, and no open page notices)
  const collect = new Set(), again = (server) => () => { const { moduleGraph } = server.environments.client; for (const id of collect) for (const m of moduleGraph.getModulesByFile(id) ?? []) moduleGraph.invalidateModule(m); };
  let last = Date.now(); const own = { name: 'shared', enforce: 'pre', transform(code, id) { if (code.includes('import.meta.glob')) collect.add(id.split('?')[0]); }, configureServer(server) { server.watcher.add(['src', 'story'].map((d) => join(ROOT, d))) /* (its own folder is pages/: of these it would only know the files it has read) */;
    // (Vite also asks for each file it reads by itself, and for each of those one more listener hears of every file that changes anywhere in the repository. After five hours the server answered
    //  nobody for minutes, and all stills with it: 23 December 00:33. What lies in the folders above is watched already)
    const add = server.watcher.add.bind(server.watcher), known = ['src/', 'story/', 'pages/', 'node_modules/'].map((d) => join(ROOT, d)); server.watcher.add = (files) => { const more = [files].flat().filter((f) => !known.some((d) => String(f).startsWith(d))); if (more.length) add(more); return server.watcher; };
    server.watcher.on('add', again(server)).on('unlink', again(server)); server.middlewares.use((ask, say, next) => { if (ask.url === '/__shared') return say.end(ROOT); last = Date.now(); next(); }); } };
  const server = await createServer(mergeConfig((await loadConfigFromFile(env, join(ROOT, 'vite.pages.config.ts'))).config, {
    configFile: false, plugins: [own], cacheDir: join(ROOT, '.vite/shared'),
    server: { port: PORT, strictPort: true, host: 'localhost', hmr: false, watch: { ignored: ['**/docs/**', '**/tests/**', '**/dist/**', '**/dist-site/**', '**/dist-next/**', '**/.vite/**', '**/project/**'] } },
  }));
  await server.listen(); setInterval(() => { if (Date.now() - last > IDLE) void server.close().then(() => process.exit(0)); }, 5000);
}

if (import.meta.main) { if (process.argv[2] === '--serve') await serve(); else console.log(await shared()); }
