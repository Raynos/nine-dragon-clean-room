import { expect, test } from 'vitest';
import { Power } from '../../src/look/light/power';
import { FIRST, HANDS } from '../../src/look/light/hands';
import { CARDS } from '../../src/zone/city/district';
import { connect, PARTS, slot, streetsOf } from '../../src/zone/city/streets';

const sample = CARDS[0]!;
const card = (id: string) => ({ id, box: sample.box });
const run = (power: Power, seconds: number) => {
  for (let i = 0; i < seconds * 20; i++) power.tick(0.05);
};

test('all published districts fit without borrowing market cuts or hand flames', () => {
  const starts: number[] = [], used = new Set<number>(), power = new Power(null, []);
  for (const c of CARDS) {
    const first = slot(starts);
    const row = connect(power, c);
    expect(row.streets[0]!.circuit).toBe(first);
    starts.push(first);
    expect(row.streets.length).toBe(PARTS);
    for (const n of [...row.streets.map(s => s.circuit), row.candles!]) {
      expect(n < 200 || n >= FIRST + HANDS).toBe(true);
      expect(used.has(n)).toBe(false);
      used.add(n);
    }
  }
  expect(starts[27]).toBe(190); expect(starts[28]).toBe(256);
  const capacity = power.now.length;
  for (const c of CARDS) power.leaves(c.id);
  for (const n of used) expect(power.serves(n)).toBe(false);
  for (const c of [...CARDS].reverse()) {
    connect(power, c);
    expect(power.of(c.id)).toBe(1);
    expect(power.candles(c.id)).toBe(0);
  }
  expect(power.now.length).toBe(capacity);
  power.picture.dispose();
});

test('a prewired street above the hand lamps starts lit with its candles out', () => {
  const row = streetsOf(sample, 256);
  const power = new Power(null, [row]);
  expect(power.now.length).toBe(256 + PARTS + 1);
  expect(power.of(row.id)).toBe(1);
  expect(power.candles(row.id)).toBe(0);
  expect([...power.now.slice(FIRST, FIRST + HANDS)]).toEqual(Array(HANDS).fill(0));
  power.picture.dispose();
});

test('growth is on demand and preserves a blackout, its candles and every handheld lamp', () => {
  const updates: Float32Array[] = [];
  const power = new Power(null, [], levels => updates.push(levels));
  const rows = Array.from({ length: 28 }, (_, i) => connect(power, card('place-' + i)));
  expect(updates).toHaveLength(0);
  const map = power.picture.image.data;
  const dark = rows[3]!;
  power.turn(dark.id, false, 0.3);
  run(power, 6);
  expect(power.of(dark.id)).toBe(0);
  expect(power.candles(dark.id)).toBe(1);
  power.now.fill(0.5, FIRST, FIRST + HANDS);
  const held = power.now.slice();
  const next = connect(power, card('temple-yard'));
  expect(updates).toHaveLength(1);
  expect(updates[0]).toBe(power.now);
  expect(power.now.length).toBe(256 + PARTS + 1);
  expect(power.now.slice(0, 256)).toEqual(held);
  expect(power.of(next.id)).toBe(1);
  expect(power.candles(next.id)).toBe(0);
  expect(power.picture.image.data).toBe(map);
  power.turn(next.id, false, 0.1);
  run(power, 6);
  expect(power.of(next.id)).toBe(0);
  expect(power.candles(next.id)).toBe(1);
  expect(power.now.slice(0, 256)).toEqual(held);
  power.picture.dispose();
});

test('a district still leaving keeps its circuits until power is unplugged, then interiors can reuse them', () => {
  const power = new Power(null, []);
  const old = connect(power, card('temple-yard'));
  power.turn(old.id, false, 2);
  run(power, 1);
  const neighbour = connect(power, card('coffin-stair'));
  expect(neighbour.candles).not.toBe(old.candles);
  const first = old.streets[0]!.circuit;
  for (let i = 0; i < 8; i++) {
    power.leaves(old.id);
    const inside = connect(power, card('rooms'));
    expect(inside.streets[0]!.circuit).toBe(first);
    run(power, 6);
    expect(power.of(inside.id)).toBe(1);
    expect(power.candles(inside.id)).toBe(0);
    power.turn(inside.id, false, 0.25); run(power, 1);
    power.leaves(inside.id);
    expect(connect(power, card(old.id)).candles).toBe(old.candles);
    run(power, 6);
    expect(power.of(old.id)).toBe(1); expect(power.of(neighbour.id)).toBe(1);
    expect(power.now.length).toBe(256);
  }
  power.picture.dispose();
});
