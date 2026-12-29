// Lost property belongs to the station. An errand moves one real case
// from rack to hand to counter. Every stop can be resumed after a save.
import { LEFT, NAME, reach, stops, within, type Shelf } from '../../districts/lost-luggage/casework';
import type { CaseView } from '../../districts/lost-luggage/case-view';
import { comes } from '../comes';
import type { Part, Zone } from '../open';
import { streetLife } from '../street-life';

const steps = {
  match: { at: stops.hall, text: 'Next shed • Match the two punches on the blue ticket' },
  bind: { at: stops.bind, text: 'First shed • Wrap the bare handle at the spool rack' },
  return: { at: stops.ticket, text: 'Outside • Put the mended case on the ticket shelf' },
};
const words = {
  ticket: 'Take the clipped ticket', double: 'Check the two punches', single: 'Check the single punch',
  bind: 'Wind the handle',
};
export function counter(o: Zone) {
  const life = streetLife(o.visit);
  let last = '', route = '', over = false;
  const tell = (text: string) => o.mmo.note({ type: 'say', text });
  function nearby(site: Shelf) {
    return o.calm && !o.film && !o.played && !(o.busy && o.step < 3) &&
      o.game.hero.grounded && within(o.game.hero.pos, site);
  }
  function show() {
    if (over) return;
    const entry = life.read(LEFT);
    const stage = entry?.result ? 'done' : entry?.step ?? 'new';
    const line = stage === 'match' || stage === 'bind' || stage === 'return' ? steps[stage] : undefined;
    if (stage !== route) {
      if (line || route) {
        o.tasks(line ? [{ id: LEFT, kind: 'side', name: NAME, at: line.at, lines: [{ text: line.text }] }] : []);
        o.marks(line ? [{ id: LEFT, kind: 'goal', at: line.at, name: NAME, over: null }] : []);
      }
      route = stage;
    }
    let site: Shelf | undefined;
    if (stage === 'match') site = nearby('single') ? 'single' : 'double';
    if (stage === 'new' || stage === 'return') site = 'ticket';
    if (stage === 'bind') site = 'bind';
    if (!site || !nearby(site)) {
      if (last) { o.offers([]); last = ''; }
      return;
    }
    const use = site, key = LEFT + '/' + stage + '/' + use;
    if (key === last) return;
    last = key;
    o.offers([{ id: key, at: stops[use], reach, waits: 3,
      word: stage === 'return' ? 'Leave the case for collection' : words[use],
      hold: use === 'bind' ? 1.2 : undefined,
      press() {
        if (over || key !== last || !nearby(use)) return;
        const current = life.read(LEFT);
        if (current?.result || (current?.step ?? 'new') !== stage) return;
        if (!current) {
          if (!life.start(LEFT, { occurrence: 1, step: 'match', where: 'recut' })) return;
          tell('“For my son on the early train.” Two holes, a blue stripe and a clipped right corner.');
          o.mmo.note({ type: 'task', what: 'new', name: NAME });
        } else if (use === 'single') {
          tell('One hole and the left corner gone. This orange case belongs to the baker.');
          o.game.sound('table_tap', stops[use]);
          return;
        } else if (use === 'double') {
          if (!life.advance(LEFT, 1, { step: 'bind', where: 'claim', load: 'blue' })) return;
          tell('The brass has cut through the wrapping. There’s twine inside the first shed.');
        } else if (use === 'bind') {
          if (!life.advance(LEFT, 1, { step: 'return', where: 'counter', load: 'mended' })) return;
          tell('The braid takes the weight. Leave the case on the shelf under the brass clip.');
        } else {
          if (!life.finish(LEFT, 1, { result: 'won', choice: 'bound' })) return;
          o.mmo.note({ type: 'task', what: 'done', name: NAME });
          tell('The porter slips the ticket under the strap. “Early train. I’ll see it on.”');
          if (o.mmo.followed === LEFT) o.mmo.follows?.(null);
        }
        o.game.sound(use === 'bind' ? 'table_tap' : 'hit_metal', stops[use]);
        o.soon();
        show();
      },
    }]);
  }
  return { show, end() {
    over = true;
    if (last) o.offers([]);
    if (route && route !== 'new') { o.tasks([]); o.marks([]); }
  } };
}

export default {
  id: 'left-luggage', places: ['city'],
  begin(o) {
    if (o.inside) return;
    const job = counter(o);
    let view: CaseView | undefined, over = false, waiting = false, delay = 0;
    function load() {
      if (view && !o.near(stops.ticket, 54)) { view.stop(); view = undefined; }
      if (waiting || view || !o.near(stops.ticket, 42)) return;
      waiting = true;
      void comes(() => import('../../districts/lost-luggage/case-view')).then(({ CaseView }) => {
        if (over || !o.near(stops.ticket, 54)) return;
        view = new CaseView(o);
        return view.ready();
      }).catch((e: unknown) => console.warn('Left luggage', e)).finally(() => { waiting = false; });
    }
    load();
    return {
      tick(dt) {
        job.show();
        delay -= dt;
        if (delay <= 0) { load(); delay = .28; }
      },
      draw() { view?.draw(); },
      end() { over = true; job.end(); view?.stop(); view = undefined; },
    };
  },
} satisfies Part;
