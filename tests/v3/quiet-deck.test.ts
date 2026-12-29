// The second picture of That Night used to show the rooftop allotment among the two actors.
// Keep the ordinary roof available as soon as either story leaves the deck.
import { Group, Scene } from 'three/webgpu';
import { afterEach, expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import { CLEARED, TOP } from '../../src/one/m20/where';
import { ROOF } from '../../src/one/roof/roof';
import { holdRoof } from '../../src/one/roof/clear';
import { EVERY, type Box } from '../../src/zone/city/district';
import { cityIs } from '../../src/zone/city/now';
import { roofSolids, type RoofRow } from '../../src/zone/city/roofs';

const files = import.meta.glob<readonly RoofRow[]>('../../src/zone/city/roofs/*.json', { eager: true, import: 'default' });
const onDeck = roofSolids(files[`../../src/zone/city/roofs/${now.city}.json`]!, undefined, EVERY).filter((b) => {
  const q = TOP.from(b);
  return Math.abs(q.x) < ROOF.hx && Math.abs(q.z) < ROOF.hz && q.y + b.hy > 0 && q.y - b.hy < 6;
});

function tower() {
  const scene = new Scene(), near = new Group(), boxes = new Map<string, readonly Box[]>(), calls: string[] = [];
  near.name = 'roofs, near'; scene.add(near);
  cityIs({ clears(id: string, what: readonly Box[] | null) {
    if (what) boxes.set(id, what); else boxes.delete(id);
    calls.push(id);
  } } as never, {} as never);
  const visible = () => onDeck.filter((b) => ![...boxes.values()].flat().some(({ min, max }) =>
    b.x > min.x && b.x < max.x && b.z > min.z && b.z < max.z && b.y > min.y && b.y < max.y));
  return { scene, near, boxes, calls, visible };
}
afterEach(() => { cityIs(null); });

test('the C4 fight loses both the plain boxes and the near planters, including on immediate skip', () => {
  const t = tower();
  expect(t.visible().length).toBeGreaterThan(0);
  const leave = holdRoof(t.scene, 'Quiet');
  expect(t.boxes.get('Quiet')).toEqual([CLEARED]);
  expect(t.visible()).toEqual([]);
  expect(t.near.visible).toBe(false);
  leave(); leave();
  expect(t.calls).toEqual(['Quiet', 'Quiet']);
  expect(t.near.visible).toBe(true);
  expect(t.visible()).toHaveLength(onDeck.length);
});

test('handoff and teardown leave another scene and its previous visibility alone', () => {
  const t = tower(), finish = holdRoof(t.scene, 'Quiet'), curtain = holdRoof(t.scene, 'Both Hands');
  finish(); expect(t.near.visible).toBe(false); expect(t.visible()).toEqual([]);
  curtain(); expect(t.near.visible).toBe(true);
  t.near.visible = false;
  const again = holdRoof(t.scene, 'Quiet');
  const next = tower();
  again();
  expect(t.near.visible).toBe(false);
  expect(next.calls).toHaveLength(0);
  expect(next.near.visible).toBe(true);
});
