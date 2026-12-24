import { existsSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { defineConfig } from 'vite';
import { cutPictures } from './tools/cut-pictures';
import { importsAgain } from './tools/import-again';
import { joinedCode } from './tools/join-code';
import { packedHeads } from './tools/packed-heads';
import { physicsFile } from './tools/physics-file';

// The new game and its test pages. Every pages/**/index.html is one page, found by folder, so adding
// a page edits no shared file. The site serves them under next/:
//   pages/index.html          next/
//   pages/looks/index.html    next/looks/
//
//   pnpm next                 serves them on port 47331. A helper adds --port and its own number
//   pnpm next:build           writes them to dist-next/
const ROOT = import.meta.dirname;
const PAGES = resolve(ROOT, 'pages');

/** Every page's html file, by the name of its folder. */
export function findPages(folder = PAGES): Record<string, string> {
  const found: Record<string, string> = {};
  const folders = readdirSync(folder, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => join(entry.parentPath, entry.name));
  for (const dir of [folder, ...folders]) {
    const page = join(dir, 'index.html');
    if (existsSync(page)) found[relative(folder, dir).replaceAll('\\', '/') || 'game'] = page;
  }
  return found;
}

export default defineConfig({
  root: PAGES,
  base: './',
  cacheDir: resolve(ROOT, '.vite/next'),
  publicDir: false,
  // A page that draws first asks whether this browser can draw at all, and says so in one sentence if not.
  plugins: [physicsFile(['one/index.html']), packedHeads(), cutPictures(), importsAgain(), {
    name: 'cannot-draw',
    transformIndexHtml: { order: 'pre', handler: (html) => !html.includes('<canvas') ? html : html.replace(/<script[^>]*type="module"/, (own) => `<script type="module" src="/@fs${resolve(ROOT, 'src/page/cannot.ts')}"></script>\n${own}`) },
  }],
  server: { port: 47331, strictPort: true, host: true, fs: { allow: [ROOT] } },
  preview: { port: 47331, strictPort: true, host: true },
  // (a worker may load a script of its own when it needs one: src/zone/city/shapes-worker.ts. It is a build of its own: without the same steps for heads and pictures theirs would lie on the site twice)
  worker: { format: 'es', plugins: () => [packedHeads(), cutPictures(), importsAgain()] },
  build: {
    target: 'es2022',
    outDir: resolve(ROOT, 'dist-next'),
    emptyOutDir: true,
    chunkSizeWarningLimit: 4000,
    rolldownOptions: {
      input: findPages(),
      // Big, and the same from one build to the next, so a returning player keeps them.
      output: { codeSplitting: { groups: [{ name: 'engine', test: /node_modules[\\/].*(three[\\/]build|rapier3d-compat)/, priority: 9 }, /* (what is always fetched together) */ ...joinedCode(ROOT)] } },
    },
  },
});
