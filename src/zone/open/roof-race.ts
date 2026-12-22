// The race over the roofs of the stair street: by the hook up on to the theatre, under the umbrella down the street, and back over the houses.
// Three medals, his best time and its splits in the save; the first gold throws a pair of fine boots on to the finish.
import type { Playing } from '../../../pages/one/types';
import type { Place } from '../../core/place';
import { press } from '../../core/sheet';
import { settings } from '../../ui/settings';
import { Dash, medalOf, MISS, nextOf, type DashEnd } from '../../life/dash';
import { DashClock, secs } from '../../life/dash-clock';
import { Hoops, type HoopAt } from '../../life/hoops';
import type { Row } from '../../menu/data';
import type { Mark } from '../../mmo/state';
import { dropLook, leads, putUp, raceLook } from '../../one/m3/race-posts';
import { AIR, BY, COURSE, STANDS } from '../../one/m3/roof-race';
import type { Part } from '../open';
import racesPart from '../parts/races';

const ID = 'roof-race', NAMES = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze' } as const, WIDE = 1.35;
/** s that the finish stays in the picture before the result is shown */
const REST = 1.3;
/** s on the same spot before the button for giving up comes */
const STILL = 2;
export default {
  id: ID, places: ['stair-street'],
  begin(o) {
    // (after mission 6 the theatre lies in ruins over the start: there is no race then)
    const roof = COURSE.gates[0]!.at; if (!(o.fight.place as Place).phys.cast(roof.x, roof.y, roof.z, 0, -1, 0, STANDS + 0.3)) return;
    const { game, visit, mmo, haul } = o, saved = visit.file.hero.get(racesPart), clock = new DashClock(), start = COURSE.start, place = o.fight.place as Place, look = raceLook(); putUp(place); game.scene.add(look.group);
    const hoops = new Hoops(COURSE.gates.map((g): HoopAt => (g.flown ? { at: g.at, yaw: g.yaw, wide: WIDE * 1.3, wire: 4.6 } : { at: g.at, yaw: g.yaw, wide: WIDE, foot: g.at.y - STANDS }))); game.scene.add(hoops.group); hoops.show(null);
    let dash: Dash | null = null, shown = -1, /** s that a missed hoop is still said */ miss = 0;
    const marks = (): void => {
      const best = saved.best[COURSE.id], medal = medalOf(COURSE, best), all: Mark[] = [{ id: ID, kind: 'activity', at: start, name: medal ? `Roof race: ${NAMES[medal]}, ${secs(best!)} s` : 'Roof race', done: medal === 'gold' }];
      if (dash?.gate) all.push({ id: `${ID}.next`, kind: 'goal', at: dash.gate.at, name: `Hoop ${dash.next + 1}`, rim: true, over: null }); o.marks(all);
    };
    const race = (): void => {
      const d = new Dash(COURSE, saved, visit.earner, o.clock); let rest = 0, still = 0, stops = false, was = { ...start };
      const playing: Playing = {
        hands: 'all', stop() { place.setDraft(ID, null); clock.hide(); dash = null; hoops.show(null); leads(null); look.next(null); marks(); },
        tick(dt) {
          if (stops || d.left) return 'lost'; if (d.over) { rest += dt; return rest > REST ? 'done' : 'on'; }
          const at = game.hero.pos; still = Math.hypot(at.x - was.x, at.y - was.y, at.z - was.z) < 0.4 ? still + dt : 0; if (!still) was = { ...at };
          const came = d.tick(dt, at); if (came) { game.sound(d.over ? 'gong' : came === 'miss' ? 'dry_fire' : 'bell'); miss = came === 'miss' ? 2 : 0; if (d.over) o.soon(); }
          miss = Math.max(0, miss - dt); return 'on';
        },
        use: () => (still > STILL && !d.over ? { at: game.hero.pos, word: d.going ? 'Stop or start again' : 'Leave the race', press: () => (d.going ? o.menu((shut) => ({ id: ID, title: COURSE.name, back: shut, rows: () => [{ act: 'Go on', main: true, do: shut }, { act: 'Start again', do: () => { again = true; stops = true; shut(); } }, { act: 'Leave the race', do: () => { stops = true; shut(); } }] })) : void (stops = true)) } : null),
      };
      let again = false;
      if (!o.plays(playing, () => { if (d.over) result(d.over, d); else if (again) race(); })) return;
      dash = d; shown = -1; place.setDraft(ID, AIR); game.put({ at: start, facing: COURSE.facing }); clock.begins(d); marks();
    };
    const result = (r: DashEnd, d: Dash): void => {
      if (r.xp || r.coins) haul.gives({ xp: r.xp, coins: r.coins }, 'race');
      if (r.fresh.includes('gold')) haul.finds({ id: visit.gear.next++, base: 'roof-boots', grade: 1, level: visit.earner.person.level }, game.hero.pos);
      const next = nextOf(COURSE, r.time), rows: Row[] = [{ text: `${secs(r.time)} seconds. ${r.medal ? `${NAMES[r.medal]} medal.` : 'No medal this time.'}` }];
      rows.push({ text: r.was === null ? 'Your first time on this course.' : r.best ? `A new best: ${secs(r.was - r.time)} s faster than before.` : `Your best is ${secs(r.was)} s.`, quiet: true });
      if (next) rows.push({ text: `${NAMES[next.medal]} needs ${secs(next.time)} s.`, quiet: true }); if (d.missed) rows.push({ text: `${d.missed === 1 ? 'One hoop' : `${d.missed} hoops`} missed: ${d.missed * MISS} s of your time.`, quiet: true }); if (r.coins) rows.push({ text: `You win ${r.coins} coins.`, quiet: true }); if (r.fresh.includes('gold')) rows.push({ text: 'You win a pair of roof boots.', quiet: true });
      o.menu((shut) => ({ id: ID, title: COURSE.name, back: shut, rows: () => [...rows, { act: 'Race again', main: true, do: () => { shut(); race(); } }, { act: 'Leave', do: shut }] })); marks();
    };
    marks(); o.offers([{ id: ID, at: start, reach: 2.2, word: 'Roof race', press: race }]);
    return {
      draw(dt) {
        hoops.draw(dt); look.draw(dt); const d = dash; if (!d) return; if (d.next !== shown) { shown = d.next; hoops.show(d.next); const by = d.over ? null : BY[d.next] ?? null; leads(by); look.next(by); marks(); }
        const cap = press('grapple', o.input.device === 'touch' ? 'touch' : o.input.device === 'gamepad' ? 'gamepad' : 'desktop', settings.keys).caps.join(' '); clock.draw(d, miss > 0 ? `Missed a hoop: +${MISS} s` : null, `Hook up to the green lantern: ${cap}`);
      },
      end() { hoops.stop(); clock.stop(); leads(null); dropLook(look.group); },
    };
  },
} satisfies Part;
