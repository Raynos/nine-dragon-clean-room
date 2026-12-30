import { describe, expect, it } from 'vitest';
import { M, METRICS, type Metric } from '../src/metrics';

/** the text of everything that moves, builds or measures (drawing has sizes of its own) */
// (car-plan.ts is joinery: window heads, benches and straps, and nothing that moves anybody)
const SRC = import.meta.glob<string>(['../src/actors/*.ts', '../src/core/*.ts', '../src/course/*.ts', '!../src/course/car-plan.ts'], { query: '?raw', import: 'default', eager: true });

describe('the metrics file', () => {
  it('gives every number a unit, a source and a status', () => {
    for (const [name, m] of Object.entries(METRICS) as [string, Metric][]) {
      expect(Number.isFinite(m.value), name).toBe(true);
      expect(m.unit.length * m.source.length, name).toBeGreaterThan(0);
      expect(['start', 'measured'], name).toContain(m.status);
    }
  });

  it('holds together', () => {
    expect(M.grappleMin).toBeLessThan(M.grappleRange);
    expect(M.grappleRange).toBeLessThan(M.grappleFind);
    expect(M.maxClimb).toBe(2 * M.grappleRange);
    expect(M.freefallCap).toBeLessThanOrEqual(M.topSpeed);
    expect(M.updraftLift).toBeGreaterThan(M.glideSink);
    expect(M.railSpeed + M.sprintSpeed).toBeLessThanOrEqual(M.topSpeed); // streaming is built for topSpeed
    expect(M.ledgeJump).toBeLessThan(M.storeyHeight); // a storey is never one jump
    // what is built to is under what can be done, and what must not be jumped is over it
    for (const k of ['GapRun', 'GapSprint', 'GapDouble', 'LedgeJump', 'LedgeDoubleJump'] as const) {
      const limit = M[(k[0].toLowerCase() + k.slice(1)) as keyof typeof M];
      expect(M[`design${k}`], k).toBeLessThan(limit * 0.9);
    }
    expect(M.wellMin).toBeGreaterThan(M.gapDouble + 2);
    expect(M.headroomMin).toBeGreaterThan(2 * (M.bodyRadius + M.bodyHalfHeight + M.bodySkin) - 1e-9);
    expect(M.shoulderGlide).toBeGreaterThan(Math.max(M.shoulderWide, M.shoulderTall));
    expect(M.glideBoomNear).toBeLessThan(M.crampedBoom);
    expect(M.glideBoomFar).toBeGreaterThan(Math.max(M.boomWide, M.boomTall));
  });

  it('is the only place in the moving code that spells a movement number out', () => {
    // the telling ones: not round, so a match is no accident
    const telling = (Object.values(METRICS) as Metric[]).map((m) => m.value).filter((v) => v > 1 && !Number.isInteger(v * 2));
    const files = Object.entries(SRC);
    expect(files.length).toBeGreaterThan(8);
    for (const [f, text] of files) {
      const code = text.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
      for (const v of telling) expect(new RegExp(`(?<![\\d.])${String(v).replace('.', '\\.')}(?![\\d])`).test(code), `${f} spells out ${v}`).toBe(false);
    }
  });
});
