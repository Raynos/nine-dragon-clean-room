// Optional work under the river street. Only the last secured position
// persists. No inventory token, combat permission, timed failure or
// change to Fok's forty private windows comes with it.
import { NAME, SUMP, bay, reading, stations } from '../../districts/black-streets/sump';
import type { SumpView } from '../../districts/black-streets/sinker-view';
import { comes } from '../comes';
import type { Part, Zone } from '../open';
import { streetLife } from '../street-life';

const [lower, upper] = [stations[0]!, stations[1]!];
const rad = bay.turn * Math.PI / 180, sin = Math.sin(rad), cos = Math.cos(rad);
const step = (up: boolean) => up ? upper : lower;
function beside(o: Zone, up: boolean): boolean {
  const q = step(up);
  if (!o.near(q, 1.14) || !o.calm || o.film || o.played || o.busy && o.step < 3) return false;
  const h = o.game.hero, p = h.pos;
  return h.grounded && Math.abs(p.y - q.y) < .28 &&
    (p.x - q.x) * sin + (p.z - q.z) * cos > -.79;
}
export function handle(o: Zone) {
  const life = streetLife(o.visit);
  let last = '', route = '', over = false;
  function tell(text: string) { o.mmo.note({ type: 'say', text }); }
  function show(): void {
    if (over) return;
    const entry = life.read(SUMP), up = entry?.step === 'pin', target = entry?.progress ?? 0, done = !!entry?.result;
    const name = up ? 'Set the weight two floors up' : 'Release the sump two floors down';
    const next = done ? 'done' : entry ? entry.step : 'idle';
    // The door is a find. Only a player who takes the reading gets a
    // tracker line, and the pin stays on the exact destination floor.
    if (route !== next) {
      const active = !!entry && !done, at = step(up);
      if (active || route) {
        o.tasks(active ? [{ id: SUMP, kind: 'side', name: NAME, at,
          lines: [{ text: name + ' on mark ' + target }] }] : []);
        o.marks(active ? [{ id: SUMP, kind: 'goal', at, name: NAME, over: null }] : []);
      }
      route = next;
    }
    const here = beside(o, up);
    if (done || !here) {
      if (last) { o.offers([]); last = ''; }
      return;
    }
    const now = () => o.clock.now;
    const mark = reading(now(), up).catch;
    const key = [SUMP, next, mark].join('/');
    if (last === key) return;
    last = key;
    const word = !mark ? 'Wait for the notch' : !entry ? 'Read the float at ' + mark
      : (up ? 'Pin' : 'Release') + ' at ' + mark + ' • Need ' + target;
    o.offers([{ id: key, at: step(up), word, reach: 1.14, waits: 3, press() {
      if (over || key !== last || !beside(o, up)) return;
      const current = life.read(SUMP);
      if (current?.result || current?.step !== entry?.step) return;
      if (!mark || reading(now(), up).catch !== mark) {
        tell('Let the brass tooth settle in a notch.'); return;
      }
      if (!current) {
        if (!life.start(SUMP, { occurrence: 1, step: 'pin', where: 'upper', progress: mark })) return;
        tell('Mark ' + mark + '. Set the weight at the second oil lamp, two floors up.');
        o.mmo.note({ type: 'task', what: 'new', name: NAME });
      } else if (target !== mark) {
        tell('The tooth slipped. Wait for mark ' + target + ' to come round.');
        o.game.sound('table_tap', step(up)); return;
      } else if (up) {
        if (!life.advance(SUMP, 1, { step: 'drain', where: 'lower' })) return;
        tell('The weight holds. Return two floors down and lift the latch on ' + target + '.');
      } else {
        if (!life.finish(SUMP, 1, { result: 'won', choice: 'notch-' + target })) return;
        o.mmo.note({ type: 'task', what: 'done', name: NAME });
        tell('The float drops. A dry stripe of stone shows under both doors.');
        if (o.mmo.followed === SUMP) o.mmo.follows?.(null);
      }
      o.game.sound('hit_metal', step(up));
      o.soon();
      show();
    } }]);
  }
  return { show, end() {
    over = true;
    if (last) o.offers([]);
    if (route && route !== 'idle') { o.tasks([]); o.marks([]); }
  } };
}

export default {
  id: 'sinkers', places: ['city'],
  begin(o) {
    if (o.inside) return;
    const part = handle(o);
    let view: SumpView | undefined, over = false, busy = false, check = 0;
    function around() {
      if (view && !o.near(lower, 54)) { view.stop(); view = undefined; }
      if (busy || view || !o.near(lower, 42)) return;
      busy = true;
      void comes(() => import('../../districts/black-streets/sinker-view')).then(({ SumpView }) => {
        if (over || !o.near(lower, 54)) return;
        view = new SumpView(o);
        return view.ready();
      }).catch((e: unknown) => console.warn('Sump gauge', e)).finally(() => { busy = false; });
    }
    around();
    return {
      tick(dt) {
        part.show();
        check -= dt;
        if (check <= 0) { around(); check = .28; }
      },
      draw() { view?.draw(); },
      end() { over = true; part.end(); view?.stop(); view = undefined; },
    };
  },
} satisfies Part;
