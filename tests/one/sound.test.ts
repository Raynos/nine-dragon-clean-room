import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { SFX_IDS } from '../../src/audio/engine';
import { BEDS } from '../../src/one/beds';
import { M1 as ALL } from './m1-beats';
import { M2 } from './m2-beats';
import { M3 } from './m3-beats';
import { M4 } from '../../src/one/m4/beats';
import { M5 } from '../../src/one/m5';
import { M6 } from '../../src/one/m6/beats';
import { MADE, RATE } from '../../src/one/made';
import { MadeAhead } from '../../src/one/made-ahead';
import { loopNames, takes } from '../../src/sound/book';
import { BEATS, LAYERS, MOMENTS, NAMES, OneSound } from '../../src/one/sound';

/** (the first film went with the page of its own) */ const M1 = ALL.filter((b) => b.id !== 'c1');
const quiet = () => ({ play: vi.fn(), into: () => null });
describe('what one hears in the first mission', () => {
  it('hears the weight on a guard’s safety line apart from releasing the hook', () => {
    const e = quiet(), one = new OneSound(e), pos = { x: 8, y: 249, z: 4 };
    one.sound('line-tight', pos);
    one.sound('grapple_release', pos);
    expect(e.play.mock.calls).toEqual([['line_catch', { pos }], ['grapple_release', { pos }]]);
  });
  it('lets boots hit before the pylon hook and keeps the walking crew on time', () => {
    const e = quiet(), one = new OneSound(e), pos = { x: 8, y: 249, z: 4 };
    one.beat('ten');
    one.sound('clack', pos);
    const [id, hook] = e.play.mock.calls[0];
    expect(id).toBe('grapple_hit');
    expect(hook.pos).toEqual(pos);
    expect(hook.delay).toBeGreaterThan(.06);
    expect(hook.delay).toBeLessThan(.15);
    expect(hook.volume).toBeLessThan(.8);
    const play = vi.fn();
    for (const beat of ['ten', 'five'] as const) {
      one.beat(beat);
      Object.assign(one, { once: { play } });
      one.sound('clack', pos);
      Object.assign(one, { once: null });
    }
    const [[name, drop], [, step]] = play.mock.calls;
    expect(name).toBe('one-clack');
    expect(drop.wait).toBe(hook.delay);
    expect(drop.gain).toBeCloseTo(hook.volume * step.gain);
    expect(step.wait).toBeUndefined();
  });
  it('knows every beat, and every beat of the list only', () => { expect(Object.keys(BEATS).sort()).toEqual(M1.map((b) => b.id).sort()); });
  it('has drums for the ten and for nobody else, and a violin from the moment Zhen lands until the defeat', () => {
    const one = new OneSound(quiet()), with_ = (l: 'drums' | 'violin') => M1.filter((b) => { one.beat(b.id); return one.want[l] > 0; }).map((b) => b.id);
    expect(with_('drums')).toEqual(['ten']); expect(with_('violin')).toEqual(['c2', 'both-hands', 'fight']);
  });
  it('stops the hum of the city with the lights, while a lower one goes on under it', () => {
    const one = new OneSound(quiet()); one.beat('wreck'); expect(one.want.hum).toBeGreaterThan(0); expect(one.want.below).toBeGreaterThan(0);
    one.sound('lights-out'); expect([one.want.hum, one.want.market, one.want.hush]).toEqual([0, 0, 0]); expect(one.want.below).toBeGreaterThan(0.2);
    one.beat('dark'); expect(one.want.hum).toBe(0); expect(one.want.below).toBeGreaterThan(0.2);
    one.sound('lamps-on'); expect(one.want.hum).toBeGreaterThan(0);
  });
  it('lets the market talk again a while after he has fallen into it, and not while the lamps are out', () => {
    const one = new OneSound(quiet()), ear = { eye: { x: 0, y: 0, z: 0 }, look: { yaw: 0 } }, wait = (s: number): number => { for (let i = 0; i < s; i++) one.update(1, ear); return one.want.market; };
    one.beat('wreck'); expect(wait(10)).toBeLessThan(0.1); expect(wait(12)).toBeGreaterThan(0.2); one.sound('lights-out'); expect(wait(60)).toBe(0); one.sound('lamps-on'); expect(wait(5)).toBeLessThan(0.1); expect(wait(20)).toBeGreaterThan(0.2);
  });
  it('hands a name it does not know to the engine, and is not upset by one nobody knows', () => {
    const e = quiet(), one = new OneSound(e); one.sound('step_metal', { x: 1, y: 0, z: 2 }); expect(e.play).toHaveBeenCalledWith('step_metal', { pos: { x: 1, y: 0, z: 2 } }); one.sound('no such thing'); expect(e.play).toHaveBeenCalledTimes(1);
    for (const n of NAMES) one.sound(n); for (const c of e.play.mock.calls) expect(SFX_IDS).toContain(c[0]);
  });
  it('only ever names layers there are', () => { for (const [mix] of [...Object.values(BEATS), ...Object.values(MOMENTS)]) for (const l of Object.keys(mix)) expect(Object.keys(LAYERS)).toContain(l); });
});
describe('the sounds computed for it', () => {
  it.each(Object.entries(MADE))('%s goes round without a click, and is neither silent nor too loud', (_, make) => {
    const x = make(), top = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0), step = (i: number): number => Math.abs(x[(i + 1) % x.length] - x[i % x.length]); let most = 0; for (let i = 0; i < x.length - 1; i++) most = Math.max(most, step(i));
    expect(x.length / RATE).toBeGreaterThan(7); expect(top).toBeGreaterThan(0.1); expect(top).toBeLessThan(1); expect(step(x.length - 1)).toBeLessThanOrEqual(most);
  });
});

describe('what is computed ahead', () => {
  class Fake { onmessage: ((e: { data: unknown }) => void) | null = null; onerror: ((e: { message: string }) => void) | null = null; asked: string[] = []; ended = 0; postMessage(id: string): void { this.asked.push(id); } terminate(): void { this.ended++; } }
  it('comes from the worker, which ends when all of it is there', async () => {
    const w = new Fake(), a = new MadeAhead(['hum', 'drums'], () => w as unknown as Worker), x = new Float32Array(3); expect(w.asked).toEqual([]); a.begins(); a.begins();
    expect(w.asked).toEqual(['hum', 'drums']);
    const got = a.take('drums'); w.onmessage!({ data: { id: 'drums', x } }); expect(await got).toBe(x); expect(w.ended).toBe(0);
    w.onmessage!({ data: { id: 'hum', x } }); expect(w.ended).toBe(1);
  });
  it('is computed here when the worker fails, asked for before or after', async () => {
    const w = new Fake(), a = new MadeAhead(['hum', 'below'], () => w as unknown as Worker), before = (a.begins(), a.take('hum'));
    w.onerror!({ message: 'on purpose' }); expect((await before).length).toBe(8 * RATE); expect((await a.take('below')).length).toBe(16 * RATE);
  });
  it('is made in a worker as well for a place that wants one of them out of its mission, that one alone and each time', async () => {
    const all: Fake[] = [], a = new MadeAhead(['hum', 'drums'], () => { const w = new Fake(); all.push(w); return w as unknown as Worker; }), x = new Float32Array(3);
    for (const n of [1, 2]) { const got = a.take('hum'); expect(all).toHaveLength(n); expect(all.at(-1)!.asked).toEqual(['hum']); all.at(-1)!.onmessage!({ data: { id: 'hum', x } }); expect(await got).toBe(x); expect(all.at(-1)!.ended).toBe(1); }
  });
  it('is computed here when there is no worker at all', async () => { expect((await new MadeAhead(['hum'], null).take('hum')).length).toBe(8 * RATE); });
});

describe('missions 2 to 6', () => {
  const missions = { m2: M2, m3: M3, m4: M4, m5: M5, m6: M6 } as unknown as Record<string, readonly { id: string; place: string }[]>;
  it.each(Object.entries(missions))('%s is silent nowhere, and its table names nothing that is not there', (id, beats) => {
    const known = new Set(beats.flatMap((b) => [b.id, b.place])); for (const key of Object.keys(BEDS[id])) expect(known, key).toContain(key);
    for (const b of beats) { const one = new OneSound(quiet() as never); one.at(id, b.id, b.place); expect(Object.values(one.want).some((v) => v > 0), b.id).toBe(true); }
  });
  it.each(['m8', 'm12', 'm14', 'm15', 'm16', 'm18'])('nor is %s, by place or by beat alone', (id) => {
    // (read, not opened: their beats bring the whole play with them. m12, m14 and m16 tell the city no place: src/one/stories/city/{the-first-station,left-arm,their-windows}.ts)
    const text = readFileSync(new URL(`../../src/one/${id}/beats.ts`, import.meta.url), 'utf8'), beats = [...text.slice(text.indexOf(`export const ${id.toUpperCase()} = [`)).matchAll(/\{ id: '([\w-]+)', place: '([\w-]+)'/g)], known = new Set(beats.flatMap(([, beat, place]) => [beat, place]));
    expect(beats.length).toBeGreaterThan(7); for (const key of Object.keys(BEDS[id])) expect(known, key).toContain(key);
    for (const [, beat, place] of beats) expect(BEDS[id][beat!] ?? (['m12', 'm14', 'm16'].includes(id) ? undefined : BEDS[id][place!]), beat).toBeDefined();
  });
  it('has a file or a sum for every layer that a bed asks for', () => {
    for (const [mix] of Object.values(BEDS).flatMap((m) => Object.values(m))) for (const l of Object.keys(mix)) expect(l === 'train' || l in MADE || loopNames().includes(`one-${l}`) || loopNames().includes((LAYERS as Record<string, { file?: string }>)[l].file ?? ''), l).toBe(true);
  });
  it('lets the audience hold its breath before it claps', () => { for (const b of ['coat', 'knock']) expect(BEDS.m4[b][0].house).toBe(0); expect(takes('effects', 'one-clapping').length).toBeGreaterThan(0); });
});
