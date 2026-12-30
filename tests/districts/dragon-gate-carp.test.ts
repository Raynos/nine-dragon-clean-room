import { expect, it } from 'vitest';
import { Flight, LAP, SCHOOL } from '../../src/districts/dragon-gate/carp-flight';
import { WELL } from '../../src/districts/dragon-gate/plan';
import { IN } from '../../src/districts/dragon-gate/opening';

it('surfaces the leader during the title glide, with the rest still climbing', () => {
  const walk = new Flight(-2.34);
  expect(walk.rig(0).at.y).toBeLessThan(250);
  for (let i = 0; i < 140; i++) walk.move(1 / 60);
  const fish = walk.rig(0);
  expect(fish.at.y).toBeGreaterThan(252);
  expect(fish.at.x).toBeLessThan(-2.8);
  expect(fish.along.x).toBeLessThan(-.8);
  expect(walk.rig(1).at.y).toBeLessThan(251);
});

it('sends a common school up from below the galleries on a continuous route', () => {
  const f = new Flight();
  expect(SCHOOL).toBe(9);
  const rows = Array.from({ length: SCHOOL }, (_, i) => f.rig(i));
  let worst = 0, low = Infinity, high = -Infinity, lower = 0;
  f.pose(0);
  const first = rows.map(r => r.at.clone());
  for (let n = 1; n <= 1080; n++) {
    const before = rows.map(r => r.at.clone());
    f.pose(n * LAP / 1080);
    for (const [i, r] of rows.entries()) {
      worst = Math.max(worst, before[i]!.distanceTo(r.at) * 1080 / LAP);
      if (i === 0) { low = Math.min(low, r.at.y); high = Math.max(high, r.at.y); }
      if (r.at.y < 250) lower++;
      expect(Math.abs(r.along.dot(r.side)) + Math.abs(r.up.dot(r.side))).toBeLessThan(.00001);
      expect(r.side.lengthSq()).toBeCloseTo(1, 5);
      expect(r.along.lengthSq()).toBeCloseTo(1, 5);
      const inset = r.at.y > 251.8 ? .55 : IN + .46;
      expect(r.at.x).toBeGreaterThan(WELL[0] + inset);
      expect(r.at.x).toBeLessThan(WELL[1] - inset);
      expect(r.at.z).toBeGreaterThan(WELL[2] + inset);
      expect(r.at.z).toBeLessThan(WELL[3] - inset);
    }
  }
  expect(worst).toBeLessThan(6);
  expect(low).toBeLessThan(245);
  expect(high).toBeGreaterThan(255);
  expect(lower).toBeGreaterThan(1000);
  rows.forEach((r, i) => expect(r.at.distanceTo(first[i]!)).toBeLessThan(.001));
});

it('dives under the departure from the viewer and returns to formation without interrupting the circuit', () => {
  for (const hz of [24, 60]) {
    const f = new Flight(2.81), still = new Flight(2.81);
    const r = f.rig(0);
    const at = r.at.clone();
    f.scatter();
    f.move(0);
    expect(at.distanceTo(r.at)).toBe(0);
    let low = 0, fastest = 0;
    for (let j = 0; j < hz * 5; j++) {
      const before = r.at.clone();
      f.move(1 / hz);
      still.move(1 / hz);
      fastest = Math.max(fastest, before.distanceTo(r.at) * hz);
      low = Math.min(low, r.at.y - still.rig(0).at.y);
      expect(Math.abs(r.along.dot(r.side)) + Math.abs(r.up.dot(r.side))).toBeLessThan(.00001);
      expect(r.along.lengthSq()).toBeCloseTo(1, 5);
    }
    expect(low).toBeLessThan(-3.8);
    expect(fastest).toBeLessThan(9.8);
    expect(r.at.distanceTo(still.rig(0).at)).toBeLessThan(.01);
  }
});

it('allows time to stop, lifts and scatters away from a crossing and settles back to the same route', () => {
  const f = new Flight(), still = new Flight();
  f.pose(0); still.pose(0);
  const r = f.rig(0);
  const at = r.at.clone();
  f.move(0, at);
  expect(r.at.distanceTo(at)).toBe(0);
  for (let i = 0; i < 30; i++) {
    f.move(1 / 60, at);
    still.move(1 / 60);
  }
  expect(r.at.distanceTo(still.rig(0).at)).toBeGreaterThan(.35);
  for (let i = 0; i < 300; i++) {
    f.move(1 / 60); still.move(1 / 60);
  }
  expect(r.at.distanceTo(still.rig(0).at)).toBeLessThan(.02);
});

it('leaves room for a dive and a late pullout, then closes the gap without losing the beat', () => {
  for (let phase = 0; phase < LAP; phase += .79) {
    const f = new Flight(phase), still = new Flight(phase);
    f.scatter();
    let speed = 0, right = -20, west = 0, skew = 0, lag = 0;
    const before = Array.from({ length: SCHOOL }, (_, i) => f.rig(i).at.clone());
    const dt = 1 / 30;
    for (let j = 1; j <= 15 / dt; j++) {
      // A second pulse late in the crossing as the player reopens.
      if (j === 59 || j === 186) f.part();
      f.move(dt);
      for (let i = 0; i < SCHOOL; i++) {
        const r = f.rig(i), last = before[i]!;
        speed = Math.max(speed, last.distanceTo(r.at) / dt);
        last.copy(r.at);
        if (j >= 135 && j <= 282) right = Math.max(right, r.at.x);
        west = Math.min(west, r.at.x);
        skew = Math.max(skew, Math.abs(r.along.dot(r.side)), Math.abs(r.up.length() - 1));
      }
    }
    still.pose(phase + 15);
    for (let i = 0; i < SCHOOL; i++) lag = Math.max(lag, still.rig(i).at.distanceTo(f.rig(i).at));
    expect(speed).toBeLessThan(10.4);
    expect(west).toBeGreaterThan(-7.59);
    expect(right).toBeLessThan(-.46);
    expect(skew).toBeLessThan(.00001);
    expect(lag).toBeLessThan(.01);
  }
});
