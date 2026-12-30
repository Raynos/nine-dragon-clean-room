import { it, expect } from 'vitest';
import { Storm, stroke, WEATHER, type Discharge } from '../../../src/look/light/storm';

it('combines the strokes into one exposure with no rapid repeated flashes', () => {
  for (const hz of [12, 20, 30, 60, 120]) {
    const trace = Array.from({ length: hz * 2 }, (_, i) => stroke(i / hz));
    const peak = Math.max(...trace);
    expect(peak).toBeGreaterThan(.83); expect(peak).toBeLessThanOrEqual(1);
    const tail = trace.slice(trace.indexOf(peak));
    expect(tail).toEqual([...tail].sort((a, b) => b - a));
    expect(trace.at(-1)).toBe(0);
  }
});

function crossing(hz: number, calm: boolean) {
  const s = new Storm(() => .5);
  s.coast = true; s.reduced = calm;
  const calls: [number, number, Discharge][] = [];
  s.thunder = (metres, at) => { calls.push([s.time, metres, at]); };
  s.turn(WEATHER.rain);
  let peak = 0;
  for (let i = 0; i < hz * 94; i++) {
    s.tick(1 / hz); peak = Math.max(peak, s.flash);
  }
  return { calls, peak };
}

it('puts the sound at the same point over the bay across frame rates and reduced motion', () => {
  const a = crossing(30, false), b = crossing(60, true);
  expect(a.peak).toBeGreaterThan(.42); expect(b.peak).toBe(0);
  expect(a.calls.length).toBe(2); expect(b.calls.length).toBe(2);
  const [[time, metres, at], [later, , next]] = a.calls;
  expect(time).toBeGreaterThan(10); expect(time).toBeLessThan(16);
  expect(later - time).toBeGreaterThan(56);
  expect(Math.abs(time - b.calls[0][0])).toBeLessThan(.05);
  expect(at).toEqual(b.calls[0][2]); expect(next.pattern).not.toEqual(at.pattern);
  expect(Math.hypot(at.x, at.z)).toBeCloseTo(metres);
  expect(metres).toBeGreaterThan(1250);
});

it('spares brief showers, interior scenes and the period immediately following a stronger storm', () => {
  const s = new Storm(() => 0);
  let calls = 0;
  s.thunder = () => calls++;
  const run = (t: number) => { for (let i = 0; i < t * 30; i++) s.tick(1 / 30); };
  s.turn(WEATHER.rain); run(120); expect(calls).toBe(0);
  s.coast = true;
  for (let i = 0; i < 6; i++) {
    s.turn(WEATHER.rain); run(5); s.turn(WEATHER.dry); run(53);
  }
  expect(calls).toBe(0);
  s.turn(WEATHER.storm, true); run(7); s.turn(WEATHER.rain, true); run(19);
  expect(calls).toBe(1);
});
