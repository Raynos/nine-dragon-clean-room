// The post-train shed. Two half arches rise from each side of the concourse.
// Four of the six feet land on the ticket office wall. Over the other
// openings a deep girder takes the thrust to the next available support.
import type { Look } from '../look';
import { Geo, NY, PY, PZ, S, V3 } from '../look/geo';
import { ARCH, SHED } from '../places/stack/trestle';
import { WAITING } from '../places/stack/station-signs';
import { signalCases } from './post-train';

const BLACK = 0x191f21, IRON = 0x33413f, ENAMEL = 0x15695f, COPPER = 0xb48b5f;
const OXIDE = 0xa54327, RED = 0x8e271c, CREAM = 0xe3cb94, SOOT = 0x494139;
const PAIR = [-1, 1];
const { deck, north, south, bents, west, east, z: line, rail, radius } = SHED;
const { centre, span, bay, crown } = ARCH;

function column(g: Geo, x: number, back: boolean, phone: boolean) {
  // The smaller, north member lies against existing ticket office infill.
  g.at(x, 0, back ? north : south, back ? Math.PI : 0);
  g.hex(IRON).surf(S.paintedMetal).post(.187, 5.82, .285, 0, -.335, 0);
  for (const d of PAIR) {
    g.hex(ENAMEL).box(.297, 5.653, .072, 0, 2.335, d * .139);
    g.hex(OXIDE).box(.12, 4.923, .051, 0, 2.605, d * .177);
  }
  g.hex(BLACK).surf(S.bareMetal).post(.422, 1.223, .418, 0, -.325, 0);
  g.hex(ENAMEL).surf(S.paintedMetal).box(.401, .379, .455, 0, .46, 0);
  for (const h of [.205, .728, .923, 3.69, 4.585, 4.881])
    g.hex(h === .923 || h === 4.585 ? COPPER : IRON)
      .box(.451, .095, .438, 0, h, 0, NY);
  if (!phone) {
    for (let i = 0; i < 8; i++)
      g.hex(COPPER).box(.042, .047, .025, 0, 1.068 + i * .335, -.204);
    for (const d of PAIR)
      g.hex(BLACK).tube([V3(d * .106, 3.68, 0), V3(d * .106, 4.98, -1.093)], .081, 4);
  }
  // Etched, ribbed opal shades protect the lights from the descending post.
  if (!back) {
    g.hex(BLACK).box(.412, 1.282, .164, 0, 2.883, -.249);
    g.hex(COPPER).box(.257, 1.253, .185, 0, 2.883, -.299);
    g.color(2.74, 1.733, .815).surf(S.emissive).box(.182, 1.118, .211, 0, 2.883, -.337, PZ);
    for (const h of [-.437, 0, .437])
      g.hex(IRON).surf(S.bareMetal).box(.234, .035, .19, 0, 2.883 + h, -.365, PZ);
    // Brace the roof above the running rail. The near set of carriers
    // passes between this column and the edge of the opposite wheel.
    g.hex(IRON).tube([V3(0, 2.931, .135), V3(0, 5.412, .317), V3(0, 5.614, 2.316)], .132, 4);
    g.hex(ENAMEL).box(.355, .283, 4.142, 0, 5.678, 1.825);
    g.hex(COPPER).box(.379, .093, 4.16, 0, 5.536, 1.825);
    for (const d of PAIR)
      g.hex(BLACK).box(.126, .793, .109, 0, 5.129, line + radius * d - south);
  }
  g.pop();
}

function rib(g: Geo, x: number, phone: boolean) {
  column(g, x, false, phone);
  if (x > 22 && x < 50) column(g, x, true, phone);
  g.at(x, 0, centre);
  g.hex(BLACK).surf(S.bareMetal).box(.249, .118, span * 2 + .31, 0, 4.99, 0);
  g.hex(COPPER).box(.263, .036, span * 2, 0, 4.916, 0);
  // Slender diagonals meet at the bottom chord. Keep daylight between
  // the riveted edges so approaching players see across several bays.
  for (const d of PAIR) {
    for (let i = 1; i < bay.length; i++) {
      const p = V3(0, crown[i - 1], d * bay[i - 1]);
      const q = V3(0, crown[i], d * bay[i]);
      g.hex(ENAMEL).surf(S.paintedMetal).tube([p, q], .223, 4);
      g.hex(OXIDE).tube([p.setY(p.y - .168), q.setY(q.y - .168)], .116, 4);
      const t = V3(0, 5.01, d * (bay[i - 1] + bay[i]) * .5);
      g.hex(IRON).surf(S.bareMetal).tube([p, t, q], .082, 4);
      if (!phone) g.hex(COPPER).cyl(.108, .108, .247, 8, -.123, 5.02, t.z, 'x');
    }
    g.hex(IRON).box(.201, .86, .162, 0, 5.345, d * span);
    g.hex(COPPER).box(.317, .372, .261, 0, 5.133, d * span);
  }
  g.hex(RED).surf(S.paintedMetal).box(.358, .546, .432, 0, 7.49, 0);
  g.hex(IRON).box(.094, 2.39, .111, 0, 6.169, 0);
  g.hex(BLACK).box(.38, .286, 1.212, 0, 5.089, 0);
  g.color(2.281, 1.316, .543).surf(S.emissive).box(.39, .11, .973, 0, 5.091, 0);
  g.pop();
}

function canopy(g: Geo, look: Look, phone: boolean) {
  const length = bents[bents.length - 1] - bents[0], mid = bents[0] + length * .5;
  for (const x of bents) rib(g, x, phone);
  for (const d of PAIR) {
    const outer = centre + d * span;
    g.hex(IRON).surf(S.paintedMetal).box(length, .491, .287, mid, 5.555, outer);
    for (const h of [5.263, 5.831])
      g.hex(RED).box(length + .327, .106, .413, mid, h, outer);
    g.hex(COPPER).box(length, .067, .416, mid, 5.186, outer);
    for (let j = 1; j < bay.length; j++)
      g.hex(IRON).box(length, .151, .122, mid, crown[j], centre + d * bay[j]);
  }
  g.hex(BLACK).surf(S.corrugated).box(length, .192, .318, mid, crown[0] + .145, centre);
  for (let i = 1; i < bents.length; i++) {
    const w = bents[i] - bents[i - 1], x = bents[i] - w * .5;
    // Lapped corrugated eaves and a broken clerestory at the crown.
    // Strips of dirty glass and open slots alternate over the waiting side.
    for (const d of PAIR) {
      for (let j = 1; j < bay.length; j++) {
        const rise = crown[j] - crown[j - 1], run = bay[j] - bay[j - 1];
        const z = centre + d * (bay[j - 1] + run * .5);
        const len = Math.hypot(run, rise);
        g.at(x, crown[j - 1] + rise * .5 + .136, z, 0, -d * Math.atan2(rise, run));
        if (j === 3) {
          g.hex(d > 0 ? 0x3f5853 : 0x695645).surf(S.corrugated).box(w, .087, len, 0, .013, 0);
        } else {
          for (let k = 0; k < 4; k++) {
            if ((k + i + j) % (j === 1 ? 3 : 2)) continue;
            g.hex(k % 2 ? 0x628087 : 0x5b6d65).surf(S.tile)
              .box(w * .247, .033, len, w * (k - 1.5) / 4, 0, 0);
          }
        }
        for (let k = 1; k < 4; k += phone ? 2 : 1)
          g.hex(IRON).surf(S.bareMetal).box(.066, .134, len, w * (k - 2) / 4, -.026, 0);
        g.pop();
      }
      g.at(x, 4.913, centre + d * 2.976);
      g.hex(BLACK).surf(S.bareMetal).box(w, .098, .112, 0, .106, 0);
      g.hex(i % 2 ? ENAMEL : RED).surf(S.paintedMetal).box(w * .648, .235, .463, 0, -.029, 0);
      for (const t of PAIR) {
        g.hex(COPPER).surf(S.bareMetal).box(.264, .246, .501, w * .305 * t, -.03, 0);
        g.color(2.176, 2.376, 2.431).surf(S.emissive).box(w * .551, .089, .125, 0, -.165, t * .094, PY);
      }
      g.pop();
    }
    const warm = i % 2 === 1;
    look.lamp({ x, y: deck + 4.51, z: centre + (warm ? 2.969 : -2.969),
      r: warm ? 1 : .69, g: warm ? .69 : .873, b: warm ? .344 : 1, power: 26.8, radius: 7.74 });
  }
}

function turnwheel(g: Geo, x: number, phone: boolean) {
  g.at(x, rail, line);
  g.hex(IRON).surf(S.bareMetal).box(.575, .565, 3.742, 0, .886, -.327);
  g.hex(RED).surf(S.paintedMetal).cyl(.414, .414, 1.326, phone ? 9 : 16, 0, -.34, 0);
  g.hex(BLACK).surf(S.bareMetal).cyl(.372, .389, .136, 9, 0, -.418, 0);
  g.hex(COPPER).cyl(.235, .235, .237, 8, 0, -.534, 0);
  for (let i = 0; i < 4; i++)
    g.at(0, 0, 0, i * Math.PI / 4).hex(IRON).box(radius * 2, .18, .143).pop();
  const n = phone ? 12 : 20;
  const ring = Array.from({ length: n + 1 }, (_, i) => V3(Math.sin(Math.PI * 2 * i / n) * radius, 0, Math.cos(Math.PI * 2 * i / n) * radius));
  g.hex(COPPER).tube(ring, .128, 5);
  g.hex(OXIDE).surf(S.paintedMetal).tube(ring.map(p => p.setY(.136)), .154, 5);
  g.pop();
}

function parcels(g: Geo, phone: boolean) {
  for (const x of [west, east]) turnwheel(g, x, phone);
  for (const t of PAIR) {
    const z = line + t * radius;
    g.hex(BLACK).surf(S.bareMetal).box(east - west, .191, .17, (west + east) * .5, rail, z);
    g.hex(OXIDE).surf(S.paintedMetal).box(east - west, .09, .264, (west + east) * .5, rail + .119, z);
    g.hex(COPPER).surf(S.bareMetal).box(east - west, .044, .233, (west + east) * .5, rail - .079, z);
  }
  // Short half-drop over the baggage line, perforated between the beams.
  for (let i = 1; i < bents.length; i++) {
    const w = bents[i] - bents[i - 1], x = bents[i] - w * .5;
    g.hex(SOOT).surf(S.corrugated).box(w, .151, 3.873, x, 5.914, 46.011);
    g.hex(IRON).surf(S.paintedMetal).box(w, .37, .127, x, 5.717, 47.92);
    for (let k = -1; k <= 1; k++) {
      g.hex(i % 2 ? RED : ENAMEL).box(w * .28, .584, .174, x + w * k * .333, 5.548, 47.941);
      g.hex(CREAM).box(w * .272, .067, .184, x + w * k * .333, 5.312, 47.943);
    }
  }
}

export function concourse(g: Geo, look: Look) {
  const phone = look.tier.name === 'phone';
  g.at(0, deck, 0);
  // The cold cabinet also lights the floor, nearest seat and passers-by.
  // Register once with the architecture so walking away can't add lamps.
  look.lamp({x:WAITING.machine, y:WAITING.y+1.432, z:WAITING.frontZ+.536,
    r:.673, g:.928, b:1, power:1.634, radius:1.73});
  canopy(g, look, phone);
  apron(g, phone);
  transfer(g);
  parcels(g, phone);
  signalCases(g);
  g.pop();
}

// Diamonds of cream and green marble on a strip of dark terrazzo.
// Brass expansion plates bridge the worn edges between separate pours.
function terrazzo(g: Geo, length: number, phone: boolean) {
  const h = .011;
  const top = (x: number, z: number, w: number, d: number, y: number) => {
    g.quad(V3(x - w / 2, y, z - d / 2), V3(x - w / 2, y, z + d / 2),
      V3(x + w / 2, y, z + d / 2), V3(x + w / 2, y, z - d / 2));
  };
  g.hex(0x253e3e).surf(S.stone);
  top(0, 0, length, .731, h);
  for (const d of PAIR) {
    g.hex(COPPER).surf(S.bareMetal);
    top(0, .314 * d, length, .041, h + .004);
    g.hex(CREAM).surf(S.tile);
    top(0, .244 * d, length, .068, h + .004);
  }
  const n = Math.ceil(length * .7), w = length / n;
  for (let i = 0; i < n; i++) {
    const x = (i + .5) * w - length / 2;
    // Lay individual inserts in their actual bevels. A missing insert leaves
    // the dark cement below it exposed.
    if ((i + n) % 11 !== 2) {
      g.at(x, 0, 0, Math.PI / 4);
      g.hex(i % 3 === 2 ? OXIDE : CREAM).surf(S.tile);
      top(0, 0, .246, .246, h + .004);
      if (!phone) {
        g.hex(ENAMEL);
        top(0, 0, .114, .114, h + .008);
      }
      g.pop();
    }
    if (!phone || (i & 1)) {
      g.hex(i % 4 ? 0x38675d : 0x49786b).surf(S.tile);
      top(x + .311, 0, .179, .181, h + .004);
      top(x - .311, 0, .179, .181, h + .004);
    }
    if (!(i % 4) && i) {
      g.hex(COPPER).surf(S.bareMetal);
      top(x - w / 2, 0, .057, .707, h + .007);
    }
  }
}

function apron(g: Geo, phone: boolean) {
  // Split the border at the street openings. No strip runs across the
  // painted freight trail, train platform, or the red car shed lights.
  for (const [z, a, b] of [[42.55, 9.3, 23.46], [42.55, 28.52, 55.176],
      [35.89, 22.659, 33.62], [35.89, 38.66, 49.49]]) {
    g.at((a + b) * .5, 0, z);
    terrazzo(g, b - a, phone);
    g.pop();
  }
  for (const [x, a, b] of [[9.52, -9.86, 18.92], [16.51, -9.86, 9.68], [16.51, 14.31, 18.92]]) {
    g.at(x, -4.97, (a + b) * .5, Math.PI / 2);
    terrazzo(g, b - a, phone);
    g.pop();
  }
}

function transfer(g: Geo) {
  g.at(55.713, 3.982, 39.033, -Math.PI / 2);
  g.hex(BLACK).surf(S.bareMetal).box(5.76, 1.677, .237);
  for (const d of PAIR) {
    g.hex(COPPER).box(5.761, .086, .244, 0, .74 * d, 0);
    g.hex(BLACK).box(.126, .363, .189, 2.133 * d, .884, -.114);
    g.hex(OXIDE).box(.182, 1.683, .268, 2.834 * d, 0, 0);
    g.hex(IRON).box(.161, .135, .262, 2.13 * d, 1.013, -.113);
    g.hex(CREAM).box(.072, 1.34, .275, 2.829 * d, 0, 0);
  }
  g.color(2.584, 1.767, .644).surf(S.emissive).box(4.866, .037, .21, 0, -.851, -.022);
  g.pop();
}
