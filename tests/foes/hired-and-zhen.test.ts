// The hired blades and Zhen's students: five kinds that live by a blade, and what each asks that no other does.
import { expect, it } from 'vitest';
import { angDiff } from '../../src/core/rng';
import type { Foe } from '../../src/foes/foe';
import { box } from '../bot';
import { cut, lesson, watch } from './lessons';
import { yard, type Yard } from './yard';

/** the angle between two of them, seen from the hero (rad) */
const between = (y: Yard, a: Foe, b: Foe): number => { const p = y.hero.pos; return Math.abs(angDiff(Math.atan2(a.pos.x - p.x, a.pos.z - p.z), Math.atan2(b.pos.x - p.x, b.pos.z - p.z))); };

/** run at him for so long, and how near that ever brings you (m) */
const closing = (y: Yard, f: Foe, secs: number): number => { let near = 99; watch(y, secs, () => { y.to(f.pos.x, f.pos.z); y.look.yaw = Math.atan2(f.pos.x - y.hero.pos.x, f.pos.z - y.hero.pos.z) - Math.PI; near = Math.min(near, y.at(f)); return near < 1.5; }); y.hand.move.x = y.hand.move.y = 0; return near; };
/** he has seen you and has his point on you */
const levelled = (y: Yard, f: Foe): boolean => watch(y, 4, () => y.at(f) < 5);
lesson({ id: 'spear', says: 'run straight at him and you never get inside; strike the shaft aside first and you do', play: (y) => {
  const f = y.add('spear', 0, -7);
  if (!levelled(y, f) || closing(y, f, 3) < 1.8) return false;
  if (!watch(y, 4, () => y.at(f) < 4 && f.st === 'fight' && !f.mind?.look?.spent)) return false;
  y.look.yaw = Math.atan2(f.pos.x - y.hero.pos.x, f.pos.z - y.hero.pos.z) - Math.PI;
  y.hand.tap('attack');
  return closing(y, f, 1.3) < 1.6;
} });
it.each(['round', 'over'] as const)('spear: %s him is a way in too', async (how) => {
  const y = await yard(), f = y.add('spear', 0, -7);
  levelled(y, f);
  y.look.yaw = 0;
  if (how === 'over') { closing(y, f, 0.2); y.hand.tap('jump'); expect(closing(y, f, 1.2)).toBeLessThan(1.6); return; }
  // round him at the distance he keeps, one way, until his point is no longer on you, and then in
  watch(y, 5, () => { const a = Math.atan2(y.hero.pos.x - f.pos.x, y.hero.pos.z - f.pos.z) + 0.5, r = 3; y.to(f.pos.x + Math.sin(a) * r, f.pos.z + Math.cos(a) * r); return f.mind?.look?.spent === true; });
  expect(f.mind?.look?.spent).toBe(true);
  expect(closing(y, f, 1.2)).toBeLessThan(1.6);
});
it('spear: with a wall behind him he has nowhere to go', async () => {
  const y = await yard({ boxes: [box(0, 51.5, -11, 14, 1.5, 0.3)] }), f = y.add('spear', 0, -8);
  levelled(y, f);
  expect(closing(y, f, 6)).toBeLessThan(1.8);
});
// (this a plain foe with his numbers does as well: it is the numbers that do it, not the mind)
it('spear: two of them stand a quarter turn apart, so that one point is always at your side', async () => {
  const y = await yard(), a = y.add('spear', -0.5, -7), b = y.add('spear', 0.5, -7);
  let apart = 0, n = 0;
  watch(y, 12, () => { if (y.fight.time > 5) { n++; if (between(y, a, b) > 1.1) apart++; } });
  expect(apart / n).toBeGreaterThan(0.7);
});
it('spear: inside his point a thrust finds nobody', async () => {
  const y = await yard(), f = y.add('spear', 0, -7);
  expect(watch(y, 6, () => !!f.act?.tell.locked && f.act.a.id === 'thrust')).toBe(true);
  y.hero.teleport({ x: f.pos.x + Math.sin(f.facing) * 1.1, y: 50, z: f.pos.z + Math.cos(f.facing) * 1.1 });
  watch(y, 0.5);
  expect(y.of('hurt')).toEqual([]);
});

lesson({ id: 'knives', says: 'two light cuts meet nobody and he is at your back; then he has to breathe', play: (y) => {
  const f = y.add('knives', 0, -3);
  let slips = 0, behind = false, tired = false, last = 0;
  y.fight.on((e) => { if (e.type === 'slipped') slips++; });
  watch(y, 9, () => {
    const w = Math.atan2(f.pos.x - y.hero.pos.x, f.pos.z - y.hero.pos.z);
    if (slips && Math.abs(angDiff(y.look.yaw + Math.PI, w)) > 2) behind = true;
    if (f.st === 'fight' && !f.act && y.at(f) < 2.2) { if (y.fight.time - last > 0.6) { last = y.fight.time; y.look.yaw = w - Math.PI; y.hand.tap('attack'); } }
    return (tired = f.mind?.look?.stance === 'winded');
  });
  return slips === 2 && behind && tired && !f.slips();
} });
it('knives: a heavy blow finds him the first time', async () => {
  const y = await yard(), f = y.add('knives', 0, -2.2), hp = f.hp;
  watch(y, 0.2);
  y.look.yaw = Math.atan2(f.pos.x - y.hero.pos.x, f.pos.z - y.hero.pos.z) - Math.PI;
  y.hand.press('attack'); watch(y, 1.4, () => f.hp < hp); y.hand.release('attack');
  watch(y, 0.6);
  expect(f.hp).toBeLessThan(hp);
});

lesson({ id: 'dashsword', says: 'three steps in one wind-up: touch him in the third and there is no cut', play: (y) => {
  const f = y.add('dashsword', 0, -8), at: number[] = [];
  let x = 0, z = 0, moving = false;
  const ok = watch(y, 8, () => {
    if (f.act?.a.id !== 'steps') { x = f.pos.x; z = f.pos.z; return false; }
    const v = Math.hypot(f.pos.x - x, f.pos.z - z) * 60;
    x = f.pos.x; z = f.pos.z;
    if (f.act.tell.strikeAt - y.fight.time < 1.75 && v > 6 && !moving) at.push(f.act.tell.strikeAt - y.fight.time);
    moving = v > 6;
    return at.length === 3 && y.at(f) < 2.4;
  });
  if (!ok || y.of('strike').length) return false;
  cut(y, f);
  watch(y, 1);
  return y.of('strike').length === 0 && y.of('hurt').length === 0 && f.soft > 1;
} });

it.each([[0, 1.4], [1, 0.9], [-1, 0]])('dash sword: a swing in step %i shows on him at once, and until his cut lands', async (step, when) => {
  const y = await yard(), f = y.add('dashsword', 0, -7), saw: number[] = [], left = () => f.act!.tell.strikeAt - y.fight.time;
  let swung = 0;
  watch(y, 8, () => {
    if (f.act?.a.id !== 'steps') return false;
    if (step >= 0 && !swung && left() < when) { swung = left(); y.hand.tap('attack'); }
    if (f.mind?.look?.as === 'seen') saw.push(left());
    return f.act.tell.struck;
  });
  if (step < 0) { expect(saw).toEqual([]); return; }
  expect(swung - saw[0], 'so long after the swing').toBeLessThan(0.2);
  expect(saw[0], 'and so long before his cut').toBeGreaterThan(0.6);
  expect(saw.at(-1)!, 'he keeps it up').toBeLessThan(0.05);
});

lesson({ id: 'student', level: 15, says: 'one cut each, never from behind, the tied arm is the open side, and he sits down at the end', play: (y) => {
  const all = [y.add('student', 0, 5), y.add('student', -4, 4), y.add('student', 4, 4)], [f] = all;
  // they are behind him: none strikes until he has turned, or they have come round
  let fromBehind = 0;
  y.fight.on((e) => { if (e.type === 'tell') { const p = y.hero.pos, w = Math.atan2(e.tell.foe.pos.x - p.x, e.tell.foe.pos.z - p.z); if (Math.abs(angDiff(y.look.yaw + Math.PI, w)) > 1.5) fromBehind++; } });
  watch(y, 14);
  const cuts = new Map<Foe, Set<string>>();
  for (const e of y.of('tell')) cuts.set(e.tell.foe, (cuts.get(e.tell.foe) ?? new Set()).add(e.tell.attack.id));
  if (fromBehind || cuts.size < 2 || [...cuts.values()].some((s) => s.size !== 1) || new Set([...cuts.values()].flatMap((s) => [...s])).size !== cuts.size) return false;
  if (!watch(y, 6, () => f.st === 'fight')) return false;
  const a = f.hp; cut(y, f, { from: 'right' }); const right = a - f.hp, b = f.hp;
  if (!watch(y, 3, () => f.st === 'fight')) return false;
  cut(y, f, { from: 'left' }); const left = b - f.hp;
  for (let i = 0; i < 30 && f.alive && !f.yielded; i++) { cut(y, f, { from: 'left' }); watch(y, 0.1); }
  watch(y, 1);
  return left > right * 3 && f.yielded && f.st !== 'dead';
} });

lesson({ id: 'senior', level: 16, says: 'an answer to the first cut meets steel and the second cut; after the second she is open', play: (y) => {
  const f = y.add('senior', 0, -4);
  if (!watch(y, 8, () => y.of('strike').length === 1)) return false;
  watch(y, 0.15);
  const a = f.hp; cut(y, f); const early = a - f.hp;
  if (!watch(y, 1.2, () => y.of('strike').length === 2)) return false;
  const [one, two] = y.of('strike');
  watch(y, 0.25);
  const b = f.hp; cut(y, f); const late = b - f.hp;
  return two.t - one.t < 0.85 && late > early * 4;
} });
it('senior: two of them stand side by side, neither has an open side, and they take turns', async () => {
  const y = await yard({ level: 16 }), a = y.add('senior', -1, -6), b = y.add('senior', 2, -6);
  let beside = 0, n = 0;
  const flank: number[] = [];
  watch(y, 16, () => {
    if (y.fight.time > 4) { n++; if (Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z) < 1.8) beside++; }
    if (flank.length < 1 && y.fight.time > 5 && a.st === 'fight' && Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z) < 1.6 && (a.mind as unknown as { open: number }).open <= 0) { const hp = a.hp; cut(y, a, { from: 'left' }); flank.push(hp - a.hp); a.hp = hp; }
  });
  const who = y.of('strike').filter((e) => e.tell.attack.id === 'second').map((e) => e.tell.foe.id);
  expect(beside / n).toBeGreaterThan(0.6);
  expect(flank[0]).toBeLessThan(a.maxHp / a.kind.hp / 8 * 0.3);
  expect(who.length).toBeGreaterThan(2);
  expect(who.every((id, i) => i === 0 || id !== who[i - 1])).toBe(true);
});
