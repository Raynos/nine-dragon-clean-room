// Two ticket clips, two public crossings and a shutter that shows the same
// flash the guards can see. Keep the marked wheel tracks between the rails.
import { FIRST, kitchens, linen, spans } from '../../../districts/linen-walk/site';
import { west } from '../../../districts/linen-walk/landings';
import { bronze, china, iron, jade, trim } from '../../../districts/linen-walk/silk';
import type { Shape } from '../../../look/parts/shape';
import { BRASS, CHINA, INOX, PAPER, RED_WOOD, WOOD, can, cloth } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { lesson, treads } from './descent';
import { grasp, held } from './hands';
import { evening, trolley as order, WHEELS } from './jobs';
import { MINUTE } from './minute';
import { flash, mirror } from './route';
import { stops, type Stop } from './stops';
import { court, cover, FELT, flag, foldSeat, GOLD, INDIGO, put, RED, wheels } from './tools';

function tickets(s: Shape): void {
  s.box([-.392, .812, -.012], [.392, 1.808, .065], jade, { top: BRASS, bevel: .016 });
  for (const y of [1.012, 1.37]) {
    s.box([-.335, y - .096, .063], [.335, y + .114, .084], trim);
    s.tube([[-.31, y, .117], [.31, y, .117]], .019, INOX, 5, true);
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * .096;
      s.box([x - .01, y + .119, .067], [x + .01, y + (i % 3 ? .161 : .254), .091], i === 3 ? china : GOLD);
    }
  }
  s.box([-.381, .773, 0], [.381, .84, .278], bronze, { top: BRASS });
  s.box([-.29, .841, .123], [-.026, .93, .247], FELT);
}

function desk(street: Scenery): void {
  const counter = { x: kitchens.at[0] + .06, z: stops.pantry.z + 1.59, y: FIRST };
  const press = { x: linen.at[0] - .055, z: stops.linen.z - 1.612, y: FIRST };
  put(street, court, 'Pantry check', counter, s => {
    tickets(s);
    s.at([-.267, 1.835, .076], -8, () => flag(s, 0, RED, 1));
  }, { face: 90 });
  put(street, court, 'Soup ticket', counter, s => {
    s.box([-.171, 1.296, .139], [.047, 1.422, .163], GOLD);
    can(s, [-.129, 1.426, .152], .026, .06, RED, 6);
  }, { face: 90, change: () => {
    const order = street.life.read(MINUTE);
    return !order || !!order.result || ['soup', 'door', 'basin', 'up', 'catch', 'down', 'ledger', 'road', 'ticket'].includes(order.step);
  } });
  put(street, court, 'Press', press, s => {
    tickets(s);
    s.at([-.22, 1.807, .068], 11, () => flag(s, 0, INDIGO, 2));
  }, { face: -90 });
  for (const k of [-1, 1]) put(street, court, 'Slot ' + k, press, s => {
    const y = k < 0 ? 1.37 : 1.012;
    s.box([-.11, y - .071, .14], [.11, y + .077, .18], k < 0 ? RED : INDIGO, { top: BRASS });
    for (let i = 0; i < (k < 0 ? 1 : 2); i++) {
      const x = i * .061 - .028;
      s.box([x - .017, y - .045, .179], [x + .017, y + .044, .194], china);
    }
  }, { face: -90, change(g) {
    const q = street.life.read(MINUTE), hand = street.hand(MINUTE);
    const t = q?.choice === 'table' ? 1 : q?.step === 'swap' && hand ? hand.fraction : 0;
    g.position.z = press.z + k * (.228 - .456 * t);
  } });
  put(street, court, 'Press lining', press, s => {
    s.tube([[.194, .897, .108], [.194, .897, .241], [.194, .796, .31], [.194, .366, .31]], .055, FELT, 6);
    s.box([.127, .317, .286], [.26, .38, .327], GOLD);
  }, { face: -90, change(g) {
    const q = street.life.read(MINUTE);
    const wrapped = q?.choice === 'pad', value = q?.step === 'brake' ? street.hand(MINUTE)?.value : undefined;
    g.position.y = press.y + (wrapped ? .266 : .133 * (3 - (value ?? 3)));
    return wrapped || q?.step === 'brake';
  } });
  // Yau's seat is bolted to the front rail. Only the other perches depend
  // on the binding of the wheels. Put them beside, never on, a tread.
  put(street, court, 'Yau shelf', { x: 125.774, y: FIRST, z: -182.61 }, foldSeat, { face: -90 });
  const places = [[128.06, -181.59, 0], [127.06, -213.69, 0], [98.95, -224.7, 90], [114.568, -203.77, 90]];
  for (const [x, z, face] of places) put(street, court, 'Landing perch', { x, y: FIRST, z }, foldSeat,
    { face, change: () => street.life.read(MINUTE)?.choice === 'pad' });
  for (const [i, p] of treads.slice(0, -1).entries()) {
    put(street, court, 'Felt tab ' + i, { ...p, x: p.x + .689, y: p.y + .11 }, s => {
      s.tube([[.071, 0, 0], [-.1, 0, 0]], .013, BRASS, 6);
      s.box([-.107, 0, -.017], [.028, .318, .017], FELT, { top: GOLD });
      for (let k = 0; k <= i; k++) {
        const y = .253 - .047 * k;
        s.box([-.093, y, -.02], [.013, y + .03, .02], china);
      }
    }, { change(g) {
      const run = lesson(street.o.visit);
      g.rotation.x = run?.next === i ? 0 : -1.248;
      return street.life.read(MINUTE)?.choice === 'pad';
    } });
  }
}

function crossing(street: Scenery): void {
  for (const [i, span] of spans.entries()) {
    const p = { x: 114.36, y: FIRST + span.level * 3.4, z: span.z + span.width / 2 - .02 };
    put(street, court, 'Apron line ' + i, p, s => {
      for (const x of [-3.978, 0]) {
        s.tube([[x, .12, 0], [x, 2.478, 0]], .03, jade, 6);
        can(s, [x, 2.448, 0], .05, .095, GOLD, 6);
      }
      // Fold the aprons over a low rod. A chest-high sheet hung above
      // the rail hid the entire supper table on the return approach.
      s.tube([[-3.98, 1.185, 0], [-2.075, 1.154, 0], [0, 1.185, 0]], .02, BRASS, 5);
      for (let k = 0; k < 4; k++) {
        const x = -3.53 + k * .78, y = 1.154 + .015 * Math.abs(x + 2.075);
        const paint = k === i ? INDIGO : k === 3 ? PAPER : CHINA;
        const drop = .486 + k * .082, hem = k === 3 ? RED : k === i ? CHINA : INDIGO;
        const side = (u: number, v: number, d: number): [number, number, number] =>
          [x + (u - .5) * .589 + .047 * (1 - v), y - (1 - v) * drop * (d < 0 ? .761 : 1),
            d * (.093 + (.056 - .032 * Math.cos(12 * u)) * (1 - v))];
        for (const d of [-1, 1]) {
          cloth(s, (u, v) => side(u, v, d), 6, 3, paint);
          cloth(s, (u, v) => {
            const [a, b, c] = side(u, .081 + .046 * v, d);
            return [a, b, c + d * .008];
          }, 6, 1, hem);
        }
        cloth(s, (u, v) => [x + (u - .5) * .589, y + .036 * Math.sin(Math.PI * v), (v - .5) * .186], 1, 4, paint);
        for (const t of [-.202, .202]) s.box([x + t - .016, y - .092, -.071], [x + t + .016, y + .034, .056], k === 3 ? RED : WOOD);
      }
    });
    if (i > 1) continue;
    const pin = { ...p, y: p.y + 1.68, z: p.z - .101 };
    const next = () => {
      const entry = street.life.read(WHEELS);
      return (entry?.occurrence ?? 0) + (!entry || entry.result ? 1 : 0);
    };
    put(street, court, 'Door mirror ' + i, pin, s => {
      s.tube([[0, 0, -.072], [0, 0, .102]], .233, bronze, 10, true);
      s.tube([[0, 0, -.113], [0, 0, -.064]], .208, INOX, 10, true);
      for (const x of [-.126, .126]) s.box([x - .011, -.152, -.122], [x + .013, .152, -.112], GOLD);
    }, { change(g, time) {
      const n = next();
      g.rotation.y = -.42 + mirror(time, n) * .715;
      return n % 2 === i;
    } });
    put(street, court, 'Mirror shutters ' + i, pin, s => {
      for (const k of [-1, 1]) {
        const x = k * .201;
        s.box([x - .061, -.172, -.145], [x + .061, .172, -.123], RED, { top: BRASS });
      }
      s.box([-.13, -.035, -.14], [.13, .035, -.123], china);
    }, { change(g, time) {
      const n = next();
      g.rotation.y = -.42 + mirror(time, n) * .715;
      return n % 2 === i && flash(time, n);
    } });
  }
}

// The apron on the bridge lost its ticket. The peg still has the red
// stitching. A moving jaw passes each notch at the same rate as the hand.
function runningLine(street: Scenery): void {
  const p = { x: west - .031, y: FIRST, z: stops.sills.z };
  put(street, court, 'Laundry line', p, s => {
    for (const x of [-.982, .982]) {
      s.tube([[x, .663, 0], [x, 1.887, 0]], .024, jade, 6);
      s.tube([[x, 1.563, -.009], [x, 1.563, .182]], .116, bronze, 9, true);
      s.tube([[x, 1.563, .179], [x, 1.563, .201]], .041, GOLD, 7, true);
      s.box([x - .081, .814, -.079], [x + .082, .995, .084], jade, { top: GOLD });
    }
    for (const y of [1.446, 1.684]) s.tube([[-.984, y, .119], [.984, y, .119]], .014, PAPER, 5);
    for (let i = 0; i < 3; i++) {
      const x = -.81 + .54 * i;
      if (i === 0) {
        s.tube([[x - .045, 1.689, .123], [x, 1.795, .112], [x + .045, 1.685, .121]], .025, WOOD, 5);
      } else {
        s.box([x - .116, 1.658, .07], [x + .117, 1.825, .151], i === 1 ? INDIGO : RED);
        for (let j = 0; j < i; j++) {
          const u = x - .046 * (i - 1) + .092 * j;
          s.box([u - .022, 1.706, .151], [u + .022, 1.83, .166], china);
        }
      }
    }
  }, { face: -90 });
  put(street, court, 'Laundry ticket', p, s => {
    s.box([.178, 1.181, .092], [.362, 1.424, .154], GOLD, { bevel: .009 });
    s.box([.224, 1.387, .085], [.313, 1.506, .167], RED_WOOD, { top: BRASS });
    cloth(s, (u, v) => [.21 + .12 * u - .074 * v, 1.28 - .313 * v, .167 + .016 * Math.sin(9 * u) + .048 * v], 5, 4, RED);
  }, { face: -90, change() {
    const q = street.life.read(MINUTE);
    return !q || !['press', 'brake', 'swap'].includes(q.step);
  } });
  put(street, court, 'Running jaw', p, s => {
    s.box([-.121, 1.414, .228], [.121, 1.545, .262], jade, { top: BRASS, bevel: .009 });
    for (const x of [-.095, .095]) {
      s.tube([[x, 1.351, .143], [x, 1.382, .231], [x, 1.607, .233]], .019, INOX, 6);
    }
    s.tube([[-.054, 1.53, .26], [0, 1.642, .26], [.054, 1.53, .26]], .017, china, 5);
  }, { face: -90, change(g, t) {
    const hand = street.life.read(MINUTE)?.step === 'peg' && street.hand(MINUTE);
    g.position.z = p.z + .81 * (hand ? hand.fraction * 2 - 1 : Math.sin(t * .572));
  } });
}

function trolley(street: Scenery): void {
  const ready = () => {
    const q = street.life.read(WHEELS);
    return !q || (!!q.result && evening(street.o.visit.hour) &&
      street.o.visit.city.clock.now >= q.updated + order.again!);
  };
  const stage = () => {
    const q = street.life.read(WHEELS), hauling = held(street.o.visit);
    if (hauling?.trip.load === 'cart') {
      const hero = street.o.game.hero;
      return grasp(hero.pos, hero.facing, hauling);
    }
    const stop = ready() ? stops.lead : stops[(q?.where ?? 'lead') as Stop] ?? stops.lead;
    const x = stop === stops.lead ? 125.43 : stop.x, z = stop === stops.lead ? stop.z : stop.z + .635;
    return { x, y: FIRST, z, face: Math.PI };
  };
  const change = (g: ReturnType<typeof put>) => {
    const frame = stage();
    g.position.set(frame.x, frame.y, frame.z);
    g.rotation.y = frame.face;
  };
  put(street, court, 'Trolley', stops.lead, wheels, { change, range: 47 });
  // One striped apron or two short cuffs. The mark over the correct
  // passage is visible from the rear walk. A piece stays on the brake.
  for (const [index, colour] of ['blue', 'white'].entries()) {
    const paper = index ? CHINA : INDIGO, edging = index ? INDIGO : CHINA;
    const place = index ? stops.pass : stops.fold;
    put(street, court, colour + ' return', { x: linen.at[0] + linen.depth + .082, z: place.z, y: FIRST }, s => {
      s.tube([[-.581, 2.611, -.156], [-.581, 2.611, .104], [.581, 2.611, .104], [.581, 2.611, -.156]], .022, BRASS, 6);
      for (const x of index ? [-.177, .177] : [0]) {
        const w = index ? .237 : .413;
        cloth(s, (u, v) => [x + (u - .5) * w, 2.61 - (index ? .217 : .372) * (1 - v),
          .106 + .026 * Math.sin(u * 9 + v)], 6, 2, paper);
        for (const side of [-1, 1]) {
          const a = x + side * w * .29;
          s.box([a - .021, 2.522, .071], [a + .021, 2.656, .15], edging);
        }
      }
    }, { face: 90, change: () => {
      const current = street.life.read(WHEELS);
      return ((current?.occurrence ?? 0) + Number(ready())) % 2 === 1 - index;
    } });
    put(street, court, colour + ' brake', place, s => {
      cloth(s, (u, v) => [(u - .5) * (index ? .171 : .348), .999 - (index ? .49 : .78) * Math.abs(v - .5),
        -.366 + .066 * Math.cos(v * Math.PI) + .016 * Math.sin(7 * u)], 5, 6, paper);
      s.tube([[-.065, .981, -.445], [.059, .981, -.445]], .018, edging, 5);
    }, { change(g) {
      if (ready() || street.life.read(WHEELS)?.choice !== colour) return false;
      change(g);
    } });
  }
  put(street, court, 'Trolley cloth', stops.lead, cover, { range: 47, change(g) {
    if (ready() || street.life.read(WHEELS)?.load !== 'wrapped') return false;
    change(g);
  } });
  put(street, court, 'Brake felt', stops.lead, s => {
    for (const x of [-.23, .23]) for (const z of [-.246, .247])
      s.tube([[x - .044, .102, z], [x + .044, .102, z]], .102, FELT, 9);
  }, { range: 47, change(g) {
    if (street.life.read(MINUTE)?.choice !== 'pad') return false;
    change(g);
  } });
  const roll = { x: 123.24, y: FIRST + 1.42, z: stops.drape.z };
  put(street, court, 'Spare covers', roll, s => {
    for (const x of [-.301, .301]) {
      s.tube([[x, .165, -.086], [x, .165, .17], [x, 0, .17]], .016, BRASS, 5);
    }
    s.tube([[-.347, 0, .17], [.347, 0, .17]], .023, GOLD, 6);
    s.tube([[-.259, 0, .17], [.259, 0, .17]], .136, INDIGO, 9);
  }, { face: 90 });
  put(street, court, 'Measuring cloth', roll, s => {
    cloth(s, (u, v) => [(u - .5) * .515, -.751 * v, .301 + .021 * Math.sin(u * 12)], 6, 3, INDIGO);
    s.box([-.27, -.756, .267], [.27, -.717, .34], WOOD, { top: CHINA });
  }, { face: 90, change(g) {
    const t = street.hand(WHEELS);
    g.scale.y = t ? .26 + t.fraction : .26;
  } });
}

export function kitchensAt(street: Scenery): void {
  desk(street);
  crossing(street);
  runningLine(street);
  trolley(street);
  const strip = { x: stops.cut.x, y: FIRST, z: stops.cut.z + .834 };
  put(street, court, 'Kitchen shutter', strip, s => {
    for (const x of [-.551, .551]) s.tube([[x, .831, 0], [x, 2.19, 0]], .032, bronze, 5);
    for (let j = 0; j < 6; j++) {
      const y = 1.836 - j * .143;
      s.box([-.539, y, -.05], [.536, y + .132, .021], iron, { top: BRASS });
    }
    s.tube([[-.517, 1.046, -.06], [.518, 1.046, -.06]], .039, RED_WOOD, 6);
  }, { change(g) {
    const turn = street.life.read(MINUTE);
    g.position.y = FIRST + (turn?.step === 'kitchen' ? (street.hand(MINUTE)?.value ?? 0) * .24 :
      turn && ['bench', 'line', 'press', 'brake', 'swap'].includes(turn.step) ? .534 : 0);
  } });
}
