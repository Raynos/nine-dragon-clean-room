import { expect, test } from 'vitest';
import { Object3D } from 'three/webgpu';
import { Shape } from '../../src/look/parts/shape';
import { dice } from '../../src/look/stand/street';
import { STILL } from '../../src/zone/rooms/hands';
import { counters, receivingZone } from '../../src/districts/receiving-floors/inspections';
import { setting } from '../../src/districts/receiving-floors/hands';
import { area, work } from '../../src/districts/receiving-floors/plan';

test('the inspection desks offer thirty-six silent checks including ten one-time returns', () => {
  expect(receivingZone.people).toEqual({ stands: [], rounds: [] });
  expect(counters).toHaveLength(36);
  expect(new Set(counters.map(q => q.word)).size).toBe(36);
  const receipts: string[] = [];
  for (const q of counters) {
    const w = work.find(p => p.id === q.id)!;
    expect(q.card?.lives).toBeUndefined();
    // The card sits on the 20 mm threshold. The navigation sample is
    // another 10 mm above the same point, exactly as on the scaffold.
    expect(w.at.y - q.at.y).toBeCloseTo(.01, 8);
    expect(Math.hypot(w.at.x - q.at.x, w.at.z - q.at.z)).toBeLessThan(.001);
    expect(q.card!.does).toHaveLength(1);
    const action = q.card!.does[0]!;
    expect(action.says).toHaveLength(2);
    if (w.purpose === 'secret') {
      expect(action.coins).toBe(1);
      expect(q.delivered!.key).toBe(area + '/' + q.id + '.' + action.id);
      receipts.push(q.delivered!.key);
      const round = action.hands!.what.begins(dice(receipts.length * 17));
      for (let k = 0; !round.done && k < 6000; k++) round.tick(1 / 60, round.wise());
      expect(round.done, q.id).toBe(true);
      expect(round.says).toBeUndefined();
    } else {
      expect(q.delivered).toBeUndefined();
      expect(action.coins).toBeUndefined();
    }
  }
  expect(new Set(receipts).size).toBe(10);
});

test('the box accepts only aligned wards, with visible parts, no stale progress and no automatic success', () => {
  const meshes: Record<string, Object3D> = {};
  for (const [key, draw] of Object.entries(setting.parts)) {
    const s = new Shape();
    draw(s);
    expect(s.triangles).toBeGreaterThan(0);
    meshes[key] = new Object3D();
  }
  for (const hz of [24, 60, 120]) for (let seed = 0; seed < 9; seed++) {
    const round = setting.begins(dice(seed * 47));
    expect(round.tick(1 / hz, { ...STILL, press: true })).toBe('rattle');
    expect(round.done).toBe(false);
    expect(round.count).toBe('Wards 0 of 3');
    for (let k = 0; !round.done && k < hz * 12; k++) {
      round.shows(name => meshes[name]!, k / hz);
      round.tick(1 / hz, round.wise());
    }
    expect(round.done).toBe(true);
    round.shows(name => meshes[name]!, 12);
    for (const key of ['first', 'second', 'third']) expect(meshes[key]!.position.y).toBe(.117);
    expect(setting.begins(dice(seed * 47)).count).toBe('Wards 0 of 3');
  }
});
