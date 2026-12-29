import type { Part } from '../open';
import { streetLife } from '../street-life';
import { workshop } from '../neighbourhood/meal-rail/workshop';
import { stops } from '../../districts/meal-rail/site';
import { comes } from '../comes';
import type { LineView } from '../neighbourhood/meal-rail/view';

export default {
  id: 'meal-rail', places: ['city'],
  begin(o) {
    if (o.inside) return;
    const life = streetLife(o.visit), show = workshop(o, life);
    const table = { x: -179.6, y: 250.918, z: -2.2 };
    let view: LineView | null = null, loading = false, over = false, cool = 0;
    function stands(): void {
      const bridge = o.near(stops.brake, 64), kitchen = o.near(table, 21);
      if (!bridge && !kitchen) {
        if (view && !o.near(stops.brake, 82) && !o.near(table, 39)) { view.stop(); view = null; }
        return;
      }
      if (view || loading) return;
      loading = true;
      void comes(() => import('../neighbourhood/meal-rail/view')).then(({ LineView }) => {
        if (over) return;
        view = new LineView(o, life, table);
        return view.ready();
      }).catch((e: unknown) => console.warn('Meal rail display:', e)).finally(() => { loading = false; });
    }
    stands();
    return {
      tick(dt) {
        show();
        cool -= dt;
        if (cool <= 0) { stands(); cool = .43; }
        view?.tick();
      },
      early() { view?.draw(0); },
      draw(dt) { view?.draw(dt); },
      end() { over = true; view?.stop(); view = null; o.offers([]); },
    };
  },
} satisfies Part;
