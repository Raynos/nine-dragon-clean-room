// One panel of the shared detail sheet. The narrow strip at its foot
// belongs to the reflective trim. The rest is a worn plate with webbing.
// Heights drive both the normal and the shading down in each seam.
export const STRIP = { mid: .125, half: .095 }, PLATE = { mid: .625, half: .345 };
export const SLEEVE = { mid: .048, half: .018 }, LABEL = { mid: .158, half: .062 };
const cap = (v: number) => Math.max(0, Math.min(1, v));
const phase = (s: number) => Math.abs(s - Math.round(s));
const thread = (s: number, d: number) => cap(1.35 - Math.abs(d)) * cap(1.87 - phase(s / 5) * 4);

// Two name strips sharing a row of the carrier texture. Packed rows of
// 22 hand-drawn stencil cells. These are the roles in foes/kinds/baton
// and kit/sergeant. Top row first, least significant bit on the left.
const lettering = [
  // 巡
  [0x084202, 0x1ce70f, 0x0c631e, 0x0c633c, 0x0e7390, 0x0631be, 0x0631bf, 0x0739fe, 0x0318d8, 0x0739fc, 0x0631fc,
   0x0e73bc, 0x0c6330, 0x0c6330, 0x1ce738, 0x18c638, 0x18c638, 0x00007c, 0x0000fc, 0x3fffce, 0x3fff87, 0x0ff003],
  // 場
  [0x0ffe00, 0x1fff08, 0x1c0718, 0x1fff18, 0x1fff18, 0x1fff18, 0x1c077e, 0x1fffff, 0x0ffe7e, 0x000018, 0x3fff98,
   0x3fff98, 0x001c18, 0x1ffc98, 0x3ffff8, 0x1bb7f8, 0x1999fe, 0x19dcef, 0x18ce40, 0x18e700, 0x0f7380, 0x0e3000],
  // 長
  [0x07ffe0, 0x07fff0, 0x000070, 0x000070, 0x03fff0, 0x03fff0, 0x000070, 0x01fff0, 0x03fff0, 0x01fff0, 0x000070,
   0x3fffff, 0x3fffff, 0x061c70, 0x073870, 0x03b870, 0x01f070, 0x01ec70, 0x03cff0, 0x0f87f0, 0x3e01f0, 0x380020],
  // 保
  [0x000040, 0x0fffe0, 0x1fff60, 0x1c0370, 0x1c0330, 0x1c0338, 0x1c0338, 0x1fff3c, 0x1fff3e, 0x0fff3f, 0x00603f,
   0x3fffbb, 0x3ffff8, 0x3fffb8, 0x03fc38, 0x077c38, 0x0e6e38, 0x1c6738, 0x3863b8, 0x3861f8, 0x3060b8, 0x006038],
  // 安
  [0x000700, 0x000700, 0x000e00, 0x1ffffc, 0x1ffffc, 0x1c000e, 0x1c0606, 0x0c0706, 0x080702, 0x3fffff, 0x3fffff,
   0x0181c0, 0x01c0c0, 0x00c0e0, 0x00e3e0, 0x007fc0, 0x007e00, 0x01fe00, 0x03cfc0, 0x0f03f8, 0x1e00fe, 0x18001e],
] as const;

// The long coat and cap mark the sergeant. Paired stripes repeat
// on either side of the rank. Keep a clear edge of bright tape so
// a running guard stays legible from the next car in rain.
function ink(x: number, y: number, chief: boolean): boolean {
  const ax = Math.abs(x);
  if (ax > (chief ? 39 : 30)) {
    const bar = ax + .33 * y;
    return Math.abs(y) < 8 && (Math.abs(bar - 47) < 1.8 || chief && Math.abs(bar - 42) < 1.5);
  }
  const row = Math.floor(11 - y);
  if (row < 0 || row >= 22) return false;
  const slot = chief ? (x < -12 ? 0 : x > 12 ? 2 : 1) : (x < 0 ? 3 : 4);
  const col = Math.floor(11 + x - (chief ? 24 * (slot - 1) : slot === 3 ? -14 : 14));
  return col >= 0 && col < 22 && !!(lettering[slot][row]! & (1 << col));
}

export function carrier(u: number, v: number, grime: number, grain: number): [height: number, variation: number] {
  const x = (u - .5) * 256, across = Math.abs(x);
  if (v < .25) {
    // Short sleeve trim across the bottom. The two printed tapes
    // sit above it, one centred where the texture wraps.
    const sleeve = v < .08, panel = sleeve ? SLEEVE : LABEL;
    const chief = Math.abs(x) > 64, local = chief ? x - Math.sign(x) * 128 : x;
    const along = sleeve ? x : local * 2, across = Math.abs(along);
    const y = (v - panel.mid) / panel.half * 25, edge = 25 - Math.abs(y);
    // Two lockstitches hold the tape onto the darker binding. Short
    // transverse reinforcing stitches at the ends prevent the corners lifting.
    const seam = thread(along, edge - 2.4) + thread(y, across - 113);
    const rim = cap(1.3 - Math.abs(edge - 4.5));
    const tape = cap(edge - 3) * cap(112 - across);
    const creases = cap(1.3 - phase((x + .4 * y) / 24) * 20);
    const beads = phase(46 * u + y * .19) + grain;
    // The ink fills the pits between the beads and takes a duller
    // finish. A little tape shows through along the old folds.
    if (!sleeve && ink(local, (v - LABEL.mid) * 256, chief)) {
      return [.65 + .065 * grain, .022 + .042 * grime + .29 * creases];
    }
    // The sleeve has only nine rows. Reserve a full dark edge texel
    // there so the binding survives downsampling.
    const bind = sleeve ? .21 + .79 * cap((edge - 4.8) * .33) : 1;
    return [.27 + .36 * tape + .38 * seam + .15 * rim - .12 * creases + .1 * beads,
      (.098 + .49 * tape + .31 * seam + .25 * rim - .13 * creases + .18 * grime + .10 * beads) * bind];
  }
  const y = (v - PLATE.mid) / PLATE.half * 128;
  const edge = Math.min(118 - across, 128 - Math.abs(y));
  const border = cap(2 - Math.abs(edge - 9)), rub = cap(1 - Math.abs(edge - 12));
  const dirt = .26 * grime + .13 * grain;
  let h = .56 - .25 * border + .12 * rub + .19 * dirt;
  let a = .51 - .28 * border + .29 * rub + dirt;
  // The slotted heads sit in recessed washers, above and below the webbing.
  const dx = across - 88, dy = Math.abs(y) - 94;
  if (Math.abs(dx) < 12 && Math.abs(dy) < 12) {
    const r = Math.sqrt(dx * dx + dy * dy), washer = cap(1.8 - Math.abs(r - 8)), bolt = cap(6.2 - r);
    const slot = cap(1.45 - Math.abs(x < 0 ? dy - dx * .4 : dy + dx * 1.25)) * bolt;
    h += .12 * washer + .31 * bolt - .22 * slot;
    a += .57 * bolt + .31 * washer - .8 * slot - .28 * cap(1.2 - Math.abs(r - 6.7));
  }
  if (y < 2 && y > -86 && across < 109) {
    // Three free spans between bar tacks. A light running along the back
    // picks out the rolled lip of each span, even on a dark jacket.
    const from = 2 - y, run = Math.floor(from / 29), row = from - run * 29;
    const d = Math.min(row, 29 - row), k = cap(d - 3) * cap(108 - across);
    const bar = phase(x / 51) * 51, bunch = cap(.1 * (bar - 2));
    const seam = thread(x, d - 6) + thread(y, bar - 2);
    const ridge = cap(1.5 - Math.abs(d - 4)), valley = cap(1.9 - Math.abs(d - 2.6));
    h += k * (.06 + .13 * bunch + .17 * seam + .1 * grain) + .15 * ridge - .27 * valley;
    a += k * (-.22 + .11 * bunch + .28 * seam + .13 * grain) + .17 * ridge - .31 * valley;
  }
  // Long scuffs close to the corner that takes a sliding fall.
  const scar = cap(1.2 - Math.abs(x * .63 + y - 124 - 2 * grime)) * cap((x - 50) / 29);
  return [h - .18 * scar, a + .32 * scar];
}
