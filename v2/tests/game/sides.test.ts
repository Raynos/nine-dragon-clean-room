// The side quests, each with every answer. What is tested is the talk, the answers and what they leave behind, so the
// hero is PUT at each place here: this is no proof that the way can be walked (play.test.ts walks).
import { describe, expect, it } from 'vitest';
import type { GameEvent } from '../../src/game/game';
import { read, write } from '../../src/game/save';
import { freshSave } from '../../src/game/state';
import { groundOf } from '../../src/game/where';
import { CityNav } from '../../src/foes/city-nav';
import { MAIN } from '../../src/quests/main';
import { PEOPLE, type PersonId } from '../../src/quests/people';
import { SIDE_LINES } from '../../src/quests/side-lines';
import { SIDES, TRACES } from '../../src/quests/sides';
import { words } from '../../src/quests/words';
import { CITY } from '../world/town';
import { begin, type Player } from './player';

const nav = CityNav.all(CITY.kit.columns), said = new Set<string>();
const flags = (f: string): string[] => f.split('+');
const FLAGS = new Set(SIDES.flatMap((q) => q.steps.flatMap((s) => [s.flag, ...(s.goal.do === 'talk' ? s.goal.say.flatMap((b) => (typeof b !== 'string' && 'choose' in b ? b.choose.map((c) => c.flag) : [])) : [])])).filter((f) => f !== undefined));

/** plays one side quest, answering `pick`; the main line is over, so nothing else wants them */
async function play(id: string, pick: number): Promise<Player> {
  const save = freshSave(), q = SIDES.find((x) => x.id === id)!, first = q.steps[0].goal;
  save.quests.done = MAIN.map((m) => m.id);
  save.quests.flags = MAIN.flatMap((m) => m.steps.flatMap((s) => s.flag ?? []));
  if (first.do !== 'talk') throw new Error('a side quest begins with somebody');
  const p = await begin(1, save), { game: g, hero, hand } = p;
  g.on((e: GameEvent) => { if (e.type === 'line') said.add(e.words.id); });
  let key = '', quiet = 99, was = '';
  for (let n = 0; n < 60 * 120 && !g.log.isDone(id); n++) {
    const step = g.log.step(id) ?? q.steps[0], goal = step.goal;
    // (a walk there takes longer than what is said by the way)
    quiet = g.saying || g.box || step.text !== was ? 0 : quiet + 1 / 60; was = step.text;
    if (step.text !== key && !g.box && quiet > 0.3) {
      key = step.text;
      const to = goal.do === 'talk' ? g.folk.of(goal.to).pos : g.at('at' in goal && goal.at ? goal.at : 'to' in goal ? goal.to : '');
      hand.release('interact');
      p.city.near(to); hero.teleport({ x: to.x, y: to.y + 0.05, z: to.z }); g.rescue.placed();
    }
    if (n % 6 === 0) p.city.near(hero.pos);
    hand.now += 1 / 60;
    if (step.text !== key && !g.box) { g.tick(hand, p.look); continue; }
    if (g.box?.choices) { if (g.box.age > 0.5) g.choose(pick); } else if (g.prompt?.hold) hand.press('interact'); else if (n % 20 === 0) hand.tap('interact');
    g.tick(hand, p.look);
  }
  for (let n = 0; n < 60 * 12; n++) { hand.now += 1 / 60; hand.release('interact'); g.tick(hand, p.look); } // (what is said as it ends)
  return p;
}
/** what somebody says when nothing is asked of them */
const greets = (p: Player, id: PersonId): string => PEOPLE.find((x) => x.id === id)!.chat.find((c) => !c.flag || p.game.log.flag(c.flag))!.say[0];
const apart = (p: Player, a: PersonId, b: PersonId): number => { const f = p.game.folk.of(a).pos, t = p.game.folk.of(b).pos; return Math.hypot(f.x - t.x, f.y - t.y, f.z - t.z); };

describe('the side quests', () => {
  it('are short to say: under a hundred lines, none long, every flag one that is raised', () => {
    const all = Object.keys(SIDE_LINES) as (keyof typeof SIDE_LINES)[], long = all.filter((l) => words(l).text.split(' ').length > 12);
    expect(all.length).toBeLessThan(100);
    for (const l of all) expect(words(l).text.split(' ').length, l).toBeLessThan(17);
    expect(long.length).toBeLessThan(all.length * 0.2);
    for (const p of PEOPLE) for (const f of [...p.chat.flatMap((c) => (c.flag ? flags(c.flag) : [])), ...(p.moves ?? []).flatMap((m) => flags(m.flag))]) expect(FLAGS.has(f), `${p.id}: ${f}`).toBe(true);
    for (const t of TRACES) { if (t.flag) for (const f of flags(t.flag)) expect(FLAGS.has(f), f).toBe(true); expect(nav.nearest(groundOf(t.at, nav), 2)).toBeTruthy(); }
  });
  it.each(SIDES.flatMap((q) => (q.steps.some((s) => s.goal.do === 'talk' && s.goal.say.some((b) => typeof b === 'object' && 'choose' in b)) ? [0, 1] : [0]).map((pick) => [q.id, pick] as const)))('%s, answer %i: can be done, pays, and is kept', async (id, pick) => {
    const p = await play(id, pick), g = p.game, q = SIDES.find((x) => x.id === id)!;
    expect(g.log.save.done).toContain(id);
    expect(g.log.save.carry).toEqual([]);
    expect(g.progress.save.coins).toBe(q.coins);
    // a kept game knows it too
    const back = read(write(g.kept())); if (!back || back === 'newer') throw new Error('not read');
    expect(back.save.quests.flags.sort()).toEqual([...g.log.save.flags].sort());
    if (id === 'the-cat') expect(greets(p, 'seven')).toBe('seven.regards');
    if (id === 'the-next-one') { expect(greets(p, 'lau')).toBe('lau.both'); expect(apart(p, 'lau', 'mrs')).toBeLessThan(5); }
    if (id === 'nine-dumplings') { expect(greets(p, 'guo')).toBe('guo.ten'); expect(g.log.stands('guo')).toBe(pick ? 'west-market:dumplings' : 'west-market:old-well'); }
    if (id === 'one-pair') { expect(greets(p, 'bo')).toBe(pick ? 'bo.bench' : 'bo.so'); expect(g.log.stands('bo') === g.log.stands('jun')).toBe(pick === 1); }
    if (id === 'hot-bath') { expect(greets(p, 'lan')).toBe(pick ? 'lan.kettle' : 'lan.steam'); expect(g.log.flag('bath-tonight')).toBe(pick === 0); }
  }, 60000);
  it('do not wait for somebody who cannot come while the hero stands at their place', async () => {
    // (the hero is at West Market before Mrs. Lau is: she must come all the same)
    const save = freshSave();
    save.quests.done = MAIN.map((m) => m.id); save.quests.on['the-next-one'] = 2; save.spot.at = { ...groundOf('west-market:station', nav) };
    const p = await begin(1, save), g = p.game, b = g.folk.of('mrs');
    g.log.talked(SIDES[1], SIDES[1].steps[2]);
    for (let n = 0; n < 60 * 10; n++) { if (n % 6 === 0) p.city.near(p.hero.pos); g.tick(p.hand, p.look); }
    expect(Math.hypot(b.pos.x - p.hero.pos.x, b.pos.z - p.hero.pos.z)).toBeLessThan(6);
  });
  it('leave no line of theirs unsaid', () => {
    const chat = new Set<string>(PEOPLE.flatMap((p) => p.chat.flatMap((c) => c.say)));
    expect(Object.keys(SIDE_LINES).filter((l) => !said.has(l) && !chat.has(l))).toEqual([]);
  });
});
