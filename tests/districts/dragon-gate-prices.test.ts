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
