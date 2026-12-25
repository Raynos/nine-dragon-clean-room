// The machines: what flies goes where nobody can walk, and each of the four has its own weak place.
import { expect, it } from 'vitest';
import { ORDINARY } from '../../src/combat/bot';
import { angDiff } from '../../src/core/rng';
import { box } from '../bot';
import { yard } from './yard';
import { cut, lesson, watch } from './lessons';
import type { Watcher } from '../../src/foes/kinds/watcher';

/** the floor ends 9 m in front of the hero, there is nothing for 9 m, and then there is a roof with foes on it */
const FAR = -45;
const roof = [box(0, 49.5, FAR, 6, 0.5, 6)];
for (const id of ['watcher', 'gundrone']) it(`${id}: crosses a gap no man can`, async () => {
  const over = async (kind: string): Promise<number> => {
    // (the bare floor is 60 m across: it ends at z -30, and the roof begins at -39)
    const y = await yard({ level: 8, boxes: roof, at: { x: 0, y: 50, z: -24 } }), f = y.add(kind, 0, FAR + 2);
    let least = 99;
    watch(y, 12, () => { least = Math.min(least, y.at(f)); });
    expect(f.pos.y, `${kind} did not fall`).toBeGreaterThan(49.5);
    return least;
  };
  expect(await over(id)).toBeLessThan(9);
  // every kind that walks stays where it is
  for (const man of ['baton', 'runner', 'hound', 'loader']) expect(await over(man), man).toBeGreaterThan(14);
}, 60_000);

lesson({ id: 'watcher', level: 8, says: 'its light marks a man who stands, never one who keeps running, and the hook brings it down', play: (y) => {
  const f = y.add('watcher', 0, -9, 53);
  let a = 0;
  watch(y, 10, () => { a += 1 / 60; const x = Math.sin(a * 0.75) * 7, z = -Math.cos(a * 0.75) * 7 + 7; y.to(x, z); });
  if (y.of('marked').length) return false;
  y.to(y.hero.pos.x, y.hero.pos.z);
  if (!watch(y, 9, () => y.of('marked').length > 0)) return false;
  f.yank({ x: y.hero.pos.x, y: 50.1, z: y.hero.pos.z - 1.5 });
  watch(y, 1.2);
  const low = f.pos.y < 51.2;
  watch(y, 4);
  return low && f.pos.y > 52.5; // and up it goes again
} });

it('watcher: told to leave, it is out of his reach in a few seconds, though he stands still, before a wide picture and a narrow one', async () => {
  for (const narrow of [false, true]) {
    const y = await yard({ level: 8 }), f = y.add('watcher', 0, -9, 53), m = f.mind as Watcher; if (narrow) m.ahead = () => Math.PI;
    watch(y, 8); expect(y.at(f), 'it stays by him').toBeLessThan(7); watch(y, 20); expect(y.at(f), 'and does not go by itself').toBeLessThan(7);
    m.leaves = true; watch(y, 3); expect(y.at(f)).toBeGreaterThan(7); expect(m.look.spot).toBeNull();
  }
});
lesson({ id: 'gundrone', level: 8, says: 'it holds its fire until the watcher has marked you, and comes by at shoulder height', play: (y) => {
  const f = y.add('gundrone', 0, -9, 53), w = y.add('watcher', 6, -12, 53);
  w.hp = 1e6;
  let a = 0;
  watch(y, 8, () => { a += 1 / 60; y.to(Math.sin(a * 0.75) * 7, -Math.cos(a * 0.75) * 7 + 7); });
  if (y.of('tell').length || y.of('marked').length) return false;
  y.to(y.hero.pos.x, y.hero.pos.z);
  if (!watch(y, 9, () => y.of('marked').length > 0)) return false;
  let near = false;
  watch(y, 9, () => { if (f.act?.tell.struck && y.at(f) < 1.8 && f.pos.y - y.hero.pos.y < 1.9) near = true; });
  return near && y.of('tell').length > 0;
} });

lesson({ id: 'hound', level: 9, says: 'it catches a runner and overshoots him; its side is soft and its front is not', play: (y) => {
  y.hero.teleport({ x: 0, y: 50, z: -14 });
  const f = y.add('hound', 0, -27);
  // away from it, at a run: it gains on him, and jumps
  if (!watch(y, 7, () => { y.to(0, 28); return !!f.act?.tell.locked; })) return false;
  y.hand.move.x = 1; y.hand.move.y = 0; y.hand.tap('dodge'); watch(y, 0.2); y.hand.move.x = 0;
  let past = false;
  watch(y, 1.6, () => { const x = f.pos.x - y.hero.pos.x, z = f.pos.z - y.hero.pos.z; if (f.act?.tell.struck && Math.abs(angDiff(f.facing, Math.atan2(x, z))) < 1.4) past = true; });
  if (!past || y.of('hurt').length) return false;
  const hp = f.hp;
  cut(y, f, { from: 'front' });
  const front = hp - f.hp;
  cut(y, f, { from: 'left' });
  return hp - f.hp - front > front * 2.5;
} });

lesson({ id: 'loader', level: 11, says: 'its forks stick, and only then is there time to reach the engine', play: (y) => {
  const f = y.add('loader', 0, -4), hp = f.hp, plain = f.maxHp / f.kind.hp / 8;
  cut(y, f, { heavy: true });
  if (hp - f.hp > plain * 0.3 || f.st === 'stagger' || f.st === 'air') return false;
  if (!watch(y, 9, () => f.act?.a.id === 'press' && f.act.tell.locked)) return false;
  const a = f.facing, s = f.act!.tell.strikeAt;
  // round it, while it cannot turn
  const back = { x: f.pos.x - Math.sin(a) * 1.9, z: f.pos.z - Math.cos(a) * 1.9 }, side = { x: f.pos.x + Math.cos(a) * 2.2, z: f.pos.z - Math.sin(a) * 2.2 };
  let there = 0;
  y.hand.move.x = 1;
  watch(y, 4, () => { const p = y.hero.pos, at = Math.hypot(p.x - back.x, p.z - back.z); const pass = Math.hypot(p.x - side.x, p.z - side.z) < 0.7 || there < 0; if (pass) there = Math.min(there, -1); y.to(pass ? back.x : side.x, pass ? back.z : side.z); if (pass && at < 0.5) { there = y.fight.time; return true; } });
  if (there <= 0 || there > s + 2) return false;
  const was = f.hp;
  cut(y, f, { from: 'behind' });
  return Math.abs(angDiff(f.facing, a)) < 0.05 && was - f.hp > plain;
} });

lesson({ id: 'loader', level: 11, says: 'whoever only ever cuts the front is shown the engine, near enough to cut, before he is beaten', play: (y) => {
  // an ordinary player who knows nothing about it: walks up and cuts, dodges some of what it does, and never thinks of going round
  const f = y.add('loader', 0, -5), plain = f.maxHp / f.kind.hp / 8;
  y.play(ORDINARY, 1, { ranged: false, hook: false, heavy: true });
  let shown = 0, was = false;
  const hits: number[] = [];
  y.fight.on((e) => { if (e.type === 'hit' && e.hit.foe === f) hits.push(e.hit.amount); });
  y.run(40, () => {
    const w = Math.atan2(y.hero.pos.x - f.pos.x, y.hero.pos.z - f.pos.z), open = f.mind?.look?.spent === true && Math.abs(angDiff(f.facing + Math.PI, w)) < 0.7 && y.at(f) < 6;
    if (open && !was) shown++;
    was = open;
    return y.fighter.down || !f.alive;
  });
  return shown >= 2 && hits.filter((h) => h > plain * 0.8).length >= 3 && hits.some((h) => h < plain * 0.3);
} });
