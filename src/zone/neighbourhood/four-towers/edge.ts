import { on, TURN } from '../../../districts/east-bridge/plan';
import { TONIGHT } from '../../../districts/four-towers/guests';
import { round } from '../../../districts/four-towers/party';
import { A } from '../../../districts/four-towers/plan';
import { MARKET } from '../../../districts/mill-roofs/plan';
import { bronze, china, iron, jade, trim } from '../../../districts/linen-walk/silk';
import type { Shape } from '../../../look/parts/shape';
import { BRASS, CHINA, DARK, INOX, PAPER, bowl, can, cloth } from '../../../look/things/make';
import jobs from '../../parts/jobs';
import { brings } from '../../people';
import { visitors, visitRoute } from '../residents';
import type { Scenery } from '../scenery';
import { greeting } from './hands';
import { ECHO, GLASS, hasBag } from './secrets';
import { stops } from './stops';
import { GOLD, INDIGO, put, RED, road } from './tools';

function horn(s: Shape): void {
  s.tube([[0, .736, -.091], [0, 1.232, -.091], [0, 1.363, .094], [0, 1.389, .246]], .055, jade, 7);
  for (let i = 0; i < 5; i++) {
    const z = .227 + .035 * i;
    s.tube([[0, 1.389, z], [0, 1.389, z + .045]], .049 + .021 * i, i % 2 ? BRASS : GOLD, 9, i === 4);
  }
  s.tube([[0, 1.389, .41], [0, 1.389, .419]], .11, DARK, 10, true);
  s.box([-.163, .894, -.166], [.163, 1.036, .043], bronze);
}

function rail(street: Scenery): void {
  for (const k of [8.1, 90]) {
    const [x, y, z] = on(k, -2.795);
    put(street, 'east-bridge', 'Speaking tube', { x, y, z }, horn, { face: TURN });
  }
  const [x, y, z] = on(61.7, -4.798);
  const at = { x, y, z };
  put(street, 'east-bridge', 'Wind tie', at, s => {
    s.tube([[0, .73, -.031], [0, 1.47, -.031]], .024, bronze, 6);
    cloth(s, (u, v) => [-u * 1.05, 1.29 + .168 * v - .24 * u, -.026 + .039 * Math.sin(u * 8)], 9, 1, CHINA);
    s.tube([[0, 1.361, 0], [-.211, 1.25, .037]], .015, RED, 5);
  }, { face: TURN, change: (g, time) => { g.rotation.z = Math.sin(time * 2.6) * .107; } });
  const [u, h, v] = on(7.36, -2.13, .02);
  visitors(street, 'east-bridge', [{
    id: 'whisper-steward', pace: 1, coat: [.141, .104, .056], voice: 'shop',
    path: [{ at: { x: u, y: h, z: v }, facing: Math.PI / 2, wait: 3, pose: 'tells' },
      { at: { x: u, y: h, z: v }, facing: 1.31, wait: 8, pose: 'listen' }],
    arrives: () => true,
  }]);
  const [a, b, c] = on(8.84, -2.787);
  put(street, 'east-bridge', 'Waiting bowl', { x: a, y: b, z: c }, s => {
    s.box([-.49, 1.072, -.197], [.489, 1.121, .19], jade, { top: BRASS });
    for (const x of [-.345, -.118, .105, .331]) bowl(s, [x, 1.123, .042], .101, .089, CHINA, china, 8);
  }, { face: TURN, change: () => street.life.read(ECHO)?.choice === 'kept' });
}

// Between two curtains, beyond the waiters' circle. The ordinary ballroom
// owns the cast on dance nights. The bag and its money stay with Explore.
export const gallery = [42.3, 45.2, 48.1].map(deg => ({ ...round(deg, 16.36), y: A.ball + .03 }));
function glass(street: Scenery): void {
  const { visit } = street.o;
  const at = { ...round(37.58, 17.318), y: A.ball };
  const showing = () => !TONIGHT.on && !street.o.film && hasBag(visit);
  const row = gallery.map((p, i) => visitRoute({
    id: 'silent-gallery-' + i, coat: [.066, .106, .087], voice: 'shop', pace: .73,
    path: [{ at: p, facing: Math.atan2(stops.pane.x - p.x, stops.pane.z - p.z), wait: 5, pose: 'behind' }],
    arrives: () => true,
  })(0, 0)!);
  street.onEnd(brings(street.o.game.scene, {
    on: road, wakes: 16, mute: true,
    box: { min: gallery[1]!, max: gallery[1]! },
    now() {
      if (!showing()) return [];
      const elapsed = greeting(visit);
      const ready = street.life.read(GLASS)?.step === 'nod';
      for (const [i, q] of row.entries()) {
        const time = (elapsed ?? visit.city.clock.now % 12) - .103 * i;
        q.act = ready && time >= 0 && time < 1.1 ? { name: 'nod', t: time } : null;
        q.pose = q.act ? null : !ready && !i && elapsed ? 'points' : 'behind';
      }
      return row;
    },
  }));
  // A brass sight fixed to the window rail. Its clipped tabs match the
  // linen on the canopy. The actual greeting comes from the staff.
  put(street, road, 'Gallery sight', at, s => {
    for (const x of [-.226, .226]) {
      can(s, [x, 0, 0], .073, .085, bronze, 7);
      can(s, [x, .075, 0], .021, 1.31, iron, 7, BRASS);
    }
    s.tube([[-.27, 1.335, .006], [.27, 1.335, .006]], .028, GOLD, 6);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * .14;
      s.box([x - .027, 1.18 + .022 * i, -.019], [x + .027, 1.34, .015], INDIGO, { top: GOLD });
      s.box([x - .021, 1.285, .014], [x + .021, 1.366, .032], BRASS);
    }
  }, { face: -142.42, change: showing });
}

export function edge(street: Scenery): void {
  rail(street);
  const reel = { x: MARKET.x - 7.475, y: MARKET.y + 1.145, z: stops.reel.z };
  const sent = () => street.o.visit.file.hero.get(jobs).paid['mill-roofs.reel'] !== undefined;
  put(street, 'mill-roofs', 'Linen frame', reel, s => {
    for (const x of [-.24, .249]) {
      s.tube([[x, -1.145, -.401], [x, 0, 0], [x, -1.145, .392]], .046, trim, 6);
      s.tube([[x, -.721, -.201], [x, -.721, .212]], .026, BRASS, 5);
      s.tube([[x, 0, 0], [x, 1.177, .084]], .027, jade, 5);
    }
    s.tube([[-.341, 1.169, .085], [.327, 1.169, .085]], .048, BRASS, 7);
    cloth(s, (u, v) => [u * .371 - .19, v * 1.06, .119 + .053 * Math.sin(v * Math.PI)], 3, 7, PAPER);
    s.tube([[-.278, 0, 0], [.562, 0, 0]], .081, INOX, 7, true);
  });
  put(street, 'mill-roofs', 'Winding reel', reel, s => {
    s.tube([[-.187, 0, 0], [.193, 0, 0]], .261, CHINA, 12, true);
    for (const x of [-.209, .202]) {
      s.tube([[x, 0, 0], [x + .019, 0, 0]], .335, bronze, 13, true);
      for (let k = 0; k < 5; k++) {
        const angle = k * Math.PI * .4;
        s.tube([[x + .026, 0, 0], [x + .026, .314 * Math.cos(angle), .314 * Math.sin(angle)]], .026, GOLD, 6);
      }
    }
    s.tube([[.262, 0, 0], [.286, .344, 0], [.426, .344, 0]], .039, RED, 6, true);
  }, { change(g, t) {
    g.rotation.x = -.837 * t;
    g.scale.y = g.scale.z = sent() ? .731 : 1;
  } });

  const canopy = [stops.cord, stops.hem, stops.tag];
  for (const [i, spot] of canopy.entries()) {
    const at = { ...spot, x: 136.206, y: 335.662 };
    put(street, road, 'Clip ' + i, at, s => {
      s.tube([[0, .006, 0], [0, 1.43, 0], [0, 1.479, .491]], .024, bronze, 6);
      for (let j = 0; j <= i; j++) {
        const z = .068 + .177 * j;
        s.box([-.033, 1.329, z - .021], [.041, 1.518, z + .035], GOLD);
      }
      cloth(s, (u, v) => [.047 * Math.sin(u * 10), 1.453 - (1 - v) * (.781 - .213 * Math.max(0, u - .69) * 3),
        .073 + .381 * u], 5, 2, i === 2 ? INDIGO : CHINA);
      for (let j = 0; j <= i; j++) {
        s.box([.196 + .13 * j, .016, .704], [.26 + .13 * j, .026, 1.33 + j * .082], trim);
        s.box([.196 + .13 * j, .019, 1.307 + j * .082], [.26 + .13 * j, .029, 1.357 + j * .082], GOLD);
      }
    }, { face: -90 });
  }
  const pin = { ...stops.hem, x: 136.18, y: 337.08 };
  put(street, road, 'Shadow vane', pin, s => {
    s.tube([[0, 0, 0], [0, -.443, 0]], .018, BRASS, 6);
    s.box([-.13, -.466, -.032], [.13, -.358, .031], RED, { top: INOX });
  }, { change(g, t) {
    const dial = street.hand(GLASS);
    g.rotation.z = dial ? (1 - dial.fraction) * 1.13 : .476 * Math.sin(t * 1.7);
  } });
  glass(street);
}
