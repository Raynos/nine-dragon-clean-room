import { afterEach, expect, test, vi } from 'vitest';
import { byKeys } from '../one/by-keys';

afterEach(() => vi.unstubAllGlobals());

test('key events bubble from focus. A focus change, curtain and hidden page cannot strand a held move', () => {
  const keys: string[] = [];
  const target = (name: string) => ({
    dispatchEvent(e: KeyboardEvent) {
      if (e.bubbles) keys.push([name, e.type, e.code].join('/'));
    },
  });
  const page = { body: target('body'), activeElement: target('button') as ReturnType<typeof target> | null,
    hidden: false, querySelectorAll: () => [] };
  const one = { game: { cam: { yaw: 0, pitch: 0 } }, playing: {}, words: {}, veiled: false };
  let tick!: () => void;
  vi.stubGlobal('window', { one, ...target('window') });
  vi.stubGlobal('document', page);
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.stubGlobal('requestAnimationFrame', (next: () => void) => { tick = next; });
  vi.stubGlobal('KeyboardEvent', class {
    constructor(public type: string, opts: KeyboardEventInit) { Object.assign(this, opts); }
  });
  const runner = byKeys({ begins() {}, acts(n) { n.hand.move.y = 1; } },
    () => ({ id: 'test', on: true, over: false }));
  tick(); tick();
  page.activeElement = target('next'); tick();
  one.veiled = true; tick(); tick();
  page.activeElement = null;
  one.veiled = false; tick(); tick();
  page.hidden = true; tick(); tick();
  page.hidden = false; tick();
  runner.stop(); tick();
  expect(runner.told().broke).toBeFalsy();
  expect(keys).toEqual(['button/keydown/KeyW', 'next/keyup/KeyW',
    'body/keydown/KeyW', 'body/keyup/KeyW', 'body/keydown/KeyW', 'body/keyup/KeyW']);
});
