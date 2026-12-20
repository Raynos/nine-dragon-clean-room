// The repairs window where Laundry Deck meets Dentist Row. Local +Z is
// the street, with the privacy curtain passing just ahead of the chair.
import { Geo, S, V3 } from '../look/geo';
import { TREATMENT } from '../places/stack/ward';
import { BOTH, CIRCLE, JADE, LINEN, STEEL } from './hoist';

const INK = 0x1d282c, HAIR = 0x35211e, SKIN = 0xc18259, EAR = 0xb16850;
const WHITE = 0xebe4ce, PORCELAIN = 0xd2e5d9, GOLD = 0xc6975c;
const WINE = 0x73241c, RED = 0xb23b24, COAT = 0x6fb9a6, TRIM = 0x2c756c;
const NAVY = 0x274254, BLUE = 0x416d8a;
export const REPAIRS = TREATMENT[1];
export const WAIST = { x: -1.19, y: 1.213, z: -.038 };

// A pause to look at the mirror, then a smaller second check. Stop
// work and withdraw as soon as the curtain comes down.
export function examination(seconds: number, closed: number) {
  const t = seconds % 5.9;
  const ease = (start: number, duration: number) => {
    const u = Math.max(0, Math.min(1, (t - start) / duration));
    return u * u * (3 - 2 * u);
  };
  const pause = .227 * (ease(1.36, .92) - ease(3.12, 1.11));
  const check = .071 * (ease(4.72, .44) - ease(5.36, .54));
  return Math.max(pause + check, .227 * Math.min(1, Math.max(0, (closed - .036) * 1.9)));
}

// Horizontal sections of a garment or head, from bottom to top.
function profile(g: Geo, n: number, sections: [number, number, number, number][]) {
  g.grid(n, sections.length - 1, (u, v, out) => {
    const [x, y, width, depth] = sections[Math.round(v * (sections.length - 1))];
    const a = CIRCLE * (u + .5); // Put the seam against the back wall.
    out.set(x + width * Math.sin(a), y, depth * Math.cos(a));
  });
}

// Both faces are seen from the street side. The dentist's mask loops
// behind her ear. The patient wears dark wraparound eye protection.
function profileHead(g: Geo, phone: boolean, dentist: boolean) {
  const n = phone ? 8 : 12;
  g.surf(S.cloth).hex(SKIN);
  profile(g, n, [
    [.044, -.122, .015, .022], [.022, -.093, .069, .062],
    [.006, -.026, .098, .085], [0, .047, .101, .089], [0, .112, .057, .057],
  ]);
  g.hex(HAIR).sphere(.091, -.044, .039, 0, n, 5, 1.11, .89, 1.04);
  g.hex(HAIR).sphere(.081, .028, .089, 0, n, 4, .671, 1.026, .977);
  g.hex(EAR).sphere(.023, -.018, -.014, .085, 6, 4, 1.32, .811, .593);
  g.hex(SKIN).sphere(.017, .101, -.011, 0, 6, 4, 1.28, 1.23, .916);
  if (dentist) {
    g.hex(TRIM).cyl(.112, .12, .029, n, -.015, .067);
    g.hex(COAT).sphere(.117, -.023, .107, 0, n, 5, .537, 1.104, 1.061);
    g.hex(TRIM).sphere(.054, -.129, .048, 0, 6, 4);
    g.hex(WHITE).tube([V3(.071, -.013, .067), V3(-.027, .019, .096),
      V3(-.039, -.024, .098), V3(.054, -.078, .064)], .005, 4);
    g.hex(PORCELAIN);
    profile(g, n, [
      [.046, -.123, .041, .05], [.063, -.089, .052, .081],
      [.076, -.041, .062, .087], [.073, -.006, .055, .076],
    ]);
    g.surf(S.concrete).hex(INK).sphere(.009, .087, .018, .049, 6, 4);
    g.hex(HAIR).tube([V3(.072, .049, .064), V3(.095, .041, .034)], .007, 4);
    g.hex(GOLD).tube([V3(-.028, .024, .094), V3(.108, .037, .077),
      V3(.137, .031, .036)], .006, 4);
    g.hex(STEEL).cyl(.023, .02, .037, 7, .108, .021, .043, 'x');
    g.hex(INK).cyl(.014, .014, .003, 7, .145, .021, .043, 'x');
  } else {
    g.surf(S.concrete).hex(INK).tube([V3(-.021, .019, .095), V3(.094, .022, .072)], .011, 5);
    g.hex(INK).sphere(.041, .089, .022, .003, n, 4, .818, .685, 2.037);
    g.hex(0x873532).sphere(.019, .097, -.057, 0, 6, 4, .824, .58, 1.682);
  }
}

// The upper body, both sleeves and the mirror travel together about the
// waist. Rest coordinates are drawn against the same chair as the patient.
export function clinician(g: Geo, phone: boolean) {
  const n = phone ? 8 : 12;
  g.at(-WAIST.x, -WAIST.y, -WAIST.z);
  g.at(0, 0, WAIST.z);
  g.surf(S.cloth).hex(COAT);
  profile(g, n, [
    [-1.19, 1.172, .126, .174], [-1.181, 1.257, .116, .158],
    [-1.099, 1.496, .152, .195], [-1.031, 1.641, .122, .174],
    [-.973, 1.702, .079, .081],
  ]);
  g.hex(TRIM).tube([V3(-.985, 1.639, .168), V3(-.957, 1.699, .099),
    V3(-1.035, 1.712, .059)], .019, 5);
  g.hex(TRIM).tube([V3(-1.232, 1.237, .146), V3(-1.135, 1.488, .193),
    V3(-1.069, 1.644, .166)], .009, 4);
  g.at(-1.149, 1.379, .179, 0, 0, -.345);
  g.hex(WHITE).box(.115, .087, .017);
  g.hex(TRIM).box(.109, .024, .021, 0, .036);
  g.hex(INK).rectZ(-.032, -.019, .024, -.009, .011);
  g.pop();
  g.surf(S.concrete).hex(SKIN).tube([V3(-.98, 1.667, 0), V3(-.899, 1.821, 0)], .063, n);
  g.at(-.867, 1.857, 0, 0, 0, -.743);
  profileHead(g, phone, true);
  g.pop().pop();

  for (const d of BOTH) {
    const z = WAIST.z + d * .188;
    g.surf(S.cloth).hex(COAT).sphere(.094, -1.038, 1.586, z, n, 4);
    g.tube([V3(-1.036, 1.606, z), V3(-.994, 1.464, z + .041 * d),
      V3(-.903, 1.347, z + .062 * d), V3(-.815, 1.393, z + .047 * d)], .084, n);
    g.hex(TRIM).tube([V3(-.851, 1.37, z + .049 * d), V3(-.806, 1.396, z + .047 * d)], .087, n);
    const hand = V3(-.583, 1.562, WAIST.z + d * .152);
    g.hex(WHITE).tube([V3(-.838, 1.377, z + .047 * d),
      V3(-.699, 1.477, z + .027 * d), hand], .043, n);
    g.sphere(.047, hand.x, hand.y, hand.z, n, 4, .96, 1.247, .784);
    g.sphere(.018, hand.x + .022, hand.y + .023, hand.z - d * .026, 6, 4, 1.32, 1.58);
    if (!phone) for (let j = -1; j <= 1; j++) {
      g.tube([V3(-.574 + j * .013, 1.542, hand.z + .03),
        V3(-.536 + j * .013, 1.562, hand.z + .014)], .009, 5);
    }
    g.surf(S.concrete).hex(STEEL).tube([V3(-.654, 1.621, hand.z + .034 * d), hand,
      V3(-.47, 1.507, -.017 + .034 * d)], .009, 5);
  }
  g.hex(WHITE).cyl(.021, .02, .009, 8, -.47, 1.507, .013, 'z');
  g.pop();
}

function patient(g: Geo, phone: boolean) {
  const n = phone ? 8 : 12;
  // The mouth meets the mirror at the end of the lean.
  g.at(-.58, 1.484, -.017, 0, 0, .74);
  profileHead(g, phone, false);
  g.pop();
  g.hex(SKIN).tube([V3(-.398, 1.285, -.017), V3(-.552, 1.434, -.017)], .063, n);
  g.at(-.113, .935, -.017, 0, 0, .735);
  g.surf(S.cloth).hex(BLUE);
  profile(g, n, [
    [0, -.108, .083, .112], [0, .036, .116, .174],
    [0, .31, .136, .191], [0, .451, .125, .174], [0, .542, .059, .098],
  ]);
  g.hex(PORCELAIN).grid(8, 4, (u, v, out) => {
    const a = (.5 - u) * 2.731;
    out.set(.152 * Math.cos(a), .143 + .37 * v + .011 * Math.sin(u * CIRCLE), .216 * Math.sin(a));
  }, .412, .367);
  g.hex(GOLD).sphere(.018, .064, .463, .191, 5, 3);
  g.pop();
  for (const d of BOTH) {
    const z = d * .129;
    g.hex(NAVY).tube([V3(-.163, .952, z), V3(.234, .982, z), V3(.332, .966, z),
      V3(.671, .762, z)], .102, n);
    g.at(.758, .749, z, 0, 0, -.589);
    g.hex(INK).sphere(.103, .018, .014, 0, n, 5, 1.349, .852, .711);
    g.hex(HAIR).box(.029, .212, .118, .081, .021);
    g.hex(LINEN).box(.02, .035, .138, 0, .072);
    g.pop();
    g.hex(BLUE).sphere(.088, -.393, 1.231, .174 * d, n, 4);
    g.tube([V3(-.397, 1.24, .188 * d), V3(-.237, 1.026, .225 * d),
      V3(.046, 1.069, .233 * d)], .075, n);
    g.hex(NAVY).box(.067, .126, .148, .018, 1.071, .234 * d);
    g.hex(SKIN).sphere(.044, .089, 1.075, .233 * d, n, 4, .744, 1.523, 1.04);
    if (!phone) for (let k = -1; k <= 2; k++)
      g.tube([V3(.113, 1.068, .232 * d + k * .018), V3(.148, 1.061, .239 * d + k * .018),
        V3(.159, 1.046, .238 * d + k * .018)], .01, 4, true);
  }
  g.surf(S.concrete);
}

function chair(g: Geo, phone: boolean) {
  const n = phone ? 8 : 12;
  g.hex(INK).cyl(.371, .331, .092, n, 0, .326);
  g.hex(STEEL).cyl(.201, .149, .311, n, 0, .417);
  g.hex(GOLD).cyl(.178, .178, .061, n, 0, .542);
  g.hex(WINE).box(.696, .144, .689, .023, .794);
  g.at(-.225, .826, 0, 0, 0, .739);
  g.hex(WINE).box(.153, .721, .638, 0, .306);
  g.hex(STEEL).box(.061, .392, .159, 0, .737);
  g.hex(RED).box(.151, .223, .373, .073, .823);
  g.pop();
  g.at(.541, .713, 0, 0, 0, -.498);
  g.hex(RED).box(.539, .104, .616);
  g.hex(STEEL).post(.063, .191, .657, .301, -.05);
  g.pop();
  for (const d of BOTH) {
    g.hex(STEEL).tube([V3(-.214, .746, .311 * d), V3(-.21, .934, .311 * d),
      V3(.218, .934, .311 * d), V3(.218, .783, .311 * d)], .028, 5);
    g.hex(RED).box(.531, .075, .103, 0, .945, .305 * d);
    g.hex(GOLD).cyl(.052, .052, .074, 8, -.194, .792, d * .332 - .037, 'z');
  }
  // Glazed basin on a swan-neck pipe. Leave the patient's feet free.
  g.hex(STEEL).tube([V3(.12, .468, 0), V3(.993, .46, .09), V3(.993, 1.016, .09)], .038, 6);
  g.hex(WHITE).lathe([[.041, .963], [.134, 1.007], [.192, 1.095],
    [.167, 1.102], [.117, 1.047], [.015, 1.022]], n, .993, 0, .09);
  g.hex(STEEL).tube([V3(.848, 1.066, .056), V3(.848, 1.242, .056),
    V3(.922, 1.274, .062), V3(.956, 1.236, .063)], .016, 5);
}

// Paired films on the viewing box. The enamel rim and clips stand
// proud of the plate, which is on the town lighting circuit.
function films(g: Geo, lamp: Geo) {
  const back = -.414;
  g.at(.247, 1.828, back);
  g.hex(INK).box(1.842, .993, .084);
  g.hex(LINEN).box(1.792, .936, .027, 0, 0, .047);
  for (const d of BOTH) {
    const x = d * .431;
    g.hex(INK).box(.786, .718, .024, x, 0, .076);
    g.hex(GOLD).box(.186, .084, .043, x, .366, .095);
    g.hex(WHITE).rectZ(x - .354, -.327, x - .222, -.271, .093);
    lamp.at(x + .247, 1.828, back + .099).surf(S.gold);
    for (const row of BOTH) for (let j = -3; j <= 3; j++) {
      const u = j * .095, y = row * .053 + .005 * j * j;
      const h = row * (.161 + .027 * Math.cos(j * 3.71 + d));
      if (d < 0 && j === 1 && row < 0) continue;
      if (d > 0 && j === 1 && row < 0) lamp.color(1.621, 1.184, .59);
      else lamp.color(.334, .754, .905);
      lamp.quad(V3(u - .034, y - .039, 0), V3(u + .034, y - .039, 0),
        V3(u + .042, y + .034, 0), V3(u - .042, y + .034, 0));
      for (const side of BOTH) {
        const a = u + side * .021;
        lamp.color(.171, .46, .554).quad(
          V3(a - row * .017, y + row * .039, 0), V3(a + row * .017, y + row * .039, 0),
          V3(a + row * .007 + j * .007, y + h, 0), V3(a - row * .007 + j * .007, y + h, 0));
      }
    }
    lamp.pop();
  }
  g.pop();
}

export function examinationRoom(g: Geo, lamp: Geo, phone: boolean) {
  films(g, lamp);
  // Her knees and shoes remain planted when the upper body moves.
  for (const d of BOTH) {
    g.hex(INK).sphere(.092, -1.134, .392, WAIST.z + d * .118, 8, 4, .658, 1.536, .869);
    g.hex(HAIR).post(.244, .035, .133, -1.135, .326, WAIST.z + d * .118);
    g.hex(TRIM).cyl(.079, .085, .451, 7, WAIST.x, .403, WAIST.z + d * .101);
  }
  g.at(WAIST.x, 0, WAIST.z).surf(S.cloth).hex(COAT);
  profile(g, phone ? 8 : 12, [[0, .813, .148, .235], [0, .958, .14, .225], [0, 1.238, .115, .162]]);
  g.hex(TRIM);
  profile(g, 8, [[0, .811, .149, .242], [0, .842, .15, .241]]);
  profile(g, 8, [[0, 1.177, .141, .193], [0, 1.221, .136, .183]]);
  g.surf(S.concrete).pop();
  chair(g, phone);
  patient(g, phone);
  // Task light and insulated supply line, tipped toward the patient.
  g.hex(STEEL).tube([V3(.834, 2.647, -.197), V3(.834, 2.299, -.197),
    V3(.19, 2.433, .041), V3(-.171, 2.207, .115)], .039, 7);
  for (const [x, y, z] of [[.834, 2.299, -.197], [.19, 2.433, .041]])
    g.hex(GOLD).cyl(.071, .071, .112, 8, x, y, z - .056, 'z');
  g.at(-.171, 2.207, .115, 0, 0, -.463);
  g.hex(JADE).cyl(.237, .093, .111, 12, 0, -.11);
  g.hex(INK).cyl(.24, .24, .052, 12, 0, -.16);
  g.pop();
  lamp.at(-.171, 2.207, .115, 0, 0, -.463).surf(S.gold).color(2.47, 2.33, 1.761)
    .cyl(.205, .205, .03, 12, 0, -.186).pop();
}

// Her clean instruments at the head of the chair, his work bag and
// folded coat at the foot. Keep both on the existing cabinet tops.
export function belongings(g: Geo, phone: boolean) {
  g.at(1.812, .993, .12, -.104);
  g.hex(HAIR).post(.471, .292, .244);
  g.hex(0xaa632f).box(.489, .176, .263, 0, .219);
  g.hex(INK).tube([V3(-.133, .301, 0), V3(-.074, .394, 0), V3(.074, .394, 0), V3(.133, .301, 0)], .019, 5);
  for (const d of BOTH) {
    g.hex(WINE).box(.048, .306, .021, d * .159, .154, .134);
    g.hex(GOLD).box(.067, .056, .026, d * .159, .135, .146);
  }
  g.pop();
  g.surf(S.cloth).hex(NAVY).box(.489, .135, .317, 2.382, 1.062, .156);
  g.hex(BLUE).box(.46, .061, .318, 2.408, 1.154, .177);
  g.surf(S.concrete).hex(STEEL).box(.57, .061, .309, -1.771, 1.025, .135);
  for (let j = 0; j < 4; j++) {
    const x = -1.974 + .128 * j;
    g.hex(PORCELAIN).cyl(.012, .011, .277, 5, x, 1.066, .006, 'z');
    if (!phone) g.hex(WHITE).cyl(.025, .025, .019, 7, x, 1.068, .283, 'z');
  }
  g.hex(WHITE).cyl(.128, .118, .236, 8, -2.356, .993, .161);
  g.hex(JADE).cyl(.13, .129, .048, 8, -2.356, 1.189, .161);
}
