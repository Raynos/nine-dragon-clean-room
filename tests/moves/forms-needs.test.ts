// As in needs.test.ts, for the second forms and the finishers: whoever stands in his way after the head is beaten by whoever has
// it and uses it. The same hands without it, but with the lesson it stands in for; somebody who has it, fights well and never
// uses it; and somebody who only mashes: they do not win, or need twice as long at least.
import { expect, it } from 'vitest';
import { Mover } from '../../src/actors/mover';
import { Fight } from '../../src/combat/fight';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { GridNav } from '../../src/foes/nav';
import { M } from '../../src/metrics';
import { Moves } from '../../src/moves/moves';
import { BOUNDS, COURSE, Course, FORMS } from '../../src/moves/page/course';
import { Pupil } from '../../src/moves/page/pupil';
import { BOOK, School } from '../../src/moves/school';
import movesPart from '../../src/zone/parts/moves';

/** these two are nothing but his ordinary light cut in the right place: whoever has one of them uses it without meaning to. The plain one has the lesson instead */
const BY_ITSELF = ['short', 'joint'];
type Who = 'taught' | 'untaught' | 'plain' | 'masher';
const CAP = 24, FROM = [[0, 0], [0.4, -0.5], [-0.5, 0.4]] as const;
async function bout(id: string, who: Who, [fx, fz]: readonly [number, number]): Promise<{ secs: number | null; hurts: number; again: number }> {
  const phys = await Physics.create(), spawn = { x: 0, y: M.bodySkin, z: 4 }, place = new Place(phys, { solids: COURSE, anchors: [], updrafts: [], labels: [], spawn });
  const fight = new Fight({ place, hero: new Mover(place, spawn), nav: new GridNav(phys, BOUNDS), level: 6, seed: 'forms' }), school = new School(movesPart.fresh()), m = new Moves(fight, school); fight.moves = m;
  const c = new Course(fight, m, school, [id]), p = new Pupil(c), of = BOOK.forms.find((f) => f.id === id)!.of; p.plain = who === 'plain';
  if (who === 'taught' || who === 'plain' && !BY_ITSELF.includes(id)) c.learn(id); else if (of) school.teach(of);
  let hurts = 0, again = 0; fight.on((e) => { if (e.type === 'hurt') hurts++; }); c.on((e) => { if (e.type === 'again') again++; });
  c.go(0, 'next'); const s = fight.hero.pos; fight.hero.teleport({ x: s.x + fx, y: s.y, z: s.z + fz }, Math.PI);
  for (let n = 0; n < CAP * 60; n++) {
    if (who === 'masher') { const h = fight.hero.pos, t = (c.them.find((f) => f.alive && !f.yielded) ?? c.foe!).pos; p.look.yaw = Math.atan2(t.x - h.x, t.z - h.z) - Math.PI; p.hand.now += M.tick; p.hand.move.x = 0; p.hand.move.y = 1; if (n % 22 === 0) p.hand.tap(n % 88 ? 'attack' : 'heavy'); } else p.think();
    fight.tick(p.hand, p.look); c.tick();
    if (c.done) return { secs: n / 60 - 1.6, hurts, again };
  }
  return { secs: null, hurts, again };
}
it.each(FORMS)('%s decides it', async (id) => {
  const all = {} as Record<Who, Awaited<ReturnType<typeof bout>>[]>;
  for (const who of ['taught', 'untaught', 'plain', 'masher'] as const) { all[who] = []; for (const f of FROM) all[who].push(await bout(id, who, f)); }
  const say = Object.entries(all).map(([w, l]) => `${w}: ${l.map((b) => `${b.secs?.toFixed(1) ?? 'no'} (${b.hurts} cuts, ${b.again} again)`).join(', ')}`).join('; ');
  console.log(id, say);
  const slowest = Math.max(...all.taught.map((b) => b.secs ?? Infinity));
  expect(slowest, `${id}: with it. ${say}`).toBeLessThan(CAP / 2);
  for (const b of all.taught) expect(b.hurts, `${id}: what it cost him. ${say}`).toBeLessThanOrEqual(1);
  for (const who of ['untaught', 'plain', 'masher'] as const) for (const b of all[who]) expect(b.secs ?? Infinity, `${id}: ${who}. ${say}`).toBeGreaterThan(slowest * 2);
}, 120_000);
