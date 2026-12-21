import { describe, expect, it } from 'vitest';
import { M } from '../src/metrics';
import { FrameGovernor, FrameStats, TickClock } from '../src/render/frames';
import { pickTier } from '../src/render/tier';

describe('the tier', () => {
  const at = (q: string, coarse: boolean, width: number, height: number) => pickTier(new URLSearchParams(q), { coarse, width, height }).name;
  it('follows the query, else the device', () => {
    expect(at('', true, 402, 874)).toBe('phone');
    expect(at('', true, 874, 402)).toBe('phone');
    expect(at('', false, 402, 874)).toBe('desktop'); // a narrow window on a computer
    expect(at('', true, 1024, 1366)).toBe('desktop');
    expect(at('tier=phone', false, 1440, 900)).toBe('phone');
    expect(at('tier=desktop', true, 402, 874)).toBe('desktop');
    expect(at('tier=toaster', true, 402, 874)).toBe('phone');
  });
});

describe('the frame governor', () => {
  /** drawn frames a second, and the widest and narrowest gap, on a display of `hz` with beats off by up to `jitter` ms */
  const draw = (fps: number, hz: number, jitter = 0) => {
    const g = new FrameGovernor(fps), drawn: number[] = [];
    for (let i = 0; i < hz * 10; i++) { const t = 1000 + (i * 1000) / hz + Math.sin(i * 12.9) * jitter; if (g.due(t)) drawn.push(t); }
    const gaps = drawn.slice(1).map((t, i) => t - drawn[i]);
    return { fps: drawn.length / 10, max: Math.max(...gaps), min: Math.min(...gaps) };
  };
  it('holds 30 on any common display, evenly', () => {
    for (const hz of [60, 120, 59.94, 60.3]) {
      const r = draw(30, hz, 0.8);
      expect(r.fps).toBeCloseTo(30, 0);
      expect(r.max - r.min).toBeLessThan(4);
    }
  });
  it('holds 60, skips no beat of a 60 Hz display a hair fast or slow, and never runs past it', () => {
    for (const hz of [60, 120, 59.94, 60.3]) {
      const r = draw(60, hz, 0.8);
      expect(r.fps).toBeGreaterThan(59.5);
      expect(r.max).toBeLessThan(20);
    }
    expect(draw(60, 144).fps).toBeLessThan(64);
  });
  it('starts a new beat after a stall instead of racing to catch up', () => {
    const g = new FrameGovernor(30);
    g.due(0);
    expect(g.due(5000)).toBe(true);
    expect(g.due(5016)).toBe(false);
    expect(g.due(5033.4)).toBe(true);
  });
});

it('the tick clock runs the same ticks at 30 and 60 fps, and drops a long stall', () => {
  for (const fps of [30, 60, 47]) {
    const c = new TickClock();
    let n = 0;
    for (let i = 0; i < fps * 10; i++) { n += c.advance(1 / fps); expect(c.between).toBeGreaterThanOrEqual(0); expect(c.between).toBeLessThanOrEqual(1); }
    expect(Math.abs(n - 10 / M.tick)).toBeLessThanOrEqual(1);
  }
  expect(new TickClock().advance(30)).toBe(6);
});

it('recovers a missed close-up at one extra tick per frame without accelerating the player', () => {
  for (const hz of [30, 60, 120]) {
    const c = new TickClock();
    let n = c.advance(.227, true);
    expect(n).toBe(6);
    for (let i=0; i<hz; i++) {
      const steps = c.advance(1/hz, true);
      expect(steps).toBeLessThanOrEqual(Math.ceil(60/hz) + 1);
      n += steps;
    }
    expect((n + c.between) * M.tick).toBeCloseTo(1.227);
  }
  for (const clear of ['pause', 'leave', 'background']) {
    const c = new TickClock();
    c.advance(.32, true);
    if (clear === 'pause') expect(c.advance(0, true)).toBe(0);
    if (clear === 'leave') expect(c.advance(M.tick)).toBe(1);
    if (clear === 'background') expect(c.advance(30, true)).toBe(6);
    expect(c.advance(M.tick, true)).toBe(1);
  }
});

it('the readings: fps now, over 10 s, the worst frame, and nothing from before a trip to the background', () => {
  const s = new FrameStats(30);
  let t = 1;
  for (let i = 0; i < 400; i++) s.add((t += i === 380 ? 120 : 1000 / 30));
  const r = s.read()!;
  expect(r.worst).toBeCloseTo(120, 3);
  expect(r.late).toBe(1);
  expect(r.avg).toBeGreaterThan(29.5);
  expect(r.avg).toBeLessThan(30);
  expect(r.span).toBeLessThanOrEqual(10);
  s.reset();
  expect(s.read()).toBeNull();
});
