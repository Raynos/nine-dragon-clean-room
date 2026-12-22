// The races of a place (Ground.races): up by the hook, under the umbrella through the hoops, over the roofs, against the clock. Three medals, his best
// time and its splits in the save; the first gold throws a fine thing before his feet. Which course, posts and prize is the place's own data.
import type { Playing } from '../../../pages/one/types';
import type { Place } from '../../core/place';
import { press } from '../../core/sheet';
import { settings } from '../../ui/settings';
import { Dash, medalOf, MISS, nextOf, type DashEnd } from '../../life/dash';
import { DashClock, secs } from '../../life/dash-clock';
import { Hoops, type HoopAt } from '../../life/hoops';
import type { Row } from '../../menu/data';
import type { Mark } from '../../mmo/state';
import { dropLook, leads, putUp, raceLook, type RaceAt } from '../../life/race-posts';
import { BASES } from '../../game/items';
import type { Offer, Part, Running, Zone } from '../open';
import racesPart from '../parts/races';

const NAMES = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze' } as const, WIDE = 1.35;
/** s that the finish stays in the picture before the result is shown */
const REST = 1.3;
/** s on the same spot before the button for giving up comes */
const STILL = 2;
/** `shows`: its pins, each time they change */
function runs(o: Zone, r: RaceAt, shows: (id: string, pins: readonly Mark[]) => void): Required<Omit<Running, 'tick'>> & { offer: Offer } {
  const { course: COURSE, stands: STANDS, prize } = r, ID = `race ${COURSE.id}`;
  const { game, visit, mmo, haul } = o, saved = visit.file.hero.get(racesPart), clock = new DashClock(), start = COURSE.start, place = o.fight.place as Place, look = raceLook(r); putUp(place, r); game.scene.add(look.group);
  const hoops = new Hoops(COURSE.gates.map((g): HoopAt => (g.flown ? { at: g.at, yaw: g.yaw, wide: WIDE * 1.3, wire: 4.6 } : { at: g.at, yaw: g.yaw, wide: WIDE, foot: g.at.y - STANDS }))); game.scene.add(hoops.group); hoops.show(null);
  let dash: Dash | null = null, shown = -1, blows = 0, /** s that a missed hoop is still said */ miss = 0;
  // (a fight and a race don't go together: he needs his enemies' names and health in the picture)
  o.fight.on((e) => { if (e.type === 'hit' || e.type === 'hurt') blows++; });
  const off = (why: string): 'lost' => { mmo.note({ type: 'say', text: why }); return 'lost'; };
  const marks = (): void => {
    const best = saved.best[COURSE.id], medal = medalOf(COURSE, best), all: Mark[] = [{ id: ID, kind: 'activity', at: start, name: medal ? `${COURSE.name}: ${NAMES[medal]}, ${secs(best!)} s` : COURSE.name, done: medal === 'gold' }];
    if (dash?.gate) all.push({ id: `${ID}.next`, kind: 'goal', at: dash.gate.at, name: `Hoop ${dash.next + 1}`, rim: true, over: null }); shows(ID, all);
  };
  const race = (): void => {
    const d = new Dash(COURSE, saved, visit.earner, o.clock); let rest = 0, still = 0, stops = false, was = { ...start };
    const playing: Playing = {
      hands: 'all', stop() { place.setDraft(ID, null); clock.hide(); dash = null; hoops.show(null); leads(r, null); look.next(null); marks(); },
      tick(dt) {
        if (stops) return 'lost'; if (d.left) return off('Too long without a hoop. The race is off.'); if (blows && !d.over) return off('You are in a fight. The race is off.'); if (d.over) { rest += dt; return rest > REST ? 'done' : 'on'; }
        const at = game.hero.pos; still = Math.hypot(at.x - was.x, at.y - was.y, at.z - was.z) < 0.4 ? still + dt : 0; if (!still) was = { ...at };
        const came = d.tick(dt, at); if (came) { game.sound(d.over ? 'gong' : came === 'miss' ? 'dry_fire' : 'bell'); miss = came === 'miss' ? 2 : 0; if (d.over) o.soon(); }
        miss = Math.max(0, miss - dt); return 'on';
      },
      use: () => (still > STILL && !d.over ? { at: game.hero.pos, word: d.going ? 'Stop or start again' : 'Leave the race', press: () => (d.going ? o.menu((shut) => ({ id: ID, title: COURSE.name, back: shut, rows: () => [{ act: 'Go on', main: true, do: shut }, { act: 'Start again', do: () => { again = true; stops = true; shut(); } }, { act: 'Leave the race', do: () => { stops = true; shut(); } }] })) : void (stops = true)) } : null),
    };
    let again = false;
    if (!o.plays(playing, () => { if (d.over) result(d.over, d); else if (again) race(); })) return;
    dash = d; shown = -1; blows = 0; place.setDraft(ID, r.air ?? null); game.put({ at: start, facing: COURSE.facing }); clock.begins(d); marks();
  };
  const result = (r: DashEnd, d: Dash): void => {
    if (r.xp || r.coins) haul.gives({ xp: r.xp, coins: r.coins }, 'race');
    if (r.fresh.includes('gold')) haul.finds({ id: visit.gear.next++, base: prize, grade: 1, level: visit.earner.person.level }, game.hero.pos);
    const next = nextOf(COURSE, r.time), rows: Row[] = [{ text: `${secs(r.time)} seconds. ${r.medal ? `${NAMES[r.medal]} medal.` : 'No medal this time.'}` }];
    rows.push({ text: r.was === null ? 'Your first time on this course.' : r.best ? `A new best: ${secs(r.was - r.time)} s faster than before.` : `Your best is ${secs(r.was)} s.`, quiet: true });
    if (next) rows.push({ text: `${NAMES[next.medal]} needs ${secs(next.time)} s.`, quiet: true }); if (d.missed) rows.push({ text: `${d.missed === 1 ? 'One hoop' : `${d.missed} hoops`} missed: ${d.missed * MISS} s of your time.`, quiet: true }); if (r.coins) rows.push({ text: `You win ${r.coins} coins.`, quiet: true }); if (r.fresh.includes('gold')) rows.push({ text: `You win: ${BASES[prize].name}.`, quiet: true });
    o.menu((shut) => ({ id: ID, title: COURSE.name, back: shut, rows: () => [...rows, { act: 'Race again', main: true, do: () => { shut(); race(); } }, { act: 'Leave', do: shut }] })); marks();
  };
  marks();
  return {
    offer: { id: ID, at: start, reach: 2.2, word: COURSE.name, press: race },
    draw(dt) {
      hoops.draw(dt); look.draw(dt); const d = dash; if (!d) return; if (d.next !== shown) { shown = d.next; hoops.show(d.next); const by = d.over ? null : r.by[d.next] ?? null; leads(r, by); look.next(by); marks(); }
      const { device } = o.input, by = device === 'touch' ? 'Press the hook button to reach the green lantern' : `Hook up to the green lantern: ${press('grapple', device === 'gamepad' ? 'gamepad' : 'desktop', settings.keys).caps.join(' ')}`; clock.draw(d, miss > 0 ? `Missed a hoop: +${MISS} s` : null, by);
    },
    end() { hoops.stop(); clock.stop(); leads(r, null); dropLook(look.group); },
  };
}
export default {
  id: 'races',
  begin(o) {
    const { races } = o.ground; if (!races?.length) return; const pins = new Map<string, readonly Mark[]>(), shows = (id: string, all: readonly Mark[]): void => { pins.set(id, all); o.marks([...pins.values()].flat()); };
    const all = races.map((r) => runs(o, r, shows)); o.offers(all.map((x) => x.offer));
    return { draw(dt) { for (const x of all) x.draw(dt); }, end() { for (const x of all) x.end(); } };
  },
} satisfies Part;
