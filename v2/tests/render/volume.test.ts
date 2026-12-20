import { expect, it } from 'vitest';
import plan from '../../../docs/v2/city-plan.json';
import { SLICE } from '../../../docs/v2/stack-plan.slice.mjs';
import { survey } from '../../src/ui/volume.mjs';

const chart = survey(plan.stack, SLICE);
const live = new Set(chart.places.filter(p => p.group === 'streets').map(p => p.id));

it('keeps all 31 districts in the same 500 m city as the slice', () => {
  expect(chart.places).toHaveLength(31);
  expect(new Set(chart.places.map(p => p.name)).size).toBe(31);
  expect(live).toEqual(new Set(['square', 'station', 'steps', 'market', 'ward', 'vein']));
  expect(chart.places.filter(p => p.group === 'above')).toHaveLength(14);
  expect(chart.places.filter(p => p.group === 'below')).toHaveLength(11);
  for (const p of chart.places) {
    const {min, size} = p.box;
    for (const [axis, start] of [-250, 0, -250].entries()) {
      expect(min[axis], p.name).toBeGreaterThanOrEqual(start);
      expect(min[axis]+size[axis], p.name).toBeLessThanOrEqual(start+500);
      expect(p.at[axis], p.name).toBeGreaterThanOrEqual(min[axis]);
      expect(p.at[axis], p.name).toBeLessThanOrEqual(min[axis]+size[axis]);
    }
  }
});

it('projects every path and the sloping railway once, including the translated Covered Road', () => {
  expect(chart.floors).toHaveLength(SLICE.floors.length);
  expect(chart.floors[SLICE.floors.findIndex(f => f.id==='S1')])
    .toEqual(['square', -172, -112, 12, 21, 250, 250, 1]);
  expect(chart.rail).toHaveLength(SLICE.rail.line.length);
  expect(chart.stops).toEqual([
    ['station', [-20, 261, 50]], ['square', [-92, 261, 31.4]],
    ['market', [-161, 255, 55]], ['steps', [-161, 250, 125]],
  ]);
});

it('counts physical crossings without inventing gates at future joins', () => {
  const built = chart.links.filter(l => l.crossings);
  expect(built).toHaveLength(8);
  expect(built.reduce((n, l) => n + (l.crossings ?? 0), 0)).toBe(25);
  const ids = new Set(chart.places.map(p => p.id));
  for (const {a, b, crossings, how} of chart.links) {
    expect(ids.has(a) && ids.has(b) && a !== b).toBe(true);
    expect(Boolean(crossings)).toBe(live.has(a) && live.has(b));
    expect(Boolean(how)).toBe(!crossings);
  }
  const connected = new Set(['square']);
  for (const place of connected) {
    for (const {a, b} of chart.links) {
      if (a === place) connected.add(b);
      if (b === place) connected.add(a);
    }
  }
  expect(connected).toEqual(ids);
});
