// The rail and works crews, and the cut-off: five kinds, and what each asks that no other does.
import { expect, it } from 'vitest';
import { angDiff } from '../../src/core/rng';
import { box } from '../bot';
import { cut, lesson, watch } from './lessons';
import { yard, type Yard } from './yard';

const perched = (y: Yard, all: [number, number, number][]) => { for (const [x, z, h] of all) y.field.perches.push({ at: { x, y: h, z }, foot: { x: x + 1.7, y: 50, z } }); };

lesson({ id: 'hookman', level: 8, says: 'with a wall behind you, step aside and the winch pulls him into it', boxes: [box(0, 51.5, 1.4, 6, 1.5, 0.3)], play: (y) => {
  const f = y.add('hookman', 0, -9), z = f.pos.z;
  if (!watch(y, 6, () => !!f.act?.tell.locked && f.act.a.id === 'hook')) return false;
  y.hand.move.x = 1; y.hand.tap('dodge'); watch(y, 0.3); y.hand.move.x = 0;
  watch(y, 3, () => f.soft > 1);
  return y.of('hurt').length === 0 && f.pos.z > z + 4 && f.soft > 1;
} });
it('hookman: shows the red rag before he throws, and his line can be cut', async () => {
  const y = await yard({ level: 8 }), f = y.add('hookman', 0, -9);
  let rag = 0;
  watch(y, 6, () => { if (f.mind?.look?.stance === 'rag') rag += 1 / 60; return !!f.act; });
  expect(rag).toBeGreaterThan(0.5);
  watch(y, 2, () => !!f.act?.tell.locked);
  y.hand.tap('attack');
  watch(y, 0.6);
  expect(y.of('sever').some((e) => e.foe === f)).toBe(true);
  expect(y.of('hurt')).toEqual([]);
});

/** round him at that distance, one way, so fast (rad/s) */
const circle = (y: Yard, f: { pos: { x: number; z: number } }, r: number): void => { const a = Math.atan2(y.hero.pos.x - f.pos.x, y.hero.pos.z - f.pos.z) + 0.7; y.to(f.pos.x + Math.sin(a) * r, f.pos.z + Math.cos(a) * r); };
lesson({ id: 'torch', level: 8, says: 'run round him while it burns, cut the bottle, and he has nothing left', play: (y) => {
  const f = y.add('torch', 0, -4);
  if (!watch(y, 6, () => !!f.act && f.act.a.id === 'flame' && f.act.tell.locked)) return false;
  y.hand.move.x = 1; y.hand.tap('dodge'); watch(y, 0.25);
  let behind = false;
  watch(y, 2.4, () => { circle(y, f, 2.2); const d = Math.atan2(y.hero.pos.x - f.pos.x, y.hero.pos.z - f.pos.z); return (behind = Math.abs(angDiff(f.facing + Math.PI, d)) < 0.6); });
  if (!behind || y.of('hurt').length) return false;
  cut(y, f, { from: 'behind' }); cut(y, f, { from: 'behind' });
  y.to(y.hero.pos.x, y.hero.pos.z);
  const at = y.fight.time;
  watch(y, 10);
  return !!f.mind?.look?.spent && !y.of('tell').some((e) => e.t > at && e.tell.attack.id === 'flame');
} });
it('dropper: nobody comes under her, and she comes down and after him on foot', async () => {
  const y = await yard({ level: 9, boxes: [box(-14, 53.8, -14, 1, 0.2, 1)] });
  perched(y, [[-14, -14, 54]]);
  y.add('dropper', -14, -14, 54);
  watch(y, 16, () => y.of('strike').length > 0);
  expect(y.of('strike').map((e) => e.tell.attack.id)).toContain('stab');
});
it('torch: standing still in front of him, the flame finds you', async () => {
  const y = await yard({ level: 8 }); y.add('torch', 0, -4);
  watch(y, 5);
  expect(y.of('hurt').length).toBeGreaterThan(0);
});

const beams = [box(-3, 53.8, -3, 1, 0.2, 1), box(8, 53.8, -8, 1, 0.2, 1)];
lesson({ id: 'dropper', level: 9, says: 'she comes down where the shadow is, cuts twice and is back on her rope', boxes: beams, play: (y) => {
  perched(y, [[-3, -3, 54], [8, -8, 54]]);
  const f = y.add('dropper', -3, -3, 54);
  if (!watch(y, 6, () => f.act?.a.id === 'drop' && !!f.act.tell.spot && f.act.tell.locked)) return false;
  y.hand.move.x = 1; y.hand.tap('dodge'); watch(y, 0.3); y.hand.move.x = 0;
  if (!watch(y, 2, () => f.pos.y < 50.3) || y.of('hurt').length) return false;
  const at = y.fight.time;
  return watch(y, 14, () => f.pos.y > 53.8) && y.of('strike').filter((e) => e.tell.attack.id === 'stab' && e.t > at).length === 2;
} });

const ledges = [box(-9, 51.5, -9, 1.5, 1.5, 1), box(9, 51.5, -9, 1.5, 1.5, 1)];
lesson({ id: 'slinger', level: 9, says: 'three bolts and he is on another ledge; a bolt turned aside goes back and has him off it', boxes: ledges, play: (y) => {
  for (const x of [-9, 9]) y.field.perches.push({ at: { x, y: 53, z: -9 }, foot: { x, y: 50, z: -7.3 } });
  const f = y.add('slinger', -9, -9, 53);
  if (!watch(y, 14, () => f.pos.x > 8 && f.pos.y > 52.8)) return false;
  // now with the blade up
  const hp = f.hp;
  let last = 0;
  watch(y, 10, () => { const p = y.hero.pos, s = y.fight.shots.live.find((x) => { const u = p.x - x.p.x, v = p.z - x.p.z; return x.by === f && Math.hypot(u, v) < 2.6 && Math.abs(angDiff(Math.atan2(x.d.x, x.d.z), Math.atan2(u, v))) < 0.12; }); if (s && y.fight.time - last > 0.3) { last = y.fight.time; y.hand.tap('parry'); } return y.of('parry').length > 0; });
  watch(y, 1);
  return y.of('parry').length > 0 && f.hp < hp && f.pos.y < 51;
} });

const dark = (y: Yard) => { for (const [x, z] of [[-5, -3], [5, -3], [0, 6]]) y.field.lamps.push({ at: { x, y: 53, z }, r: 7, lit: true }); };
lesson({ id: 'lampbreaker', level: 9, says: 'he goes for the lamps and not for you, and strikes only when it is dark', play: (y) => {
  dark(y);
  const f = y.add('lampbreaker', 0, -12);
  watch(y, 20, () => y.field.lamps.every((l) => !l.lit));
  if (y.field.lamps.some((l) => l.lit) || y.of('hurt').length) return false;
  return watch(y, 12, () => y.of('strike').some((e) => e.tell.foe === f && e.tell.attack.id === 'pole'));
} });
it('a dead lamp: under it warnings show late, and five quiet seconds light it again', async () => {
  const y = await yard({ level: 9 });
  dark(y);
  expect(y.field.seenFor(y.hero.pos)).toBe(Infinity);
  for (const l of y.field.lamps) l.lit = false;
  expect(y.field.seenFor(y.hero.pos)).toBeCloseTo(0.6);
  y.hero.teleport({ x: 5, y: 50, z: -3 });
  y.run(4.5, () => { y.field.tend(); return false; });
  expect(y.field.lamps[1].lit).toBe(false);
  y.run(1, () => { y.field.tend(); y.field.tend(); return false; });
  expect(y.field.lamps.map((l) => l.lit)).toEqual([false, true, false]);
});
