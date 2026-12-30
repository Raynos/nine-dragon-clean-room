// Folded strips of cloth with a narrow return at each end. A pair meet
// over the turned edge of a jacket and loop round the shank of a button.
import { Vector3 } from 'three/webgpu';
import { fastening, type Wardrobe } from '../hero/garments';
import { MAT, Skin } from '../hero/geo';

const full = [[5, -3], [15, -2.5], [28, -5], [35, 0], [28, 5], [15, 2.5], [5, 3]];
// A single straight run out and back is enough for the phone portrait.
const straight = [full[0], full[2], full[3], full[4], full[6]];

/** Cut with the coat so the work follows the wearer's shoulders and
 * shares the cloth's draw. A jacket with no buttons takes an inset bead. */
export function frogs(w: Wardrobe, bead: number[], thread: number[]) {
  const { B, gear: g } = w, mm = B.s / 1000, v = new Vector3(), skin = new Skin();
  if (!w.placket || w.out.apron) return;
  const start = g.mark(), turn = B.q < .4 ? straight : full;
  for (const t of [.14, .32, .5]) {
    const fit = fastening(w, t)!;
    const place = (x: number, y: number, z: number, mat: number, tint: number[], tone: number) => {
      v.copy(fit.at).addScaledVector(fit.across, x * mm).addScaledVector(fit.up, y * mm).addScaledVector(fit.out, z * mm);
      B.torsoSkin(v, skin.clear());
      g.vert(v, skin, x * mm, y * mm, mat, [tint[0] * tone, tint[1] * tone, tint[2] * tone, 1]);
    };
    if (!w.out.buttons) {
      const first = g.verts;
      place(0, 0, 10, MAT.metal, bead, 1.05);
      for (const [r, z, shade] of [[6, 8, .85], [8, .8, .44]]) {
        for (let j = 0; j < 7; j++) {
          const a = j * Math.PI * 2 / 7;
          place(r * Math.cos(a), r * Math.sin(a), z, MAT.metal, bead, shade);
        }
      }
      for (let j = 0; j < 7; j++) {
        const a = first + 1 + j, b = first + 1 + (j + 1) % 7;
        g.tri(first, a, b); g.quad(a, a + 7, b + 7, b);
      }
    }
    // A shallow ridge on each side where the two layers are sewn shut.
    // Beyond the folded placket they come down to the thinner coat.
    for (const side of [-1, 1]) {
      g.grid(2, turn.length - 1, (i, j) => {
        const [x, y] = turn[i], a = turn[Math.max(i - 1, 0)], b = turn[Math.min(i + 1, turn.length - 1)];
        const dx = b[0] - a[0], dy = b[1] - a[1], k = (j - 1) * 2.6 / Math.hypot(dx, dy);
        const height = (j === 1 ? 4.1 : 1) - (x > 15 ? 8.7 : 0);
        place(side * (x + k * dy), y - k * dx, height, MAT.silk, thread, j === 1 ? 1 : .36);
        return g.verts - 1;
      }, side < 0);
    }
  }
  g.smooth(start);
}
