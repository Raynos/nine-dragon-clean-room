import { Scene } from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Game } from '../../pages/one/types';
import { clatter, Hatch } from '../../src/zone/neighbourhood/meal-rail/hatch';
import { Props } from '../../src/zone/stories/props';

test('the third pot answers two taps then one. It comes down on the rim each time', () => {
  for (let i = 0; i < 120; i++) for (const t of [5, 5.5, 7]) {
    const now = 11 * i + t;
    expect(clatter(now)).toBe(0);
    expect(clatter(now + .142)).toBeGreaterThan(.6);
    expect(clatter(now + .32)).toBe(0);
  }
});

test('wet work shoes leave with the sleepers. Only felt opens the upper slot, including a cold draw', () => {
  const scene = new Scene(), props = new Props({ scene } as Game);
  const hatch = new Hatch(props);
  const [door, rack, lid, fan] = props.group.children;
  hatch.draw(true, 7.12, 'felt');
  expect(rack.visible).toBe(true);
  expect(door.position.x + 1.93).toBeLessThan(92.052);
  expect(lid.position.y).toBeGreaterThan(212.3);
  const start = fan.rotation.z;
  hatch.draw(true, 7.91, 'meal');
  expect(rack.visible).toBe(false);
  expect(door.position.x).toBe(92.052);
  expect(lid.position.y).toBe(212.285);
  expect(fan.rotation.z).not.toBe(start);
  hatch.draw(true, 0);
  expect(rack.visible).toBe(true);
  expect(door.position.x).toBe(92.052);
  hatch.draw(false, 8, 'felt');
  expect(props.group.children.every((object) => !object.visible)).toBe(true);
  props.stop(); expect(scene.children).toHaveLength(0);
});
