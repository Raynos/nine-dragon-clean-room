import { expect, test } from 'vitest';
import { fillerOf, type Bay, type Front } from '../../src/fronts/form';
import { household, leafWidth } from '../../src/fronts/households';
import { joinery, openLeaves } from '../../src/fronts/joinery';
import '../../src/fronts/kit';
import { IS, lampOf, Middle, seedOf } from '../../src/fronts/middle';
import { frontsOf, houseOf } from '../../src/fronts/plain';
import { Block } from '../../src/look/kit/block';
import { ROOMS } from '../../src/look/parts/panes';
import { Shape } from '../../src/look/parts/shape';

const lots = Array.from({ length: 7 }, (_, i) => frontsOf(houseOf({
  x: 14 + 11 * i, y: 33, z: -26 - 3.5 * i, hx: 14.5, hy: 12, hz: 7.25,
  paint: { as: 64, tint: 3, pitch: 2.9 },
}))).flat();
const examples = new Map<string, [Front, Bay]>();
for (const f of lots) for (const b of f.bays) {
  const p = household(b);
  if (!p) continue;
  const key = p.partition + '/' + b.fill.is;
  if (!examples.has(key)) examples.set(key, [f, b]);
}

test('a pair follows the original flat on both sides, regardless of cuts or enumeration order', () => {
  let forward = 0, reversed = 0;
  const kinds = new Set<string>(), tones = new Set<number>();
  for (const f of lots) for (const b of f.bays) {
    const p = household(b);
    if (!p) continue;
    if (!b.dice || !('behind' in b.fill)) throw new Error('lost the original flat');
    const d = b.dice;
    const mate = f.bays.find(q => q.row === b.row && q.dice?.no === (d.no ^ 1));
    if (!mate || !('behind' in mate.fill)) continue;
    const other = household({ ...mate, col: 0 })!;
    expect(other.flat).toBe(p.flat);
    expect(other.side).toBe(-p.side);
    expect(other.finish).toBe(p.finish);
    expect(other.partition).not.toBe(p.partition);
    expect(b.fill.behind.home).toBe(mate.fill.behind.home);
    expect(b.fill.behind.lit).toBe(mate.fill.behind.lit);
    const h = b.hole!;
    const fraction = (p.right - p.left) * (p.top - p.foot) / (h.wide * h.high);
    expect(fraction).toBeGreaterThan(.1);
    expect(fraction).toBeLessThan(.3);
    kinds.add(p.partition);
    tones.add(p.finish);
    if (d.forward) forward++;
    else reversed++;
  }
  expect(Math.min(forward, reversed)).toBeGreaterThan(200);
  expect(kinds.size).toBe(8);
  expect(tones.size).toBe(6);
});

function inside(x: number, y: number, z: number, xyz: ArrayLike<number>) {
  for (let i = 0; i < xyz.length; i += 3) {
    if (Math.abs(xyz[i]! - x) < .0001 && Math.abs(xyz[i + 1]! - y) < .0001 && Math.abs(xyz[i + 2]! - z) < .0001) return true;
  }
  return false;
}

test.each([false, true])('one curtain, lamp and solid partition over all three viewing ranges, phone=%s', phone => {
  expect(examples.size).toBe(16);
  for (const [f, b] of examples.values()) {
    const home = household(b)!, h = b.hole!, q = b.fill;
    if (q.is !== 'window' && q.is !== 'balcony') throw new Error('missing glass');
    const { hue, lit, somebody, curtain } = q.behind;
    const room = ROOMS[q.behind.home] + (somebody ? 16 : 0);
    const lamp = lampOf(hue), drawn = Math.round(curtain * 7);
    const expected = lit && .25 + .75 * lit;
    const flat = new Middle([0, 0, 0]);
    flat.bay({ ...f, at: [0, 0, 0], turn: 0 }, b, 0x908171, phone);
    const data = flat.done();
    const attr = (name: string) => data.attrs.find(a => a.name === name)!.array;
    const glass = Array.from(attr('aPut')).findIndex((v, i) => !(i % 4) && v === IS.glass);
    expect(glass).toBeGreaterThanOrEqual(0);
    expect(attr('aBy')[glass + 2]).toBe(room);
    expect(attr('aBy')[glass + 3]).toBe(lamp * 8 + drawn);
    expect(attr('aPut')[glass + 3]).toBe(Math.round(expected * 255));
    const corners = [[home.left, home.foot], [home.right, home.top]];
    for (const [x, y] of corners) {
      expect(inside(b.x + h.x + h.wide / 2 + x!, b.y + h.y + y!, .045, attr('position'))).toBe(true);
    }
    for (const level of [0, 1] as const) {
      const block = new Block();
      const made = fillerOf(q.is)!(block, q, b, {
        level, deep: 4, out: 1.2, up: b.y, street: false, phone, wall: { scan: 'plain' },
      });
      expect(made).toBeUndefined();
      expect(block.walls.panes).toHaveLength(1);
      expect(block.walls.lamps).toEqual([]);
      expect(block.walls.panes[0]).toMatchObject({
        at: [-h.wide / 2, 0, -.13], wide: h.wide, tall: h.high,
        room, lit: expected, colour: [lamp, drawn, seedOf(b.seed)],
      });
      const g = block.walls.build();
      for (const [x, y] of corners) expect(inside(x!, y!, -.041, g.attributes.position!.array)).toBe(true);
      g.dispose();
    }
  }
});

test('shutter leaves respect both margins and the wet riser on an offset opening', () => {
  const shutter = lots.flatMap(f => f.bays).find(b => b.fill.is === 'window' && b.fill.kind === 'shutters')!;
  for (const x of [.286, 1.644]) {
    const b = { ...shutter, wide: 2.92, hole: { x, y: .65, wide: .99, high: 1.45 },
      hung: [{ is: 'pipe' as const, x: 0, y: 0, wide: .12, high: 3, out: .14, seed: 4 }] };
    const w = leafWidth(b);
    expect(w).toBeGreaterThan(.1);
    expect(w).toBeLessThanOrEqual(.171);
    const old = Math.min(b.hole.wide * .46, (b.wide - b.hole.wide) / 2 - .04);
    expect(old).toBeGreaterThan(Math.min(x, b.wide - x - b.hole.wide));
    const s = new Shape();
    openLeaves(s, b, household(b)!, 0);
    const g = s.build(), coords = g.attributes.position!.array;
    for (let i = 0; i < coords.length; i += 3) {
      const at = coords[i]! + b.hole.x + b.hole.wide / 2;
      expect(at).toBeGreaterThan(.09);
      expect(at).toBeLessThan(b.wide - .09);
    }
    expect(s.triangles).toBeLessThan(150);
    g.dispose();
  }
});

test('the partition never cuts behind a shared wall or projects past its original stone sill', () => {
  for (const [, b] of examples.values()) {
    const h = b.hole!, n = Math.max(1, Math.round(h.wide / .8));
    for (const level of [0, 1] as const) {
      const s = new Shape();
      joinery(s, b, household(b)!, level, false, true, n);
      const g = s.build(), xyz = g.attributes.position!.array;
      for (let j = 0; j < xyz.length; j += 3) {
        if (Math.abs(xyz[j]!) > h.wide / 2 + .091 || xyz[j + 1]! < -.091 || xyz[j + 1]! > h.high + .001
          || xyz[j + 2]! < -.133 || xyz[j + 2]! > .131 || !Number.isFinite(xyz[j]! + xyz[j + 1]! + xyz[j + 2]!)) {
          throw new Error('Bad frame at ' + b.seed + ' ' + Array.from(xyz.slice(j, j + 3)));
        }
      }
      expect(s.triangles).toBeLessThanOrEqual(level ? 2 * (n + 2) + 6 : 110);
      g.dispose();
    }
  }
});

test('authored rock, door, counter and transfer bays keep their own fittings', () => {
  const b = [...examples.values()][0]![1];
  const behind = { home: 'living' as const, lit: .31, hue: [1, .56, .22] as const, curtain: .73, own: { lamp: 4, cloth: .22 } };
  expect(household({ ...b, fill: { is: 'window', kind: 'wide', behind } })).toBeUndefined();
  expect(household({ ...b, fill: { is: 'door', home: 'kitchen', lit: .3 } })).toBeUndefined();
  expect(household({ ...b, fill: { is: 'door', to: 'tower', lit: 0 } })).toBeUndefined();
  expect(household({ ...b, fill: { is: 'shop', enter: false, trade: 'tea' } })).toBeUndefined();
});
