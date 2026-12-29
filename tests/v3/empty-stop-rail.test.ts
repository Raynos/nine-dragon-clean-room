import { expect, it } from 'vitest';
import { HANDS, KitchenRail, OFFSET, WAIT } from '../../src/districts/kitchen-line/empty-stop-rail';
import { CARS, PITCH } from '../../src/rides/train';

function waitFor(train: KitchenRail, what: () => boolean, limit = 60): void {
  for (let n = 0; n < 60 * limit; n++) {
    if (what()) return;
    train.step(1 / 60);
  }
  throw Error('No arrival or release');
}

it('leaves the ordinary six second approach, all nine cars and the Conductor’s call intact', () => {
  const rail = new KitchenRail();
  rail.step(6);
  expect(rail.x(0)).toBeCloseTo(-205 - PITCH / 2);
  rail.step(10);
  const head = rail.x(0);
  for (let i = 1; i < CARS; i++) expect(rail.x(i)).toBeCloseTo(head - i * PITCH);
  rail.comes();
  expect(rail.x(0)).toBe(head);
  rail.step(2);
  expect(rail.x(0)).toBeCloseTo(head + 34);
  expect(rail.open).toBe(0);
  rail.put(-10);
  rail.comes();
  expect(rail.x(0)).toBeCloseTo(-205 - PITCH / 2);
});

for (const [where, seconds, direction] of [
  ['in the tunnel', -6, 1], ['first car too late', 4, 1], ['whole train past', 18, -1],
  ['approaching from the east', 46, -1], ['last car still has 40 m', 89, -1],
  ['last car only has 23 m', 90, 1],
] as const) {
  it('brakes without a jump and brings just one window to the hand from ' + where, () => {
    const rail = new KitchenRail();
    if (seconds < 0) rail.put(seconds);
    else rail.step(seconds + 6);
    expect(rail.signal('call')).toBe(true);
    waitFor(rail, () => rail.pane !== undefined);
    const index = rail.pane!;
    expect(rail.x(index) + OFFSET).toBeCloseTo(HANDS, 7);
    expect(Math.sign(rail.x(0) - rail.x(1))).toBe(direction);
    expect(rail.signal('open')).toBe(false);
    let held = 0, open = 0;
    do {
      rail.signal('call');
      if (rail.signal('open')) open++;
      rail.step(1 / 60);
      held++;
    } while (rail.pane !== undefined && held < 1200);
    expect(held / 60).toBeCloseTo(WAIT, 1);
    expect(open / 60).toBeCloseTo(WAIT - 1, 1);
    expect(rail.signal('missed')).toBe(true);
    expect(rail.signal('open')).toBe(false);
    const at = rail.x(index);
    rail.step(.1);
    expect(Math.abs(rail.x(index) - at)).toBeLessThan(.04);
    rail.step(4);
    const after = rail.x(index);
    rail.step(.5);
    expect(rail.x(index) - after).toBeCloseTo(8.5 * direction);
    rail.signal('call');
    expect(rail.signal('missed')).toBe(true);
    rail.signal('release');
    expect(rail.signal('missed')).toBe(false);
  });
}

it('lets go cleanly on approach, under brakes and at rest, then serves the next order', () => {
  for (const at of [.1, 2.7, 7, 14]) {
    const rail = new KitchenRail();
    rail.signal('call');
    rail.step(at);
    const p = rail.x(0);
    rail.step(.01);
    const d = rail.x(0) - p;
    rail.signal('release');
    expect(rail.signal('open')).toBe(false);
    const next = rail.x(0);
    rail.step(.01);
    expect(Math.abs(rail.x(0) - next - d)).toBeLessThan(.001);
    expect(rail.signal('missed')).toBe(false);
    waitFor(rail, () => rail.signal('call'));
    waitFor(rail, () => rail.signal('open'));
    expect(rail.x(rail.pane!) + OFFSET).toBeCloseTo(HANDS, 7);
  }
});

it('holds the service window for the same time on a 30 Hz or irregular clock', () => {
  for (const times of [[1 / 30], [.011, .018, .042, .08]]) {
    const rail = new KitchenRail();
    rail.signal('call');
    let last = rail.x(0), rate = 17, live = 0;
    for (let i = 0; i < 2500; i++) {
      const dt = times[i % times.length]!;
      rail.step(dt);
      if (rail.signal('open')) live += dt;
      const d = (rail.x(0) - last) / dt;
      if (d < -.0001 || d > 17.0001 || Math.abs(rate - d) > .35) throw Error('Sharp change at ' + i);
      rate = d;
      last = rail.x(0);
      if (rail.signal('missed') && d > 16.99) break;
    }
    expect(Math.abs(live - 15)).toBeLessThan(.09);
  }
});
