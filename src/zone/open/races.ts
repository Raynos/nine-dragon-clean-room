// The races of a place (Ground.races): up by the hook, under the umbrella through the hoops, over the roofs, against the clock. Three medals, his best
// time and its splits in the save; the first gold throws a fine thing before his feet. Which course, posts and prize is the place's own data.
import type { Playing } from '../../../pages/one/types';
import type { Place } from '../../core/place';
import { press } from '../../core/sheet';
import { settings } from '../../ui/settings';
import { Dash, medalOf, MISS, nextOf, type DashEnd } from '../../life/dash';
import { DashClock, secs } from '../../life/dash-clock';
import { Hoops, type HoopAt } from '../../life/hoops';
import { HEAVY, Pole } from '../../life/porter';
import { PoleLook } from '../../life/porter-look';
import type { Row } from '../../menu/data';
import type { Mark } from '../../mmo/state';
import { dropLook, leads, putUp, raceLook, type RaceAt } from '../../life/race-posts';
import { BASES } from '../../game/items';
import type { Offer, Part, Running, Zone } from '../open';
import racesPart from '../parts/races';

/** with a load on his shoulder: from further off and higher up, so that both baskets are in the picture */
const SHOT = { boom: 1.35, tilt: 0.1, rise: 0.25 } as const;
/** what he carries, while he does */
interface Carried { pole: Pole; look: PoleLook | null; ends(): void }
const NAMES = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze' } as const, WIDE = 1.35;
/** s that the finish stays in the picture before the result is shown */
const REST = 1.3;
/** s on the same spot before the button for giving up comes */
const STILL = 2;
/** what one sees of its gates: one that he flies through hangs on wires, all others stand on their floor */
export const hoopsOf = ({ course, stands }: Pick<RaceAt, 'course' | 'stands'>): HoopAt[] => course.gates.map((g) => (g.flown ? { at: g.at, yaw: g.yaw, wide: g.wide ?? WIDE * 1.3, wire: 4.6 } : { at: g.at, yaw: g.yaw, wide: g.wide ?? WIDE, foot: g.at.y - stands }));
/** the line under the clock before he starts: the way up, if there is a post for it */
export const before = (r: Pick<RaceAt, 'load' | 'posts'>, device: string): string => (r.load ? 'There and back. Go easy round the turns' : !r.posts.length ? 'The clock starts when you move' : device === 'touch' ? 'Press the hook button to reach the green lantern' : `Hook up to the green lantern: ${press('grapple', device === 'gamepad' ? 'gamepad' : 'desktop', settings.keys).caps.join(' ')}`);
/** `shows`: its pins, each time they change */
function runs(o: Zone, r: RaceAt, shows: (id: string, pins: readonly Mark[]) => void): Required<Omit<Running, 'tick' | 'shot' | 'early'>> & { offer: Offer } {
  const { course: COURSE, stands: STANDS, prize } = r, ID = `race ${COURSE.id}`;
  const { game, visit, mmo, haul } = o, saved = visit.file.hero.get(racesPart), clock = new DashClock(), start = COURSE.start, place = o.fight.place as Place, look = raceLook(r); putUp(place, r); game.scene.add(look.group);
  const hoops = new Hoops(hoopsOf(r), r.ahead ?? (r.load ? 2 : Infinity)); game.scene.add(hoops.group); hoops.show(null);
  let dash: Dash | null = null, shown = -1, blows = 0, /** s that a missed hoop is still said, or what fell out */ miss = 0, said = '', carried: Carried | null = null;
  // (a fight and a race don't go together: he needs his enemies' names and health in the picture)
  const deaf = o.fight.on((e) => { if (e.type === 'hit' || e.type === 'hurt') blows++; });
  const off = (why: string): 'lost' => { mmo.note({ type: 'say', text: why }); return 'lost'; };
  const marks = (): void => {
    const best = saved.best[COURSE.id], medal = medalOf(COURSE, best), all: Mark[] = [{ id: ID, kind: 'activity', at: start, name: medal ? `${COURSE.name}: ${NAMES[medal]}, ${secs(best!)} s` : COURSE.name, done: medal === 'gold' }];
    if (dash?.gate) all.push({ id: `${ID}.next`, kind: 'goal', at: dash.gate.at, name: `Hoop ${dash.next + 1}`, rim: true, over: null }); shows(ID, all);
  };
  /** the pole on his shoulder: his hands are full, and he is as slow as its weight makes him (src/kit/carry.ts) */
  const takes = (load: NonNullable<RaceAt['load']>): Carried => {
    const pole = new Pole(load), { hero } = game, armed = game.armed; let gone = false; hero.corner = { how: 'corner', alone: true, heavy: HEAVY, tired: 0 }; game.armed = false; document.body.classList.add('carrying');
    const c: Carried = { pole, look: null, ends() { gone = true; document.body.classList.remove('carrying'); hero.corner = null; game.armed = armed; c.look?.stop(); } }; void PoleLook.open(pole).then((l) => { if (gone) l.stop(); else { c.look = l; game.scene.add(l.group); } }); return c;
  };
  /** the pole of the race that was run last */ let last: Pole | null = null;
  const race = (): void => {
    const d = new Dash(COURSE, saved, visit.earner, o.clock); let rest = 0, still = 0, stops = false, was = { ...start };
    const playing: Playing = {
      hands: 'all', ...(r.load && { shot: SHOT }), stop() { place.setDraft(ID, null); clock.hide(); dash = null; hoops.show(null); leads(r, null); look.next(null); carried?.ends(); carried = null; marks(); },
      tick(dt) {
        if (stops) return 'lost'; if (d.left) return off('Too long without a hoop. The race is off.'); if (blows && !d.over) return off('You are in a fight. The race is off.'); if (d.over) { rest += dt; return rest > REST ? 'done' : 'on'; }
        const at = game.hero.pos; still = Math.hypot(at.x - was.x, at.y - was.y, at.z - was.z) < 0.4 ? still + dt : 0; if (!still) was = { ...at };
        const came = d.tick(dt, at); if (came) { game.sound(d.over ? 'gong' : came === 'miss' ? 'dry_fire' : 'bell'); miss = came === 'miss' ? 2 : 0; said = `Missed a hoop: +${MISS} s`; if (d.over) o.soon(); }
        const fell = carried && !d.over ? carried.pole.tick(dt, at, game.hero.facing) : 0; if (fell && d.going) { const { lost, word } = carried!.pole.load; d.t += fell * lost; miss = 2; said = `${word} fell out: +${fell * lost} s`; game.sound('dry_fire'); }
        miss = Math.max(0, miss - dt); return 'on';
      },
      use: () => (still > STILL && !d.over ? { at: game.hero.pos, word: d.going ? 'Stop or start again' : 'Leave the race', press: () => (d.going ? o.menu((shut) => ({ id: ID, title: COURSE.name, back: shut, rows: () => [{ act: 'Go on', main: true, do: shut }, { act: 'Start again', do: () => { again = true; stops = true; shut(); } }, { act: 'Leave the race', do: () => { stops = true; shut(); } }] })) : void (stops = true)) } : null),
    };
    let again = false;
    if (!o.plays(playing, () => { if (d.over) result(d.over, d); else if (again) race(); })) return;
    dash = d; shown = -1; blows = 0; miss = 0; last = null; place.setDraft(ID, r.air ?? null); game.put({ at: start, facing: COURSE.facing }); if (r.load) { carried = takes(r.load); last = carried.pole; } clock.begins(d); marks();
  };
  const result = (r: DashEnd, d: Dash): void => {
    if (r.xp || r.coins) haul.gives({ xp: r.xp, coins: r.coins }, 'race');
    if (r.fresh.includes('gold')) haul.finds({ id: visit.gear.next++, base: prize, grade: 1, level: visit.earner.person.level }, game.hero.pos);
    const next = nextOf(COURSE, r.time), rows: Row[] = [{ text: `${secs(r.time)} seconds. ${r.medal ? `${NAMES[r.medal]} medal.` : 'No medal this time.'}` }];
    rows.push({ text: r.was === null ? 'Your first time on this course.' : r.best ? `A new best: ${secs(r.was - r.time)} s faster than before.` : `Your best is ${secs(r.was)} s.`, quiet: true });
    if (next) rows.push({ text: `${NAMES[next.medal]} needs ${secs(next.time)} s.`, quiet: true }); if (d.missed) rows.push({ text: `${d.missed === 1 ? 'One hoop' : `${d.missed} hoops`} missed: ${d.missed * MISS} s of your time.`, quiet: true }); if (last) { const all = last.load.each * 2, out = all - last.left; rows.push({ text: out ? `${last.load.word}: ${last.left} of ${all} left. That cost ${out * last.load.lost} s.` : `${last.load.word}: all ${all} left.`, quiet: true }); } if (r.coins) rows.push({ text: `You win ${r.coins} coins.`, quiet: true }); if (r.fresh.includes('gold')) rows.push({ text: `You win: ${BASES[prize].name}.`, quiet: true });
    o.menu((shut) => ({ id: ID, title: COURSE.name, back: shut, rows: () => [...rows, { act: 'Race again', main: true, do: () => { shut(); race(); } }, { act: 'Leave', do: shut }] })); marks();
  };
  marks();
  return {
    offer: { id: ID, at: start, reach: 2.2, waits: 6, word: COURSE.name, press: race },
    draw(dt) {
      hoops.draw(dt); look.draw(dt); const d = dash; if (!d) return; if (d.next !== shown) { shown = d.next; hoops.show(d.next); const by = d.over ? null : r.by[d.next] ?? null; leads(r, by); look.next(by); marks(); }
      if (carried?.look) { const { pos, vel, facing } = game.hero; carried.look.draw(dt, game.him, pos, facing, Math.hypot(vel.x, vel.z)); }
      const { device } = o.input, by = before(r, device); clock.draw(d, miss > 0 ? said : null, by, carried ? `${carried.pole.load.word} ${carried.pole.left} of ${carried.pole.load.each * 2}` : '');
    },
    end() { deaf(); hoops.stop(); clock.stop(); leads(r, null); dropLook(look.group); },
  };
}
export default {
  id: 'races',
  begin(o) {
    const { races } = o.ground; if (!races?.length) return; const pins = new Map<string, readonly Mark[]>(), shows = (id: string, all: readonly Mark[]): void => { pins.set(id, all); o.marks([...pins.values()].flat()); };
    const all = races.map((r) => runs(o, r, shows)); let full: boolean | null = null;
    // (nobody races with a door on his back)
    const offers = (): void => { const now = o.game.hero.people.length > 0; if (now !== full) { full = now; o.offers(now ? [] : all.map((x) => x.offer)); } }; offers();
    return { draw(dt) { offers(); for (const x of all) x.draw(dt); }, end() { for (const x of all) x.end(); } };
  },
} satisfies Part;
