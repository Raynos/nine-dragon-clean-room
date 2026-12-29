import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { LANDMARK, LEVELS } from '../../pages/one/loading-words';
import { title, wasAt } from '../../pages/one/title';
import { credits } from '../../src/menu/pages/credits';

const html = readFileSync(new URL('../../pages/one/index.html', import.meta.url), 'utf8');
const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([, source]) => source!);

it('gives a returning player one action with the saved street and level', () => {
  const was = wasAt({ mission: null, stay: null, stood: 'city', called: 'West Market' });
  const play = vi.fn();
  const rows = title({ ...was, level: 7, play }).rows();
  expect(rows.filter(row => 'act' in row)).toHaveLength(1);
  expect(rows[0]).toMatchObject({ main: true, act: 'Play', note: 'Continue · West Market, level 7' });
  if ('act' in rows[0]!) rows[0]!.do();
  expect(play).toHaveBeenCalledOnce();
});

it('keeps the production attribution in Credits, away from opening and play', () => {
  expect(JSON.stringify(credits().rows())).toContain('Built with Fish Audio');
  expect(html).not.toMatch(/Fish Audio|id="credits"|Play anyway|id="rough"|data-part=|Paint and shaders/);
  expect(html.match(/role="progressbar"/g)).toHaveLength(1);
  const districts = Object.keys(LEVELS).filter(id => id !== 'city');
  expect(Object.keys(LANDMARK).sort()).toEqual(districts.sort());
  expect(LANDMARK['dragon-gate']).toContain('temple');
  expect(LANDMARK['night-market']).toContain('stair');
});

it('announces the early measured progress, never a false completion', () => {
  const source = inline.find(x => x.includes('window.loadFirst ='))!;
  let update = () => {}, percent = '', value = '';
  const win = { came: { bytes: 0 } };
  const panel = { dataset: {}, style: { setProperty() {} }, querySelector(q: string) {
    if (q === '.l-num') return { firstChild: { set textContent(n: number) { percent = String(n); } } };
    if (q === '.l-bar') return { setAttribute(k: string, n: number) { if (k === 'aria-valuenow') value = String(n); } };
    throw new Error(q);
  } };
  new Function('window', 'document', 'setInterval', source)(win, { getElementById: () => panel }, (fn: () => void) => { update = fn; });
  for (const [bytes, expected] of [[0, '0'], [3_150_000, '5'], [80_000_000, '10'], [0, '10']] as const) {
    win.came.bytes = bytes;
    update();
    expect(percent).toBe(expected);
    expect(value).toBe(expected);
  }
});

it('falls back from an incomplete load record without throwing away the other routes', async () => {
  vi.stubGlobal('document', {
    body: { classList: { contains: () => false } }, documentElement: { dataset: {} },
    getElementById: () => ({ cloneNode: () => null }),
  });
  vi.stubGlobal('window', {});
  vi.stubGlobal('MutationObserver', class { observe(): void {} });
  try {
    const { measurements, FIRST, ROAD } = await import('../../pages/one/loading');
    expect(measurements('null')).toEqual({});
    expect(measurements('{')).toEqual({});
    expect(measurements(JSON.stringify({ page: FIRST, 'to city': ROAD }))).toEqual({ page: FIRST, 'to city': ROAD });
    for (const invalid of [null, {}, { ...FIRST, of: { files: 1 } }, { ...FIRST, curve: [0] },
      { ...FIRST, curve: FIRST.curve.map(() => 0) }, { ...FIRST, curve: FIRST.curve.map((v, i) => i === 4 ? .02 : v) }])
      expect(measurements(JSON.stringify({ page: invalid, 'to city': ROAD }))).toEqual({ 'to city': ROAD });
  } finally { vi.unstubAllGlobals(); }
});

it('offers a working retry with no internal URL after two failed recoveries', () => {
  const win: { fetch: typeof fetch; openAgain?: (why: string) => void } = { fetch };
  const reload = vi.fn(), store = new Map([['one.again', '2'], ['test-one.stood', 'unchanged']]);
  const buttons: { textContent: string; onclick(): void }[] = [];
  const wait = { textContent: '', append: (b: typeof buttons[number]) => buttons.push(b) };
  const page = { readyState: 'complete', documentElement: { dataset: {} }, createElement: () => ({}), getElementById: (id: string) => id === 'wait' ? wait : null };
  const logged = vi.fn();
  new Function('window', 'document', 'sessionStorage', 'location', 'addEventListener', 'setInterval', 'console', inline[0]!)(
    win, page, { getItem: store.get.bind(store), removeItem: store.delete.bind(store) }, { reload }, () => {}, () => {}, { error: logged });
  win.openAgain!('Failed to fetch https://localhost/assets/game-abcd.js');
  expect(wait.textContent).toContain('Check your connection');
  expect(wait.textContent).not.toMatch(/https|assets|abcd/);
  expect(logged).toHaveBeenCalledOnce();
  expect(buttons.map(b => b.textContent)).toEqual(['Retry from last save']);
  buttons[0]!.onclick();
  expect(reload).toHaveBeenCalledOnce();
  expect(store.get('test-one.stood')).toBe('unchanged');
});
