// While the site is built, the compressed pictures are cut in two (src/core/ktx-cut.ts): the game begins without their sharpest step, and gets it once he can move.
// Their address is then that of the smaller one with the name of the rest behind a `#` (src/look/pictures.ts). The scanned surfaces, which a phone never needs in full, have a
// pair of addresses (src/look/scans/scans.ts). A development server gives the whole files out.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import type { Plugin } from 'vite';
import { cut, whole } from '../src/core/ktx-cut.ts';

/** bytes: less than that isn't worth asking twice */ const LEAST = 40_000;

export function cutPictures(): Plugin {
  return {
    name: 'nine-dragon-cut-pictures', apply: 'build', enforce: 'pre',
    load: { filter: { id: /\/src\/.*\.ktx2\?url$/ }, handler(id) {
      const path = id.split('?')[0]!, file = readFileSync(path), two = cut(file); if (!two || two.sharp.length < LEAST) return null;
      if (Buffer.compare(whole(two.low, two.sharp), file)) throw new Error(`${path} does not come together again as it was`);
      const name = basename(path, '.ktx2'), low = this.emitFile({ type: 'asset', name: `${name}.ktx2`, source: two.low }), sharp = this.emitFile({ type: 'asset', name: `${name}.sharp.bin`, source: two.sharp });
      return { code: /\/look\/scans\/files\//.test(path) ? `export default [import.meta.ROLLUP_FILE_URL_${low}, import.meta.ROLLUP_FILE_URL_${sharp}];` : `export default import.meta.ROLLUP_FILE_URL_${low} + '#' + import.meta.ROLLUP_FILE_URL_${sharp}.split('/').pop();`, map: null };
    } },
  };
}
