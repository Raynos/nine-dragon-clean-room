import { afterEach, expect, test } from 'vitest';
import { KitchenRail } from '../../src/districts/kitchen-line/empty-stop-rail';
import { line } from '../../src/rides/city-train';
import { Cord, cordAt } from '../../src/zone/neighbourhood/kitchen-line/cord';
import type { Zone } from '../../src/zone/open';

afterEach(() => { line.wanted = line.taken = line.out = false; });

const dt = 1 / 60;
function harness() {
  const hero = { grounded: true, dead: false };
  const fight = { fighting: false };
  const hand = { down: true, near: true };
  const camera = { aspect: 2 };
  const o = { game: { hero, camera, sound() {} }, fight, near: () => hand.near,
    input: { isHeld: () => hand.down, consume() {} } } as unknown as Zone;
  const tray = new Cord(), detach = tray.hang(hero);
  const train = new KitchenRail(), station = train.attend(hero);
  train.signal('call');
  const play = tray.pull(o, train);
  const advance = (n: number) => {
    for (let i = 0; i < n; i++) {
      train.step(dt);
      if (play.tick(dt) !== 'on') return true;
    }
    return false;
  };
  return { hero, hand, fight, camera, tray, train, play, advance, detach,
    leave: () => { play.stop(); detach(); station.stop(); } };
}

test('the lens travels only with a real held service and adjusts when turned', () => {
  const r = harness();
  try {
    expect(r.play.lens!(dt)).toBeNull();
    expect(r.advance(140)).toBe(false);
    const wide = r.play.lens!(dt)!;
    expect(wide.fov).toBe(55);
    r.camera.aspect = .5;
    expect(r.play.lens!(dt)!.eye.z).toBeLessThan(wide.eye.z);
    expect(r.advance(100)).toBe(false);
    expect(r.tray.up).toBe(1);
    expect(r.tray.through).toBe(0);
    expect(r.advance(1600)).toBe(true);
    expect(r.train.signal('open')).toBe(true);
    expect(r.tray.served).toBe(true);
    expect(r.tray.through).toBe(1);
    r.play.stop();
    expect(r.play.lens!(dt)).toBeNull();
  } finally { r.leave(); }
});

for (const cause of ['release', 'fight', 'air', 'dead', 'step', 'leave', 'wanted', 'taken', 'out'] as const)
  test(cause + ' withdraws the lens and cannot advance the order', () => {
    const r = harness();
    try {
      expect(r.advance(92)).toBe(false);
      expect(r.play.lens!(dt)).toBeTruthy();
      if (cause === 'release') r.hand.down = false;
      else if (cause === 'fight') r.fight.fighting = true;
      else if (cause === 'air') r.hero.grounded = false;
      else if (cause === 'dead') r.hero.dead = true;
      else if (cause === 'step') r.hand.near = false;
      else if (cause === 'leave') r.detach();
      else line[cause] = true;
      expect(r.advance(1)).toBe(true);
      r.play.stop();
      expect(r.play.lens!(dt)).toBeNull();
      expect(r.tray.served || r.tray.late).toBe(false);
      r.tray.lower(1.8);
      expect(r.tray.up).toBe(0);
    } finally { r.leave(); }
  });

test('a stale release cannot unhang a new cord or finish the old pass', () => {
  const old = harness();
  old.advance(200);
  const tray = new Cord(), end = tray.hang(old.hero);
  try {
    old.leave();
    expect(cordAt(old.hero)).toBe(tray);
    expect(old.play.lens!(dt)).toBeNull();
    expect(old.tray.served).toBe(false);
  } finally { end(); }
  expect(cordAt(old.hero)).toBeUndefined();
});

test('too little time to reach the far hand keeps the bowl outside the shutting window', () => {
  const r = harness();
  try {
    for (let i = 0; i < 4000 && (!r.train.signal('open') || r.train.left > 4); i++) r.train.step(dt);
    expect(r.train.signal('open')).toBe(true);
    expect(r.advance(360)).toBe(true);
    expect(r.tray.through).toBe(0);
    expect(r.tray.late).toBe(true);
    expect(r.tray.served).toBe(false);
  } finally { r.leave(); }
});
