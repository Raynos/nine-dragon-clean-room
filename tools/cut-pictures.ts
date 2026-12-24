// While the site is built, the scanned surfaces are cut in two (src/core/ktx-cut.ts): the game begins without their sharpest step, and a phone never asks for it.
// Their address is then a pair, [without it, the rest]. A development server gives the whole files out, with one address each.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import type { Plugin } from 'vite';
import { cut, whole } from '../src/core/ktx-cut.ts';

export function cutPictures(): Plugin {
  return {
    name: 'nine-dragon-cut-pictures', apply: 'build', enforce: 'pre',
    load: { filter: { id: /\/look\/scans\/files\/[\w.-]+\.ktx2\?url$/ }, handler(id) {
      const path = id.split('?')[0]!, file = readFileSync(path), two = cut(file); if (!two) return null;
      if (Buffer.compare(whole(two.low, two.sharp), file)) throw new Error(`${path} does not come together again as it was`);
      const name = basename(path, '.ktx2'), low = this.emitFile({ type: 'asset', name: `${name}.ktx2`, source: two.low }), sharp = this.emitFile({ type: 'asset', name: `${name}.sharp.bin`, source: two.sharp });
      return { code: `export default [import.meta.ROLLUP_FILE_URL_${low}, import.meta.ROLLUP_FILE_URL_${sharp}];`, map: null };
    } },
  };
}
