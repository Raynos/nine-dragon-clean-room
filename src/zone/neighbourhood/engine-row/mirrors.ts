// A spoke on Tam's sight and polished mirrors on the outside turns of the public stair.
// The Governor's rooms have no part in the climb. At the top the stoker owns the vent.
import cityHours from '../../../../story/city-hours.json';
import { BEAT, BLADES, STEP } from '../../../districts/engine-row/beat';
import { ENGINES } from '../../../districts/engine-row/where';
import { LOUVRES } from '../../../districts/engine-watch/site';
import { BLUE, IRON, MILK, SILK, WOOD } from '../../../districts/meal-rail/kit';
import { F1, WHEEL } from '../../../districts/wheel-makers/where';
import type { Shape, V3 } from '../../../look/parts/shape';
import { BRASS, plain, wire } from '../../../look/things/make';
import { RELAY } from '../engine-watch/orders';
import type { Scenery } from '../scenery';
import { SPOKE } from './orders';
import { stops } from './places';
import { hoop } from './yard';

const glass = plain([.72, .877, .956], { wet: 1 });
const gate = { x: WHEEL.x + .908, y: stops.hoop.y + 1.404, z: WHEEL.z + 1.754 };

function disk(s: Shape): void {
  hoop(s, .113, .033, BRASS);
  s.tube([[0, 0, -.025], [0, 0, .049]], .102, glass, 12, true);
  s.tube([[-.042, -.03, .054], [.02, .051, .054]], .01, MILK, 4);
}

function sight(street: Scenery): void {
  const seen = () => {
    const q = street.life.read(SPOKE);
    return !!q && q.step !== 'turn';
  };
  street.add('wheel-makers', gate, s => {
    hoop(s, .512, 0, BRASS, .024);
    hoop(s, .445, -.024, WOOD);
    s.tube([[0, -.52, 0], [0, -1.414, 0]], .041, IRON, 6);
    for (const x of [-.188, .188]) s.tube([[0, -.927, 0], [x, -1.411, -.078]], .029, BRASS, 6);
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * i / 4;
      s.tube([[0, 0, -.031], [.441 * Math.sin(a), .441 * Math.cos(a), -.031]], .013, WOOD, 5);
    }
    s.tube([[-.054, .616, 0], [0, .523, 0], [.054, .616, 0]], .021, SILK, 6);
  });
  street.add('wheel-makers', gate, s => {
    s.tube([[0, 0, .048], [0, .352, .048]], .028, SILK, 7);
    s.at([0, .341, .068], 0, () => disk(s));
  }, { range: 25, change(g, t) {
    const hand = street.hand(SPOKE);
    g.rotation.z = seen() ? 0 : hand ? (hand.value - 2) * Math.PI / 2 : t * .661;
  } });
  // A line of hand-polished targets. One, two and three red ties decode the turns.
  const targets = [
    ['rise', -186.911, -130.941, 0, 1], ['outside', -214.32, -130.53, 90, 2],
    ['high', -184.133, -125.824, -90, 3], ['top', -210.54, -125.52, 180, 4],
  ] as const;
  for (const [site, x, z, face, n] of targets) {
    const p = { x, y: stops[site].y + 1.312, z };
    const district = site === 'rise' ? 'wheel-makers' : 'last-roof';
    street.add(district, p, s => {
      s.tube([[0, -1.36, -.062], [0, .232, -.062]], .027, IRON, 6);
      for (let i = 0; i < n; i++) s.tube([[0, -.341 + i * .073, -.062], [0, -.39 + i * .073, -.062]], .044, SILK, 6);
      s.tube([[-.182, .163, -.028], [-.182, .251, -.025], [.181, .251, -.025], [.181, .163, -.028]], .025, BRASS, 6);
      hoop(s, .159, 0, BLUE, .024);
      disk(s);
    }, { face, range: 28 }).name = 'Tam reflector ' + site;
    street.add(district, p, s => {
      for (const x of [-.139, .139]) s.tube([[.021, .023, .071], [x, .138, .066]], .014, MILK, 5);
      s.tube([[0, .019, .071], [0, .44, .066]], .01, MILK, 5);
    }, { face, range: 26, change(g, t) {
      if (!seen()) return false;
      g.rotation.z = .32 * Math.sin(t * 2.35);
      g.scale.y = .72 + .41 * Math.cos(t * 3.12);
    } });
  }
}

// Tam makes each gauge like one of the ten-bladed wheels. A single red
// blade marks its phase. The polished strip sits entirely above the shutter.
function vane(s: Shape): void {
  for (let n = 0; n < BLADES; n++) {
    const a = n * STEP, c = Math.cos(a), d = Math.sin(a);
    const tip = (r: number, w: number): V3 => [r * d + w * c, r * c - w * d, .058 + w * .26];
    s.quad(tip(.013, -.004), tip(.013, .004), tip(.093, .022), tip(.093, -.007), n ? BLUE : SILK);
  }
  s.tube([[0, 0, .031], [0, 0, .072]], .019, BRASS, 8, true);
  s.box([-.012, .078, .057], [.021, .109, .074], SILK);
}

function gauges(street: Scenery): void {
  const { x, z, sill, count, pitch } = LOUVRES;
  const strip = { x: x + .089, y: sill + count * pitch + .19, z };
  street.add('last-roof', strip, s => {
    s.box([-.64, -.142, 0], [.64, .142, .026], WOOD, { bevel: .009 });
    for (const x of [-.608, .608]) s.box([x - .013, -.104, -.021], [x + .013, .104, .041], BRASS);
    for (const y of [-.134, .134]) s.box([-.637, y - .006, .023], [.637, y + .006, .048], BRASS);
    for (const i of ENGINES.keys()) {
      const u = (2 - i) * .244;
      s.tube([[u, 0, .024], [u, 0, .041]], .113, BRASS, 16, true);
      s.tube([[u, 0, .039], [u, 0, .045]], .103, glass, 16, true);
    }
  }, { face: 90, range: 11 }).name = 'Tam glass';
  // As on the row, One and Ten stand, joined by Three after the quiet.
  // The gauges run on city time so a return finds the same detent, even
  // part-way through a whistle. No moving district or save is written here.
  for (const [i, wheel] of ENGINES.entries()) {
    street.add('last-roof', { ...strip, z: z + (i - 2) * .244 }, vane, {
      face: 90, range: 11, change(g, time) {
        const still = wheel.stands || wheel.id === 'three' && street.o.visit.quests.done(cityHours.quiet);
        const angle = (t: number) => -(i * 1.7 + (still ? 0 : t * STEP / BEAT));
        const key = street.life.read(RELAY);
        const age = key?.step === 'stamp' ? time - key.updated : -1;
        if (age < 0 || age >= 4) { g.rotation.z = angle(time); return; }
        const u = Math.max(0, 1 - age / .6, age - 3);
        const from = angle(time - age + (age > 3 ? 4 : 0));
        g.rotation.z = Math.atan2(Math.sin(from), Math.cos(from)) * u * u * (3 - 2 * u);
      },
    }).name = 'Tam wheel ' + wheel.id;
  }
}

// The offcuts return to the end of the table on a two-strand cable. The
// moving clip and the catenary use the same coordinates at every height.
function loft(street: Scenery): void {
  const left = { x: -193.287, y: F1 + 2.24, z: -113.72 };
  const length = 5.61;
  street.add('wheel-makers', left, s => {
    for (const z of [0, length]) s.tube([[0, -1.48, z], [0, .064, z]], .024, IRON, 6, true);
    for (const x of [-.048, .048]) wire(s, [x, 0, 0], [x, 0, length], .294, .009, BRASS, 14);
    for (let i = 0; i < 6; i++) {
      const y = -1.441 + i * .036;
      s.box([-.186, y, 4.41], [.421, y + .036, 4.89], i % 2 ? MILK : BLUE);
    }
  }, { range: 20 });
  street.add('wheel-makers', left, s => {
    s.tube([[-.093, .031, 0], [.096, .031, 0]], .042, BRASS, 7);
    for (let i = 0; i < 3; i++) {
      const x = -.135 + i * .094;
      s.box([x, -.441 + i * .061, -.015], [x + .091, -.008, .008], [SILK, MILK, BLUE][i]);
    }
  }, { range: 20, change(g, t, hour) {
    const cutting = hour >= 5 && hour < 11 || hour >= 17 && hour < 21;
    const u = cutting ? .5 + .455 * Math.sin(.46 * t) : .955;
    g.position.z = left.z + u * length;
    g.position.y = left.y - .294 * Math.sin(u * Math.PI);
  } });
}

export function mirrors(street: Scenery): void { sight(street); loft(street); gauges(street); }
