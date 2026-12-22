// What falls on the house next door. Two houses that are worked out apart, each from its own pieces, and hand each other their rubble, must
// lose the same blocks as when both are put in as one: that sum is the one held against the city's tester (tools/fall/same.mjs).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Asker, Court, type Answer, type Ask } from '../../src/fall/asker';
import { LIMITS } from '../../src/fall/collapse';
import { Falls } from '../../src/fall/falls';
import { BEAT, SHARE, Standing, type Measured } from '../../src/fall/measured';

type Told = { city: string; d: Measured } | { city: string; took: string; blocks: number[] };
const told = JSON.parse(readFileSync(new URL('./told.json', import.meta.url), 'utf8')) as Told[], cities = new Map(told.flatMap((q) => 'd' in q ? [[q.city, q.d] as const] : [])), takes = told.flatMap((q) => 'took' in q ? [q] : []);
/** a house `x, y, z` further on, so many times as heavy and as strong, and without the ground it stands on, which would catch its rubble */
const over = (d: Measured, heavy: number, x: number, y: number, z: number): Measured => { const by = [x, y, z], move = (v: Measured['pos']) => v.map((p, i) => (p ?? 0) + by[i % 3]), times = (v: number | null) => v === null ? v : v * heavy; return { ...d, pos: move(d.pos), jp: move(d.jp), half: d.half.map((v, i) => d.held[Math.floor(i / 3)] ? .01 : v), dead: d.dead.map(times), inside: d.inside.map(times), lim: d.lim.map((v, i) => i % 7 < 3 ? times(v) : v) }; };
/** both put in as one city, the second house's blocks after the first's */
const one = (a: Measured, b: Measured): Measured => {
  const n = a.nb, m = a.nj, on = (l: readonly number[], r: readonly number[], by: number): number[] => [...l, ...r.map((v) => v < 0 ? v : v + by)], R = a.ring!, r = b.ring!, B = a.bed!, e = b.bed!, p = a.pieces.length;
  const both = Object.fromEntries((['pos', 'half', 'rot', 'dead', 'live', 'held', 'daf', 'inside', 'axes', 'jt', 'jp', 'jf', 'k', 'lim', 'fl', 'lean', 'basal', 'face', 'qz', 'gust'] as const).map((k) => [k, [...a[k], ...b[k]]])) as Partial<Measured>;
  return { ...a, ...both, nb: n + b.nb, nj: m + b.nj, pieces: [...a.pieces, ...b.pieces], pc: on(a.pc, b.pc, p), ja: on(a.ja, b.ja, n), jb: on(a.jb, b.jb, n), group: on(a.group, b.group, Math.max(-1, ...a.group) + 1),
    ring: { j: on(R.j, r.j, m), node: on(R.node, r.node, R.n), sign: [...R.sign, ...r.sign], n: R.n + r.n, plate: on(R.plate, r.plate, p), cap: [...R.cap, ...r.cap], share: [...R.share, ...r.share] },
    shade: { b: on(a.shade.b, b.shade.b, n), ax: [...a.shade.ax, ...b.shade.ax], area: [...a.shade.area, ...b.shade.area], o: on(a.shade.o, b.shade.o, n) },
    bed: { j: on(B.j, e.j, m), b: on(B.b, e.b, n), a: [...B.a, ...e.a], foot: on(B.foot, e.foot, m), q: [...B.q, ...e.q], area: [...B.area, ...e.area] } };
};
/** the thread's half and the game's, without a thread; every answer goes through the post as it would */
const hall = (): { asker: Asker; court: Court; run: (steps?: number) => void } => { const mail: Ask[] = [], asker: Asker = new Asker((q) => mail.push(structuredClone(q))), court = new Court((a) => asker.hear(structuredClone(a)), () => 0); return { asker, court, run: (steps = 2000) => { for (let i = 0; i < steps; i++) { while (mail.length) court.ask(mail.shift()!); if (!court.busy) return; court.step(); } throw new Error('it never ends'); } }; };
const apart = (houses: Record<string, Measured>, hit: string, ids: number[], extra?: number): Map<string, Set<number>> => { const { asker, run } = hall(), out = new Map(Object.keys(houses).map((k) => [k, new Set<number>()])); asker.onRound = (of, gone) => { for (const i of gone) { expect(out.get(of)!.has(i)).toBe(false); out.get(of)!.add(i); } }; if (extra !== undefined) asker.extra(extra); for (const [k, d] of Object.entries(houses)) asker.open(k, { measured: d }); asker.lose(hit, ids); run(); return out; };
const key = (s: Iterable<number>): string => [...s].sort((a, b) => a - b).join();

describe('the house next door', () => {
  it('worked out apart or as one, the same blocks fall', { timeout: 60_000 }, () => {
    let all = 0, same = 0, hurt = 0, off = 0; for (const heavy of [1, 25]) for (const [x, y] of [[6.13, 30], [3.29, 120]]) for (const b of cities.values()) for (const q of takes) {
      const a = over(cities.get(q.city)!, heavy, x, y, 1.83), both = [...q.blocks, ...[...new Standing(one(a, b)).lose(q.blocks)].flat()], two = apart({ a, b }, 'a', q.blocks), below = both.filter((i) => i >= a.nb).map((i) => i - a.nb); all++; if (below.length) hurt++; if (key(two.get('a')!) === key(both.filter((i) => i < a.nb)) && key(two.get('b')!) === key(below)) same++; else off = Math.max(off, Math.abs(two.get('b')!.size - below.length) / b.nb); }
    // (the tester drops the push of the wind on what leans for the whole city as soon as one block anywhere runs away. Two houses apart do not
    // know that of each other: it makes the few that differ, and those by a few blocks)
    expect(all).toBe(180); expect(hurt).toBeGreaterThan(100); expect(same / all).toBeGreaterThan(.97); expect(off).toBeLessThan(.15);
  });
  it('and not when the first keeps its rubble to itself', () => { const a = over(cities.get('case-loop-stands')!, 25, 3.29, 120, 1.83), b = cities.get('known-one_side-stands')!, q = takes.find((t) => t.took === 'side2')!; expect(apart({ a, b }, 'a', q.blocks).get('b')!.size).toBeGreaterThan(20); expect(apart({ a, b }, 'a', q.blocks, 0).get('b')!.size).toBe(0); });
  it('a house that needs a rule the game has not got: no charge can be set there, and neither a blast nor rubble brings it down', { timeout: 60_000 }, async () => {
    const q = takes.find((t) => t.took === 'side2')!, a = over(cities.get('case-loop-stands')!, 25, 3.29, 40, 1.83), b = cities.get('known-one_side-stands')!, go = async (left: Record<string, number>): Promise<{ falls: Falls; lost: Set<string>; opened: string[] }> => {
      const phys = await Physics.create(), { asker, run } = hall(), falls = new Falls(phys, asker), opened: string[] = [], lost = new Set<string>(); falls.onOpen = (of) => opened.push(of); falls.collapse.fall = ((f) => (of: string, ...r: [readonly number[]]) => { lost.add(of); f.call(falls.collapse, of, ...r); })(falls.collapse.fall); falls.add('a', { measured: a }); falls.add('b', { measured: { ...b, left } }); falls.charge('a', q.blocks)!.fire(); run(); return { falls, lost, opened }; };
    for (const rule of ['cable', 'slides', 'bearing', 'walls', 'tops', 'slopes']) { const { falls, lost, opened } = await go({ [rule]: 1 }); expect(falls.refuses('b')).toEqual([rule]); expect(falls.charge('b', [3])).toBeNull(); expect(opened).toEqual(['a']); expect(lost.has('b')).toBe(false); expect(falls.keep('b')).toBe(''); falls.bang({ x: 0, y: 5, z: 0 }, 500); expect(opened).toEqual(['a']); expect([...falls.known()].map(([of]) => of)).toEqual(['a']); }
    const can = await go({ cable: 0 }); expect(can.falls.refuses('b')).toEqual([]); expect(can.falls.charge('b', [3])).not.toBeNull(); expect(can.lost.has('b')).toBe(true); expect(can.falls.refuses('nobody knows it')).not.toEqual([]); expect(can.falls.charge('nobody knows it', [3])).toBeNull();
  });
  it('no more houses are taken in than there is time for', () => {
    // three below, side by side, and one above that comes down on all of them
    const q = takes.find((t) => t.took === 'side2')!, a = over(cities.get('case-loop-stands')!, 25, 0, 60, 0), b = cities.get('known-sticks-stands')!, houses = { a, left: over(b, 1, -9, 0, 0), middle: b, right: over(b, 1, 9, 0, 0) }, hit = (n?: number): number => [...apart(houses, 'a', q.blocks, n)].filter(([k, s]) => k !== 'a' && s.size).length;
    expect(hit()).toBeGreaterThan(1); expect(hit(1)).toBe(1);
  });
  it('what falls beside a house pushes its walls in, and only within reach of it', () => {
    // beside, a metre and a half off, not above: no rubble can land on it. Heavy enough to do harm
    const q = takes.find((t) => t.took === 'side2')!, from = cities.get('case-loop-stands')!, b = cities.get('known-one_side-stands')!, wide = (d: Measured): number => Math.max(...d.held.flatMap((h, i) => h ? [] : [Math.abs(d.pos[3 * i] ?? 0) + Math.hypot(d.half[3 * i] ?? 0, d.half[3 * i + 2] ?? 0)])), off = wide(from) + wide(b) + 1.5, at = (x: number, heavy = 25): number => apart({ a: over(from, heavy, x, 0, 0), b }, 'a', q.blocks).get('b')!.size;
    const near = at(off), far = at(off + 30), real = Standing.prototype.pushed; let none = -1; try { Standing.prototype.pushed = () => false; none = at(off); } finally { Standing.prototype.pushed = real; } console.log(`pushed from the side: ${near} blocks go near, ${far} far off, ${none} without the push`); expect(near).toBeGreaterThan(0); expect(far).toBe(0); expect(none).toBe(0); expect(at(off, .01)).toBe(0);
  });
  it('what falls strikes the house beside it when it has fallen that far, not all of it in the round it lets go in', () => {
    // What falls from ten storeys strikes for two seconds. Added up in one instant it is a blow that never comes (the broken example: all at once)
    const q = takes.find((t) => t.took === 'side2')!, from = cities.get('case-loop-stands')!, b = cities.get('known-one_side-stands')!, wide = (d: Measured): number => Math.max(...d.held.flatMap((h, i) => h ? [] : [Math.abs(d.pos[3 * i] ?? 0) + Math.hypot(d.half[3 * i] ?? 0, d.half[3 * i + 2] ?? 0)])), off = wide(from) + wide(b) + 1.5, { strikes, struck } = Standing.prototype;
    const most = (once: boolean): { most: number; all: number; beats: number } => { const per = new Map<number, number>(); let court: Court | null = null; try {
      if (once) Standing.prototype.strikes = function (p) { return strikes.call(this, p).map(() => 0); }; Standing.prototype.struck = function (on, m, v, at) { const r = (court as unknown as { round: number }).round; per.set(r, (per.get(r) ?? 0) + m * Math.hypot(v[0] ?? 0, v[2] ?? 0)); struck.call(this, on, m, v, at); };
      court = new Court(() => {}, () => 0); court.ask({ open: 'a', what: { measured: over(from, 1, off, 0, 0) } }); court.ask({ open: 'b', what: { measured: b } }); court.ask({ lose: 'a', ids: q.blocks }); for (let i = 0; i < 500 && court.busy; i++) court.step(); expect(court.busy).toBe(false); } finally { Object.assign(Standing.prototype, { strikes, struck }); } return { most: Math.max(...per.values()), all: [...per.values()].reduce((x, y) => x + y, 0), beats: per.size }; };
    const now = most(false), was = most(true); expect(now.all, JSON.stringify([now, was])).toBeCloseTo(was.all, 3); expect(now.beats).toBeGreaterThan(was.beats); expect(now.most, JSON.stringify([now, was])).toBeLessThan(was.most * .85);
    // free fall: a block 19.62 m up is at three, six and nine tenths of its drop after so many seconds; and nothing strikes what is out of reach
    const s = new Standing(b), [x, , z] = b.pos; expect(s.strikes({ x: x ?? 0, y: 19.62, z: z ?? 0, m: 1, ground: 0 })).toEqual([.3, .6, .9].map((f) => expect.closeTo(2 * Math.sqrt(f), 9))); expect(s.strikes({ x: 500, y: 19.62, z: 0, m: 1, ground: 0 })).toEqual([]);
  });
  it('a row of charges brings down the same blocks however slowly the device sums, and nothing is told before its charge', async () => {
    // Fired by the clock, a slow device is at another round by then, and other blocks go in other rounds (the broken example)
    const q = takes.find((t) => t.took === 'side2')!, d = over(cities.get('case-loop-stands')!, 25, 0, 0, 0), half = Math.ceil(q.blocks.length / 2), rest = d.held.flatMap((h, i) => h || q.blocks.includes(i) ? [] : [i]), steps = [q.blocks.slice(0, half), q.blocks.slice(half), rest.slice(0, 2)].filter((v) => v.length), EVERY = 3;
    const go = async (pace: (tick: number) => number): Promise<{ sum: string; seen: Set<number>; fired: number[]; signs: number[] }> => { const phys = await Physics.create(), mail: Ask[] = [], said: Answer[] = [], asker: Asker = new Asker((m) => mail.push(structuredClone(m))), court = new Court((m) => { said.push(m); asker.hear(structuredClone(m)); }, () => 0), falls = new Falls(phys, asker), seen = new Set<number>(), fired: number[] = []; const heard = asker.onRound; let k = 0; const signs: number[] = [], base = steps.map((v) => key(v)); falls.sounds = { blast: () => fired.push(k), warn() {}, land() {}, tick() {} }; falls.onWarn = (_, ids) => { if (base.includes(key(ids))) signs.push(k); };
      asker.onRound = (of, ids, ms, by) => { for (const i of ids) { expect(seen.has(i)).toBe(false); seen.add(i); } heard(of, ids, ms, by); }; falls.add('a', { measured: d }); const row = falls.charges('a', steps, EVERY)!; expect(row.fire()).toBe(true); expect(row.fire()).toBe(false);
      for (; k < 900; k++) { falls.tick(1 / 60); for (let n = pace(k); n > 0; n--) { while (mail.length) court.ask(mail.shift()!); if (court.busy) court.step(); } } expect(court.busy).toBe(false); phys.world.free(); return { sum: JSON.stringify(said.filter((v) => 'gone' in v)), seen, fired, signs }; };
    const fast = await go(() => 50), slow = await go((k) => k % 40 === 39 ? 1 : 0); expect(slow.sum).toBe(fast.sum); expect(key(slow.seen)).toBe(key(fast.seen)); expect(fast.seen.size).toBeGreaterThan(steps.flat().length);
    // each goes off in its own second, whatever the thread is at
    expect(fast.fired[0]).toBe(0); expect(fast.fired.slice(1)).toEqual(steps.slice(1).map((_, k) => Math.ceil((k + 1) * EVERY * BEAT * 60 - 1e-6) - 1));
    // and half a second before it he hears it coming, if any of it still stands
    for (const t of slow.signs) expect(slow.fired.some((f) => f - t >= 29 && f - t <= 31), JSON.stringify([slow.signs, slow.fired])).toBe(true); expect(slow.signs.length).toBeGreaterThan(0);
    const clock = (rounds: number): string => { const said: Answer[] = [], court = new Court((m) => said.push(m), () => 0); court.ask({ open: 'a', what: { measured: d } }); for (const ids of steps) { court.ask({ lose: 'a', ids }); for (let i = 0; i < rounds; i++) if (court.busy) court.step(); } for (let i = 0; i < 900 && court.busy; i++) court.step(); return JSON.stringify(said.filter((v) => 'gone' in v)); }; expect(clock(1)).not.toBe(clock(5));
  });
  it('pushes no harder than the Red Door\'s neighbours were tried with', () => {
    // The city's tester ran the Red Door's fall against both neighbours as drawn: with this push, and with 1.5 times it, nothing falls beside it. From about
    // 1.65 times on, the tall neighbour comes down whole, if all strikes in one round. So whoever raises SHARE has to run both neighbours again first, and only then change the number here
    expect(SHARE, 'SHARE was raised: run the Red Door\'s neighbours again first, both with their joints written out').toBeLessThanOrEqual(.0132);
  });
  it('the same blast brings down the same blocks in the laptop\'s and in the phone\'s settings, round by round', { timeout: 120_000 }, async () => {
    // (also when the pictures come late, when the bodies end elsewhere, and when the thread answers slowly. The broken example: one house next door on the phone, three on the laptop, as it was)
    const q = takes.find((t) => t.took === 'side2')!, a = over(cities.get('case-loop-stands')!, 25, 0, 60, 0), b = cities.get('known-sticks-stands')!, houses = { a, left: over(b, 1, -9, 0, 0), middle: b, right: over(b, 1, 9, 0, 0) };
    const go = async (limits: typeof LIMITS.laptop, steps: number, share: number): Promise<{ list: string; ends: string }> => { const phys = await Physics.create(), { asker, run } = hall(), falls = new Falls(phys, asker, limits), list: string[] = []; phys.addStatic([{ x: 0, y: -6, z: 0, hx: 200, hy: 1, hz: 200 }]); falls.collapse.share = share; const on = asker.onRound; asker.onRound = (of, ids, ...r) => { list.push(`${of}:${key(ids)}`); on(of, ids, ...r); }; for (const [k, d] of Object.entries(houses)) falls.add(k, { measured: d }); falls.lose('a', q.blocks);
      for (let t = 0; t < 60 * 60 && (t < 60 || falls.collapse.busy); t++) { try { run(steps); } catch { /* more to come in the next tick */ } falls.tick(1 / 60); phys.step(); } const ends = Object.keys(houses).map((k) => `${k}:${falls.keep(k)}`).join(); phys.world.free(); return { list: list.join('|'), ends }; };
    const laptop = await go(LIMITS.laptop, 5, 1), phone = await go(LIMITS.phone, 1, .5); expect(laptop.list.length).toBeGreaterThan(50); expect(phone).toEqual(laptop); expect(await go({ ...LIMITS.phone, extra: 1 }, 1, .5)).not.toEqual(laptop);
  });
  it('what gives way by itself brings down the same as a blast does: with a crack and no bang, and it falls too instead of going up in dust', { timeout: 60_000 }, async () => {
    const q = takes.find((t) => t.took === 'side2')!, a = cities.get(q.city)!, go = async (blast: boolean): Promise<{ heard: string[]; dust: number; down: string }> => { const phys = await Physics.create(), { asker, run } = hall(), falls = new Falls(phys, asker, LIMITS.laptop), heard: string[] = [], down = new Set<number>(); let dust = 0; phys.addStatic([{ x: 0, y: -6, z: 0, hx: 200, hy: 1, hz: 200 }]);
      falls.sounds = { blast: () => heard.push('blast'), snap: () => heard.push('snap'), warn: () => {}, land: () => {}, tick: () => {} }; falls.collapse.onGone = (_, ids, blown) => { for (const i of ids) down.add(i); if (blown) dust += ids.length; }; falls.add('a', { measured: a }); if (blast) falls.lose('a', q.blocks); else { expect(falls.gives('a', q.blocks)).toBe(q.blocks.length); expect(falls.gives('a', q.blocks)).toBe(0); }
      run(); for (let t = 0; t < 60 * 60 && (falls.collapse.busy || t < 60); t++) { falls.tick(1 / 60); phys.step(); } phys.world.free(); return { heard, dust, down: key(down) }; }, bang = await go(true), quiet = await go(false);
    expect(bang.heard).toEqual(['blast']); expect(quiet.heard).toEqual(['snap']); expect(bang.dust).toBe(q.blocks.length); expect(quiet.dust).toBe(0); expect(quiet.down).toBe(bang.down);
  });
  it('the bodies: next door breaks only once the rubble that did it has landed', { timeout: 60_000 }, async () => {
    const q = takes.find((t) => t.took === 'side2')!, a = over(cities.get('case-loop-stands')!, 25, 3.29, 40, 1.83), b = cities.get('known-one_side-stands')!, phys = await Physics.create(), { asker, run } = hall(), falls = new Falls(phys, asker, LIMITS.laptop), opened: string[] = []; phys.addStatic([{ x: 0, y: -6, z: 0, hx: 200, hy: 1, hz: 200 }]);
    falls.onOpen = (of) => opened.push(of); falls.add('a', { measured: a }); falls.add('b', { measured: b }); expect(opened).toEqual([]); falls.lose('a', q.blocks); expect(opened).toEqual(['a']); run(); expect(opened).toEqual(['a', 'b']);
    let first = -1, down = -1, t = 0; const c = falls.collapse; for (; t < 60 * 60 && (c.busy || t < 60); t++) { falls.tick(1 / 60); phys.step(); if (down < 0 && c.loose.some((l) => l.of === 'a' && l.landed)) down = t; if (first < 0 && b.held.some((h, i) => !h && c.lost('b', i))) first = t; }
    expect(first).toBeGreaterThan(-1); expect(down).toBeGreaterThan(-1); expect(first).toBeGreaterThanOrEqual(down); expect(c.busy).toBe(false); phys.world.free();
  });
});
