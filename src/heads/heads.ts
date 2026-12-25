// The heads out of their file, on the page or in the worker. Fetched once; whoever is not in it, or a page that never asked,
// gets `undefined`, and create() builds the head itself.
import type { HeadBuild } from '../hero/head';
import { comes } from '../zone/comes';
import { HeadFile, type Who } from './file';

const files: HeadFile[] = [], asked = new Map<string, Promise<void>>();
/** never fails: without the file the heads are built, only slower */
export function fetchHeads(url: string): Promise<void> {
  let p = asked.get(url);
  if (!p) asked.set(url, (p = (async () => {
    try {
      /* (the page asks again for whatever breaks off, pages/one/index.html; a worker has nothing of that) */ const file = await comes(async () => {
        const res = await fetch(url);
        if (!res.ok || !res.body) throw new Error(`the heads answered ${res.status}`);
        return new HeadFile(new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()));
      }, typeof document === 'undefined' ? [500, 2000, 5000] : []);
      files.push(file);
    } catch (e) { console.warn(`the heads are built on the page: ${url}: ${String(e)}`); }
  })()));
  return p;
}
export function headFor(w: Who): HeadBuild | undefined { for (const f of files) { const h = f.head(w); if (h) return h; } return undefined; }
