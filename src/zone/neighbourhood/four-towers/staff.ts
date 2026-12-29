import type { Vec } from '../../../core/hook';
import type { Live } from '../../../crowd/view';
import { A, LIFT, ROCK, Y } from '../../../districts/four-towers/plan';
import { FIRST } from '../../../districts/linen-walk/site';
import { bronze, china, iron, jade, trim } from '../../../districts/linen-walk/silk';
import type { Shape } from '../../../look/parts/shape';
import { BRASS, CHINA, INOX, PAPER, RED_WOOD, WOOD, bowl, can, turned } from '../../../look/things/make';
import { DAY } from '../../clock';
import jobs from '../../parts/jobs';
import { brings } from '../../people';
import { unlit } from '../../public/away';
import { visitors, visitRoute } from '../residents';
import type { Scenery } from '../scenery';
import { MINUTE } from './minute';
import { stops } from './stops';
import { court, FELT, GOLD, INDIGO, put, RED, road } from './tools';

export const BREAK = 60;
const CYCLE = DAY / 24;
const station = { x: 117.155, y: FIRST, z: stops.supper.z };
const chime = { x: 138, y: ROCK + 2, z: -139.36 };
const table = { x: 115.62, y: FIRST + .96, z: stops.supper.z };
const lower = { x: LIFT.x + .77, y: ROCK, z: LIFT.z };
const upper = { x: A.x, y: A.ball, z: A.z - 3.62 };
const seats = [-.872, -.008, .859];

// A separate service drum carries the kitchen trays every hour. The
// passenger-operated goods lift can also start the break. A visit to the
// counter or unloading the street must never start a second clock.
export function drum(time: number, last = -Infinity) {
  // Re-timing the lift replaces its old slot. Overlapping the old and new
  // intervals would give the cooks up to two minutes of continuous noise.
  const elapsed = (time - (Number.isFinite(last) && last <= time ? last : -11)) % CYCLE;
  const moving = elapsed < BREAK;
  const travel = (1 - Math.cos(Math.min(1, elapsed / BREAK) * 2 * Math.PI)) / 2;
  return { elapsed, moving, travel };
}

function staff(street: Scenery, moving: () => boolean): void {
  const coats = [[.134, .21, .172], [.477, .225, .092], [.124, .158, .238]] as const;
  const crew = seats.map((z, i) => {
    const sit = { x: 116.23, y: FIRST + .022, z: station.z + z };
    const cook = visitRoute({
      id: 'meal-break-' + i, pace: 1.06, coat: [...coats[i]!], voice: i ? 'bun' : 'porter',
      path: [{ at: sit, wait: 3, facing: Math.PI / 2, pose: 'eat' }], arrives: () => true,
    })(0, 0)!;
    return { ...cook, seat: .45, sit };
  });
  const here: Live[] = [];
  let old: number | undefined, sit = 0;
  street.onEnd(brings(street.o.game.scene, {
    on: court, box: { min: { x: 115.5, y: FIRST, z: station.z - 1 }, max: { x: 117, y: FIRST + 1.8, z: station.z + 1 } },
    wakes: 24, mute: true,
    now() {
      const t = street.o.visit.city.clock.now, pause = moving(), choice = street.life.read(MINUTE)?.choice;
      const dt = old === undefined ? Infinity : t - old;
      old = t;
      sit = pause ? Math.min(1, sit + dt / .45) : Math.max(0, sit - dt / .45);
      here.length = 0;
      for (const [i, q] of crew.entries()) {
        const laugh = choice && pause && (t + 2.3 * i) % 9 < 2.35;
        q.pos.x = q.sit.x + (choice === 'table' ? -.29 : .305) * (1 - sit);
        q.doing = pause ? 'sit' : 'stand';
        // Crowd specks use doing. The close rig and middle-distance clip
        // use job. Give all three distances the same seat.
        q.job = pause ? 'sit' : null;
        q.pose = pause ? laugh ? 'laughs' : 'eat' : i === 1 ? 'fold' : 'over';
        q.holds = pause && !laugh ? ['bowl', 'sticks'] : [];
        here.push(q);
      }
      return here;
    },
  }));
}

function leaves(street: Scenery) {
  const { o } = street;
  // He has his own mark and his own hours in the gallery. While that
  // appointment is live the checks on the street belong to Luk alone.
  for (const [from, to, x, y, z, facing, pose] of [
    [5, 6, 130.38, Y + .03, -124.08, -Math.PI / 2, 'over'],
    [9, 11, 135.29, 330.48, -147.68, Math.PI / 2, 'cup'],
    [15, 18, 134.92, Y + .03, -140.35, Math.PI / 2, 'listen'],
  ] as const) {
    visitors(street, road, [{
      id: 'yeung', pace: .79, coat: [.044, .066, .065], voice: 'shop',
      path: [{ at: { x, y, z }, wait: 12, facing, pose }],
      arrives: (_, hour) => hour >= from && hour < to && o.visit.headBack('yeung') > 0,
    }]);
  }
  const water = { x: 129.74, y: Y + .532, z: -122.61 };
  put(street, road, 'Net', water, s => {
    s.tube([[.643, .43, 0], [.185, .05, -.02]], .018, WOOD, 6);
    const rim = (k: number): [number, number, number] => [.178 * Math.cos(k * Math.PI / 6), .05, .178 * Math.sin(k * Math.PI / 6)];
    s.tube(Array.from({ length: 13 }, (_, i) => rim(i)), .012, BRASS, 5);
    for (let i = 0; i < 6; i++) s.tube([rim(i), [0, -.051, 0], rim(i + 6)], .006, FELT, 4);
  }, { change(g, t) { g.rotation.z = Math.sin(t * .843) * .072; } });
  put(street, road, 'Leaf', water, s => {
    s.tube([[-.079, .008, 0], [-.018, .005, -.003], [.089, .007, .019]], .019, GOLD, 4);
    s.tube([[-.069, .009, 0], [.113, .009, .021]], .006, bronze, 5);
  }, { change(g, t) {
    const u = t % 15;
    g.position.y = water.y + .058 + 1.703 * Math.max(0, 1 - u / 4);
    g.position.x = water.x - (u < 4 ? .262 * Math.sin(3.15 * u) : 0);
    g.rotation.y = Math.min(4, u) * 2.41;
    return u < 8;
  } });
}

function board(s: Shape): void {
  for (let i = 0; i < 4; i++) {
    const z = i * .14;
    s.box([-1.374, -.067, z], [1.374, 0, z + .138], i === 3 ? RED_WOOD : WOOD,
      { bevel: .008 });
  }
  for (const x of [-1.224, 0, 1.224]) {
    s.box([x - .046, -.128, -.016], [x + .046, -.06, .524], bronze);
    s.tube([[x, -.326, 0], [x, -.113, .465]], .027, BRASS, 5);
  }
}

function settings(s: Shape): void {
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * .412, z = i % 2 ? .372 : .292;
    bowl(s, [x, 0, z], .106, .08, CHINA, china, 8);
    can(s, [x, .065, z], .088, .004, i % 3 ? RED : GOLD, 8);
    for (const k of [-.017, .017]) {
      s.tube([[x + .118 + k, .004, z - .143], [x + .141 + k, .008, z + .095]], .008, BRASS, 4);
    }
  }
  turned(s, [-1.21, 0, .126], [[.058, 0], [.083, .091], [.057, .147], [.045, .172], [0, .177]], jade, 8);
  s.tube([[-1.262, .062, .126], [-1.34, .164, .117]], .022, jade, 6);
  // A spare pair at the end of the plank, tied with a scrap of apron.
  for (const k of [-.012, .012]) s.tube([[1.246 + k, .007, .175], [1.26 + k, .012, .456]], .008, WOOD, 4);
  s.box([1.224, .002, .27], [1.286, .025, .302], INDIGO);
}

function supper(street: Scenery, elapsed: () => number): void {
  const { life, o } = street;
  const feast = () => life.read(MINUTE)?.choice === 'table';
  const progress = () => {
    const order = life.read(MINUTE);
    return order?.choice === 'table' ? Math.min(1, (o.visit.city.clock.now - order.updated) / .77) : 0;
  };
  put(street, court, 'Kitchen seats', station, s => {
    for (const x of seats) {
      can(s, [x, 0, .925], .123, .036, trim, 7);
      can(s, [x, .035, .925], .039, .357, INOX, 6);
      can(s, [x, .393, .925], .188, .062, RED_WOOD, 8, GOLD);
    }
    for (const x of [-1.226, 0, 1.226]) s.box([x - .062, .302, -.018], [x + .062, .899, .047], jade, { top: BRASS });
    // At head height, a rack for six bowls. Each cup has worn a pale
    // ring into the wood. After the swap the rings are all that remain.
    s.box([-1.246, 1.816, -.031], [1.247, 1.868, .364], RED_WOOD, { top: WOOD, bevel: .008 });
    for (const x of [-1.134, -.397, .397, 1.134]) {
      s.tube([[x, 1.551, -.012], [x, 1.813, .252], [x, 1.813, 0]], .021, BRASS, 5);
    }
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * .412;
      turned(s, [x, 1.869, .206], [[.076, .001], [.065, .002]], PAPER, 9);
      s.box([x - .041, 1.821, .365], [x + .042, 1.861, .371], i % 2 ? GOLD : jade);
    }
  }, { face: -90 });
  put(street, court, 'Waiting bowls', station, s => {
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * .412;
      bowl(s, [x, 1.87, .206], .106, .08, CHINA, china, 9);
      turned(s, [x, 1.87, .206], [[.102, .068], [.109, .08]], i % 3 ? INDIGO : RED, 9);
    }
  }, { face: -90, change: () => !feast() || progress() < .5 });
  const hinge = { ...station, y: FIRST + .786 };
  put(street, court, 'Staff table', hinge, board, {
    face: -90, change(g) {
      g.rotation.order = 'YXZ';
      g.rotation.x = 1.477 * (1 - progress());
    },
  });
  put(street, court, 'Six places', hinge, settings, {
    face: -90, change: () => feast() && progress() > .98,
  });
  put(street, court, 'Clean sheets', station, s => {
    for (let i = 0; i < 5; i++) {
      const z = .944 - .013 * i, y = .468 + i * .075;
      s.box([1.328, y, z - .21], [1.836, y + .074, z + .186], i % 2 ? CHINA : PAPER, { bevel: .019 });
      s.box([1.526, y, z + .186], [1.592, y + .071, z + .191], i === 4 ? GOLD : INDIGO);
    }
  }, { face: -90, change(g) {
    const reel = o.visit.file.hero.get(jobs).paid['mill-roofs.reel'];
    const scale = reel === undefined ? 1 : .46;
    g.scale.y = scale;
    g.position.y = station.y + .468 * (1 - scale);
  } });
  put(street, court, 'Press stool', station, s => {
    s.box([1.273, .395, .684], [1.897, .46, 1.18], RED_WOOD, { top: BRASS });
    for (const x of [1.371, 1.802]) s.box([x - .048, 0, .731], [x + .048, .399, 1.114], bronze);
  }, { face: -90 });
  put(street, court, 'Service lift', station, s => {
    for (const x of [-1.88, -1.31]) {
      s.tube([[x, .122, .186], [x, 3.01, .186]], .021, INOX, 6);
      s.box([x - .049, .063, 0], [x + .049, .135, .216], bronze);
    }
    for (let i = 0; i < 8; i++) s.box([-1.97, .282 + i * .33, .011], [-1.86, .316 + i * .33, .154], i === 4 ? RED : BRASS);
    s.box([-1.993, 2.614, -.02], [-1.216, 2.749, .433], trim, { top: GOLD });
  }, { face: -90 });
  put(street, court, 'Service weight', station, s => {
    s.box([-1.906, .146, .12], [-1.293, .47, .254], iron, { top: GOLD, bevel: .017 });
    for (const i of [-1.821, -1.572, -1.354]) s.box([i - .027, .135, .251], [i + .028, .476, .27], bronze);
  }, { face: -90, change(g) {
    const p = Math.min(1, elapsed() / BREAK);
    g.position.y = station.y + (1 - Math.cos(2 * Math.PI * p));
  } });
}

function lampLine(street: Scenery) {
  let night = false;
  const points: Vec[] = [137.68, 139.02, 141.21].map(x => ({ x, y: ROCK + .026, z: -139.985 }));
  const path = points.map((at, j) => visitRoute({
    id: 'passage-lamp-' + j, coat: [.157, .143, .097], pace: .96, voice: 'porter',
    path: [{ at, facing: 0, wait: 9, pose: 'bag' }], arrives: () => true,
  })(0, 0)!);
  const min = points[0]!, max = points[2]!;
  street.onEnd(brings(street.o.game.scene, { on: road, box: { min, max }, wakes: 19, mute: true, now: () => night ? path : [] }));
  put(street, road, 'Lamp line', min, s => {
    for (const p of points) {
      const x = p.x - min.x + .24;
      s.tube([[x, .816, 0], [x, .772, .026], [x, .619, .026]], .012, BRASS, 5);
      can(s, [x, .42, .026], .079, .21, china, 7, BRASS);
      can(s, [x, .397, .026], .083, .035, trim, 7);
    }
  }, { range: 23, change() { night = unlit(street.o.visit); return night; } });
}

export function shift(street: Scenery): void {
  const { o } = street;
  let last = -Infinity, moving = false, elapsed = Infinity, was = 0, heard = -Infinity;
  street.each(t => {
    const stop = o.near(lower, 1.77) ? 1 : o.near(upper, 1.77) ? 2 : 0;
    if (stop && was && stop !== was) last = t;
    was = stop;
    const meal = street.life.read(MINUTE);
    // The handle in the through room also engages the service lift.
    // The first meal can start while we are still reading the tickets.
    if (meal?.step === 'bench') last = Math.max(last, meal.updated);
    const turn = drum(t, meal?.result === 'won' ? Math.max(last, meal.updated) : last);
    const at = o.near(chime, 17) ? chime : o.near(table, 18) ? table : stop === 2 ? upper : stop === 1 ? lower : null;
    if (at && o.calm && !o.film) {
      if (turn.moving && !moving) o.game.sound('lift', at);
      if (turn.moving && meal?.result === 'won' && t - heard > 14) {
        o.game.sound('laughing', at);
        heard = t;
      }
    }
    moving = turn.moving;
    elapsed = turn.elapsed;
  });
  staff(street, () => moving);
  leaves(street);
  lampLine(street);
  supper(street, () => elapsed);
}
