import { expect, test } from 'vitest';
import { rooms as school } from '../../src/districts/bell-school/site';
import { rooms as linen } from '../../src/districts/linen-walk/site';
import { parked, quarter, type Quarter } from '../../src/districts/quarter';
import { Block } from '../../src/look/kit/block';
import { Shape, type V3 } from '../../src/look/parts/shape';
import { overlap } from '../../src/zone/city/cut';
import { ROOMS } from '../../src/zone/city/cuts-now';
import { atSite, depthOf, type StreetSite } from '../../src/zone/rooms/street/plan';
import { courts } from './survey-courts';
import { lower, streets } from './survey-doors';

const plans = import.meta.glob<Quarter | undefined>('../../src/districts/*/plan.ts', { eager: true, import: 'QUARTER' });
const only = Object.entries(plans).filter(([, q]) => q?.goods?.some(([part]) => part === 'cart'));
function sweep(q: StreetSite, back = false) {
  const [x, y, z] = atSite(q, 0, q.hole.high / 2, back ? -depthOf(q) - .475 : .475);
  const a = q.turn * Math.PI / 360;
  return { id: q.id + (back ? ' rear' : ''), box: { x, y, z, hx: q.hole.wide / 2, hy: q.hole.high / 2, hz: 1.06,
    rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } } };
}
function extents(s: Shape, at: V3, turn: number) {
  let width = 0, rear = 0, front = 0, top = 0, low = Infinity;
  const a = turn * Math.PI / 180, c = Math.cos(a), sin = Math.sin(a);
  const test = ([x, y, z]: V3) => {
    const u = (x - at[0]) * c - (z - at[2]) * sin, v = (x - at[0]) * sin + (z - at[2]) * c;
    width = Math.max(width, Math.abs(u)); rear = Math.max(rear, -v); front = Math.max(front, v);
    top = Math.max(top, y - at[1]); low = Math.min(low, y - at[1]);
  };
  s.each((a, b, c) => { test(a); test(b); test(c); });
  return { width, rear, front, top, low };
}
test('the crosswise comparison still fails at the Foundry cart and the original kit keeps its handles', () => {
  const b = new Block(), at: V3 = [-128.2, 64.04, 158.9];
  b.draw('cart', at, 60, { seed: 45 });
  const old = extents(b.walls, at, 60);
  expect(old.width).toBeCloseTo(1.34568, 4);
  expect(old.front).toBeCloseTo(.47, 4);
  expect(old.rear).toBeCloseTo(.47, 4);
  expect(old.top).toBeCloseTo(1.61, 4);
});

test('both load meshes stay within all the old quarter cart solids and outside the door sweeps', async () => {
  const all = [...school, ...linen, ...[...await streets(), ...courts, ...await streets(lower)].flatMap(b => b.rooms)];
  const doors = all.flatMap(q => [sweep(q), ...q.rear ? [sweep(q, true)] : []]);
  expect(doors).toHaveLength(457);
  const missed: string[] = [], contacts: string[] = [];
  let carts = 0;
  for (const [path, q] of only) {
    const stood = quarter(q!).stood();
    for (const [part, x, z, turn, seed] of q!.goods) {
      if (part !== 'cart') continue;
      const id = path.split('/').at(-2)! + ' ' + seed, foot = [x, q!.y, z] as const;
      const body = stood.find(b => b.x === x && b.z === z && b.hx === .46 && b.hz === .92)!;
      expect(body, id).toBeTruthy();
      expect(body.hy, id).toBe(.65);
      for (const door of [...doors, ...ROOMS]) {
        if (Math.hypot(x - door.box.x, z - door.box.z) > 16 || Math.abs(body.y - door.box.y) > body.hy + door.box.hy) continue;
        if (overlap(body, door.box)) contacts.push(id + ' at ' + door.id);
      }
      for (const far of [false, true]) {
        const s = new Shape();
        parked(s, foot, turn, seed, far);
        const m = extents(s, foot, turn);
        if (m.width > body.hx + .0001 || Math.max(m.front, m.rear) > body.hz + .0001 ||
            m.top > body.hy * 2 + .0001 || m.low < -.003 || m.width < .412 || Math.min(m.front, m.rear) < .83)
          missed.push([id, far, ...Object.values(m).map(n => n.toFixed(3))].join(' '));
      }
      carts++;
    }
  }
  if (process.env.SAYS) console.log('parking', carts, only.length, [...new Set(missed)].slice(0, 24), contacts);
  // Forty-one literal rows become forty-eight actual parking spaces
  // once the districts have laid out their market runs.
  expect(carts).toBe(48);
  expect(contacts).toEqual([]);
  expect(missed).toEqual([]);
});
