// Fei's cutting table at the head of the stair. The smaller cart out on
// the street is the working counter. Keep the route between them open.
import { Geo, S, V3 } from '../look/geo';
import { BOTH, CIRCLE, JADE, LINEN, STEEL, TIMBER } from './hoist';
import { ivy } from './yard';

const INK = 0x201e1c, TEAL = 0x1a4743, TEAK = 0x5a3020, RED = 0x9b301f;
const BRASS = 0xb5763e, GOLD = 0xf3be6b, HIDE = 0xb5673a;

// Cross sections from the welt to the collar, narrowing into the arch.
// The toe points out along +Z. Only the pair on the iron lasts gets
// crossed laces, a folded cuff and a separate built-up heel.
function boot(g: Geo, colour: number, close: boolean) {
  const rings = [
    [.036, .085, .178, .042], [.086, .084, .174, .042],
    [.122, .077, .148, .018], [.162, .071, .104, -.016],
    [.213, .071, .078, -.046], [.329, .084, .085, -.048],
  ];
  g.hex(INK).sphere(1, 0, .027, .041, 8, 4, .027, .092, .185);
  g.hex(colour).grid(close ? 12 : 7, rings.length - 1, (u, v, out) => {
    const [h, w, d, z] = rings[Math.round(v * (rings.length - 1))];
    out.set(w * Math.sin(CIRCLE * u), h, z + d * Math.cos(CIRCLE * u));
  }, .54, .3);
  g.hex(INK).cyl(.082, .082, .008, 8, 0, .324, -.048);
  if (!close) {
    g.hex(GOLD).box(.096, .024, .018, 0, .273, .025);
    return;
  }
  g.hex(INK).box(.132, .039, .12, 0, .02, -.056);
  g.hex(HIDE).cyl(.088, .092, .036, 12, 0, .294, -.048, 'y', false);
  g.hex(GOLD).grid(14, 1, (u, v, out) => {
    out.set(.088 * Math.sin(CIRCLE * u), .034 + .014 * v, .042 + .18 * Math.cos(CIRCLE * u));
  });
  for (const d of BOTH) for (let i = 0; i < 3; i++) {
    const y = .17 + .039 * i, z = i === 0 ? .061 : .017;
    g.hex(GOLD).tube([V3(-d * .043, y, z), V3(0, y + .02, i ? .038 : .061),
      V3(d * .043, y + .039, .017)], .008, 4);
  }
}

// A cast iron hand wheel and belt drive beside the burnishing drum.
function burnisher(g: Geo, phone: boolean) {
  const n = phone ? 20 : 36;
  g.hex(TEAL).post(.97, .075, .62);
  g.hex(JADE).cyl(.24, .096, .47, 10, -.17, .068);
  g.hex(STEEL).cyl(.069, .069, .63, 9, -.17, .536, -.28, 'z');
  g.hex(INK).cyl(.21, .21, .19, 14, -.17, .536, -.32, 'z');
  g.hex(BRASS).cyl(.173, .173, .023, 14, -.17, .536, -.342, 'z');
  g.hex(INK).cyl(.057, .057, .043, 6, -.17, .536, -.379, 'z');
  g.at(-.17, .536, .236);
  for (const [r, paint] of [[.374, INK], [.337, BRASS]]) {
    g.hex(paint).grid(n, 6, (u, v, out) => {
      const a = CIRCLE * u, b = CIRCLE * v, radius = r + .025 * Math.cos(b);
      out.set(radius * Math.cos(a), radius * Math.sin(a), .046 * Math.sin(b));
    });
  }
  for (let i = 0; i < 6; i++) {
    g.at(0, 0, 0, 0, 0, i * CIRCLE / 6);
    g.hex(JADE).cyl(.042, .019, .33, 6, 0, 0, 0, 'x', false).pop();
  }
  g.hex(BRASS).cyl(.082, .082, .129, 10, 0, 0, -.051, 'z');
  g.hex(INK).cyl(.043, .043, .031, 8, 0, 0, .078, 'z');
  g.hex(HIDE).cyl(.024, .039, .137, 7, -.16, .277, .011, 'z');
  g.pop();
  g.hex(TEAL).post(.267, .17, .34, .332, .069);
  g.hex(BRASS).cyl(.124, .124, .35, 10, .332, .209, -.12, 'z');
  for (const d of BOTH) g.hex(INK).tube([
    V3(-.17 + .08 * d, .536 + .15 * d, -.192),
    V3(.332 + .063 * d, .209 + .097 * d, -.09),
  ], .022, 5);
  g.hex(RED).cyl(.091, .091, .157, 10, .332, .209, .23, 'z');
  g.hex(GOLD).cyl(.044, .044, .015, 9, .332, .209, .387, 'z');
}

// At shoulder height the camera retreats more than five metres behind
// the player on a phone. Hang the stock against the actual rear wall.
function stock(g: Geo, phone: boolean) {
  g.at(0, 0, -5.12);
  g.hex(TEAK).post(5.27, 3.52, .128);
  g.hex(TEAL).post(2.257, 2.872, .135, 0, .271, .089);
  for (const d of BOTH) {
    const x = 1.765 * d;
    g.hex(INK).post(1.334, 2.253, .157, x, .369, .074);
    for (const end of BOTH) g.hex(TEAK).post(.087, 2.546, .552, x + .669 * end, 0, .336);
    for (let i = 0; i < 4; i++) {
      const y = .671 + i * .557;
      g.hex(TIMBER).box(1.334, .069, .504, x, y - .035, .381);
      g.surf(S.emissive).color(.94, .469, .143).box(1.142, .022, .049, x, y - .08, .604).surf(S.concrete);
      if (i === 3) break;
      const pigment = [RED, 0x543628, HIDE, TEAL][i + (d > 0 ? 1 : 0)];
      for (const j of BOTH) {
        const slot = x + j * .306;
        g.hex(LINEN).box(.148, .082, .021, slot, y - .036, .637);
        if (j === d && i !== 1) {
          g.hex(i === 2 ? RED : JADE).post(.486, .215, .377, slot, y, .399);
          g.hex(LINEN).box(.505, .059, .398, slot, y + .212, .399);
          g.hex(BRASS).box(.072, .243, .407, slot, y + .121, .399);
        } else {
          for (const k of BOTH) {
            g.at(slot + k * .114, y, .366, .51 * j);
            boot(g, pigment, false);
            g.pop();
          }
        }
      }
    }
    g.hex(TEAK).post(1.32, .56, .53, x, 0, .351);
  }
  // Transom over the tool board, cutting knives, hammers, leather blanks.
  for (let i = -2; i <= 2; i++) {
    g.surf(S.emissive).color(1.19, .734, .346).box(.369, .609, .042, i * .411, 2.398, .169).surf(S.concrete);
    const x = .376 * i, y = 1.84 - .065 * (i % 2);
    g.hex(BRASS).cyl(.038, .038, .216, 6, x, y, .15, 'z');
    if (i < 0) {
      g.hex(i === -2 ? HIDE : RED).post(.232, .74, .052, x, y - .693, .243);
      g.hex(LINEN).box(.122, .058, .053, x, y - .489, .256);
    } else {
      g.hex(HIDE).cyl(.045, .03, .524, 7, x, y - .455, .253);
      g.hex(i ? STEEL : BRASS).box(.269, .112, .117, x, y + .064, .261);
    }
  }
  g.hex(TIMBER).box(2.229, .102, .46, 0, .991, .354);
  if (!phone) for (let i = 0; i < 5; i++) {
    g.hex([TEAK, HIDE, INK][i % 3]).cyl(.111, .111, .335, 8, i * .239 - .664, 1.153, .247, 'z');
    g.hex(GOLD).cyl(.072, .072, .012, 8, i * .239 - .664, 1.153, .581, 'z');
  }
  g.pop();
}

// Paper sole patterns on the back of the hanging board. Left and
// right feet share a hook, then step up a size at the next hook.
function patterns(g: Geo) {
  g.at(0, 2.963, -2.015, Math.PI);
  g.hex(TEAK).box(4.761, .997, .06);
  g.hex(TEAL).box(4.59, .901, .065);
  g.hex(BRASS).box(4.43, .049, .081, 0, .216, .059);
  for (let i = 0; i < 6; i++) {
    const h = .448 + i * .025, x = (i - 2.5) * .701;
    for (const d of BOTH) {
      g.at(x, .25, .124, 0, 0, d * .273);
      g.surf(S.cloth).hex(d < 0 ? 0xc89658 : LINEN);
      g.grid(1, 12, (u, v, out) => {
        const radius = Math.sqrt(.009 + v * (1 - v)) * (.173 + Math.sin(9 * v) * .042);
        out.set((2 * u - 1) * radius + .019 * d * Math.sin(v * Math.PI), -h * (1 - v), .007 * d);
      });
      g.surf(S.concrete).pop();
    }
    g.hex(INK).cyl(.028, .028, .089, 7, x, .207, .086, 'z');
    g.hex(GOLD).cyl(.036, .036, .022, 7, x, .207, .169, 'z');
    g.hex(RED).box(.146, .057, .019, x, -.367, .041);
  }
  g.pop();
}

// Brass pulls and toe plates break up the run of drawers.
function table(g: Geo, phone: boolean) {
  g.hex(TEAK).box(4.643, .126, 1.031, 0, .867);
  g.hex(TIMBER).box(4.69, .049, 1.041, 0, .936);
  g.hex(BRASS).box(4.641, .022, .027, 0, .828, .516);
  for (const d of BOTH) {
    const x = d * 1.597;
    g.hex(TEAL).post(1.387, .738, .973, x, .08);
    g.hex(TEAK).post(1.316, .092, .891, x);
    for (let j = 0; j < 3; j++) {
      const y = .237 + .213 * j;
      g.hex(j === 1 ? 0x245854 : JADE).box(1.236, .194, .033, x, y, .488);
      g.hex(INK).box(.256, .081, .034, x, y, .518);
      g.hex(GOLD).box(.179, .043, .056, x, y, .533);
      if (!phone) for (const k of BOTH) g.hex(BRASS).cyl(.018, .018, .012, 6, x + k * .553, y, .501, 'z');
    }
    for (const k of BOTH) g.hex(BRASS).box(.078, .712, .031, x + k * .646, .455, .484);
    g.hex(TEAK).box(.888, .221, .998, d * .45, .704);
    g.hex(RED).box(.808, .152, .031, d * .45, .707, .505);
    g.hex(GOLD).box(.167, .044, .046, d * .45, .714, .529);
  }
  g.hex(TEAL).box(2.196, .017, .881, .132, .968);
  g.at(-1.66, .961, -.036, .21);
  burnisher(g, phone);
  g.pop();
  // The raised boot, its mate and a hammer laid down on the cutting mat.
  for (const d of BOTH) {
    const x = .38 * d, h = d < 0 ? .212 : .361;
    g.hex(INK).cyl(.159, .112, .079, 10, x, .977, .096);
    g.hex(STEEL).cyl(.046, .036, h, 7, x, 1.036, .096);
    g.hex(BRASS).box(.297, .043, .141, x, 1.036 + h, .096);
    g.at(x, 1.057 + h, .096, -1.2 + d * .158);
    boot(g, 0x983619, true);
    g.pop();
  }
  g.at(.772, 1.022, .291, .37).hex(HIDE).cyl(.023, .028, .439, 7, -.184, 0, 0, 'x');
  g.hex(STEEL).box(.093, .091, .193, .217).pop();
  g.hex(BRASS).box(1.703, .013, .082, -.022, .986, -.319);
  g.at(-.022, .994, -.35, 0, -Math.PI / 2);
  for (let k = -16; k <= 16; k++) g.hex(INK).rectZ(k * .05, k % 4 ? -.03 : -.06, k * .05 + .009, 0, 0);
  g.pop();
  for (let i = 0; i < 4; i++) {
    const x = 1.569 + .231 * (i % 2), y = .961 + .123 * Math.floor(i / 2);
    g.hex(i % 3 === 0 ? RED : TEAL).cyl(.105, .105, .098, 9, x, y, .21);
    g.hex(GOLD).cyl(.11, .11, .025, 9, x, y + .098, .21);
  }
  g.hex(INK).tube([V3(1.309, .961, -.27), V3(1.309, 1.719, -.27),
    V3(.894, 2.176, -.168), V3(.631, 2.176, .098)], .028);
  g.hex(BRASS).sphere(.073, 1.309, 1.719, -.27);
  g.hex(TEAL).cyl(.236, .058, .168, 12, .631, 2, .098);
  g.hex(BRASS).cyl(.239, .241, .021, 12, .631, 1.991, .098, 'y', false);
  g.surf(S.emissive).color(2.379, 1.698, .819).sphere(.111, .631, 1.987, .098).surf(S.concrete);
}

export function cobbler(g: Geo, phone: boolean) {
  g.at(-85.94, 0, 87.653, Math.PI);
  table(g, phone);
  stock(g, phone);
  // The sign hangs from joists above the old shop front. Below them,
  // leave the centre clear all the way to the wall for the reverse view.
  g.hex(RED).box(4.983, 1.068, .171, 0, 2.963, -1.927);
  patterns(g);
  for (const d of BOTH) {
    g.hex(TEAL).box(4.999, .083, .319, 0, 2.963 + d * .56, -1.884);
    g.hex(GOLD).box(5.031, .026, .334, 0, 2.963 + d * .509, -1.884);
    g.hex(TEAK).box(.141, .147, 4.168, d * 2.341, 3.556, -3.028);
    g.hex(JADE).post(.151, 3.568, .153, d * 2.421, 0, -1.933);
    for (const y of [.122, 2.387, 3.384]) g.hex(BRASS).box(.198, .111, .205, d * 2.421, y, -1.929);
  }
  ivy(g, 2.4, 3.577, -1.748, .86, 1.815, phone);
  g.pop();
}
