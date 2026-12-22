// A move that makes no difference is no lesson. Against the blow of Zhen's that each one answers: whoever knows it and uses it
// wins, and is not cut for it. The same hands without it, and somebody who fights well and never uses it, do not win, or
// need twice as long at least. Nobody at all moves her back.
import { expect, it } from 'vitest';
import { Mover } from '../../src/actors/mover';
import { Fight } from '../../src/combat/fight';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { GridNav } from '../../src/foes/nav';
import { M } from '../../src/metrics';
import { Moves } from '../../src/moves/moves';
import { BOUNDS, COURSE, Course, OPEN } from '../../src/moves/page/course';
import { Pupil } from '../../src/moves/page/pupil';
import { School } from '../../src/moves/school';
import movesPart from '../../src/zone/parts/moves';

type Who = 'taught' | 'untaught' | 'plain' | 'masher';
const CAP = 24;
/** where he begins, from where the page puts him (m): the fight itself has no dice in it */
const FROM = [[0, 0], [0.7, -0.6], [-0.9, 0.5]] as const;
/** how long he took to answer her (s; null: he did not), the blows it cost him, and how far she was moved away from him where they touch (m) */
async function bout(at: number, who: Who, [fx, fz]: readonly [number, number]): Promise<{ secs: number | null; hurts: number; back: number }> {
  const phys = await Physics.create(), spawn = { x: 0, y: M.bodySkin, z: 4 }, place = new Place(phys, { solids: COURSE, anchors: [], updrafts: [], labels: [], spawn });
  const fight = new Fight({ place, hero: new Mover(place, spawn), nav: new GridNav(phys, BOUNDS), level: 6, seed: 'needs' }), school = new School(movesPart.fresh()), m = new Moves(fight, school); fight.moves = m;
  // (it and nothing else: mashing, he would find another of them. The plain one has it too, and leaves it be)
  if (who === 'taught' || who === 'plain') school.teach(OPEN[at]);
  const c = new Course(fight, m, school, OPEN), p = new Pupil(c); p.plain = who === 'plain';
  let hurts = 0, back = 0, n = 0; fight.on((e) => { if (e.type === 'hurt') hurts++; });
  c.go(at, 'zhen'); const foe = c.foe!, s = fight.hero.pos;
  fight.hero.teleport({ x: s.x + fx, y: s.y, z: s.z + fz }, Math.PI);
  for (; n < CAP * 60; n++) {
    const h = { ...fight.hero.pos }, was = { ...foe.pos }, d = Math.hypot(h.x - was.x, h.z - was.z) || 1, face = foe.facing;
    if (who === 'masher') { p.look.yaw = Math.atan2(was.x - h.x, was.z - h.z) - Math.PI; p.hand.now += M.tick; p.hand.move.x = 0; p.hand.move.y = 1; if (n % 22 === 0) p.hand.tap(n % 88 ? 'attack' : 'heavy'); } else p.think();
    fight.tick(p.hand, p.look);
    // (away from him, and not the way she faces either: her own step in goes past him when he is under it)
    const mx = foe.pos.x - was.x, mz = foe.pos.z - was.z;
    if (d < 1.2) back = Math.max(back, Math.min(-(mx * (h.x - was.x) + mz * (h.z - was.z)) / d, -(mx * Math.sin(face) + mz * Math.cos(face))));
    const hits = c.hits; c.tick();
    if (c.part !== 'zhen' || c.foe !== foe || c.left <= 0 || c.done) return { secs: hits || c.left <= 0 || c.done ? n / 60 : null, hurts, back };
  }
  return { secs: null, hurts, back };
}
it.each(OPEN.map((id, i) => [id, i] as const))('%s decides it', async (id, i) => {
  const all = {} as Record<Who, Awaited<ReturnType<typeof bout>>[]>;
  for (const who of ['taught', 'untaught', 'plain', 'masher'] as const) { all[who] = []; for (const f of FROM) all[who].push(await bout(i, who, f)); }
  const say = Object.entries(all).map(([w, l]) => `${w}: ${l.map((b) => `${b.secs?.toFixed(1) ?? 'no'} (${b.hurts} cuts, back ${(b.back * 100).toFixed(1)} cm)`).join(', ')}`).join('; ');
  console.log(id, say);
  const slowest = Math.max(...all.taught.map((b) => b.secs ?? Infinity));
  expect(slowest, `${id}: with it. ${say}`).toBeLessThan(CAP / 2);
  for (const b of all.taught) expect(b.hurts, `${id}: what it cost him. ${say}`).toBeLessThanOrEqual(id === 'break' ? 2 : 0);
  for (const who of ['untaught', 'plain', 'masher'] as const) for (const b of all[who]) expect(b.secs ?? Infinity, `${id}: ${who}. ${say}`).toBeGreaterThan(slowest * 2);
  for (const b of Object.values(all).flat()) expect(b.back, `${id}: she gives no ground. ${say}`).toBeLessThan(0.005);
}, 120_000);
