// While the site is built, the shapes of the heads and of their hair are packed (src/core/packed.ts); src/faces/file.ts puts them back. The files in the
// repository stay as tools/faces/pack.py wrote them, and a development server gives them out like that.
import { readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import type { Plugin } from 'vite';
import { pack, unpack, type Run } from '../src/core/packed.ts';
import type { HeadFile, Piece } from '../src/faces/file.ts';

/** every list of a head that lies in this file, by its head.json */
export function runsOf(head: Pick<HeadFile, 'parts'>, file: string): Run[] {
  const runs: Run[] = [], add = (of: readonly number[] | undefined, width: 1 | 2, step: number): void => { if (of?.[1]) runs.push({ at: of[0]!, bytes: of[1] * width, width, step }); };
  for (const p of Object.values(head.parts as Record<string, Piece>)) {
    if (p.file !== file) continue;
    add(p.index, 2, 1); add(p.place, 2, 3); add(p.normal, 1, 3); add(p.uv, 2, 2); add(p.same, 2, 1); add(p.shade, 1, 1); add(p.low, 1, 1); add(p.strip, 1, 4); add(p.along, 1, 3); add(p.root, 2, 1); add(p.bone, 1, 2); add(p.share, 1, 1);
    for (const m of Object.values(p.moves)) { add(m.at, 2, 1); add(m.by, 2, 3); }
  }
  return runs.sort((a, b) => a.at - b.at);
}
const size = (b: Uint8Array): number => gzipSync(b, { level: 6 }).length;
/** packed, and compared with what comes out of it again */
export function packHead(path: string): Uint8Array {
  const plain = new Uint8Array(readFileSync(path)), head = JSON.parse(readFileSync(join(dirname(path), 'head.json'), 'utf8')) as HeadFile, packed = pack(plain, runsOf(head, basename(path, '.bin')), size);
  if (Buffer.compare(Buffer.from(unpack(packed.slice().buffer)), plain)) throw new Error(`${path} does not come out of its package as it went in`); return packed;
}
/** (the page and each of its workers are built one by one, with the same heads) */ const done = new Map<string, Uint8Array>();
export function packedHeads(): Plugin {
  return {
    name: 'nine-dragon-packed-heads', apply: 'build', enforce: 'pre',
    load: { filter: { id: /\/faces\/heads\/[^/]+\/\w+\.bin\?url$/ }, handler(id) { const path = id.split('?')[0]!; let source = done.get(path); if (!source) done.set(path, source = packHead(path)); const ref = this.emitFile({ type: 'asset', name: basename(path), source }); return { code: `export default import.meta.ROLLUP_FILE_URL_${ref};`, map: null }; } },
  };
}
