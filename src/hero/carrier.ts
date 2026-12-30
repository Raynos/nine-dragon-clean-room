// One panel of the shared detail sheet. The narrow strip at its foot
// belongs to the reflective trim. The rest is a worn plate with webbing.
// Heights drive both the normal and the shading down in each seam.
export const STRIP = { mid: .125, half: .095 }, PLATE = { mid: .625, half: .345 };
const cap = (v: number) => Math.max(0, Math.min(1, v));
const phase = (s: number) => Math.abs(s - Math.round(s));
const thread = (s: number, d: number) => cap(1.35 - Math.abs(d)) * cap(1.87 - phase(s / 5) * 4);

export function carrier(u: number, v: number, grime: number, grain: number): [height: number, variation: number] {
  const x = (u - .5) * 256, across = Math.abs(x);
  if (v < .25) {
    const y = (v - STRIP.mid) / STRIP.half * 25, edge = 25 - Math.abs(y);
    // Two lockstitches hold the tape onto the darker binding. Short
    // transverse reinforcing stitches at the ends prevent the corners lifting.
    const seam = thread(x, edge - 2.4) + thread(y, across - 113);
    const rim = cap(1.3 - Math.abs(edge - 4.5));
    const tape = cap(edge - 3) * cap(112 - across);
    const creases = cap(1.3 - phase((x + .4 * y) / 24) * 20);
    const beads = phase(46 * u + y * .19) + grain;
    return [.27 + .36 * tape + .38 * seam + .15 * rim - .12 * creases + .1 * beads,
      .098 + .49 * tape + .31 * seam + .25 * rim - .13 * creases + .18 * grime + .10 * beads];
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
