import type { Playing } from '../../../pages/one/types';
import { grip, ID, landings, Sling } from '../../districts/meal-rail/car';
import { BOWL } from '../neighbourhood/meal-rail/orders';
import { streetLife } from '../street-life';
import type { Part, Zone } from '../open';

const SIT = .45;

/** Ground and both doors still belong to the live car. The player supplies power through
 * the same movement stick as on foot. There is no steering deadline or automatic retry. */
export function row(o: Zone, car: Sling): Playing {
  const { hero } = o.game, to = car.at === 0 ? 1 : 0;
  let sent = false, time = 0, home = 0;
  return {
    hands: 'none',
    get prompt() {
      if (!sent || home) return null;
      const lean = car.switchSide;
      return { press: 'walk' as const, text: lean ? (lean > 0 ? 'Lean right at the switch' : 'Lean left at the switch')
        : 'Forward to pump · back to brake · release to coast' };
    },
    tick(dt) {
      if (car.aboard === null || hero.dead || o.game.rides.get(ID) !== car) return 'done';
      time += dt;
      if (!sent) {
        car.seated = Math.min(1, time / SIT);
        if (time < SIT) return 'on';
        if (!car.canSit(hero.pos) || !car.send(car.spec.stops[to].id)) return 'done';
        sent = true;
      }
      if (car.at === to) {
        home += dt;
        car.seated = Math.max(0, 1 - home / SIT);
        return home >= SIT ? 'done' : 'on';
      }
      const { x, y } = o.input.move;
      car.work(dt, x, y);
      return 'on';
    },
    body() {
      const w = car.seated, c = car.cars[0].pose, hand = grip(car.handle);
      const pos = {
        x: hero.pos.x + (c.x - hero.pos.x) * w,
        y: hero.pos.y + (c.y - hero.pos.y) * w,
        z: hero.pos.z + (c.z - .16 - hero.pos.z) * w,
      };
      return { pos, facing: hero.facing * (1 - w), grounded: true, carried: true, seat: .48,
        vel: { x: 0, y: 0, z: 0 }, mode: 'sit', armed: false, action: null, clip: null, blow: null,
        contact: { weight: w, steady: 1, tilt: car.lean * .152, bow: .11 + .17 * car.handle,
          right: { x: c.x + hand.x, y: c.y + hand.y, z: c.z + hand.z, curl: 1,
            palm: { fingers: [0, -.72, .694], back: [0, .694, .72] } } },
      };
    },
    stop() { car.release(); o.input.letGo(); },
  };
}

export default {
  id: 'ride-bowl-sling', places: ['city'],
  begin(o) {
    if (o.inside) return;
    const life = streetLife(o.visit);
    let shown = -1;
    function board(car: Sling): void {
      if (!o.calm || !car.canSit(o.game.hero.pos) || !o.game.hero.grounded) return;
      if (o.plays(row(o, car))) {
        o.game.sound('lever', car.cars[0].pose);
        o.offers([]); shown = -1;
      }
    }
    return {
      tick() {
        const car = o.game.rides?.get(ID);
        let want = -1;
        if (car instanceof Sling) {
          const open = life.read(BOWL)?.choice === 'meal';
          if (car.isOpen(0) !== open) car.setShut(!open, undefined, false);
          if (open && o.calm && car.canSit(o.game.hero.pos)) want = car.at!;
        }
        if (shown === want) return;
        shown = want;
        o.offers(want < 0 || !(car instanceof Sling) ? [] : [{
          id: 'sit-in-sling', at: landings[want], reach: .83, first: true,
          word: want === 0 ? 'Ride to the return wheel' : 'Ride to the kitchen walk',
          press: () => board(car),
        }]);
      },
      end() { o.offers([]); },
    };
  },
} satisfies Part;
