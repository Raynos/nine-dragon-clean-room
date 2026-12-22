// The switch of a district (row L7), the hours (L8) and the storm (L9): the sums behind them, without a picture.
import { describe, expect, it } from 'vitest';
import { FALL, Power, held, type District } from '../../../src/look/light/power';
import { HOURS, hourAt, toSun } from '../../../src/look/light/hours';
import { Storm, WEATHER, leanOf, stroke, under } from '../../../src/look/light/storm';

const streets = (from: number, n: number): District['streets'] => Array.from({ length: n }, (_, i) => ({ circuit: from + i, lo: [i * 10, 0, 0] as const, hi: [i * 10 + 10, 9, 20] as const }));
const run = (p: Power, seconds: number): void => { for (let t = 0; t < seconds; t += 1 / 60) p.tick(1 / 60); };

describe('power', () => {
  it('holds the eye from the switch until he stands in a lit street again', () => {
    const p = new Power(null, [{ id: 'a', streets: [{ circuit: 1, lo: [-10, 0, -10], hi: [10, 10, 10] }] }]), me = { x: 0, y: 2, z: 0 }; let h = 0;
    const run = (seconds: number, all: number[] = []): number[] => { for (let i = 0; i < seconds * 60; i++) { p.tick(1 / 60); h = held(h, p.busy, p.here(me), 1 / 60); all.push(h); } return all; };
    run(1); expect(h).toBe(0); expect(p.here(me)).toBe(1);
    p.turn('a', false); expect(Math.min(...run(60).slice(1))).toBe(1); expect(p.here(me)).toBe(0);
    p.turn('a', true); run(3); expect(h).toBeGreaterThan(0.2); run(5); expect(h).toBe(0);
  });
  it('puts out every street of one district within six seconds, one after another, and no other', () => {
    const p = new Power(null, [{ id: 'a', streets: streets(1, 9) }, { id: 'b', streets: streets(20, 4) }]);
    p.turn('a', false); run(p, FALL / 2); const half = p.of('a'); expect(half).toBeGreaterThan(0.2); expect(half).toBeLessThan(0.8);
    run(p, FALL / 2 + 0.05); expect(p.of('a')).toBe(0); expect(p.of('b')).toBe(1); expect(p.busy).toBe(false);
    p.turn('a', true); run(p, FALL + 0.05); expect(p.of('a')).toBe(1);
  });
  it('can be turned back half way', () => { const p = new Power(null, [{ id: 'a', streets: streets(1, 9) }]); p.turn('a', false); run(p, 2); p.turn('a', true); run(p, FALL + 0.05); expect(p.of('a')).toBe(1); });
});

describe('hours', () => {
  it('go round the clock without a jump', () => {
    const bright = (h: number): number => { const q = hourAt(h); return q.sun[0] * toSun(q)[1] + q.sky[1] + q.skyline[1] + q.haze; }; let most = 0;
    for (let m = 0; m < 24 * 60; m++) most = Math.max(most, Math.abs(bright(m / 60) - bright((m + 1) / 60))); expect(most).toBeLessThan(0.35);
    for (const h of HOURS) expect(hourAt(h.at).sky).toEqual(h.sky);
  });
  it('never move the sun while it shines at night', () => { for (let h = 20; h < 28; h += 0.1) expect(hourAt(h % 24).sun[0]).toBeLessThan(0.5); });
});

describe('storm', () => {
  it('takes the sun, thickens the haze, and leaves a pale sky even at night', () => {
    const day = under(hourAt(14), WEATHER.rain), night = under(hourAt(22), WEATHER.rain); expect(day.sun[0]).toBe(0); expect(night.haze).toBeGreaterThan(4 * hourAt(22).haze); expect(night.zenith[2]).toBeGreaterThan(5 * hourAt(22).zenith[2]); expect(day.sky[1]).toBeGreaterThan(night.sky[1]);
    expect(under(hourAt(14), WEATHER.dry)).toMatchObject({ sun: hourAt(14).sun, sky: hourAt(14).sky, haze: hourAt(14).haze });
  });
  it('wets a street in a minute, strikes now and then, and leans the rain with the wind', () => {
    const s = new Storm(() => 0.5); s.turn(WEATHER.storm); let struck = 0; s.thunder = () => { struck++; }; let most = 0;
    for (let t = 0; t < 90; t += 1 / 30) { s.tick(1 / 30); most = Math.max(most, s.flash); } expect(s.wet).toBeGreaterThan(0.9); expect(struck).toBeGreaterThan(3); expect(most).toBeGreaterThan(0.3); expect(stroke(-1) + stroke(2)).toBe(0);
    expect(Math.hypot(...leanOf(WEATHER.storm))).toBeGreaterThan(3 * Math.hypot(...leanOf(WEATHER.rain)));
  });
});
