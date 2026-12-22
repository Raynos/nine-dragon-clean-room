// The rig of the tests on moving things: a cable car on a long line, a deck on its roof, a fight and its guards.
import { Fight } from '../../src/combat/fight';
import { Rides } from '../../src/core/rides';
import { cableLine, CABLE_CAR, WayBack } from '../../src/move/cars';
import { Climber } from '../../src/move/climber';
import { clip, Deck, DeckFight, GUARDS } from '../../src/move/deck';
import { Guards } from '../../src/move/guards';
import { Ring } from '../combat/ring';
import { floor, yard } from './hands';

/** a line 700 m long and 60 m up, with a bend in it; he stands on the roof */
export async function car(o: { phone?: boolean; guards?: number; level?: number; hero?: number; sway?: boolean; seed?: number } = {}) {
  const place = await yard([floor(0, 500)]);
  const spec = cableLine('cable', [{ x: 0, y: 60, z: -350 }, { x: 0, y: 60, z: 0 }, { x: 120, y: 70, z: 330 }], [{ id: 'a', at: { x: 0, y: 60, z: -340 } }, { id: 'b', at: { x: 118, y: 0, z: 0 } }]);
  // (its far stop: on the line, wherever that is)
  const l = Math.hypot(120, 10, 330), k = (l - 12) / l; spec.stops[1].at = { x: 120 * k, y: 60 + 10 * k, z: 330 * k };
  if (o.sway === false) delete spec.sway;
  const rides = new Rides(place.phys, [spec]), ride = rides.rides[0], deck = new Deck(ride, 0, CABLE_CAR.roof);
  const at = deck.point(0, -4), hero = new Climber(place, { ...at, y: at.y + 0.05 }, 0); hero.umbrella = false;
  let all: DeckFight, back: WayBack;
  const fight = new Fight({ level: o.hero ?? 4, seed: o.seed ?? 3, hero, place, nav: deck, aboard: () => all.aboard, moved: () => { const t = rides.tick(hero); ring.look.yaw += t; if (ring.bot) ring.bot.look.yaw += t; all.moved(); back.tick(); } });
  all = new DeckFight(fight, deck); back = new WayBack(hero, rides.rides);
  const ring: Ring = new Ring(fight);
  ring.run(0.3);
  const guards = new Guards(fight, { kinds: Array.from({ length: o.guards ?? 20 }, (_, i) => GUARDS[i % GUARDS.length]), level: o.level ?? 2, phone: !!o.phone, nav: deck,
    doors: () => [-6.4, 6.4].flatMap((z) => [-1.6, 0, 1.6].map((x) => deck.point(x, z))), each: (f, n) => { f.falls = 'his'; if (n % 2) f.line = clip(deck, f.pos); } });
  ride.send('b');
  return { place, ride, rides, deck, hero, fight, ring, guards, back };
}
