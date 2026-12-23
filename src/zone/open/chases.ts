// Races against a rival who goes beside him on a way of its own (Ground.chases; the rules: src/life/chase.ts). Lost costs nothing: he goes again at once. A
// fight ends it. Who the rival is, the way and the words are the place's own data.
import type { Playing } from '../../../pages/one/types';
import { along, asks, Chase, type ChaseAt } from '../../life/chase';
import { medalOf, nextOf, type DashEnd } from '../../life/dash';
import { DashClock, secs } from '../../life/dash-clock';
import type { Row } from '../../menu/data';
import type { Mark } from '../../mmo/state';
import type { Offer, Part, Zone } from '../open';
import racesPart from '../parts/races';
import { street } from '../people';

/** s that the end stays in the picture before the result; s on the same spot before the button for giving up comes; s that the one who has won goes on being seen */
const REST = 1.3, STILL = 2, NAMES = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze' } as const;
async function run(o: Zone, c: ChaseAt, shows: () => void): Promise<{ offer(): Offer | null; pins(): Mark[]; draw(dt: number): void; end(): void }> {
  const { game, visit, mmo, haul } = o, ID = `chase ${c.id}`, saved = visit.file.hero.get(racesPart), clock = new DashClock(), look = await c.look(() => game.hero.pos), total = along(c.way).at(-1)!; let now: Chase | null = null, blows = 0, was = ''; game.scene.add(look.group);
  const shut = (): boolean => !!c.shut?.({ on: visit.quests.save.on, event: street.event });
  const taken = (): boolean => game.hero.people.length > 0 || shut(), state = (): string => `${taken()} ${now?.next ?? ''}`;
  o.fight.on((e) => { if (e.type === 'hit' || e.type === 'hurt') blows++; });
  const off = (why: string): 'lost' => { mmo.note({ type: 'say', text: why }); return 'lost'; };
  /** the irons of its goals: only the next one's goes before the others */
  const irons = (next: number | null): void => { if (c.goals.some((g) => g.iron)) for (const a of game.hero.moreHooks(game.hero.pos)) { const i = c.goals.findIndex((g) => g.iron === a.id); if (i >= 0) a.first = i === next; } };
  const begins = (): void => {
    const q = new Chase(c, saved, visit.earner, o.clock), shown = { get t() { return q.t; }, get going() { return q.going; }, get next() { return q.next; }, behind: null, data: { medals: c.medals, gates: c.goals } }; let rest = 0, still = 0, stops = false, again = false, before = { ...c.start };
    const playing: Playing = {
      hands: 'all', stop() { now = null; irons(null); clock.hide(); shows(); },
      tick(dt) {
        if (stops) return 'lost'; if (q.left) return off('You went another way. The race is off.'); if (blows && !q.ended) return off('You are in a fight. The race is off.'); if (q.ended) return (rest += dt) > REST ? 'done' : 'on';
        irons(q.next); const at = game.hero.pos; still = Math.hypot(at.x - before.x, at.y - before.y, at.z - before.z) < 0.4 ? still + dt : 0; if (!still) before = { ...at };
        const came = q.tick(dt, at); if (came) { game.sound(q.over ? 'gong' : 'bell'); if (q.over) o.soon(); shows(); } else if (q.lost) game.sound('ui_deny'); return 'on';
      },
      use: () => (still > STILL && !q.ended ? { at: game.hero.pos, word: q.going ? 'Stop or start again' : 'Leave the race', press: () => {
        if (!q.going) { stops = true; return; }
        o.menu((shut) => ({ id: ID, title: c.name, back: shut, rows: () => [{ act: 'Go on', main: true, do: shut }, { act: 'Start again', do: () => { again = true; stops = true; shut(); } }, { act: 'Leave the race', do: () => { stops = true; shut(); } }] }));
      } } : null),
      draw() { const g = q.goal; clock.draw(shown, null, 'It starts when you move', g && q.going && (c.each || q.next === c.goals.length - 1) ? `${secs(Math.max(0, q.ahead))} s left` : '', g?.name ?? c.goals.at(-1)!.name); },
    };
    if (!o.plays(playing, () => { if (q.over) won(q.over); else if (q.lost) result(q); else if (again) begins(); })) return;
    now = q; blows = 0; game.put({ at: c.start, facing: c.facing }); clock.begins(shown); shows();
  };
  const page = (rows: Row[]): void => { o.menu((shut) => ({ id: ID, title: c.name, back: shut, rows: () => [...rows, { act: 'Race again', main: true, do: () => { shut(); begins(); } }, { act: 'Leave', do: shut }] })); shows(); };
  const result = (q: Chase): void => page([{ text: `${c.rival} was first: ${q.lost!.name}.` }, { text: `It costs you nothing. You had ${q.next} of ${c.goals.length} before it.`, quiet: true }]);
  const won = (e: DashEnd): void => {
    if (e.xp || e.coins) haul.gives({ xp: e.xp, coins: e.coins }, 'race'); if (e.fresh.includes('gold')) haul.finds({ id: visit.gear.next++, base: c.prize, grade: 1, level: visit.earner.person.level }, game.hero.pos);
    const rows: Row[] = [{ text: `You were first, in ${secs(e.time)} seconds. ${e.medal ? `${NAMES[e.medal]} medal.` : ''}`.trim() }], next = nextOf(c, saved.best[c.id]);
    if (e.was !== null) rows.push({ text: e.best ? `A new best: ${secs(e.was - e.time)} s faster than before.` : `Your best is ${secs(e.was)} s.`, quiet: true });
    rows.push({ text: next ? `${c.rival} goes faster next time: ${secs(next.time)} s for ${NAMES[next.medal].toLowerCase()}.` : `${c.rival} goes as fast as your own best from now on.`, quiet: true }); if (e.coins) rows.push({ text: `You earn ${e.coins} coins.`, quiet: true }); page(rows);
  };
  return {
    offer: () => (now || taken() ? null : { id: ID, at: c.start, reach: 2, word: c.word, waits: 6, press: begins }),
    pins() {
      const g = now?.goal; if (g) return [{ id: `${ID}.next`, kind: 'goal', at: g.at, name: g.name, rim: true }]; const best = saved.best[c.id], medal = medalOf(c, best);
      return shut() ? [] : [{ id: ID, kind: 'activity', at: c.start, name: medal ? `${c.name}: ${NAMES[medal]}, ${secs(best!)} s` : c.name, done: asks(c, best) === null }];
    },
    draw(dt) { const q = now, r = q?.rival() ?? { at: c.way[0]!, facing: Math.atan2(c.way[1]!.x - c.way[0]!.x, c.way[1]!.z - c.way[0]!.z) }, runs = !!q?.going && !q.ended; look.put(r.at, r.facing, runs ? total / q!.secs : 0, dt, runs); const is = state(); if (is !== was) { was = is; shows(); } },
    end() { clock.stop(); look.stop(); },
  };
}
export default {
  id: 'chases',
  async begin(o) {
    const { chases } = o.ground; if (!chases?.length) return; const all: Awaited<ReturnType<typeof run>>[] = [], shows = (): void => { o.marks(all.flatMap((x) => x.pins())); o.offers(all.flatMap((x) => x.offer() ?? [])); };
    all.push(...await Promise.all(chases.map((c) => run(o, c, shows)))); shows(); return { draw(dt) { for (const x of all) x.draw(dt); }, end() { for (const x of all) x.end(); } };
  },
} satisfies Part;
