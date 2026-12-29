import { stops } from '../../districts/engine-watch/site';
import { comes } from '../comes';
import { CLASP } from '../neighbourhood/engine-watch/orders';
import type { HatPin, WatchView } from '../neighbourhood/engine-watch/view';
import { workshop } from '../neighbourhood/engine-watch/workshop';
import type { Part } from '../open';
import { streetLife } from '../street-life';

// The pressure order runs on the city clock. Its moving parts are only loaded near the roof.
// The clasp has its own lifetime so a return to street level does not take it off his hat.
export default {
  id: 'engine-watch', places: ['city'],
  begin(o) {
    if (o.inside) return;
    const life = streetLife(o.visit), hands = workshop(o, life);
    let view: WatchView | undefined, badge: HatPin | undefined;
    let busy = false, over = false, check = 0;

    function around(): void {
      const near = o.near(stops.bench, 61);
      if (view && !o.near(stops.bench, 80)) { view.stop(); view = undefined; }
      const wear = !badge && !!life.read(CLASP)?.result;
      if (busy || ((!near || view) && !wear)) return;
      busy = true;
      void comes(() => import('../neighbourhood/engine-watch/view')).then(({ WatchView, HatPin }) => {
        if (over) return;
        if (wear) badge = new HatPin(o.game);
        if (near && !view) {
          view = new WatchView(o, life);
          return view.ready();
        }
      }).catch((e: unknown) => console.warn('Engine Row watch', e)).finally(() => { busy = false; });
    }

    around();
    return {
      tick(dt) {
        hands.show();
        check -= dt;
        if (check <= 0) { around(); check = .28; }
      },
      draw(dt) { view?.draw(dt); },
      end() {
        over = true;
        hands.stop();
        view?.stop();
        badge?.stop();
        badge = view = undefined;
      },
    };
  },
} satisfies Part;
