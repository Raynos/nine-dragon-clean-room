import { expect, it } from 'vitest';
import { Block } from '../../src/look/kit/block';
import { SIGNS } from '../../src/look/signs';
import { middle } from '../../src/districts/dragon-gate/square';
import { FLOOR } from '../../src/districts/dragon-gate/plan';

it('pins different slips to the market trays without making extra signs on ordinary tables', () => {
  const table = new Block();
  table.draw('stall', [0, 0, 0], 0, { seed: 25 });
  expect(table.walls.boards).toHaveLength(0);

  const square = new Block();
  middle(square);
  const cards = square.walls.boards.filter(b => b.id.startsWith('tray-'));
  expect(cards.length).toBeGreaterThan(46);
  expect(cards.length).toBeLessThan(90);
  expect(new Set(cards.map(q => q.id)).size).toBe(7);
  expect(new Set(cards.map(q => Math.round(q.at[1] * 100))).size).toBeGreaterThan(7);
  for (const b of cards) {
    const name = SIGNS.find(s => s.id === b.id)!;
    expect(name.style).toBe('paint');
    expect(name.text).toMatch(/^[一-龥]{2}$/u);
    expect(name.cost).toBeGreaterThan(0);
    expect(b.glow).toBe(0);
    expect(b.at[1] - FLOOR).toBeGreaterThan(.92);
    expect(b.at[1] - FLOOR).toBeLessThan(1.24);
    expect(b.up[1]).toBeGreaterThan(.93);
    expect(b.wide).toBeGreaterThan(.13);
    expect(b.wide).toBeLessThan(.245);
  }
});

it('keeps the name facing its own tray through the market turn', () => {
  const stand = () => {
    const b = new Block();
    b.draw('stall', [-15, FLOOR, 113], 90, { seed: 25, wide: 2.8, out: 1.05, priced: true });
    return b.walls.boards;
  };
  const cards = stand();
  expect(cards.length).toBeGreaterThan(2);
  expect(cards).toEqual(stand());
  for (const card of cards) {
    const i = Math.floor((114.4 - card.at[2] + .5 * card.wide) / .56);
    expect(card.id).toBe('tray-' + ['garlic','oranges','greens','mangoes','bowls'][i]);
    expect(card.at[0]).toBeLessThan(-14);
    expect(card.at[0]).toBeGreaterThan(-14.3);
  }
});

it('lays out separate garlic, oranges and mangoes along the near edge of the kite counter', () => {
  const square = new Block();
  middle(square);
  const goods = square.goods.build();
  const at = goods.getAttribute('position'), kind = goods.getAttribute('aWind'), normals = goods.getAttribute('normal');
  const trays = [0, 0, 0, 0, 0];
  const low = [0, 0, 0, 0, 0], high = [0, 0, 0, 0, 0];
  for (let i = 0; i < at.count; i++) {
    if (kind.getZ(i) < .99) continue;
    const x = at.getX(i) + 15, y = at.getY(i) - FLOOR, z = 114.4 - at.getZ(i);
    if (z < 0 || z >= 2.8 || x <= 0 || x >= 1.05) continue;
    if (x < .025 || x > .93 || y < .74 || y > 1.07) throw new Error('A piece fell off its tray');
    if (normals.getY(i) < -.8) (x < .475 ? high : low)[Math.floor(z / .56)]!++;
    trays[Math.floor(z / .56)]!++;
  }
  expect(trays.map(n => n > 150)).toEqual([true, true, false, true, false]);
  // From a low angle the dark underside of the fruit shows in front of the painted mound.
  for (const ends of [low, high])
    expect(ends.map(n => n > 15)).toEqual([true, true, false, true, false]);
});

it('pins the kite seller’s apron to the counter with folds and a lifted hem inside the stand', () => {
  const b = new Block();
  b.draw('stall', [0, 0, 0], 0, { seed: 25, wide: 2.8, out: 1.05, priced: true });
  const at = b.walls.build().getAttribute('position');
  const hem: number[] = [], clips = new Set<number>();
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i);
    if (z <= .951) continue;
    if (z > 1.05 || Math.abs(x) > 1.401) throw new Error('Cloth reaches into the lane');
    if (y < .34) hem.push(y);
    if (y > .726 && z > .956) clips.add(Math.round(x * 10));
  }
  expect(clips.size).toBeGreaterThanOrEqual(3);
  expect(Math.min(...hem)).toBeGreaterThan(.025);
  expect(Math.max(...hem) - Math.min(...hem)).toBeGreaterThan(.076);
});
