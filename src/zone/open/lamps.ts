// Lamps of a place that he lights against the clock, in any order (Ground.lamps; the rules: src/life/lamps.ts). A fight ends it, and so does half a minute
// without a lamp. Once he has lit them all they burn whenever he comes by. Where they hang and what it is called is the place's own data.
import type { Playing } from '../../../pages/one/types';
import { nextOf, type DashEnd } from '../../life/dash';
import { DashClock, secs } from '../../life/dash-clock';
import { Lighting, medalOf, type LampsAt } from '../../life/lamps';
import { HIGH, LampsLook } from '../../life/lamps-look';
import type { Row } from '../../menu/data';
import type { Mark } from '../../mmo/state';
import type { Offer, Part, Zone } from '../open';
import racesPart from '../parts/races';

/** s that the last lamp stays in the picture before the result; s on the same spot before the button for giving up comes */
const REST = 1.3, STILL = 2, NAMES = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze' } as const;
function round(o: Zone, r: LampsAt, shows: () => void): { offer(): Offer | null; pins(): Mark[]; draw(dt: number): void; end(): void } {
  const { game, visit, mmo, haul } = o, ID = `lamps ${r.id}`, saved = visit.file.hero.get(racesPart), clock = new DashClock(), look = new LampsLook(r); let now: Lighting | null = null, blows = 0, had = false; game.scene.add(look.group);
  const laden = (): boolean => game.hero.people.length > 0, rests = (): void => look.show(() => saved.best[r.id] !== undefined); rests();
  const deaf = o.fight.on((e) => { if (e.type === 'hit' || e.type === 'hurt') blows++; });
  const off = (why: string): 'lost' => { mmo.note({ type: 'say', text: why }); return 'lost'; };
  const begins = (): void => {
    const q = new Lighting(r, saved, visit.earner, o.clock); let rest = 0, still = 0, stops = false, again = false, was = { ...r.start };
    const playing: Playing = {
      hands: 'all', stop() { now = null; clock.hide(); if (!q.over) rests(); shows(); },
      tick(dt) {
        if (stops) return 'lost'; if (q.left) return off('Too long without a lamp. The round is off.'); if (blows && !q.over) return off('You are in a fight. The round is off.'); if (q.over) return (rest += dt) > REST ? 'done' : 'on';
        const at = game.hero.pos; still = Math.hypot(at.x - was.x, at.y - was.y, at.z - was.z) < 0.4 ? still + dt : 0; if (!still) was = { ...at };
        const n = q.tick(dt, at); if (n !== null) { look.flares(n); game.sound(q.over ? 'gong' : 'bell'); if (q.over) o.soon(); shows(); } return 'on';
      },
      use: () => (still > STILL && !q.over ? { at: game.hero.pos, word: q.going ? 'Stop or start again' : 'Leave the lamps', press: () => {
        if (!q.going) { stops = true; return; }
        o.menu((shut) => ({ id: ID, title: r.name, back: shut, rows: () => [{ act: 'Go on', main: true, do: shut }, { act: 'Start again', do: () => { again = true; stops = true; shut(); } }, { act: 'Leave the lamps', do: () => { stops = true; shut(); } }] }));
      } } : null),
      draw() { clock.draw(q, null, 'Light them all, in any order', '', 'Lamp'); },
    };
    if (!o.plays(playing, () => { if (q.over) result(q.over); else if (again) begins(); })) return;
    now = q; blows = 0; look.show(() => false); game.put({ at: r.start, facing: r.facing }); clock.begins(q); shows();
  };
  const result = (e: DashEnd): void => {
    if (e.xp || e.coins) haul.gives({ xp: e.xp, coins: e.coins }, 'race'); if (e.fresh.includes('gold')) haul.finds({ id: visit.gear.next++, base: r.prize, grade: 1, level: visit.earner.person.level }, game.hero.pos);
    const next = nextOf(r, e.time), rows: Row[] = [{ text: `${secs(e.time)} seconds. ${e.medal ? `${NAMES[e.medal]} medal.` : 'No medal this time.'}` }, { text: e.was === null ? 'Your first time round.' : e.best ? `A new best: ${secs(e.was - e.time)} s faster than before.` : `Your best is ${secs(e.was)} s.`, quiet: true }];
    if (next) rows.push({ text: `${NAMES[next.medal]} needs ${secs(next.time)} s. Is there a shorter way round?`, quiet: true }); if (e.coins) rows.push({ text: `You earn ${e.coins} coins.`, quiet: true });
    o.menu((shut) => ({ id: ID, title: r.name, back: shut, rows: () => [...rows, { act: 'Once more', main: true, do: () => { shut(); begins(); } }, { act: 'Leave', do: shut }] })); shows();
  };
  return {
    offer: () => (now || laden() ? null : { id: ID, at: r.start, reach: 2, word: r.word, waits: 6, press: begins }),
    pins() {
      if (now) { const { lit } = now; return r.lamps.flatMap((l, n): Mark[] => (lit.has(n) ? [] : [{ id: `${ID}.${l.id}`, kind: 'goal', at: l.at, name: 'Lamp', rim: true, over: HIGH + 0.75 }])); }
      const medal = medalOf(r, saved.best[r.id]); return [{ id: ID, kind: 'activity', at: r.start, name: medal ? `${r.name}: ${NAMES[medal]}, ${secs(saved.best[r.id]!)} s` : r.name, done: medal === 'gold' }];
    },
    draw(dt) { look.draw(dt); if (laden() !== had) { had = !had; shows(); } }, end() { deaf(); clock.stop(); look.stop(); },
  };
}
export default {
  id: 'lamps',
  begin(o) {
    const { lamps } = o.ground; if (!lamps?.length) return; const all: ReturnType<typeof round>[] = [], shows = (): void => { o.marks(all.flatMap((x) => x.pins())); o.offers(all.flatMap((x) => x.offer() ?? [])); };
    all.push(...lamps.map((r) => round(o, r, shows))); shows(); return { draw(dt) { for (const x of all) x.draw(dt); }, end() { for (const x of all) x.end(); } };
  },
} satisfies Part;
