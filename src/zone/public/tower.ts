import cityHours from '../../../story/city-hours.json';
// The keepers' sling is city ground, independent of a loaded district, its event or a power branch.
import type { Vec } from '../../core/hook';
import { turn, type BoxCol } from '../../core/physics';
import { Ride, type RideSpec } from '../../core/rides';
import type { Running, Zone } from '../open';
import { streetLife } from '../street-life';
import { sling } from './tower-look';

// North of the boxed tree at −117.2, south of the basin at −121.1. Neither landing breaks the old rim.
export const spindle = { x: 126.7, z: -119.35 };
const half = .95, gate = spindle.x + half + .06;
const stops = [{ id: 'keepers-foot', y: 331.5, step: 128.56, floor: 330.08, count: 8 },
  { id: 'keepers-crown', y: 424.16, step: 133.05, floor: 422.9, count: 7 }];
const landings = stops.map(({ y }) => ({ ...spindle, y }));
const motor: RideSpec = {
  id: 'keepers-sling', kind: 'lift', handStart: true, corners: landings, speed: 8,
  stops: stops.map(({ id, y }, i) => ({ id, at: landings[i]!,
    gates: [{ x: gate, y: y + .84, z: spindle.z, hx: .04, hy: .84, hz: half }] })),
  car: { hx: half, hz: half, slide: .45, boxes: [
    { x: 0, y: -.09, z: 0, hx: half, hy: .09, hz: half },
    { x: 0, y: 2.13, z: 0, hx: half, hy: .05, hz: half },
    { x: .04 - half, y: .86, z: 0, hx: .04, hy: .86, hz: half },
    ...[-1, 1].map(sign => ({ x: 0, y: .86, z: sign * (half - .04), hx: half, hy: .86, hz: .04 })),
  ], doors: [{ x: half - .04, y: .86, z: 0, hx: .04, hy: .86, hz: half }] },
};

function bridge(): BoxCol[] {
  const floors: BoxCol[] = [];
  const run = (x0: number, x1: number, top: number) => {
    const hx = (x1 - x0) / 2, x = x0 + hx;
    floors.push({ x, hx, y: top - .105, hy: .105, z: spindle.z, hz: 1.06 });
    for (const side of [-1, 1]) floors.push({ x, hx, y: top + .55, hy: .55, z: spindle.z + side, hz: .06 });
  };
  for (const { y, step, floor, count } of stops) {
    run(gate - .035, step, y);
    for (let i = 0; i < count; ++i) run(step + i * .36, step + (i + 1) * .36, y - i * (y - floor) / count);
    // A running second jump clears a closed gate. Continue its head and both handrails
    // with the same one-way protection as the street. The car and ropes ignore these.
    floors.push({ x: gate, y: y + 5.01, z: spindle.z, hx: 1.09, hy: 2.99, hz: .055, rot: turn('y', -Math.PI / 2), edge: 1 });
    const end = step + count * .36, hx = (end - gate + .12) / 2;
    for (const side of [-1, 1] as const) {
      floors.push({ x: end - hx, y: floor + 5.08, z: spindle.z + side, hx, hy: 4.02, hz: .06, edge: side });
    }
  }
  return floors;
}

function hang(o: Zone): Running {
  const { game, fight: { phys } } = o;
  const steps = bridge(), walk = phys.addStatic(steps);
  const ride = new Ride(phys, motor);
  game.rides.rides.push(ride);
  const unlocked = () => o.visit.quests.done(cityHours.lastDay) || o.visit.quests.done(cityHours.bothHands);
  // Both stepped approaches guard the original rim even for an earlier visitor. A stranded climber
  // can always summon the car to the high landing and go down, but cannot skip the tower story.
  const available = () => unlocked() || game.hero.pos.y >= 418;
  ride.setShut(!available(), stops[1]!.id, false);
  const inside = (p: Vec): boolean => Math.abs(p.x - spindle.x) < .68 && Math.abs(p.z - spindle.z) < .78;
  const p = game.hero.pos;
  // If the city opens on the actual car, give it back its floor underfoot before its first tick.
  if (inside(p)) {
    const dy = p.y - stops[0]!.y;
    if (Math.abs(p.y - stops[1]!.y) < .12) ride.load({ ...ride.save(), at: stops[1]!.id });
    else if (dy > .12 && dy < ride.track.length) ride.place(dy, dy > ride.track.length / 2 ? 1 : 0);
  }
  const art = sling(game, ride, steps.filter(q => !q.edge), streetLife(o.visit).read('tale/well/bowl')?.choice === 'meal');
  let offered: number | null = null, moving = false;
  const ready = (): number | null => {
    if (ride.at === null || ride.to !== null || ride.aboard === null || !ride.gateOpen[ride.at] || !inside(game.hero.pos)) return null;
    if (ride.at === 0 && !unlocked()) return null;
    return Math.abs(landings[ride.at]!.y - game.hero.pos.y) < .13 ? 1 - ride.at : null;
  };
  return {
    tick() {
      if (ride.at === 0 && ride.to === null && ride.isOpen(1) !== available()) ride.setShut(!available(), stops[1]!.id, false);
      if (moving !== (ride.v > .02)) {
        moving = !moving;
        game.sound(moving ? 'lever' : 'hit_metal', ride.cars[0]!.pose);
      }
      const i = ready();
      if (i === offered) return;
      offered = i;
      if (i === null) { o.offers([]); return; }
      o.offers([{ id: motor.id, at: landings[1 - i]!, first: true, word: i ? 'Ride to the keepers’ winch' : 'Return to Tower Road',
        press() { if (ready() === i) ride.send(stops[i]!.id); } }]);
    },
    draw: art.draw,
    end() { o.offers([]); ride.retire(game.rides); phys.removeBody(walk); art.end(); },
  };
}

/** Never unload at a card boundary, during a call, or if a passenger leaves an event unresolved. */
export function gantry(o: Zone): Running {
  let current: Running | undefined, check = 0;
  return {
    tick(dt) {
      if ((check -= dt) <= 0 && o.game?.rides) {
        check = .5;
        const p = o.game.hero.pos, near = Math.hypot(p.x - spindle.x, p.z - spindle.z, Math.max(0, 325 - p.y, p.y - 430));
        if (current && near > 165) { current.end?.(); current = undefined; }
        else if (!current && near < 130) current = hang(o);
      }
      current?.tick?.(dt);
    },
    draw(dt) { current?.draw?.(dt); },
    end() { current?.end?.(); current = undefined; },
  };
}
