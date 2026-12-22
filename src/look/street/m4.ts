// The street under the glide of mission 4, by day: what the street kit does not bring by itself. The plan is the mission's (src/one/m4/ward.ts).
//
//   const { look, solids, lamps, things } = streetLook(PLAN, wardRoofs);
import { BRIDGES, DEEP, LANE, STREET, WARD, glideAt } from '../../one/m4/ward';
import { leafPot } from '../green/plants';
import type { Block } from '../kit/block';
import type { Paint, V3 } from '../parts/shape';
import { dice } from '../stand/street';

/** how far back the roofs are furnished: the houses are 10 m deep */
const BACK = 10;
const TIN: Paint = { scan: 'roof-tin', tint: [1.05, 1.02, 1], grime: .6 }, RUST: Paint = { scan: 'roof-tin', tint: [1.35, .72, .5], grime: .8 }, TAR: Paint = { scan: 'concrete-dark', tint: [.95, .93, .9], grime: .8 }, BED: Paint = { scan: 'wood-planks', tint: [.7, .62, .5], grime: .6 }, SOIL: Paint = { scan: 'plain', tint: [.05, .032, .02] }, WALL: Paint = { scan: 'plaster-mossy', tint: [1.1, 1.08, 1], grime: .7 }, POST: Paint = { scan: 'metal-flaking', tint: [.8, .74, .7], grime: .8 };
/** What one sees of the houses from above, as he flies over them: tin sheds, beds of greens, washing, tanks, aerials. Each roof is cut into places 4 to 5 m long. */
export function wardRoofs(b: Block): void {
  const s = b.walls;
  for (const f of STREET.fronts) {
    const long = Math.hypot(f.right[0] - f.left[0], f.right[1] - f.left[1]), r = dice(Math.round(f.top * 100) + Math.round(f.left[1] * 7)), n = Math.max(1, Math.round(long / 4.6)), side = f.left[0] < 0 ? -1 : 1, y = f.top + .02;
    // (in this frame x runs along the front, -z back over the roof)
    s.at([f.left[0], 0, f.left[1]], side < 0 ? 90 : -90, () => s.box([.1, y - .3, -BACK + .1], [long - .1, y, -.3], TAR, { skip: 'xXyzZ' }));
    for (let i = 0; i < n; i++) for (const back of [0, 1]) {
      const x = long * (i + .5) / n, wide = long / n, z = back ? -7.3 : -3.2, k = r(), at: V3 = side < 0 ? [f.left[0] + z, y, f.left[1] - x] : [f.left[0] - z, y, f.left[1] + x], turn = side < 0 ? 90 : -90, seed = Math.round(r() * 1e4);
      b.at(at, turn, () => {
        if (k < .3) { // a shed that somebody lives in, its tin roof leaning
          const w = wide * .42, h = 2 + r() * .5, d = 1.5 + r() * .4, tin = r() < .55 ? TIN : RUST; s.box([-w, 0, -d], [w, h, d], r() < .5 ? WALL : { ...BED, turn: true }, { skip: 'yY' }); s.quad([-w - .25, h - .05, d + .35], [w + .25, h - .05, d + .35], [w + .25, h + .5, -d - .25], [-w - .25, h + .5, -d - .25], tin); s.quad([w + .25, h - .11, d + .35], [-w - .25, h - .11, d + .35], [-w - .25, h + .44, -d - .25], [w + .25, h + .44, -d - .25], tin);
          s.quad([-w - .25, h - .11, d + .35], [w + .25, h - .11, d + .35], [w + .25, h - .05, d + .35], [-w - .25, h - .05, d + .35], tin); s.pane({ at: [-.5, .8, d + .02], wide: 1, tall: .9, room: seed % 8, lit: 0 }); return;
        }
        if (k < .55) { for (const row of [-.9, .5]) { s.box([-wide * .4, 0, row - .4], [wide * .4, .34, row + .4], BED, { bevel: .015, skip: 'y', top: SOIL }); for (let p = -wide * .4 + .3; p < wide * .4 - .1; p += .72) b.at([p, .1, row + (r() - .5) * .2], r() * 360, () => leafPot(b.leaves, b.walls, { seed: seed + Math.round(p * 9), size: .5 + r() * .3, near: 0 })); } return; }
        if (k < .75) { for (const e of [-1, 1]) for (const q of [-1.1, 1.1]) s.tube([[e * wide * .42, 0, q], [e * wide * .42, 2.1, q]], .028, POST, 5); for (const q of [-1.1, 1.1]) b.draw('line', [-wide * .42, 2.05, q], 0, { seed: seed + q, to: [wide * .84, 0, 0] }); return; }
        if (k < .87) { b.draw('cistern', [0, 0, 0], r() * 360, { seed }); if (r() < .5) b.draw('cistern', [1.5, 0, .2], r() * 360, { seed: seed + 1 }); return; }
        b.draw('aerial', [r() - .5, 0, 0], r() * 360, { seed }); if (r() < .6) b.draw('crates', [1.2, 0, .6], r() * 90, { seed });
      });
    }
  }
  // washing from wall to wall, as thick as it can hang under the way he flies, and none where a bridge is
  const r = dice(4409); for (let z = 6; z < WARD.to - 3; z += 3.1) {
    if (BRIDGES.some((q) => Math.abs(q.z - z) < DEEP + 1.2)) continue; const half = z > WARD.from ? WARD.half : LANE, top = Math.min(glideAt(z) - 8.2, ...STREET.fronts.filter((f) => z > Math.min(f.left[1], f.right[1]) && z < Math.max(f.left[1], f.right[1])).map((f) => f.top - 1)), low = 5.2;
    for (let y = low + r() * 2.5; y < top; y += 3.4 + r() * 3) if (r() < .62) b.draw(r() < .12 ? 'lanterns' : 'line', [-half + .1, y, z + r() * 1.4], 0, { seed: Math.round(z * 10 + y), open: false, to: [2 * half - .2, (r() - .5) * .9, (r() - .5) * .8] });
  }
}
