import type { Offer, Running, Zone } from '../../open';
import type { Life, Ticket, Work } from '../work';
import { take, turn } from '../work';
import { Descent } from './descent';
import { carry, nod } from './hands';
import { evening, trolley } from './jobs';
import { MINUTE, minute } from './minute';
import { kitchenPass } from './pass';
import { leg, Load } from './route';
import { glass, hasBag } from './secrets';
import { type Stop, stops } from './stops';

export function workshop(o: Zone, life: Life, open: () => boolean): Running {
  const { visit, game, mmo } = o;
  const now = () => visit.city.clock.now;
  const pass = kitchenPass(o, life);
  let last = '', over = false, look = 0;
  let stairs: Descent | undefined;
  const beside = (at: Stop) => game.hero.grounded && o.near(stops[at], 1.86) &&
    Math.abs(game.hero.pos.y - stops[at].y) < .68;

  function offer(work: Work, t: Ticket, key: string): Offer {
    const at = t.at as Stop, trip = leg(t);
    function act(index: number) {
      if (over || !o.calm || !open() || !beside(trip?.to ?? at)) return;
      if (t.step === 'take' && !evening(visit.hour)) return;
      const answer = take(life, work, t, index, now());
      if (!answer?.changed) return;
      if (work !== glass) game.sound(trip ? 'table_tap' : 'lever', game.hero.pos);
      mmo.note({ type: 'say', text: answer.reply });
      o.soon();
      look = 0;
    }
    return {
      id: key, at: stops[at], word: t.word, reach: 1.86, waits: 6,
      press() {
        if (over || last !== key || !o.calm || !open() || !beside(at)) return;
        const current = turn(life, work, now());
        if (current?.step !== t.step || current.occurrence !== t.occurrence) return;
        if (trip) {
          const load = new Load(trip, t.occurrence, life.read(MINUTE)?.choice === 'pad');
          let set = false;
          o.plays(carry(o, load, () => { set = true; }), (how) => {
            if (how !== 'done' || over) return;
            if (set) act(0);
            else if (o.calm) mmo.note({ type: 'say', text: 'Yau takes it back to the last stop. Pick up there when you’re ready.' });
          });
        } else if (work === glass) {
          if (hasBag(visit)) o.plays(nod(o), how => { if (how === 'done' && hasBag(visit)) act(0); });
        } else if (evening(visit.hour)) {
          o.menu(shut => ({
            id: work.id, title: work.name, back: shut,
            rows: () => [
              { text: t.hint },
              ...t.acts.map((a, i) => ({ act: a.label, note: a.note, do: () => { shut(); act(i); } })),
              { act: 'Leave the trolley', do: shut },
            ],
          }));
        }
      },
    };
  }

  // The bag predates the missing linen. Finding it first gives a way in.
  // The greeting has a different answer only after all three shadows.
  function pane(key: string, t: Ticket | null): Offer {
    return {
      id: key, at: stops.pane, word: t ? 'Look into the pane' : 'Greet the staff again', reach: 1.86, waits: 6,
      press() {
        if (over || last !== key || !o.calm || !open() || !beside('pane') || !hasBag(visit)) return;
        o.plays(nod(o), how => {
          if (how !== 'done' || over || !t || !o.calm || !beside('pane')) return;
          mmo.note({ type: 'say', text: t.started ? t.hint :
            'You bow a little too far. A waiter holds up a clipped corner of linen and points to the film reel on the Mill Roofs.' });
        });
      },
    };
  }

  function show(work: Work | undefined) {
    if (work && o.calm && open()) {
      if (work === trolley && !stairs && beside('return') && life.read(MINUTE)?.choice === 'pad') {
        const key = MINUTE + '/lesson';
        if (last !== key) {
          last = key;
          o.offers([{ id: key, word: 'Try Yau’s stair lesson', at: stops.return, reach: 1.86, waits: 6, press() {
            if (over || last !== key || stairs || !o.calm || !open() || !beside('return')) return;
            stairs = new Descent(visit);
            mmo.note({ type: 'say', text: 'Yau’s note. “Rest on all four brass treads, five steps apart. Stop again at the foot. Walk away to leave it.”' });
            look = 0;
          } }]);
        }
        return;
      }
      const q = turn(life, work, now());
      if (work === glass && beside('pane') && hasBag(visit) && q?.step !== 'nod') {
        const key = work.id + '/look/' + (q?.step ?? 'again');
        if (last !== key) { last = key; o.offers([pane(key, q)]); }
        return;
      }
      if (q?.manual && beside(q.at as Stop) &&
        (work !== glass || hasBag(visit)) && (q.started || evening(visit.hour))) {
        const key = work.id + '/' + q.occurrence + '/' + q.step;
        if (last !== key) { last = key; o.offers([offer(work, q, key)]); }
        return;
      }
    }
    if (last) { last = ''; o.offers([]); }
  }
  return {
    tick(dt) {
      pass.tick();
      if (stairs) {
        const h = game.hero;
        const result = o.calm && !h.dead ? stairs.walk(dt, h.pos, Math.hypot(h.vel.x, h.vel.z), h.grounded) : 'left';
        if (result === 'miss') mmo.note({ type: 'say', text: 'Go back to the raised strip of felt. Let your feet settle on the brass.' });
        if (result === 'quiet') game.sound('table_tap', h.pos);
        if (result === 'done') mmo.note({ type: 'say', text: 'Four rests and the landing. You can still hear the spout dripping behind you.' });
        if (result === 'left' || result === 'done') { stairs.end(); stairs = undefined; }
      }
      if ((look -= dt) > 0) return;
      const work = o.near(stops.gate, 23) ? minute : o.near(stops.lead, 43) ? trolley :
        o.near(stops.pane, 8) ? glass : undefined;
      show(work);
      look = work ? .15 : .7;
    },
    end() { over = true; stairs?.end(); pass.end(); o.offers([]); },
  };
}
