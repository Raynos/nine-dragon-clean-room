// The first light of a visit comes out of the visit before: the same numbers as worked out, only for the same walls, lamps and hour, and never at the price of the light itself.
import { expect, test } from 'vitest';
import { Baker, LAMP, type Sun } from '../../../src/look/light/bake';
import { Boxes } from '../../../src/look/light/boxes';
import { First, type Asked, type Lit, type Row, type Shelf } from '../../../src/look/light/first';

const WIDE = { cell: 5, nx: 12, ny: 10, nz: 12 }, NEAR = { cell: 1.5, nx: 14, ny: 10, nz: 14 }, walls = new Float32Array([-6, 0, -1, 6, 5, 1, -20, -1, -20, 20, 0, 20]), lamps = new Float32Array([0, 3, 4, 9, 30, 20, 10, 0, 3, 2, -5, 9, 10, 20, 30, 0]), sun: Sun = { dir: [.6, .7, .3], colour: [9, 7, 5] };
const ask = (which: 'fine' | 'coarse', burns = [1, 1]): Asked => ({ which, low: which === 'fine' ? [-7, -2, -7] : [-6, -2, -6], power: new Float32Array(4).fill(1), sun, burns: Float32Array.from(burns) });
/** a visit: its own thread, with a store that may be the one of the visit before */
function visit(store: Shelf | null, build = 'a.js') {
  const round = new Map<number, Float32Array>(), b = new Boxes(walls), coarse = new Baker(WIDE, b, round), fine = new Baker(NEAR, b, round, coarse); let bakes = 0; const kept: (() => void)[] = [];
  for (const k of [coarse, fine]) { const does = k.baking.bind(k); k.baking = (...a) => { bakes++; return does(...a); }; }
  const first = new First(store, build, (go) => { kept.push(go); }); /* (the thread gives the parts away with its answer) */ return { of: async (q: Asked, age = 4, l = lamps) => { const b = await first.of(q, age, walls, l, coarse, fine); return structuredClone(b, { transfer: [b.lamps.buffer, b.bounce.buffer, b.way.buffer] }); }, get bakes() { return bakes; }, writes: () => { for (const go of kept.splice(0)) go(); } };
}
function disk(): Shelf & { rows: Map<string, Row> } { const rows = new Map<string, Row>(); return { rows, get: async (k) => rows.get(k), put: async (r) => { rows.set(r.key, structuredClone(r)); } }; }
const plain = (l: Lit): unknown => ({ ...l, kept: undefined, ms: 0 });
async function kept(): Promise<ReturnType<typeof disk>> { const d = disk(), one = visit(d); await one.of(ask('coarse')); await one.of(ask('fine')); one.writes(); await expect.poll(() => d.rows.size).toBe(2); return d; }

test('the second visit has the same numbers and works nothing out', async () => {
  const d = await kept(), one = visit(null), two = visit(d);
  for (const w of ['coarse', 'fine'] as const) { const was = await one.of(ask(w)), is = await two.of(ask(w)); expect(is.lamps.some((v) => v > 0)).toBe(true); expect(plain(is)).toEqual(plain(was)); }
  expect(two.bakes).toBe(0);
});
test('other lamps, another hour or another build: it is worked out', async () => {
  const d = await kept(), moved = lamps.slice(); moved[LAMP]! += .5;
  for (const [q, l, build] of [[ask('coarse'), moved, 'a.js'], [ask('coarse', [1, .5]), lamps, 'a.js'], [{ ...ask('coarse'), sun: { ...sun, colour: [9, 7, 4] } as Sun }, lamps, 'a.js'], [ask('coarse'), lamps, 'b.js']] as const) { const v = visit(d, build); await v.of(q, 4, l); expect(v.bakes).toBe(1); }
});
test('a fine grid that is not in the store still takes its sky from the wide one', async () => {
  const d = await kept(), one = visit(null), two = visit(d), q = ask('fine', [1, .3]); await one.of(ask('coarse', [1, .3])); await two.of(ask('coarse')); const was = await one.of(q), is = await two.of(q);
  expect(plain(is)).toEqual(plain(was)); expect(is.bounce.some((v) => v > 0)).toBe(true); expect(two.bakes, 'the wide one, and this one').toBe(2);
});
test('only the first of a visit are kept, and nothing of the districts that come after', async () => {
  const d = disk(), v = visit(d); await v.of(ask('coarse')); await v.of(ask('coarse', [.4, 1]), 5); await v.of(ask('fine', [.4, 1]), 5); v.writes(); await expect.poll(() => d.rows.size).toBe(1); await new Promise((r) => setTimeout(r, 30)); expect(d.rows.size).toBe(1);
});
test('a store that breaks, hangs or holds half of it never costs him the light', async () => {
  const whole = await kept(), cut: Shelf = { get: async (k) => { const r = whole.rows.get(k); return r && { ...r, long: r.long.map((n, i) => (i ? n : n - 8)) }; }, put: async () => undefined }, broken: Shelf = { get: async () => { throw new Error('gone'); }, put: async () => { throw new Error('full'); } }, hangs: Shelf = { get: () => new Promise(() => undefined), put: async () => undefined };
  const was = plain(await visit(null).of(ask('coarse'))); for (const s of [cut, broken, hangs]) { const v = visit(s); expect(plain(await v.of(ask('coarse')))).toEqual(was); v.writes(); expect(v.bakes).toBe(1); }
});
