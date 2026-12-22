// A browser that cannot draw is told so in one sentence, on every page that draws. How it looks there: tools/engines.mjs --bare.
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { type Asked, SENTENCE, canDraw, tell } from '../../src/page/cannot';
import config, { findPages } from '../../vite.pages.config';

const BROWSERS: [string, Asked['gpu'], boolean, boolean][] = [
  ['WebGPU', { requestAdapter: async () => ({}) }, false, true],
  ['WebGL2 alone', undefined, true, true],
  ['WebGPU with no graphics behind it, and WebGL2', { requestAdapter: async () => null }, true, true],
  ['WebGPU with no graphics behind it, and nothing else', { requestAdapter: async () => null }, false, false],
  ['WebGPU that fails when it is asked', { requestAdapter: async () => { throw new Error('lost'); } }, false, false],
  ['nothing', undefined, false, false],
];
it.each(BROWSERS)('a browser with %s', async (_, gpu, webgl2, can) => expect(await canDraw({ gpu, webgl2: () => webgl2 })).toBe(can));

/** as much of a page as the sentence needs */
class El {
  textContent = ''; id = ''; kids: El[] = []; set = new Map<string, string>();
  constructor(readonly tag: string) {}
  setAttribute(name: string, value: string): void { this.set.set(name, value); }
  append(...kids: El[]): void { this.kids.push(...kids); }
  all(): El[] { return [this, ...this.kids.flatMap((kid) => kid.all())]; }
}
it('says the sentence, and folds the browser\'s own words under it, each once', () => {
  const body = new El('body'), add = tell({ body, createElement: (tag: string) => new El(tag) } as unknown as Document);
  add('this.gl is null'); add('this.gl is null');
  const all = body.all(), folded = all.find((el) => el.tag === 'details')!;
  expect(all.filter((el) => el.textContent === SENTENCE).map((el) => el.tag)).toEqual(['p']);
  expect(folded.all().some((el) => el.textContent.includes(SENTENCE))).toBe(false);
  expect(folded.all().find((el) => el.tag === 'pre')!.textContent).toBe('this.gl is null\n');
  // (folded: nobody opened it for him)
  expect(folded.set.has('open')).toBe(false);
});

it('is in every page that draws, before the page\'s own script', () => {
  const put = (config as { plugins: { name: string; transformIndexHtml: { handler(html: string): string } }[] }).plugins.find(({ name }) => name === 'cannot-draw')!, pages = Object.values(findPages());
  expect(pages.filter((page) => readFileSync(page, 'utf8').includes('<canvas')).length).toBeGreaterThan(20);
  for (const page of pages) {
    const html = readFileSync(page, 'utf8'), out = put.transformIndexHtml.handler(html), at = out.indexOf('/cannot.ts"'), own = out.indexOf('type="module" src="./');
    if (html.includes('<canvas')) { expect(at, page).toBeGreaterThan(0); expect(own, page).toBeGreaterThan(at); } else expect(out, page).toBe(html);
  }
});
