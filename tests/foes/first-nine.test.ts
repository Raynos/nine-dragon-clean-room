// The nine kinds of levels 1 to 6: each does the thing the others do not.
import { expect, it } from 'vitest';
import { angDiff } from '../../src/core/rng';
import { box } from '../bot';
import { send } from '../../src/foes/kinds';
import { cut, lesson, unhurt, watch } from './lessons';
import { yard } from './yard';

lesson({ id: 'baton', says: 'they come one at a time, and the rest wait round you', level: 1, play: (y) => {
  const all = [-3, 0, 3, 5].map((x) => y.add('baton', x, -6));
  watch(y, 3);
  let crowd = 0, n = 0, blows = 0;
  watch(y, 12, () => { n++; if (all.filter((f) => y.at(f) < 3).length > 1) crowd++; blows = y.of('strike').length; });
  return crowd / n < 0.1 && blows >= 3;
} });

lesson({ id: 'cleaver', says: 'he chops where you were: go round him and he buries the blade, open', play: (y) => {
  const f = y.add('cleaver', 0, -3);
  let open = false;
  watch(y, 8, () => {
    const dx = f.pos.x - y.hero.pos.x, dz = f.pos.z - y.hero.pos.z;
    if (f.act) y.to(y.hero.pos.x + dz * 2 + dx * 0.4, y.hero.pos.z - dx * 2 + dz * 0.4); else y.hand.move.x = y.hand.move.y = 0;
    return (open = f.soft > 1.3);
  });
  return open && y.of('hurt').length === 0;
} });

lesson({ id: 'tollgun', says: 'after his one shot he has nothing for three seconds', play: (y) => {
  const f = y.add('tollgun', 0, -7);
  watch(y, 12);
  const shots = y.of('strike').filter((e) => e.tell.foe === f && e.tell.attack.id === 'toll').map((e) => e.t);
  return shots.length >= 2 && shots.every((t, i) => !i || t - shots[i - 1] > 3.6);
} });

lesson({ id: 'runner', says: 'he runs for help and it comes; caught, he sits down', play: (y) => {
  y.field.exits.push({ x: 0, y: 50, z: -26 });
  const f = y.add('runner', 0, -8);
  if (!watch(y, 9, () => y.of('called').length > 0) || y.at(f) < 15) return false;
  const [{ friend }] = y.of('called');
  if ((friend.kind.id as string) !== 'cleaver') return false;
  watch(y, 1);
  for (let i = 0; i < 3; i++) cut(y, f);
  watch(y, 1.5);
  return f.alive && f.yielded && y.of('kill').some((e) => e.foe === f && e.cause === 'gave_up' && e.xp > 0);
} });

lesson({ id: 'docker', says: 'step aside in front of a wall and the wall stops him', boxes: [box(0, 51.5, 1.6, 6, 1.5, 0.3)], play: (y) => {
  const f = y.add('docker', 0, -8);
  let shut = false;
  watch(y, 8, () => {
    const t = f.act?.tell;
    if (t?.attack.id === 'charge' && t.locked && !shut) { shut = true; y.hand.move.x = 1; y.hand.tap('dodge'); }
    return shut && f.soft > 1;
  });
  return f.soft > 1 && f.st === 'stagger' && y.of('hurt').length === 0;
} });

it('runner: friends who sit at their post and noticed nothing are friends still. He gives up when they are beaten, and goes home when the hero has gone', async () => {
  for (const how of ['beaten', 'gone'] as const) {
    const y = await yard(); y.field.exits.push({ x: 0, y: 50, z: -20 }); const sits = send(y.fight, 'docker', y.fighter.level, { x: 12, y: 50, z: -14 }), f = y.add('runner', 0, -8); let up = 0;
    expect(watch(y, 12, () => y.of('called').length > 0)).toBe(true); y.fight.remove(y.of('called')[0]!.friend); watch(y, 2); expect(sits.awake).toBe(false); expect(f.yielded).toBe(false); expect(f.awake).toBe(true);
    if (how === 'beaten') { y.fight.remove(sits); /* (he may be on his way to another spot just then) */ expect(watch(y, 8, () => f.yielded)).toBe(true); } else { watch(y, 20, () => { up++; y.hero.teleport({ x: 0, y: 50 + 40, z: 0 }); return !f.awake; }); expect(up).toBeGreaterThan(30); expect(f.awake).toBe(false); expect(f.yielded).toBe(false); expect(f.alive).toBe(true); }
  }
});
it('docker: two steps above the hero, with no straight way to run at him, he comes down and does not wait for his run-up for good', async () => {
  const y = await yard({ boxes: [box(0, 50.5, -10, 3, 0.5, 4)] }), f = y.add('docker', 0, -7.6, 51); expect(watch(y, 8, () => y.at(f) < 2.5 || f.act?.a.id === 'charge')).toBe(true);
});

lesson({ id: 'shield', says: 'nothing goes through the front, heavy or light; behind, it does', play: (y) => {
  const f = y.add('shield', 0, -4), hp = f.hp;
  for (let i = 0; i < 6; i++) { cut(y, f, { heavy: i % 2 === 1 }); watch(y, 0.1); }
  const front = hp - f.hp;
  cut(y, f, { from: 'behind' });
  return front <= 6 && hp - f.hp - front >= 20;
} });

lesson({ id: 'rifle', says: 'he never fires twice from the same side', play: (y) => {
  const f = y.add('rifle', 0, -11), from: number[] = [];
  watch(y, 24, () => { const n = y.of('strike').filter((e) => e.tell.foe === f).length; if (n > from.length) from.push(Math.atan2(f.pos.x - y.hero.pos.x, f.pos.z - y.hero.pos.z)); return from.length >= 4; });
  return from.length >= 4 && from.every((a, i) => !i || Math.abs(angDiff(from[i - 1], a)) > 0.35);
} });

const ledges = [box(-12, 52, -18, 2, 2, 1), box(12, 52, -18, 2, 2, 1)];
lesson({ id: 'marksman', says: 'shot at, he goes to another ledge; beside him, he gives up', boxes: ledges, play: (y) => {
  for (const x of [-12, 12]) y.field.perches.push({ at: { x, y: 54, z: -18 }, foot: { x, y: 50, z: -16.2 } });
  const f = y.add('marksman', -12, -18, 54);
  if (!watch(y, 6, () => y.of('hurt').some((e) => e.tell.foe === f))) return false; // (he hits a man who stands still)
  cut(y, f);
  if (!watch(y, 14, () => f.pos.x > 11 && f.pos.y > 53.9)) return false;
  y.field.perches.length = 0; // nowhere left to go
  y.hero.teleport({ x: 11, y: 54.1, z: -18 });
  return watch(y, 6, () => f.yielded && f.alive);
} });

lesson({ id: 'grenade', says: 'a wall does not help, and a blade sends the tin back', boxes: [box(0, 51, -3, 3, 1, 0.2)], play: (y) => {
  const f = y.add('grenade', 0, -10), hp = f.hp;
  if (!watch(y, 6, () => { const t = f.act?.tell; return !!t?.spot && t.strikeAt - y.fight.time < 0.9; })) return false;
  y.hand.tap('attack');
  watch(y, 1.6);
  unhurt(y);
  return y.of('hurt').length === 0 && f.hp < hp * 0.75;
} });

lesson({ id: 'shield', says: 'two of them lock edges and walk you backwards', play: (y) => {
  const a = y.add('shield', -1.5, -6), b = y.add('shield', 1.8, -7);
  let locked = 0, n = 0;
  watch(y, 9, () => { if (y.fight.time > 5) { n++; if (Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z) < 1.5 && Math.abs(angDiff(a.facing, b.facing)) < 0.5) locked++; } });
  return locked / n > 0.75 && y.hero.pos.z > 1.5; // (a blow holds only the one who gave it: the other is half a step ahead for a moment)
} });
