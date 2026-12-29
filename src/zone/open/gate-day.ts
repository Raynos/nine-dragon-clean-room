import type { Offer, Part } from '../open';
import { take, turn, type Ticket, type Work } from '../neighbourhood/work';
import { buns, head, stops } from '../neighbourhood/dragon-gate/orders';
import { Day, setGate } from '../neighbourhood/dragon-gate/day';

export default {
  id: 'gate-day', places: ['city'],
  begin(o) {
    if (o.inside) return;
    const { scene } = o.game, day = new Day(o), now = () => o.visit.city.clock.now;
    setGate(scene, day);
    let live = true, shown = '', wait = 0;
    function prompt(work: Work, t: Ticket, at: typeof stops.turn, word: string, action: () => number): Offer {
      const act = (index: number) => {
        if (!live || !o.calm || !o.near(at, 2.25) || !o.game.hero.grounded) return;
        const result = take(day.life, work, t, index, now());
        if (!result) return;
        o.game.sound(result.changed ? 'quest_step' : 'table_tap', at);
        o.mmo.note({ type: 'say', text: result.reply });
        if (result.changed) { o.soon(); clear(); }
      };
      return { id: work.id + '/' + t.occurrence + '/' + t.step, word, at, reach: 2.12, press() {
        if (t.step !== 'pole') return act(action());
        if (!live || !o.calm || !o.near(at, 2.25)) return;
        o.menu(shut => ({ id: 'gate/pace', title: head.name, back: shut, rows: () => [
          { text: '“You take the short end. I’ll lower his jaw. Watch the shadow on the screen.”' },
          ...t.acts.map((a, i) => ({ act: a.label, do: () => { shut(); act(i); } })),
          { act: 'Rest him on the trestles', do: shut },
        ] }));
      } };
    }
    function clear(): void {
      if (shown) o.offers([]);
      shown = '';
    }
    function next(): Offer | null {
      const q = day.carry;
      if (o.near(stops.pole, 5) || o.near(stops.turn, 5)) {
        const t = turn(day.life, head, now());
        if (t?.manual && q.ready) {
          if (t.step === 'pole') return prompt(head, t, stops.pole, t.word, () => 0);
          if (q.atDoor) return prompt(head, t, stops.turn, q.clear ? 'Turn now' : 'Turn together', () => q.clear ? 1 : 0);
        }
      }
      if (o.near(stops.fruit, 5)) {
        const t = turn(day.life, buns, now());
        if (t?.manual) return prompt(buns, t, stops.fruit, day.crowded ? 'Squeeze through' : 'Cross in the gap', () => day.crowded ? 1 : 0);
      }
      return null;
    }
    return {
      tick(dt: number) {
        if (!o.near(stops.hall, 85)) { clear(); return; }
        day.update(dt);
        wait -= dt;
        if (!day.carry.atDoor && wait > 0) return;
        wait = .12;
        const a = next();
        if (!a) return clear();
        if (a.id + a.word !== shown) { shown = a.id + a.word; o.offers([a]); }
      },
      end() { live = false; clear(); setGate(scene); },
    };
  },
} satisfies Part;
