import { describe, expect, it } from 'vitest';
import { askFaults, Asking, type Ask, type Hands, type Heard } from '../../src/play/ask';
import { Wheel } from '../../src/play/wheel';
import { Book } from '../../src/zone/book';
import wheelsPart from '../../src/zone/parts/wheels';
import type { Quest } from '../../src/zone/quest';
import type { Shelf } from '../../src/zone/saves';
import { City, Visit } from '../../src/zone/visit';

/** buttons that go down and up at set times (s), and what a press makes of them */
class Script implements Hands {
  t = 0;
  private used = new Set<number>();
  constructor(readonly downs: readonly [button: string, from: number, to: number][]) {}
  held(b: string): boolean { return this.downs.some(([x, from, to]) => x === b && this.t >= from && this.t < to); }
  hit(b: string, early: number): boolean {
    const n = this.downs.map(([x, from]) => x === b && from <= this.t && this.t - from <= early).lastIndexOf(true);
    if (n < 0 || this.used.has(n)) return false;
    this.used.add(n);
    return true;
  }
}
/** `from`: when it lights */
function run(ask: Ask, downs: Script['downs'], secs: number, { from = 0, wound = 0, help = 1 } = {}): { a: Asking; heard: [number, Heard][]; at: number } {
  const a = new Asking(ask), hands = new Script(downs), heard: [number, Heard][] = [];
  a.help = help;
  for (let n = 0; n <= secs * 60; n++) {
    hands.t = n / 60;
    if (!a.on && !a.done && hands.t >= from - 1e-9) a.start(wound);
    const h = a.tick(hands);
    if (h) heard.push([Math.round(hands.t * 100) / 100, h]);
  }
  return { a, heard, at: heard.find(([, h]) => h === 'done')?.[0] ?? NaN };
}
const E = 'interact', J = 'jump';

describe('a press', () => {
  it('click: once, and up to a quarter of a second early', () => {
    expect(run({ button: E }, [[E, 1, 1.05]], 2).at).toBe(1);
    expect(run({ button: E }, [[E, 0.8, 0.85]], 2, { from: 1 }).at).toBe(1);
    expect(run({ button: E }, [[E, 0.7, 0.72]], 2, { from: 1 }).a.done).toBe(false);
    expect(run({ button: E }, [[J, 1, 1.05]], 2).a.done).toBe(false);
  });
  it('knock: three quickly. Slow ones begin again', () => {
    expect(run({ button: E, how: 'knock' }, [[E, 1, 1.1], [E, 1.4, 1.5], [E, 1.8, 1.9]], 3).at).toBe(1.8);
    const slow = run({ button: E, how: 'knock' }, [[E, 0, 0.1], [E, 1.5, 1.6], [E, 3, 3.1]], 4.5).a;
    expect([slow.done, slow.share]).toEqual([false, 0]);
  });
  it('hold: a second and a half, and one that began before it lit does not count until he lets go', () => {
    expect(run({ button: E, how: 'hold' }, [[E, 1, 4]], 4).at).toBeCloseTo(2.5, 1);
    expect(run({ button: E, how: 'hold' }, [[E, 1, 2.3]], 4).a).toMatchObject({ done: false, share: 0 });
    expect(run({ button: E, how: 'hold' }, [[E, 0.9, 6]], 6, { from: 1 }).a.done).toBe(false);
    expect(run({ button: E, how: 'hold' }, [[E, 0.9, 2], [E, 2.2, 6]], 6, { from: 1 }).at).toBeCloseTo(3.7, 1);
  });
  it('both: only while two are down', () => {
    const both: Ask = { button: E, how: 'both', with: J };
    expect(run(both, [[E, 0.5, 5], [J, 1, 5]], 5).at).toBeCloseTo(2.5, 1);
    expect(run(both, [[E, 0.5, 5]], 5).a.done).toBe(false);
  });
  it('both, alone: he holds one, and the other goes down by itself', () => {
    const { a, at } = run({ button: E, how: 'both', with: J, alone: true }, [[E, 0.5, 5]], 5);
    expect(at).toBeCloseTo(2, 1);
    expect(a.down.second).toBe(1);
    expect(run({ button: E, how: 'both', with: J, alone: true }, [], 5).a.down.second).toBe(0);
  });
  it('squeeze: in time, and too soon is heard but does not count', () => {
    const at = (n: number): [string, number, number] => [E, 0.5 + n * 1.6, 0.6 + n * 1.6];
    expect(run({ button: E, how: 'squeeze', times: 4 }, [0, 1, 2, 3].map(at), 8).at).toBeCloseTo(5.3, 1);
    const hasty = run({ button: E, how: 'squeeze', times: 4 }, [0, 1, 2, 3, 4, 5].map((n) => [E, 0.5 + n * 0.3, 0.6 + n * 0.3]), 4);
    expect(hasty.heard.filter(([, h]) => h === 'soon').length).toBe(4); expect(hasty.a.count).toBe(2);
  });
  it('wind: the ratchet keeps what he has won, two wind twice as fast, and a wheel can be left and come back to', () => {
    const wheel: Ask = { button: E, how: 'wind', secs: 6, times: 12 };
    expect(run(wheel, [[E, 0.1, 9]], 9).at).toBeCloseTo(6.1, 1);
    // (3.2 s of it, a rest, then the rest of it)
    const rested = run(wheel, [[E, 0.1, 3.3], [E, 5, 12]], 12);
    expect(rested.at).toBeCloseTo(8, 1); expect(rested.heard.filter(([, h]) => h === 'count').length).toBe(11);
    expect(run(wheel, [[E, 0.1, 3.3]], 6).a.share).toBeCloseTo(0.5, 5);
    expect(run(wheel, [[E, 0.1, 9]], 9, { help: 2 }).at).toBeCloseTo(3.1, 1);
    expect(run(wheel, [[E, 0.1, 9]], 9, { wound: 0.5 }).at).toBeCloseTo(3.1, 1);
    expect(run({ ...wheel, with: J }, [[E, 0.1, 9]], 9).a.share).toBe(0);
  });
  it('refused: every press is heard, and nothing comes of it', () => {
    const { a, heard } = run({ button: 'attack', refuses: true }, [['attack', 1, 1.1], ['attack', 2, 2.1]], 4);
    expect(heard).toEqual([[1, 'refused'], [2, 'refused']]); expect([a.done, a.share, a.refused]).toEqual([false, 0, 2]);
  });
  it('stopped half way: nothing is left', () => {
    const a = new Asking({ button: E, how: 'hold' }), hands = new Script([[E, 0.1, 9]]);
    a.start();
    for (let n = 0; n < 60; n++) { hands.t = n / 60; a.tick(hands); }
    expect(a.share).toBeGreaterThan(0.5);
    a.stop(); expect(a.tick(hands)).toBe(null); expect(a.start().share).toBe(0);
  });
});
describe('a wheel half wound', () => {
  const wheel: Ask = { button: E, how: 'wind', secs: 6, times: 12 }, STEP: Quest = { id: 'gate', kind: 'job', name: 'The gate', level: 1, place: 'x', steps: [{ id: 'wind', text: 'Wind it', goal: { do: 'press', at: 'x', ask: { ...wheel } } }, { id: 'go', text: 'Go', goal: { do: 'go', at: 'x' } }] };
  const store = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
  const open = (s: Shelf): Visit => new Visit(new City(s), s, '1', undefined, new Book([STEP]));
  /** holds the button for so long, and closes the page with it still down */
  const wind = (v: Visit, secs: number): Asking => {
    const w = new Wheel(v.wheels, 'gate.wind', wheel).start(), hands = new Script([[E, 0.1, 99]]);
    for (let n = 0; n <= (secs + 0.1) * 60; n++) { hands.t = n / 60; w.tick(hands); }
    v.keep();
    return w.asking;
  };
  it('is as far when the page opens again, by whole teeth, and three openings wind it', () => {
    const s = store();
    expect(wind(open(s), 2.2).count).toBe(4);
    const again = new Wheel(open(s).wheels, 'gate.wind', wheel).start().asking;
    expect([again.count, again.share]).toEqual([4, 4 / 12]);
    expect(wind(open(s), 2.2).count).toBe(8);
    expect(wind(open(s), 2.2).done).toBe(true);
    expect(new Asking(wheel).start().count, 'as it was: nobody asked the save').toBe(0);
  });
  it('is forgotten when its step is over, and only that one', () => {
    const s = store(), v = open(s);
    v.quests.start('gate'); Object.assign(v.wheels, { 'gate.wind': 0.5, 'gate.wind.2': 0.25, 'gate.winder': 0.5 });
    v.quests.did('gate', 'wind'); v.keep();
    expect(open(s).wheels).toEqual({ 'gate.winder': 0.5 });
  });
  it('a damaged save is a wheel nobody has touched', () => { expect(wheelsPart.read({ a: 'half', b: -1, c: 7, d: 0.5 })).toEqual({ c: 1, d: 0.5 }); expect(wheelsPart.read([1])).toEqual({}); expect(wheelsPart.read(null)).toEqual({}); });
});
it('one that cannot be pressed is refused, with reasons', () => {
  const wrong: [unknown, RegExp][] = [[null, /an object/], [{}, /needs a button/], [{ button: E, how: 'twist' }, /no way to press/], [{ button: E, how: 'both' }, /second button/], [{ button: E, how: 'both', with: E }, /the same/],
    [{ button: E, how: 'hold', secs: 0 }, /more than 0/], [{ button: E, secs: 1 }, /takes no "secs"/], [{ button: E, how: 'hold', times: 3 }, /takes no "times"/], [{ button: E, how: 'knock', times: 1.5 }, /2 or more/],
    [{ button: E, with: J }, /one button/], [{ button: E, how: 'hold', alone: true }, /by itself/], [{ button: E, hold: true }, /has no "hold"/]];
  for (const [ask, why] of wrong) expect(askFaults(ask).join(), JSON.stringify(ask)).toMatch(why);
  for (const ask of [{ button: E }, { button: E, how: 'wind', with: J, times: 8, secs: 20 }, { button: 'attack', refuses: true, say: '' }]) expect(askFaults(ask)).toEqual([]);
});
