// What asks for a key and what is being said is known in every picture, and the page is not searched for it.
import { afterEach, expect, test, vi } from 'vitest';
import { Over } from '../../src/mmo/hud/over';

interface El { classes: string[]; hidden: boolean; id?: string }
const real = (e: El): Element => ({ is: e, hasAttribute: (n: string) => n === 'hidden' && e.hidden, classList: { contains: (c: string) => e.classes.includes(c) } }) as unknown as Element;
/** a page whose lists are the browser's own: always as the page is now */
function page(all: El[]): { asked: number } {
  const seen = { asked: 0 }, made = new Map<El, Element>(), of = (e: El): Element => { if (!made.has(e)) made.set(e, real(e)); return made.get(e)!; };
  vi.stubGlobal('document', {
    createElement: () => ({ className: '', append: () => undefined, style: {}, dataset: {} }),
    getElementsByClassName: (c: string) => { seen.asked++; return { *[Symbol.iterator]() { for (const e of all) if (e.classes.includes(c)) yield of(e); } }; },
    getElementById: (id: string) => { const e = all.find((x) => x.id === id); return e ? of(e) : null; },
    querySelectorAll: () => { throw new Error('the page is searched'); },
  }); return seen;
}
afterEach(() => { vi.unstubAllGlobals(); });

test('the same signs as before: open hints, a cast and words that are on, and the open count', () => {
  const hint: El = { classes: ['hint-box'], hidden: false }, shut: El = { classes: ['hint-box'], hidden: true }, cast: El = { classes: ['mmo-cast'], hidden: false }, says: El = { classes: ['caption', 'on'], hidden: false }, count: El = { classes: [], hidden: true, id: 'count' }, all = [hint, shut, cast, says, count];
  const seen = page(all), over = new Over() as unknown as { asks(): Element[] }, now = (): El[] => over.asks().map((e) => (e as unknown as { is: El }).is);
  expect(now()).toEqual([hint, says]);
  cast.classes.push('on'); count.hidden = false; hint.hidden = true; says.classes.pop(); expect(now()).toEqual([cast, count]);
  all.push({ classes: ['hint-box'], hidden: false }); expect(now()).toHaveLength(3);
  for (let i = 0; i < 100; i++) over.asks(); expect(seen.asked).toBe(3);
});
