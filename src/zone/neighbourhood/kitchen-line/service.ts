// One order on one loaded cord. The quest book owns the receipt. This part
// owns the hold, so its retirement never clears the other counters' offers.
import { reserved, trainAt, WINDOW, type KitchenRail } from '../../../districts/kitchen-line/empty-stop-rail';
import { lunchHours } from '../../../districts/kitchen-line/empty-stop-clock';
import type { Offer, Running, Zone } from '../../open';
import { streetLife } from '../../street-life';
import { settle, take, turn, type Ticket, type Work } from '../work';
import { cordAt, type Cord } from './cord';
import { mealFor, windows } from './jobs';
import { stops } from './places';
import { open, supper } from './supper';

interface Order { train: KitchenRail; tray: Cord; work: Work; ticket: Ticket; offer: Offer }
const here = stops.cord, reach = 1.64;
export function service(o: Zone): Running {
  const { game, visit, mmo } = o, { hero } = game, life = streetLife(visit);
  const close = lunchHours(hero, () => visit.hour);
  let active = true, elapsed = 0, held = false;
  let order: Order | undefined, departing: KitchenRail | undefined;
  const now = () => visit.city.clock.now;
  const clear = () => active && !hero.dead && hero.grounded && !reserved() && open() && o.near(here, reach);
  function current(q: Order): boolean {
    const entry = life.read(q.work.id);
    return order === q && clear() && trainAt(hero) === q.train && cordAt(hero) === q.tray &&
      entry?.step === 'pass' && entry.occurrence === q.ticket.occurrence && !entry.result;
  }

  function withdraw(): void {
    order?.train.release();
    departing?.release();
    order = departing = undefined;
    held = false;
    o.offers([]);
  }

  function finish(q: Order, missed: boolean): void {
    if (!current(q) || !o.calm) return;
    const change = take(life, q.work, q.ticket, missed ? 1 : 0, now());
    if (!change?.changed) return;
    // Even an early success gets the full stop. Leave room for the shutter.
    departing = q.train;
    order = undefined;
    o.offers([]);
    game.sound(missed ? 'lever' : 'bell', here);
    mmo.note({ type: 'say', text: change.reply });
    settle(life, q.work, kind => o.haul.gives(visit.earner.errand(kind), q.work.name, q.work.id));
    if (life.read(q.work.id)?.result && mmo.followed === q.work.id) mmo.follows?.(null);
    o.soon();
  }

  function pull(q: Order): void {
    if (held || !o.calm || !current(q) || q.train.signal('missed')) return;
    const play = q.tray.pull(o, q.train);
    held = o.plays(play, how => {
      held = false;
      if (!current(q)) return;
      if (how === 'lost') { withdraw(); return; }
      if (q.tray.served || q.tray.late) finish(q, q.tray.late);
    });
  }

  function call(train: KitchenRail, tray: Cord): void {
    for (const work of [supper, windows]) {
      if (life.read(work.id)?.step !== 'pass') continue;
      const ticket = turn(life, work, now());
      if (ticket?.step !== 'pass') continue;
      const window = work === windows ? mealFor(ticket.occurrence).window : WINDOW;
      if (!train.signal('call', window)) return;
      const offer: Offer = {
        id: work.id + '/cord', at: here, reach, waits: 6, hold: .18,
        word: 'Hold to raise the bowl · train coming', press: () => pull(q),
      };
      const q = order = { train, tray, work, ticket, offer };
      o.offers([offer]);
      game.sound('lever', here);
      return;
    }
  }

  return {
    tick(dt) {
      if (!active) return;
      const tray = cordAt(hero);
      if (tray?.up && !held) tray.lower(dt);
      if (departing) {
        if (trainAt(hero) !== departing || reserved() || departing.signal('missed')) withdraw();
        return;
      }
      if (order) {
        if (!current(order) || (!held && !o.calm)) { withdraw(); return; }
        if (held) return;
        if (order.train.signal('missed')) { finish(order, true); return; }
        if (order.train.signal('open')) order.offer.word = 'Window open · hold to pass the bowl';
        return;
      }
      if (!tray || (elapsed -= dt) > 0) return;
      elapsed = .32;
      if (!o.near(here, 5)) return;
      elapsed = .08;
      if (!o.calm || !clear()) return;
      const train = trainAt(hero);
      if (train) call(train, tray);
    },
    end() { active = false; close(); withdraw(); },
  };
}
