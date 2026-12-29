// The gleam on the chain is a unit of measurement. At the far end the
// keeper's hand, the answering line and its flag read a common clock.
import cityHours from '../../../../story/city-hours.json';
import type { Live } from '../../../crowd/view';
import { ROAD } from '../../../districts/engine-row/where';
import { BLUE, INK, IRON, JADE, MILK, SILK, WOOD } from '../../../districts/meal-rail/kit';
import type { Shape, V3 } from '../../../look/parts/shape';
import { BRASS, plain, wire } from '../../../look/things/make';
import { brings } from '../../people';
import { visitRoute } from '../residents';
import type { Scenery } from '../scenery';
import { GAPS, LINKS } from './orders';
import { guests, stops } from './places';

const row = 'engine-row', polished = plain([.96, .65, .162], { wet: .94 });
const at = { x: -223.31, y: ROAD + 1.48, z: stops.links.z };
function link(s: Shape, x: number, z: number): void {
  const ring = (i: number): V3 => [x + .046 * Math.sin(i * Math.PI / 6), .094 * Math.cos(i * Math.PI / 6), z];
  s.tube(Array.from({ length: 13 }, (_, i) => ring(i)), .016, polished, 6);
}

function chain(street: Scenery): void {
  const m = .14;
  street.add(row, at, s => {
    s.box([-.711, -.261, -.028], [.711, .264, .044], BLUE, { bevel: .016 });
    for (const x of [-.663, .663]) {
      s.box([x - .025, -.98, -.053], [x + .025, .437, 0], IRON);
      s.tube([[x, -.453, -.063], [x, -.453, .067]], .044, BRASS, 6);
    }
    for (const y of [-.149, .145]) s.tube([[-.734, y, .072], [.73, y, .072]], .015, MILK, 5, true);
    s.tube([[-.71, 0, .09], [.71, 0, .09]], .014, INK, 6);
    for (let i = -4; i <= 4; i++) {
      const x = i * m;
      s.tube([[x, -.197, .066], [x, -.128, .083]], .018, MILK, 5);
      if (i && Math.abs(i) !== 2 && i !== 1) link(s, x, .112);
    }
    // A matching measure, carried up to the rope stall.
    wire(s, [-.695, .307, 0], [.661, .378, .006], .108, .012, SILK);
  }, { face: -90, range: 24 });
  street.add(row, at, s => {
    link(s, 0, .125);
    s.tube([[0, .082, .126], [0, .227, .126]], .013, BRASS, 6);
    s.tube([[-.057, .227, .126], [.057, .227, .126]], .025, SILK, 6, true);
  }, { face: -90, range: 22, change(g) {
    const hand = street.hand(LINKS), q = street.life.read(LINKS);
    const fingers = q?.result || q?.step === 'tug' ? 2 : hand ? hand.value + 1 : 4;
    g.position.z = at.z + (fingers / 2 - 1) * m;
  } });
  street.add(row, { x: -228.63, y: ROAD + 1.54, z: stops.order.z }, s => {
    s.box([-.291, -.41, -.29], [.294, .41, .026], WOOD, { bevel: .019 });
    for (const x of [-.219, .219]) {
      s.box([x - .041, -1.54, -.182], [x + .041, -.403, -.1], JADE);
      s.tube([[x, -1.526, -.336], [x, -1.526, .1]], .04, IRON, 6, true);
    }
    s.tube([[-.226, -1.177, -.136], [.226, -.726, -.136]], .027, WOOD, 6);
    for (const x of [-.19, 0, .19]) {
      s.tube([[x, .37, 0], [x, .351, .142], [x, -.26, .132]], .013, MILK, 6);
      link(s, x, .141);
      for (const y of [-.259, -.117, .12]) s.tube([[x, y - .019, .131], [x, y + .019, .131]], .026, SILK, 5);
    }
  }, { face: 90, range: 20 });
}

export function keeperHour(hour: number): 'watch' | 'meal' | 'mend' | 'away' {
  return hour < 5 || hour >= 22 ? 'away' : hour < 12 ? 'watch' : hour < 15 ? 'meal' : 'mend';
}
const line = { ...guests.fung, x: guests.fung.x + .536 };
export function gesture(time: number): 'up' | 'grips' | 'push' | 'fold' {
  const t = time % 8;
  return t < 2.15 ? 'up' : t < 4.12 ? 'grips' : t < 5.45 ? 'push' : 'fold';
}

function signals(street: Scenery): void {
  const { visit } = street.o;
  const clock = (time: number) => {
    const q = street.life.read(LINKS);
    return q?.result ? time - q.updated : time;
  };
  // Fung's deck and the street share one gate. Lai takes the same signal
  // line when the gate opens, even in a profile where that story lives elsewhere.
  const path = [{ at: guests.fung, wait: 8, pose: 'up' as const, facing: Math.PI / 2 }];
  const arrives = (_: number, hour: number) => keeperHour(hour) !== 'away';
  const regular = visitRoute({ id: 'keeper-fung', voice: 'tiles', coat: [.32, .108, .036], pace: .7, path, arrives });
  const relief = visitRoute({ id: 'keeper-lai', voice: 'porter', coat: [.066, .197, .274], pace: .74, path, arrives });
  const lunch = ['bowl', 'sticks'] as const;
  const here: Live[] = [];
  street.onEnd(brings(street.o.game.scene, {
    box: { min: line, max: line }, on: row, mute: true, wakes: 21,
    now() {
      const { hour } = visit, time = visit.city.clock.now;
      here.length = 0;
      const keeper = visit.quests.behind(cityHours.bothHands) ? relief : regular;
      const person = keeper(time, hour);
      if (!person) return here;
      const shift = keeperHour(hour), check = gesture(clock(time));
      person.pose = check !== 'fold' ? check : shift === 'watch' ? 'shades' : shift === 'meal' ? 'bowl' : 'over';
      if (person.pose === 'bowl') person.holds = lunch;
      here.push(person);
      return here;
    },
  }));
  for (const [n, home] of [line, { x: -223.145, y: ROAD + .037, z: stops.knot.z }].entries()) {
    street.add(row, home, s => {
      // Leave a full swing in front of the post at Six.
      const z = n ? -.016 : -.184;
      s.box([-.044, -.03, z - .041], [.042, 2.39, z + .04], JADE);
      s.box([-.12, -.05, z - .117], [.12, .039, z + .117], IRON, { bevel: .009 });
      for (const y of [.56, 1.31, 1.58, 2.21]) s.tube([[0, y, z - .078], [0, y, .05]], .044, BRASS, 7, true);
      s.tube([[-.24, 2.23, .046], [.24, 2.23, .046]], .023, BRASS, 6, true);
    }, { face: -90 });
    // The handle follows the stock two-handed grip from 40 to 60 cm
    // ahead of the keeper. Both cords swing from a fixed brass axle.
    street.add(row, { x: home.x - .046, y: home.y + 2.23, z: home.z }, s => {
      for (const z of [-.212, .212]) s.tube([[0, 0, z], [-.071, -1.268, z]], .012, MILK, 5);
      s.tube([[-.071, -1.268, -.27], [-.071, -1.268, .27]], .023, BRASS, 6, true);
    }, { range: 22, change(g, time, hour) {
      if (n) {
        const q = street.life.read(LINKS);
        g.rotation.z = q?.result ? -.18 * Math.max(0, 1 - (time - q.updated) * 1.85) : 0;
      } else {
        const t = clock(time) % 8;
        g.rotation.z = keeperHour(hour) === 'away' ? 0 : .147 * Math.max(0, Math.min(1, (t - 3.98) / .24, (5.58 - t) / .24));
      }
    } }).name = n ? 'tug handle' : 'reply handle';
    street.add(row, home, s => {
      s.box([-.166, -.006, .052], [.7, .351, .071], SILK);
      for (const x of [.057, .491]) s.box([x, -.012, .048], [x + .067, .354, .079], MILK);
      s.tube([[-.19, .348, .066], [.776, .348, .066]], .018, BRASS, 6);
    }, { face: -90, range: 32, change(g, time) {
      const t = (clock(time) + n * .55) % 8, reply = Math.max(0, Math.sin((t - 4.12) * Math.PI * 3));
      g.position.y = home.y + 1.39 + .601 * Math.min(1, t, 8 - t) - (t > 4.12 && t < 5.45 ? .185 * reply : 0);
      g.rotation.z = .07 * Math.sin(t * 4.5);
    } });
  }
  street.add(row, { ...line, y: line.y + 1.3 }, s => {
    s.tube([[0, -.328, .12], [.088, -.291, .116], [.18, -.334, .118]], .014, SILK, 6);
    s.box([.105, -.579, .09], [.24, -.334, .153], JADE, { bevel: .027 });
    s.box([.079, -.47, .103], [.174, -.382, .164], JADE, { bevel: .024 });
    s.box([.099, -.354, .081], [.246, -.313, .16], MILK);
  }, { face: -90, range: 16, change: (_, __, hour) => keeperHour(hour) === 'away' });
  const sign = { ...line, y: line.y + 1.31 };
  street.add(row, sign, s => {
    s.box([-.18, -.166, .045], [.184, .166, .073], BLUE);
    s.tube([[-.116, -.091, .085], [.003, .142, .085], [.014, -.111, .085]], .018, MILK, 5);
  }, { face: -90, change: () => street.life.read('street-record/runaway')?.result === 'won' }).name = 'saved mast';
  street.add(row, sign, s => {
    s.quad([-.16, .132, .084], [.169, .132, .084], [.123, -.135, .084], [-.026, -.06, .084], BLUE);
    s.quad([-.026, -.06, .084], [.123, -.135, .084], [.169, .132, .084], [-.16, .132, .084], BLUE);
    for (let i = 0; i < 4; i++) {
      const x = -.06 + i * .037;
      s.tube([[x, -.034, .084], [x + .009, -.193 + .053 * (i % 3), .091]], .012, MILK, 5);
    }
  }, { face: -90, change: () => {
    const q = street.life.read('street-record/runaway');
    return !!q?.result && q.result !== 'won' && !q.repaired;
  } }).name = 'torn pennant';
  street.add(row, sign, s => {
    for (const x of [-.02, .02]) s.tube([[x * 6, .194, .1], [x, .01, .111], [x * 6, -.194, .1]], .022, MILK, 6);
    for (const y of [-.032, .01, .052]) s.tube([[-.065, y, .141], [.065, y, .141]], .021, SILK, 6, true);
  }, { face: -90, change: () => !!street.life.read('street-record/runaway')?.repaired }).name = 'spliced sling';
}

function kite(street: Scenery): void {
  const high = { x: -222.01, y: ROAD + 4.15, z: -122.84 };
  const fitted = () => street.life.read(GAPS)?.choice === 'pair';
  street.add(row, high, s => {
    for (const z of [-9.6, 9.6]) s.tube([[-1.17, -3.08, z], [-1.17, -.7, z], [0, .04, z]], .031, IRON, 6);
    wire(s, [0, .04, -9.6], [0, .04, 9.6], .513, .013, BRASS, 24);
  }, { change: fitted });
  street.add(row, high, s => {
    const tip: V3 = [0, 1.19, -.226], tail: V3 = [0, .033, .112], centre: V3 = [0, .761, .077];
    for (const side of [-1, 1]) {
      const wing: V3 = [side * .603, .687, .013];
      s.quad(tail, wing, tip, centre, SILK); s.quad(centre, tip, wing, tail, SILK);
      s.tube([tail, wing, tip], .019, MILK, 5);
      s.tube([tail, [side * .121, -.296, -.217], [side * .131, -.176, -.696]], .028, BLUE, 6);
    }
    s.tube([tip, centre, tail, [0, -.312, 0]], .021, WOOD, 6);
    s.box([-.172, -.49, -.098], [.172, -.26, .098], MILK, { bevel: .018 });
    s.box([-.024, -.499, -.104], [.024, -.254, .103], SILK);
  }, { range: 36, change(g, t) {
    if (!fitted()) return false;
    const u = .5 + .481 * Math.sin(t * .428);
    g.position.z = high.z + (u - .5) * 19.2;
    g.position.y = high.y + .04 - .513 * Math.sin(u * Math.PI);
    g.rotation.z = .13 * Math.sin(t * 2);
    g.rotation.y = Math.PI / 2 + .31 * Math.cos(t * .428);
  } }).name = 'delivery kite';
}

export function signal(street: Scenery): void { chain(street); signals(street); kite(street); }
