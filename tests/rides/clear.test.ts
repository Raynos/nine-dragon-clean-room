// K28: nothing stands across the line, and he is never out of the picture. The whole of three rides is looked at through the
// page's own lens (src/rides/roof-lens.ts), sixty times a second, against every triangle the page draws (drawn.ts). Beside each
// check, the broken one it must see: the house front that stood across the way down on 22 December.
import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { blocks, CLEAR, room } from '../../src/rides/clear';
import { about, BEAM, downhill, LINE, powered, type Course } from '../../src/rides/line';
import type { RunOptions } from '../../src/rides/run';
import { CAR } from '../../src/rides/train';
import { Drawn, watch, type Block } from './drawn';

const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 };
const RIDES: Record<string, RunOptions> = {
  'down, with the gang': { line: { crossings: 1, power: false }, against: 'gang' },
  'up, with nobody': { line: { crossings: 3, power: true }, against: null },
  'up, with the Rail King': { line: { crossings: 3, power: true }, against: 'blade' },
};
/** a house front across the rails there, a hand thick */
const front = (c: Course, s: number): Block => { const p = c.points[s], q = c.points[s + 1], yaw = Math.atan2(q.x - p.x, q.z - p.z); return { x: p.x, y: p.y + 4, z: p.z, hx: 9, hy: 8, hz: 0.1, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } }; };

describe('the line', () => {
  it('comes out of its rock where the cliffs are, and stays in it all the way round', () => {
    for (const c of [downhill(), powered(3)]) {
      for (const x of c.stretches.filter((y) => y.crossing)) for (const s of [x.from, x.to]) expect(c.points[s].x, `${x.id}, metre ${s}`).toBeGreaterThanOrEqual(LINE.west - 0.01);
      for (const n of new Set(c.stretches.map((x) => x.crossing).filter(Boolean))) { const mine = c.stretches.filter((x) => x.crossing === n), ends = [c.points[Math.min(...mine.map((x) => x.from))].x, c.points[Math.max(...mine.map((x) => x.to))].x].sort((a, b) => a - b); expect(ends[0]).toBeCloseTo(LINE.west, 0); expect(ends[1]).toBeCloseTo(LINE.east, 0); }
      // (off its own straight it is in one of the two cliffs, a coach and ten metres deep at least)
      for (const x of c.stretches.filter((y) => y.sort === 'rock')) for (let s = x.from; s < x.to; s++) { const p = c.points[s]; expect(p.x < LINE.west + 0.01 || p.x > LINE.east - 0.01, `${x.id}, metre ${s}`).toBe(true); if (Math.abs(p.z) > 3) expect(p.x < LINE.west - 11 || p.x > LINE.east + 11, `${x.id}, metre ${s}`).toBe(true); }
    }
  });
});

describe('the clear space round it', () => {
  it('sees a house front across the rails, one a metre off the side or over the roof, and one the lens would go through; and not what stands well off', () => {
    for (const c of [downhill(), powered(3)]) for (const id of c.stretches.map((x) => x.id)) {
      const x = c.stretches.find((y) => y.id === id)!, s = Math.round((x.from + x.to) / 2), p = c.points[s], q = c.points[s + 1], yaw = Math.atan2(q.x - p.x, q.z - p.z), l = { x: Math.cos(yaw), z: -Math.sin(yaw) };
      const post = (side: number, y: number) => ({ x: p.x + l.x * side, y: p.y + y, z: p.z + l.z * side, hx: 0.2, hy: 0.2, hz: 0.6, yaw });
      expect(blocks(c, { ...front(c, s), yaw }), `${id}: across`).not.toBeNull();
      if (Math.abs(c.bank(s)) < 0.01) { expect(blocks(c, post(CAR.hx + 0.9, 1)), `${id}: beside`).not.toBeNull(); expect(blocks(c, post(0, CAR.roof + 0.9)), `${id}: over`).not.toBeNull(); }
      if (x.sort === 'open') expect(blocks(c, post(CLEAR.lens.side - 0.2, CAR.roof + 2)), `${id}: the lens`).not.toBeNull();
      // (a wire four centimetres thick, at any height and side)
      for (const [side, y] of [[0.07, 3.33], [-1.31, 1.21], [1.93, 2.47]]) expect(blocks(c, { ...post(side, y), hx: 0.02, hy: 0.02, hz: 0.02 }), `${id}: a wire at ${side}, ${y}`).not.toBeNull();
      expect(blocks(c, post(CLEAR.lens.side + 1.5, 1)), `${id}: well off`).toBeNull();
    }
  });
  it('is empty in every ride there is: nothing of the valley, and the beams where they hit him', async () => {
    for (const c of [downhill(), powered(3)]) {
      const d = await Drawn.of(c); // (it throws when something of the valley stands in it)
      for (const b of c.beams) { const p = c.points[Math.round(b.s)], at = (up: number): Block => ({ x: p.x, y: p.y + CAR.roof + up, z: p.z, hx: 0.05, hy: 0.04, hz: 1, rot: UPRIGHT }); expect(d.touches(at(BEAM.low - 0.25)), `under the beam at ${b.s}`).toBe(false); expect(d.touches(at(BEAM.low + 0.05)), `the beam at ${b.s}`).toBe(true); expect(d.touches(at(BEAM.high - 0.05)), `the beam at ${b.s}`).toBe(true); }
    }
  }, 60_000);
  // (22 December: the lens went into a lamp on the tunnel wall, and into a box under a kitchen window. Each stood out of its wall further than the lens keeps off it)
  it('has nothing in it that stands out of a wall or hangs from a ceiling to where the lens may be', async () => {
    for (const c of [downhill(), powered(3)]) {
      const d = await Drawn.of(c), met = new Set<string>(), q = new THREE.Quaternion(), at = new THREE.Vector3(), size = new THREE.Vector3(), T = 0.05;
      for (let s = 2; s < c.points.length - 2; s += 0.25) {
        if (c.beams.some((b) => Math.abs(b.s - s) < 2)) continue;
        const { left, right, top } = room(c, s), l = Math.min(left, CLEAR.lens.side), r = Math.min(right, CLEAR.lens.side), m = d.view.at(s), low = CAR.roof + CAR.rails + 0.7, high = Math.min(top + CAR.rails, CAR.roof + CAR.rails + CLEAR.lens.up); m.decompose(at, q, size);
        // just inside its walls, and just under what is over it
        for (const [side, x, y, hx, hy] of [['left', left - T, (low + high) / 2, T, (high - low) / 2], ['right', -right + T, (low + high) / 2, T, (high - low) / 2], ['top', (l - r) / 2, high - T, (l + r) / 2, T]] as const) {
          if (!(Math.abs(x) < CLEAR.lens.side && hx < 20)) continue;
          const p = new THREE.Vector3(x, y, 0).applyMatrix4(m); const hit = d.met({ x: p.x, y: p.y, z: p.z, hx, hy, hz: 0.12, rot: { x: q.x, y: q.y, z: q.z, w: q.w } }, s); if (hit) met.add(`${about(c, s).stretch.id}, ${side}, metre ${Math.round(s)}: ${hit}`);
        }
      }
      expect([...met].slice(0, 12), `${met.size} places`).toEqual([]);
    }
  }, 120_000);
  it('leaves the lens room between the walls everywhere, and draws in before a mouth and not at it', () => {
    for (const c of [downhill(), powered(3)]) for (let s = 1; s < c.points.length; s++) { const a = room(c, s - 1), b = room(c, s); expect(b.left).toBeGreaterThan(CAR.hx); expect(b.right).toBeGreaterThan(CAR.hx); if (a.left < 5 && b.left < 5) expect(Math.abs(a.left - b.left)).toBeLessThan(0.45); }
  });
});

describe('he is in the picture', () => {
  const looks = [...Object.keys(RIDES).map((name) => [name, 'wide', 'six-ten'] as const), ['down, with the gang', 'on an upright phone', 'six-ten'], ['up, with the Rail King', 'on an upright phone', 'six-ten'], ['down, with the gang', 'wide', 'b'], ['up, with the Rail King', 'wide', 'c']] as const;
  it.each(looks)('all the way %s, %s (%s): never out of it for more than two pictures', async (name, shape, seed) => {
    const r = await watch({ ...RIDES[name], seed }, 260, [], shape === 'wide' ? 16 / 9 : 9 / 19);
    expect(r.arrived).toBe(true); expect(r.pictures).toBeGreaterThan(6000);
    expect(r.gone.filter((g) => g.pictures > 2).map((g) => `${g.from.toFixed(1)} s, ${g.pictures} pictures: ${g.why}`)).toEqual([]);
    expect(Math.max(r.most.left, r.most.right)).toBeLessThan(CLEAR.lens.side + 0.001); expect(r.most.up).toBeLessThan(CLEAR.lens.up + 0.001);
    // (every beam is in the picture for 1.2 s before it is over him, unless he hung beside the train just then and the lens looked for his way back, whoever he fights and whatever the picture's shape; and the King does not fill the middle of it)
    // (he is not put back on his feet with a beam just before him: that one goes by in the dark, and does nothing to him)
    expect(r.beams.length + r.dark.length).toBe(r.run.course.beams.length); expect(r.dark.length).toBeLessThanOrEqual(r.run.falls); expect(r.dark.filter((b) => b.took > 0)).toEqual([]); expect(r.beams.filter((b) => b.seen < 1.2 && !b.off).map((b) => `crossing ${b.crossing}, metre ${b.s}: ${b.seen.toFixed(1)} s, before that ${b.hid}`)).toEqual([]);
    for (const f of r.fills) expect(f.pictures, `the King before the middle, crossing ${f.crossing}, of ${f.of}`).toBeLessThan(Math.max(30, f.of * 0.05));
    // (and he is seen while he strikes from close by, also from the side: until 22 December he was out of an upright picture one time in nine, for up to 2.8 s)
    expect(r.beside.out, `he warns beside the picture, of ${r.beside.of}`).toBeLessThanOrEqual(r.beside.of * (shape === 'wide' ? 0.01 : 0.06)); expect(r.beside.longest, 'the King without a break beside the picture').toBeLessThan(60);
  }, 200_000);
  it('the broken one: a house front across the rails is seen, wherever it is', async () => {
    const c = downhill(), r = await watch(RIDES['down, with the gang'], 60, [front(c, 330)]);
    expect(r.gone.some((g) => g.pictures > 2 && g.why.startsWith('put there'))).toBe(true);
  }, 200_000);
});
