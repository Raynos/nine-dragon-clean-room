import { stands, weather } from '../../city/now';
import type { Offer } from '../../open';
import type { Scenery } from '../scenery';
import { settle, take, turn, type Ticket, type Work } from '../work';
import { counter } from './counter';
import { canRub, closed, HINGE, linesUp, MAP, opened, pinFits, shift, taken } from './fitter';
import { addresses, district, stops, type Site } from './stops';
import { door, letter, parcel, rubbing, work } from './workshop';

export const rain = () => (weather()?.now ?? 0) > .3;
export const tryFor = 4.4;
const reach = (site: Site) => site === 'stair' || site === 'arc' ? .608 :
  site === 'crate' ? .74 : site === 'pin' ? 1.18 : site === 'brass' ? 1.24 : 1.72;

export function hands(street: Scenery) {
  const { life, o: { visit } } = street, owner = counter(visit);
  if (!owner) return;
  const o = owner;
  const { game, mmo } = o;
  const say = (text: string) => mmo.note({ type: 'say', text });
  let live = true, due = 0, key = '';
  const clear = () => live && counter(visit) === o && o.calm && !taken(visit.quests);
  const here = (site: Site) => game.hero.grounded && Math.abs(game.hero.pos.y - stops[site].y) < .35
    && o.near(stops[site], reach(site)) && stands(district(site)) && (site !== 'wash' || stands(district('chute')));
  const now = () => visit.city.clock.now;
  const working = () => clear() && !closed(visit.hour);

  function mistake(w: Work, t: Ticket, site: Site) {
    if (w === parcel && site !== t.at) return 'The corners don’t meet. ' + t.hint;
    const age = now() - (life.read(t.id)?.updated ?? now());
    if (w === door && t.step === 'pin') {
      if (age < tryFor) return 'Give him room to turn. The tray has to get all the way round first.';
      if (!pinFits(age - tryFor, rain())) return 'A tap on the shoulder. Wait for one brass line across the pin.';
    }
    if (w === letter && t.step === 'slide' && !linesUp(age, 0, rain()))
      return 'The button caught on one side. Let the tongue swing to the middle.';
    if (w === rubbing && t.step === 'wash' && !canRub(now(), visit.hour, rain()))
      return 'A wet corner. Try again as the sheets part.';
  }

  function order(w: Work, t: Ticket, site: Site): Offer {
    const wrong = site !== t.at;
    function act(index: number) {
      if (!working() || !here(site)) return;
      const miss = mistake(w, t, site);
      if (miss) { say(miss); game.sound('table_tap', stops[site]); return; }
      const result = take(life, w, t, index, now());
      if (!result?.changed) return;
      say(result.reply);
      game.sound('quest_step', stops[site]);
      if (settle(life, w, kind => o.haul.gives(visit.earner.errand(kind), w.name, w.id))
          && mmo.followed === w.id) mmo.follows?.(null);
      o.soon();
      due = 0;
      refresh(now());
    }
    return {
      id: [w.id, t.occurrence, t.step, site].join('/'), at: stops[site], reach: reach(site), waits: 6,
      word: wrong ? 'Check the fold' : t.word, hold: wrong ? undefined : t.hold, shut: false,
      press() {
        if (!working() || !here(site)) return;
        if (t.started && t.acts.length === 1) return act(0);
        o.menu(shut => ({
          id: w.id, title: w.name, back: shut,
          rows: () => [
            { text: t.hint },
            ...t.acts.map((a, i) => ({ act: a.label, note: a.note, hold: a.hold, do: () => { shut(); act(i); } })),
            { act: 'Leave it for now', do: shut },
          ],
        }));
      },
    };
  }

  function refresh(time: number) {
    if (!live || time < due) return;
    due = time + .12;
    const options: Offer[] = [];
    if (clear() && game.hero.grounded) {
      // An accepted rubbing gets the child's attention before a new
      // delivery there. Never make two buttons fight for the same place.
      const used = new Set<Site>();
      const add = (w: Work, t: Ticket, site: Site) => {
        if (!used.has(site) && here(site)) { used.add(site); options.push(order(w, t, site)); }
      };
      if (!closed(visit.hour)) {
        for (const w of work) {
          const t = turn(life, w, time);
          if (!t || (w === parcel && !t.started && life.read(MAP)?.step === 'finger')) continue;
          if (w === parcel && t.step === 'carry') for (const a of addresses) add(w, t, a);
          else add(w, t, t.at as Site);
        }
      }
      function mark(site: Site, word: string, line: string) {
        if (!used.has(site) && here(site)) options.push({
          id: 'hinge/' + site + '/' + word, at: stops[site], word, reach: reach(site), waits: 6, shut: false,
          press() { if (clear() && here(site) && (site !== 'brass' || opened(visit.quests))) say(line); },
        });
      }
      const fitted = life.read(HINGE)?.choice;
      if (fitted === 'table') mark('table', 'Read the spare chart', 'A ring of tea round the last train. On the back, a seat plan in the Station Road checker’s neat hand.');
      if (fitted === 'shelf') mark('shelf', 'Count Saan’s parcels', 'Three cords where Saan used to walk three trips. A bun wrapper tucked neatly behind the pin.');
      if (life.read(MAP)?.result) mark('wash', 'Unfold the rubbing', 'Take the east stair up one gallery. Come back two bays. Look low against the wall behind the stall.');
      else if (!closed(visit.hour)) {
        const when = shift(visit.hour);
        if (when === 'early') mark('wash', 'Look into Yan-yi’s tub', 'A new bar of soap in an old stocking. A blue hem letting out the last of the night’s dust.');
        if (when === 'day') mark('wash', 'Count the bars', 'One white bar out. One blue bar in. Yan-yi trades with the window washer one bay east.');
        if (when === 'late') mark('wash', 'Follow the line', 'Yan-yi works hand over hand. Behind the blue, three bright pins show on the back of the mail arch.');
      }
      if (opened(visit.quests) && (fitted || life.read(MAP)?.result))
        mark('brass', 'Read the fitter’s hand', 'Two shallow cuts and one deep. The same little step in the brass. The pin comes out from below.');
      if (closed(visit.hour)) mark('bench', 'Read the working hours', 'Six in the morning until nine at night. A curl of wood caught in the hinge.');
    }
    const fresh = options.map(a => a.id).join('|');
    // Open measures holds by offer identity. A moving chute must not
    // restart a held stroke with every sampling of the street.
    if (fresh !== key) { key = fresh; o.offers(options); }
  }
  street.each(refresh);
  street.onEnd(() => { live = false; if (counter(visit) === o) o.offers([]); });
}
