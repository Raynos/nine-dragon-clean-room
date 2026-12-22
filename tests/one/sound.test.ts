import { describe, expect, it, vi } from 'vitest';
import { SFX_IDS } from '../../src/audio/engine';
import { M1 } from '../../src/one/m1';
import { MADE, RATE } from '../../src/one/made';
import { BEATS, LAYERS, MOMENTS, NAMES, OneSound } from '../../src/one/sound';

const quiet = () => ({ play: vi.fn(), into: () => null });
describe('what one hears in the first mission', () => {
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
