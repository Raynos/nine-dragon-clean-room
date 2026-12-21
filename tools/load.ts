// How a build reaches a phone. The physics engine comes as one script with its program packed inside as text: 4.1 MB to
// read before anything runs, and a third more to fetch. Here the program becomes a file of its own, the same bytes, which
// the browser fetches beside the scripts and compiles while it arrives. The page asks at once for what every part of the
// game needs, and not for anything else. Dev and the tests use the package as it is.
import { createHash } from 'node:crypto';
import type { Plugin } from 'vite';

const PACKED = /[\w$]+\.toByteArray\("([A-Za-z0-9+/=]{100000,})"\)\.buffer/g;

export function load(): Plugin {
  let wasm = '';
  return {
    name: 'nine-dragon-load',
    apply: 'build',
    buildStart() { wasm = ''; },
    transform: {
      filter: { id: /rapier3d-compat/ },
      handler(code) {
        const found = [...code.matchAll(PACKED)];
        if (found.length !== 1) { if (/toByteArray\("/.test(code)) this.warn('the physics package has changed inside: its program stays packed in the script'); return null; }
        const source = Buffer.from(found[0][1], 'base64');
        wasm = `assets/physics-${createHash('sha256').update(source).digest('hex').slice(0, 8)}.wasm`;
        this.emitFile({ type: 'asset', fileName: wasm, source });
        // (it takes an address, or an answer on its way, as well as bytes; scripts are in assets/ too)
        const from = `globalThis.__physics ?? new URL(/* @vite-ignore */ ${JSON.stringify(wasm.replace('assets/', './'))}, import.meta.url)`;
        return { code: code.replace(found[0][0], () => from), map: null };
      },
    },
    transformIndexHtml: {
      order: 'post',
      handler(_, { bundle }) {
        const files = Object.values(bundle ?? {});
        const shared = files.filter((c) => c.type === 'chunk' && !c.isEntry && c.name === 'engine');
        // Start the two later waves of city modules alongside physics.
        // Keep the actual imports in their normal order, including error
        // handling. Proofs, test arenas and the undressed city don't need
        // the production street meshes.
        const city = files.filter(c => c.type === 'chunk' &&
          ['play','view','workrooms','placed','place','skyline'].includes(c.name));
        const fonts = files.filter(c => /\/(song|kai)-[^/]+\.woff2$/.test(c.fileName));
        const grid = files.filter(c => /\/stack-[^/]+\.nav$/.test(c.fileName));
        const paths = [...city, ...fonts, ...grid].map(c => './' + c.fileName);
        const earlier = `if (document.documentElement.classList.contains('city') &&
          !/[?&](?:walk|at|old|stack=0|dress=0)\\b/.test(location.search))
          for(const href of ${JSON.stringify(paths)}) {
            const link = document.createElement('link');
            link.href = href;
            link.crossOrigin = 'anonymous';
            if (href.endsWith('.woff2')) { link.rel = 'preload'; link.as = 'font'; }
            else if (href.endsWith('.nav')) { link.rel = 'preload'; link.as = 'fetch'; }
            else link.rel = 'modulepreload';
            document.head.append(link);
          }`;
        const get = `fetch('./${wasm}')`;
        return [
          ...shared.map((c) => ({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: `./${c.fileName}` }, injectTo: 'head' as const })),
          ...(paths.length ? [{ tag: 'script', children: earlier, injectTo: 'head' as const }] : []),
          // (not a preload link: Safari does not hand that to a fetch, and gets the file twice)
          ...(wasm ? [{ tag: 'script', children: `__physics = ${get}.catch(() => ${get})`, injectTo: 'head' as const }] : []),
        ];
      },
    },
  };
}
