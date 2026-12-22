// As in needs.test.ts, for the second forms and the finishers: whoever stands in his way after the head is beaten by whoever has
// it and uses it. The same hands without it, but with the lesson it stands in for; somebody who has it, fights well and never
// uses it; and somebody who only mashes: they do not win, or need twice as long at least.
import { expect, it } from 'vitest';
import { Mover } from '../../src/actors/mover';
import { Hand } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { FOES } from '../../src/foes/data';
import { GridNav } from '../../src/foes/nav';
import { M } from '../../src/metrics';
import { USUAL } from '../../src/core/keys';
import { moveHints } from '../../src/moves/hints';
import { Moves } from '../../src/moves/moves';
import { BOUNDS, COURSE, Course, FORMS } from '../../src/moves/page/course';
import { Pupil } from '../../src/moves/page/pupil';
import { BOOK, School } from '../../src/moves/school';
import { Hints } from '../../src/play/hints';
import movesPart from '../../src/zone/parts/moves';

/** these are nothing but his ordinary light cut in the right place, or his ordinary dodge at the right moment: whoever has one of them uses it without meaning to. The plain one has the lesson instead */
const BY_ITSELF = ['short', 'joint', 'half-step'];
type Who = 'taught' | 'untaught' | 'plain' | 'masher';
const CAP = 24, FROM = [[0, 0], [0.4, -0.5], [-0.5, 0.4]] as const;
async function ground(id: string) {
  const phys = await Physics.create(), spawn = { x: 0, y: M.bodySkin, z: 4 }, place = new Place(phys, { solids: COURSE, anchors: [], updrafts: [], labels: [], spawn });
  const fight = new Fight({ place, hero: new Mover(place, spawn), nav: new GridNav(phys, BOUNDS), level: 6, seed: 'forms' }), school = new School(movesPart.fresh()), m = new Moves(fight, school); fight.moves = m;
  return { fight, school, c: new Course(fight, m, school, [id]) };
}
function begin(fight: Fight, c: Course, [x, z]: readonly [number, number]): void { c.go(0, 'next'); const s = fight.hero.pos; fight.hero.teleport({ x: s.x + x, y: s.y, z: s.z + z }, Math.PI); }
async function bout(id: string, who: Who, from: readonly [number, number]): Promise<{ secs: number | null; hurts: number; again: number }> {
  const { fight, school, c } = await ground(id), p = new Pupil(c), of = BOOK.forms.find((f) => f.id === id)!.of; p.plain = who === 'plain';
  if (who === 'taught' || who === 'plain' && !BY_ITSELF.includes(id)) c.learn(id); else if (of) school.teach(of);
  let hurts = 0, again = 0; fight.on((e) => { if (e.type === 'hurt') hurts++; }); c.on((e) => { if (e.type === 'again') again++; });
  begin(fight, c, from);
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

// Everything else that the checker thought of. None of it has the move, all of it has the lesson, and nobody pauses for breath.
/** `left`: until the next blow lands (s); `rests`: ticks until he may dodge or parry again */
interface Now { n: number; d: number; hand: Hand; left: number; spent: boolean; rests: number }
const close = (s: Now, to: number): void => { s.hand.move.y = s.d > to ? 1 : 0; };
const every = (s: Now, n: number, what: 'attack' | 'heavy' | 'jump' | 'grapple', at = 0): void => { if (s.n % n === at) s.hand.tap(what); };
const out = (s: Now, how: 'dodge' | 'parry', x = 0, y = 0): boolean => { if (s.left >= 0.2 || s.d >= 4.8) return false; s.hand.move.x = x; s.hand.move.y = y; if (s.rests <= 0) { s.hand.tap(how); s.rests = 36; } return true; };
const after = (how: 'dodge' | 'parry', x = 0, y = 0) => (s: Now): void => { if (out(s, how, x, y)) return; close(s, 1.9); if (s.spent) { s.hand.move.x = x * 0.5; if (s.d < 2.7) every(s, 14, 'attack'); } };
const circles = (side: number) => (s: Now): void => { s.hand.move.x = side; s.hand.move.y = s.d > 1.7 ? 1 : 0.15; every(s, 24, 'attack'); };
/** what the checker got round Zhen with */
const early = (side: number) => (s: Now): void => { if (s.left < 0.35 && s.d < 4.8) { s.hand.move.x = side; if (s.rests <= 0) { s.hand.tap('dodge'); s.rests = 36; } return; } close(s, 1.6); if (s.d < 2.7 && (s.spent || s.left > 0.6)) every(s, 10, 'attack'); };
const WAYS: Record<string, (s: Now) => void> = {
  'cuts without a pause': (s) => { close(s, 1.6); every(s, 7, 'attack'); },
  'heavy ones only': (s) => { close(s, 1.6); every(s, 30, 'heavy'); },
  'early step right, cuts between': early(1), 'early step left, cuts between': early(-1),
  'round to the right': circles(1), 'round to the left': circles(-1),
  'dodge right, cut': after('dodge', 1), 'dodge left, cut': after('dodge', -1), 'dodge back, cut': after('dodge', 0, -1), 'dodge through, cut': after('dodge', 0, 1),
  'parry, cut': after('parry'), 'parry, heavy': (s) => { if (out(s, 'parry')) return; close(s, 1.9); if (s.spent) every(s, 20, 'heavy'); },
  'stand off, run in': (s) => { if (!s.spent) { s.hand.move.y = s.d < 5.2 ? -1 : 0; return; } s.hand.move.y = 1; if (s.d < 2.6) every(s, 14, 'attack'); },
  'jump and cut': (s) => { s.hand.move.y = 1; every(s, 50, 'jump'); every(s, 50, 'attack', 18); },
  'hook, then cut': (s) => { s.hand.move.y = 1; every(s, 60, 'grapple'); every(s, 20, 'attack', 10); },
};
async function without(id: string, way: string, from: readonly [number, number]): Promise<{ secs: number | null; hurts: number; slipped: number; hooked: number; answers: number }> {
  const { fight, school, c } = await ground(id), of = BOOK.forms.find((f) => f.id === id)!.of; if (of) school.teach(of);
  let hurts = 0, slipped = 0, hooked = 0, answers = 0, was: object | null = null; fight.on((e) => { if (e.type === 'hurt') hurts++; if (e.type === 'slipped') slipped++; if (e.type === 'yank') hooked++; });
  begin(fight, c, from);
  const s: Now = { n: 0, d: 0, hand: new Hand(), left: Infinity, spent: false, rests: 0 }, look = { yaw: 0, pitch: -0.12 };
  for (; s.n < CAP * 60; s.n++) {
    const h = fight.hero.pos, off = (f: { pos: { x: number; z: number } }) => Math.hypot(f.pos.x - h.x, f.pos.z - h.z), up = c.them.filter((f) => f.alive && !f.yielded), foe = up.sort((a, b) => off(a) - off(b))[0] ?? c.foe!, act = up.map((f) => f.act).find((a) => a && !a.tell.struck) ?? foe.act;
    s.hand.now += M.tick; s.rests--; s.hand.move.x = s.hand.move.y = 0; s.hand.release('parry');
    s.d = off(foe); s.left = act && !act.tell.struck ? act.tell.strikeAt - fight.time : Infinity; s.spent = !!act?.tell.struck; look.yaw = Math.atan2(foe.pos.x - h.x, foe.pos.z - h.z) - Math.PI;
    WAYS[way](s); fight.tick(s.hand, look); c.tick(); const now = c.foe?.act ?? null; if (now && now !== was && now.a.name === 'His answer') answers++; was = now;
    if (c.done) return { secs: s.n / 60 - 1.6, hurts, slipped, hooked, answers };
  }
  return { secs: null, hurts, slipped, hooked, answers };
}
it.each(FORMS)('nothing else that anybody has thought of does what %s does', async (id) => {
  let slowest = 0; for (const f of FROM) slowest = Math.max(slowest, (await bout(id, 'taught', f)).secs ?? Infinity);
  const quick: string[] = [];
  for (const way of Object.keys(WAYS)) for (const f of FROM) { const { secs } = await without(id, way, f); if (secs !== null) (secs < slowest * 2 ? quick : []).push(`${way}: ${secs.toFixed(1)} s`), console.log('WAY', id, way, secs.toFixed(1), 'with it', slowest.toFixed(1)); }
  expect(quick, `${id}, ${slowest.toFixed(1)} s with it`).toEqual([]);
}, 120_000);
// Nobody is safe for no reason: what does not work is answered, where he can see it and feel it.
it.each([['half-step', 'cuts without a pause'], ['half-step', 'hook, then cut'], ['swerve', 'hook, then cut']] as const)('%s: whoever tries "%s" is made to pay for it', async (id, way) => {
  const b = await without(id, way, FROM[0]); console.log('PAYS', id, way, JSON.stringify(b));
  if (id === 'swerve') { expect(b.hooked).toBeGreaterThanOrEqual(1); expect(b.hurts).toBeGreaterThanOrEqual(b.hooked); } // (no hook goes unpaid. After the first they stand too near each other for another)
  else expect(b.hurts).toBeGreaterThanOrEqual(3);
  if (id === 'half-step') expect(b.slipped).toBeGreaterThanOrEqual(3);
});
it('and after the second time that he is hit for it, the button is there at the next chance, once', async () => {
  const { fight, school, c } = await ground('half-step'), hints = new Hints(moveHints(c.m, () => ({ on: 'desktop', keys: USUAL })), school); c.learn('half-step'); begin(fight, c, FROM[0]);
  const s: Now = { n: 0, d: 0, hand: new Hand(), left: Infinity, spent: false, rests: 0 }, look = { yaw: 0, pitch: -0.12 }, up: { hurts: number; id: string }[] = []; let hurts = 0, was: string | null = null;
  fight.on((e) => { if (e.type === 'hurt') hurts++; });
  for (; s.n < 20 * 60; s.n++) {
    const h = fight.hero.pos, f = c.foe!; s.hand.now += M.tick; s.hand.move.x = s.hand.move.y = 0; s.d = Math.hypot(f.pos.x - h.x, f.pos.z - h.z); look.yaw = Math.atan2(f.pos.x - h.x, f.pos.z - h.z) - Math.PI;
    WAYS['cuts without a pause'](s); fight.tick(s.hand, look); c.tick(); hints.tick(M.tick);
    const id = hints.now?.id ?? null; if (id && id !== was) up.push({ hurts, id }); was = id;
  }
  console.log('HINT', JSON.stringify(up));
  expect(up.map((x) => x.id)).toEqual(['half-step']);
  expect(up[0].hurts).toBeGreaterThanOrEqual(2); expect(up[0].hurts).toBeLessThanOrEqual(3);
});
// (he used to come down on his feet, stand there, and only then fall; and the beaten got up again, with nothing left)
it.each([['rise', 'next'], ['stoop', 'next'], ['snuff', 'next'], ['yoke', 'boss']] as const)('%s, %s: down is down', async (id, part) => {
  const { fight, c } = await ground(id), p = new Pupil(c); if (part === 'next') c.learn(id); c.go(0, part);
  const f = c.foe!, seen: string[] = []; let beaten = 0;
  for (let n = 0; n < CAP * 60 && beaten < 90; n++) {
    p.think(); fight.tick(p.hand, p.look); if (!f.yielded) c.tick(); // (the course would clear them away)
    if (seen.at(-1) !== f.st) seen.push(f.st);
    if (f.yielded && ++beaten > 1) { expect(f.st).toBe('down'); expect(f.stT, 'he is getting up').toBeLessThan(FOES.down - 0.55); }
  }
  console.log('DOWN', id, part, seen.join(' '));
  expect(beaten).toBe(90);
  if (id === 'rise') { expect(seen).toContain('air'); expect(seen[seen.indexOf('air') + 1]).toBe('down'); }
});
