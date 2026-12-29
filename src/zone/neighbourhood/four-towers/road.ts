import { BASIN, DOOR, HATCH, LANE, LOBBY, RAFT, ROCK, Y } from '../../../districts/four-towers/plan';
import { bronze, china, iron, jade, trim } from '../../../districts/linen-walk/silk';
import type { Shape, V3 } from '../../../look/parts/shape';
import { BRASS, CHINA, DARK, INOX, PAPER, RED_WOOD, WOOD, can } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { grasp, held } from './hands';
import { LIDS } from './jobs';
import { MINUTE } from './minute';
import { hasPass, STRIP } from './pass';
import { stops } from './stops';
import { flag, GOLD, INDIGO, put, RED, road, serving } from './tools';

const gate = { x: DOOR.x - .065, y: ROCK, z: -138.056 };
const basin = { x: BASIN.x1 - .215, y: Y, z: stops.water.z };
const slide = { x: LOBBY.x - .06, y: RAFT, z: stops.hall.z };
const hatch = { x: HATCH.x - .989, y: ROCK, z: LANE.z0 + .163 };

function shelf(s: Shape): void {
  s.box([-.413, .884, -.035], [.413, .934, .414], bronze, { bevel: .009, top: BRASS });
  for (const k of [-1, 1]) {
    const x = k * .316;
    s.tube([[x, .56, 0], [x, .881, .32], [x, .886, 0]], .024, trim, 6);
    s.box([x - .04, .513, -.04], [x + .04, .912, .022], GOLD);
    s.box([x - .011, .932, .036], [x + .011, .945, .391], RED_WOOD);
  }
  s.at([-.365, .934, .095], 7, () => flag(s, 0, RED, 1));
}

function slideBed(s: Shape): void {
  for (const x of [-.314, .314]) {
    s.tube([[x, .24, 0], [x, 1.02, .957], [x, 1.247, .09]], .031, bronze, 6);
    s.tube([[x, .924, 1.23], [x, 1.012, 1.13], [x, 1.256, .07]], .022, GOLD, 6);
  }
  for (let j = 0; j < 10; j++) {
    const h = 1.175 - .025 * j, z = .102 + j * .111;
    s.tube([[-.324, h, z], [.324, h, z]], .034, j === 6 ? RED_WOOD : j % 3 ? iron : BRASS, 7, true);
  }
  s.box([-.309, .853, 1.128], [.309, 1.054, 1.199], bronze, { top: GOLD });
  s.box([-.289, 1.021, .735], [.289, 1.064, .862], RED_WOOD);
  s.at([-.376, 1.01, 1.022], 9, () => flag(s, 0, RED, 3));
}

function ledger(s: Shape): void {
  s.box([-.475, .76, 0], [.475, 1.718, .115], RED_WOOD, { bevel: .025 });
  s.box([-.407, .91, .124], [.415, 1.643, .138], PAPER);
  s.box([-.013, .911, .135], [.011, 1.64, .161], trim);
  for (let i = 0; i < 8; i++) {
    const y = 1.04 + i * .072;
    for (const k of [-1, 1]) {
      const x = k < 0 ? -.372 : .053;
      s.box([x, y, .139], [x + .316, y + .008, .148], bronze);
      if (i !== 4) s.box([x + .068, y + .024, .14], [x + .16 + (i * i + k * k) % 4 * .024, y + .053, .148], INDIGO);
    }
  }
  s.tube([[-.245, 1.367, .16], [.236, 1.367, .16]], .017, INOX, 6);
  s.tube([[-.242, 1.362, .164], [-.235, 1.369, .19]], .052, GOLD, 8, true);
  s.box([-.52, .723, .07], [.52, .78, .379], WOOD, { top: bronze });
  for (const x of [-.317, -.198, .239]) can(s, [x, .778, .25], .047, x < 0 ? .046 : .108, x < 0 ? GOLD : RED, 8);
}

const letters = [
  [[-3, -4], [-3, 4], [2, 4], [3, 3], [3, 1], [2, 0], [-3, 0]],
  [[-3, -4], [3, -4], [0, -4], [0, 4], [-3, 4], [3, 4]],
  [[-3, -4], [-3, 4], [3, -4], [3, 4]],
  [[3, 3], [2, 4], [-2, 4], [-3, 3], [-3, -3], [-2, -4], [3, -4], [3, 0], [1, 0]],
] as const;

function lid(s: Shape, n: number, r: number): void {
  const axis = (z: number): V3 => [0, 0, z];
  s.tube([axis(0), axis(.035)], r, BRASS, 12, true);
  s.tube([axis(.034), axis(.05)], r * .857, n % 2 ? trim : RED_WOOD, 12, true);
  s.tube(letters[n]!.map(([x, y]): V3 => [x * r * .135, y * r * .135, .055]), .069 * r, china, 5, true);
  s.tube([[-.32 * r, r, 0], [-.32 * r, 1.25 * r, 0], [.32 * r, 1.25 * r, 0], [.32 * r, r, 0]], .014, INOX, 6);
}

function cook(street: Scenery): void {
  const marks = [
    [BASIN.x1 - .05, Y + .866, stops.mark.z, 90],
    [134.98, RAFT + .332, stops.bowl.z, -90],
    [134.98, RAFT + .332, stops.spoon.z, -90],
    [145.59, ROCK + 1.49, LANE.z0 + .147, 0],
  ];
  marks.forEach(([x, y, z, face], i) => {
    const at = { x, y, z };
    put(street, road, 'Lid stand ' + i, at, s => {
      s.tube([[0, -.064, -.081], [0, y < Y + .9 ? -.305 : i === 3 ? -.419 : -.605, -.075]], .029, bronze, 6);
      if (i === 3) s.tube([[0, -.406, -.06], [0, -.406, -.141]], .04, GOLD, 6);
      else can(s, [0, i ? -.646 : -.343, -.074], .145, .048, trim, 8, BRASS);
      s.tube([[-.238, -.178, 0], [0, -.28, -.06], [.238, -.178, 0]], .019, jade, 5);
    }, { face });
    put(street, road, 'Lid ' + i, at, s => lid(s, i, .224), {
      face, change(g, time) {
        const q = street.life.read(LIDS), v = street.hand(LIDS);
        g.rotation.z = q?.step === (i === 1 ? 'fish' : i === 3 ? 'tea' : '') && v
          ? (v.value - v.tool.aim) * 1.09 : -.047 * i;
        if (!i) g.rotation.x = -.28 + .034 * Math.sin(time * 1.55);
        return !q?.result;
      },
    });
  });
  const wall = { x: 137.13, y: ROCK + 1.631, z: LANE.z1 - .136 };
  put(street, road, 'Name rack', wall, s => {
    s.box([-.702, .157, -.113], [.702, .234, .036], RED_WOOD, { top: BRASS });
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * .326;
      s.tube([[x, .169, -.036], [x, .134, .037], [x, .184, .039]], .018, GOLD, 5);
    }
  }, { face: 180 });
  put(street, road, 'Ping', wall, s => {
    for (let i = 0; i < 4; i++) s.at([(i - 1.5) * .326, -.015, .034], 0, () => lid(s, i, .143));
  }, { face: 180, change: () => street.life.read(LIDS)?.choice === 'ping' });
}

export function front(street: Scenery): void {
  put(street, road, 'Hatch', hatch, s => {
    s.at([-.259, .98, 0], 4, () => flag(s, 0, RED, 1));
    for (const x of [-.3, .301]) s.box([x - .02, .98, -.132], [x + .02, 1.018, .162], GOLD);
    s.box([-.334, .823, .175], [.337, .973, .198], RED_WOOD, { top: BRASS });
  });
  put(street, road, 'Ledger', { x: stops.book.x, y: ROCK, z: LANE.z0 + .052 }, ledger);
  put(street, road, 'Door', gate, shelf, { face: -90 });
  put(street, road, 'Basin', basin, s => {
    shelf(s);
    for (const x of [-.324, .324]) s.tube([[x, .505, -.1], [x, .51, 0], [x, .884, 0]], .027, trim, 6);
  }, { face: 90 });
  put(street, road, 'Rollers', slide, slideBed, { face: -90 });

  for (const empty of [true, false]) put(street, road, empty ? 'Return tray' : 'Soup tray', stops.gate, s => serving(s, empty), {
    change(g) {
      const active = held(street.o.visit), step = street.life.read(MINUTE)?.step;
      const carrying = active && active.trip.load !== 'cart';
      if (carrying) {
        if (empty !== (active.trip.load === 'empty')) return false;
        const h = street.o.game.hero, frame = grasp(h.pos, h.facing, active);
        g.position.set(frame.x, frame.y, frame.z);
        g.rotation.set(active.pitch, frame.face, active.roll, 'YXZ');
        return true;
      }
      if (empty !== (step === 'catch' || step === 'down' || step === 'ledger')) return false;
      if (step === 'catch' || step === 'down') {
        const value = street.hand(MINUTE)?.value ?? (step === 'down' ? 2 : 0);
        g.position.set(slide.x - .184 - value * .301, RAFT + 1.194 - .067 * value, slide.z);
        g.rotation.set(.218, -Math.PI / 2, 0, 'YXZ');
      } else if (step === 'basin' || step === 'ledger' || step === 'up') {
        const water = step === 'up', q = water ? basin : gate, dir = water ? 1 : -1;
        g.position.set(q.x + dir * .218, q.y + .936, q.z);
        g.rotation.set(0, dir * Math.PI / 2, 0);
      } else {
        g.position.set(hatch.x, hatch.y + .981, hatch.z);
        g.rotation.set(0, .04, 0);
      }
      return true;
    },
  });

  put(street, road, 'Pass desk', stops.turn, s => {
    s.at([-1.331, -.051, -2.146], 90, () => {
      s.box([-.36, .021, -.042], [.36, 1.31, .063], jade, { top: BRASS });
      for (let i = 0; i < 5; i++) s.box([i * .102 - .238, 1.004, .068], [i * .102 - .17, 1.21 - i * .02, .086], i === 2 ? RED : GOLD);
      s.at([-.306, 1.31, .01], 0, () => flag(s, 0, RED, 2));
    });
  });
  // The wet slabs sit eighteen millimetres above the walking plane.
  // Sink the underside into the paving and leave a low raised brass lip.
  put(street, road, 'Brass passage', { x: 130, y: Y + .019, z: -170 }, s => {
    for (const x of [STRIP.west - 130, STRIP.east - 130]) {
      s.box([x - .037, -.029, -2.922], [x + .036, .011, 7.62], bronze, { top: GOLD });
      for (let i = 0; i < 12; i++) s.box([x - .056, .002, i * .866 - 2.67], [x + .056, .017, i * .866 - 2.553], china);
    }
    for (let i = 0; i < 5; i++) {
      const z = 6.85 - 2.22 * i, x = .659;
      s.tube([[x - .223, .004, z], [x, .004, z - .207], [x + .223, .004, z]], .027, RED, 4);
    }
  }, { range: 31, change: () => hasPass(street.life) });
  cook(street);
}
