// What the page's workers have worked out once, kept on the disk: the cells in order, people cut and dressed, the shapes of the districts. Every test, picture and walk worked all of it
// out anew at each start. Only for our own tools: they put `PAGE` (page.mjs) before the page's scripts, and a server that knows `answers`. Players' pages know nothing of this.
//
//   GET /__made/name?of=<address of a script or file>[&for=<district>]   what it is made of now, in one word: a changed source has another one
//   GET /__made/<name>   an answer that is kept, or 204         PUT /__made/<name>   keep it
//
// MADE=0 leaves it out; MADE_AT=<folder> keeps it elsewhere, MADE_MOST=<MB> lets it grow so far. Nothing is ever changed in it, only added; when it grows over `MOST` whatever nobody has used for longest goes: looked at as it opens, and again for every 200 MB that came.
import { createReadStream, createWriteStream, mkdirSync, readdirSync, renameSync, rmSync, statSync, utimesSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { constants, createZstdCompress, createZstdDecompress } from 'node:zlib';
import { builtName, nameOf } from './closure.mjs';
import { PAGE } from './page.mjs';

const ROOT = resolve(import.meta.dirname, '../..'), MOST = Number(process.env.MADE_MOST ?? 1500) * 2 ** 20, off = process.env.MADE === '0';
/** what goes at the top of a page, so that it asks the store. With ?made=0 a page works everything out itself */
export const TAG = off ? '' : `(${PAGE})();`, tagged = (html) => (off ? html : html.replace(/<head[^>]*>/, (head) => `${head}<script>${TAG}</script>`));
/** `sources`: the checkout whose sources a development server gives out; `built`: or the folder of a built game */
export function store({ sources, built, at = process.env.MADE_AT ?? join(ROOT, '.vite/made') }) {
  if (off) return () => false; mkdirSync(at, { recursive: true }); tidy(at); let fresh = 0; const names = new Map();
  const fileOf = (url) => { const path = decodeURIComponent(new URL(url, 'http://x').pathname); return built ? join(built, path) : path.startsWith('/@fs/') ? path.slice(4) : join(sources, 'pages', path); };
  const skips = (f) => /\/districts\/[^/]+\/(shapes|look)\.ts$/.test(f);
  const name = async (url, id) => {
    const file = fileOf(url); if (built) return names.get(file) ?? names.set(file, builtName(dirname(file), basename(file))).get(file);
    if (!file.startsWith(`${sources}/`)) throw new Error('not one of ours'); /* (the worker brings the cards of all districts, and one of those changes every minute. A district's shapes can only know what their own script brings, so of the others' files those count, and no more) */
    return nameOf([file], { root: sources, lock: join(sources, 'pnpm-lock.yaml'), skips, ...(id && { leaves: (f) => /\/src\/districts\/[^/]+\//.test(f), and: join(sources, 'src/districts', id, 'shapes.ts') }) });
  };
  /** true: it was for the store */
  return (ask, say) => {
    if (!ask.url.startsWith('/__made/')) return false;
    void (async () => {
      const url = new URL(ask.url, 'http://x'), key = url.pathname.slice(8); if (key === 'name') { say.end(await name(url.searchParams.get('of'), url.searchParams.get('for'))); return; }
      if (!/^[0-9a-f]{64}$/.test(key)) { say.writeHead(400).end(); return; } const file = join(at, key.slice(0, 2), key);
      if (ask.method === 'PUT') { mkdirSync(dirname(file), { recursive: true }); const wet = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}`; let came = 0; try { await pipeline(ask, async function* (all) { for await (const b of all) { came += b.length; yield b; } }, createZstdCompress({ params: { [constants.ZSTD_c_compressionLevel]: 1 } }), createWriteStream(wet)); if (came !== Number(ask.headers['content-length'])) throw new Error('cut off'); renameSync(wet, file); } catch (e) { rmSync(wet, { force: true }); throw e; } say.writeHead(204).end(); fresh += came; if (fresh > 200 * 2 ** 20) { fresh = 0; tidy(at); } return; }
      let size; try { ({ size } = statSync(file)); } catch { say.writeHead(204).end(); return; } const now = new Date(); utimesSync(file, now, now); const head = { 'content-type': 'application/octet-stream', 'cache-control': 'no-store' };
      if (/\bzstd\b/.test(ask.headers['accept-encoding'] ?? '')) { say.writeHead(200, { ...head, 'content-encoding': 'zstd', 'content-length': size }); await pipeline(createReadStream(file), say); } else { say.writeHead(200, head); await pipeline(createReadStream(file), createZstdDecompress(), say); }
    })().catch((e) => { if (!say.headersSent) say.writeHead(500); say.end(String(e.message ?? e)); });
    return true;
  };
}
function tidy(at) {
  const all = readdirSync(at, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).flatMap((f) => { const file = join(f.parentPath, f.name); try { const s = statSync(file); return [{ file, size: s.size, used: s.mtimeMs }]; } catch { return []; } }).sort((a, b) => b.used - a.used);
  let sum = 0; for (const { file, size } of all) { sum += size; if (sum > MOST) rmSync(file, { force: true }); }
}
