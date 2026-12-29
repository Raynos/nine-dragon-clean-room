// The stoker's key, pressure plates and cable clamp are all local to the roof. A player can
// leave at any detent. Neither the sound nor the camera is needed to read the next action.
import { stops } from '../../../districts/engine-watch/site';
import type { Offer, Zone } from '../../open';
import { settle, take, turn, type Life, type Ticket, type Work } from '../work';
import { notches, position, reading, tooth } from './line';
import { clasp, relay, RELAY } from './orders';

type Stop = keyof typeof stops;

function beside(o: Zone, at: Stop): boolean {
  const p = o.game.hero.pos, to = stops[at];
  if (!o.near(to, 1.24) || Math.abs(p.y - to.y) > .5 || !o.game.hero.grounded) return false;
  // Work the drum facing the post, with a foot on the strip of three levers.
  if (at === 'east' || at === 'west') return Math.abs(p.x - to.x) < 1.01 && Math.abs(p.z - to.z) < .52;
  return true;
}

export function workshop(o: Zone, life: Life) {
  const now = () => o.visit.city.clock.now;
  const tell = (text: string) => o.mmo.note({ type: 'say', text });
  let last = '', active = true;

  function offer(work: Work, t: Ticket, key: string): Offer {
    const site = t.at as Stop, at = stops[site], n = t.occurrence, count = reading(n);
    const dial = () => tooth(o.game.hero.pos.x, n);
    const receiving = t.step === 'receive';
    const ready = () => position(now(), life.read(RELAY)).arrived;
    const waiting = receiving && !ready(), foot = dial();
    const word = t.step === 'stamp' ? 'Stamp · ' + notches(foot) : waiting ? 'Watch the cable' : t.word;

    function act(): void {
      if (!active || !o.calm || !beside(o, site) || key !== last) return;
      const current = turn(life, work, now());
      if (current?.occurrence !== n || current.step !== t.step) return;
      if (receiving && (waiting || !ready())) { tell('Let the rope run out. The catch stays shut until the packet is down.'); return; }
      if (t.step === 'stamp') {
        if (foot !== dial()) return;
        if (foot !== count) {
          tell('The vent lifted ' + notches(count) + '. Step ' + (foot < count ? 'right' : 'left') + ' facing the drum.');
          o.game.sound('table_tap', at);
          return;
        }
      }
      const answer = take(life, work, t, 0, now());
      if (!answer?.changed) return;
      if (receiving) {
        settle(life, work, kind => o.haul.gives(o.visit.earner.errand(kind), work.name, work.id));
        if (o.mmo.followed === work.id) o.mmo.follows?.(null);
      }
      tell(t.step === 'vent' ? 'The whistle lifts ' + notches(count) + '. ' + answer.reply : answer.reply);
      o.game.sound(t.step === 'vent' ? 'firework_whistle' : t.step === 'stamp' ? 'hit_metal' : 'bell', at);
      o.soon();
      show();
    }
    return {
      id: key, at, reach: 1.25, word, hold: waiting ? undefined : t.hold,
      press() {
        if (!active || !o.calm || !beside(o, site) || key !== last) return;
        if (t.started) return act();
        o.menu(shut => ({
          id: work.id, title: work.name, back: shut,
          rows: () => [{ text: t.hint }, { act: t.acts[0].label, do: () => { shut(); act(); } },
            { act: 'Leave it for now', do: shut }],
        }));
      },
    };
  }

  function show(): void {
    if (!active) return;
    if (o.near(stops.bench, 26)) for (const work of [relay, clasp]) {
      const t = turn(life, work, now());
      if (!t || !beside(o, t.at as Stop)) continue;
      const state = t.step === 'stamp' ? tooth(o.game.hero.pos.x, t.occurrence)
        : t.step === 'receive' ? position(now(), life.read(RELAY)).arrived : '';
      const key = [work.id, t.occurrence, t.step, state].join('/');
      if (last !== key) {
        last = key;
        o.offers([offer(work, t, key)]);
      }
      return;
    }
    if (last) { last = ''; o.offers([]); }
  }
  return { show, stop() { active = false; o.offers([]); } };
}
