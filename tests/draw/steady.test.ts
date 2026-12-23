import { expect, test } from 'vitest';
import { FAILS, LOOKS, MANY, Steady } from '../../src/draw/steady';

test('a picture that throws leaves three no deeper than before, and still says what was wrong', () => {
  const r = { _callDepth: -1 }, s = new Steady(r, { fails() {} }); for (let i = 0; i < 5; i++) expect(() => s.draws(() => { r._callDepth += 2; throw new Error('no light'); })).toThrow('no light');
  expect(r._callDepth).toBe(-1);
});
test('only pictures that fail one after the other for two seconds are given up, once, and again only after one that went well', () => {
  let gaveUp = 0; const s = new Steady({}, { fails() { gaveUp++; } }), bad = (n: number): void => { for (let i = 0; i < n; i++) try { s.draws(() => { throw new Error('x'); }); } catch { /* as it should */ } };
  bad(FAILS - 1); s.draws(() => {}); bad(FAILS - 1); expect(gaveUp).toBe(0); bad(FAILS * 3); expect(gaveUp).toBe(1); s.draws(() => {}); bad(FAILS); expect(gaveUp).toBe(2);
});
test('a list that has grown far too long is told once', () => {
  const said: string[] = [], list = { size: MANY }, s = new Steady({ _objects: { _renderObjects: list } }, { fails() {}, says: (l) => { said.push(l); } }), draws = (): void => { for (let i = 0; i < LOOKS; i++) s.draws(() => {}); };
  draws(); expect(said).toEqual([]); list.size = 30957; draws(); draws(); expect(said).toHaveLength(1); expect(said[0]).toContain('30957');
});
