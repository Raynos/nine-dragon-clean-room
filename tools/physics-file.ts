// The physics engine comes as one script with its program packed inside as text: 4.1 MB to read before anything runs, and a third
// more to fetch. In a build of the new pages the program is a file of its own, the same bytes, which the browser compiles while it
// arrives; a page in `early` asks for it before its first script is read. Dev and the tests use the package as it is.
// (Found out by the old game's build, tools/load.ts.)
import { createHash } from 'node:crypto';
import type { Plugin } from 'vite';

const PACKED = /[\w$]+\.toByteArray\("([A-Za-z0-9+/=]{100000,})"\)\.buffer/g;
/** the way from a page's html to the build's folder: 'one/index.html' is one up */
export const up = (page: string): string => '../'.repeat(page.replace(/^\//, '').split('/').length - 1) || './';

export function physicsFile(early: readonly string[]): Plugin {
  let name = '';
  return {
    name: 'nine-dragon-physics-file', apply: 'build', buildStart() { name = ''; },
    transform: {
      filter: { id: /rapier3d-compat/ },
      handler(code) {
        const found = [...code.matchAll(PACKED)];
        if (found.length !== 1) { if (/toByteArray\("/.test(code)) this.warn('the physics package has changed inside: its program stays packed in the script'); return null; }
        const source = Buffer.from(found[0][1], 'base64'); name = `physics-${createHash('sha256').update(source).digest('hex').slice(0, 8)}.wasm`; this.emitFile({ type: 'asset', fileName: `assets/${name}`, source });
        // (an answer on its way can be read once: whoever asks a second time, or in a worker, fetches the file itself. The scripts are in assets/ too)
        return { code: code.replace(found[0][0], () => `((g) => { const on = g.__physics; g.__physics = undefined; return on ?? new URL(/* @vite-ignore */ ${JSON.stringify(`./${name}`)}, import.meta.url); })(globalThis)`), map: null };
      },
    },
    transformIndexHtml: {
      order: 'post',
      handler(_, { path }) {
        // (not a preload link: Safari does not hand that to a fetch, and gets the file twice. Its address stands in an attribute of its own, where tools/front-door.ts finds it)
        if (!name || !early.includes(path.replace(/^\//, ''))) return [];
        return [{ tag: 'meta', attrs: { name: 'physics', content: `${up(path)}assets/${name}` }, injectTo: 'head' as const }, { tag: 'script', children: `{ const at = document.querySelector('meta[name=physics]').content, get = () => fetch(at); __physics = get().catch(get); }`, injectTo: 'head' as const }];
      },
    },
  };
}
