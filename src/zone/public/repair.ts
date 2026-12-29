// The water lock already has a physical chain, a pair of guards and its own handoff in The Well.
import { storyHolds, type Staged } from '../big';
import type { Zone } from '../open';
import { street } from '../people';
import { streetLife } from '../street-life';
import { eventKey, incidents, oldStop } from './sites';

export function oldRepair(o: Zone, id: 'on-the-cart' | 'one-tap', stage: Staged, mend: () => void): void {
  const life = streetLife(o.visit), key = 'mend/' + id;
  const rest = stage.rests.bind(stage), can = stage.can.bind(stage), end = stage.end.bind(stage);
  let showing = '', pending = false, generation = 0;
  stage.end = () => { ++generation; showing = ''; end(); };
  stage.can = () => !pending && can();
  stage.rests = (dt, been) => {
    rest(dt, been);
    const s = life.read(eventKey(id)), job = life.read(key), n = s?.occurrence ?? 1;
    const how = been?.how, active = !!(s && !s.result);
    pending = !!(job && job.occurrence === n && !job.result);
    const clear = (): void => {
      if (showing) { showing = ''; o.marks([]); o.offers([]); }
    };
    if (active || !how || how === 'won' || (how === 'lost' && id === 'one-tap') || s?.repaired
      || (job?.occurrence === n && job.result) || !o.calm || o.mmo.shop || storyHolds(o) || street.event) {
      clear(); return;
    }
    const label = how + '/' + n + '/' + pending;
    if (showing === label) return;
    showing = label;
    const own = ++generation, second = pending, { at, action, landmark } = oldStop(id, how, second);
    o.marks(second ? [{ id: key, name: landmark, at, kind: 'goal', rim: true }] : []);
    o.offers([{ id: key, at, word: action, waits:3, hold: 1.4, press() {
      const p = o.game.hero.pos, current = life.read(eventKey(id));
      if (own !== generation || showing !== label || !o.calm || o.mmo.shop || street.event || storyHolds(o)
        || current !== s || current?.repaired || (current && current.result !== how)
        || Math.hypot(at.x - p.x, at.y - p.y, at.z - p.z) > 2.3) return;
      if (!second) {
        const to = oldStop(id, how, true);
        if (!life.start(key, { occurrence: n, step: 'carry', where: to.landmark })) return;
        pending = true;
        o.mmo.note({ type: 'say', text: to.action + ' at ' + to.landmark.toLowerCase() + '.' });
      } else {
        if (!life.finish(key, n, { result: 'won' })) return;
        pending = false; mend();
        o.mmo.note({ type: 'say', text: incidents[id].result.won });
      }
      clear(); o.game.sound('lever', at); o.soon();
    } }]);
  };
}
