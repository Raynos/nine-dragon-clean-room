// The quest book follows the player between districts. These interactions
// have a short life, only on the ward landings where the hands are needed.
import type { Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import { nameOf } from '../../finds';
import type { Offer, Running, Zone } from '../../open';
import { streetLife } from '../../street-life';
import { settle, take, turn, type Ticket, type Work } from '../work';
import { darkWard, steady, steadyLight } from './breath';
import { bearing, carry, direction, wind } from './chair';
import { near, route, stops, type Leg, type Site } from './places';
import { bell, chair, eye, round } from './work';

const parcel = nameOf('white-wards', 'find', 'behind-pumps');
const clinic = [chair, round, bell, eye];

function look(o: Zone, at: Vec, to: Vec, what: string, done: () => void): Playing {
  let age = 0, facing = 0;
  const { hero, cam } = o.game;
  return {
    hands: 'walk', use: () => null,
    get prompt() { return { press: 'walk' as const, text: 'Look ' + direction(hero.pos, cam.yaw, to) + ' · ' + what + ' · step away to leave' }; },
    tick(dt) {
      age += dt;
      if (age > 30 || !hero.grounded || !near(hero.pos, at) || o.fight.fighting || darkWard(o.game.scene)) return 'done';
      facing = Math.abs(bearing(hero.pos, cam.yaw, to)) < .51 ? facing + dt : 0;
      if (facing < .47) return 'on';
      done();
      return 'done';
    },
    stop() { o.input.letGo(); },
  };
}

export function hands(o: Zone, line?: { start(): void; stop(done: boolean): void }): Running {
  const { visit, game, mmo } = o, life = streetLife(visit), h = game.hero;
  const now = () => visit.city.clock.now;
  const say = (text: string) => mmo.note({ type: 'say', text });
  const beside = (k: Site) => h.grounded && near(h.pos, stops[k], k === 'eye' ? .88 : 1.32);
  let active = true, wait = 0, current = '';
  const live = () => active && o.calm && !h.dead && !darkWard(game.scene);

  function press(work: Work, t: Ticket): void {
    if (!live() || !beside(t.at as Site)) return;
    let target = t.at as Site;
    const finish = () => {
      if (!live() || !beside(target)) return;
      const reply = take(life, work, t, 0, now());
      if (!reply?.changed) return;
      say(reply.reply);
      game.sound(work === bell ? 'bell' : 'quest_step', stops[target]);
      settle(life, work, kind => o.haul.gives(visit.earner.errand(kind), work.name, work.id));
      if (life.read(work.id)?.result && mmo.followed === work.id) mmo.follows?.(null);
      o.soon();
      refresh();
    };
    if (work === bell) {
      if (visit.won.finds.includes(parcel)) finish();
      else say('Follow the reversed seam between the pumps. Pick up the parcel first.');
      return;
    }
    let completed = false;
    const done = () => { completed = true; };
    let action: Playing;
    if (work === round || t.step === 'lift') {
      const destination = work === chair ? 'arch' : route(t.occurrence)[t.step === 'carry' ? 1 : 2];
      target = destination;
      action = carry(o, t.at as Leg, destination, done);
    } else if (t.step === 'wind') action = wind(o, done);
    else action = work === eye ? look(o, stops.eye, stops.patient, 'Towards the queue', done)
      : look(o, stops.arch, stops.patient, 'Down to the woman', done);
    const onLine = work === chair || work === round;
    const started = o.plays(action, how => {
      if (onLine) line?.stop(completed && how === 'done');
      if (how !== 'done' || !active) return;
      if (completed) finish();
      else if (work === round || t.step === 'lift') say('Oi-yan sets the empty chair back at the last landing.');
    });
    if (onLine && started) line?.start();
  }

  function refresh(): void {
    wait = .13;
    const offers: Offer[] = [];
    if (live()) {
      if (beside('lamp')) {
        const word = steady() ? 'Let the tubes breathe' : 'Keep the lights steady';
        offers.push({ id: 'wards/steady', word, at: stops.lamp, reach: 1.35, waits: 6, press() {
          if (!live() || !beside('lamp')) return;
          steadyLight(!steady());
          say(steady() ? 'Steady lights. The valves and the click still mark the breath.' : 'The light rises with the valves again.');
          refresh();
        } });
      }
      for (const work of clinic) {
        const receipt = life.read(work.id);
        if (!receipt || receipt.result || !work.turns[receipt.step]?.manual) continue;
        const t = turn(life, work, now());
        if (!t?.manual || !beside(t.at as Site)) continue;
        const found = work !== bell || visit.won.finds.includes(parcel);
        offers.push({ id: work.id + '/' + t.step + '/' + t.occurrence, at: stops[t.at as Site],
          word: found ? t.word : 'Read the tracks to the parcel', waits: 6, reach: 1.41,
          press: () => press(work, t) });
      }
    }
    const key = offers.map(p => p.id + '/' + p.word).join('|');
    if (current !== key) { current = key; o.offers(offers); }
  }

  refresh();
  return {
    tick(dt) { wait -= dt; if (wait <= 0 && active) refresh(); },
    end() { active = false; o.offers([]); },
  };
}
