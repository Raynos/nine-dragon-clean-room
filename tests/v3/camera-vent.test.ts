// The grey box visible in the turn out of the M20 stairhead. Measure the
// actual merged deck from each side. Colour alone cannot open the intake.
import { expect, test } from 'vitest';
import { Set4 } from '../../src/look/hall/build';
import { deck } from '../../src/one/roof/roof';
import { sightLines } from '../../tools/v3/camera/geometry';

const x = -3.6, z = 6.2;
const old = new Set4();
old.box(-4.2, -3, 0, .7, 5.6, 6.8, { scan: 'plain', tint: [.14, .14, .14], metal: .7 }, { bevel: .04 });
const inside = (b: { x: number; z: number }) => Math.hypot(b.x - x, b.z - z) < 1;

async function profiles(s: Set4) {
  const mesh = await sightLines({ look: { shapes: { top: s.shape } }, prints: [], ground: { solids: s.solids },
    solids: s.light, lamps: s.shape.lamps });
  try {
    const openings = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([dx, dz]) => {
      const ray = (y: number) => {
        const to = { x: x + dz! * .2, y, z: z - dx! * .2 };
        return mesh.hit({ x: to.x + dx! * 1.2, y, z: to.z + dz! * 1.2 }, to)!.distance;
      };
      const edges = [];
      for (let mm = 135; mm <= 535; mm += 5) {
        if (ray(mm / 1000) < ray((mm - 5) / 1000) - .045) edges.push(mm);
      }
      return edges;
    });
    // Cross the bars between the long straps and clear of the boss.
    const heights = Array.from({ length: 65 }, (_, i) => {
      const p = { x: x + .13, y: 1.2, z: z + (i - 32) * .01 };
      return p.y - mesh.hit(p, { ...p, y: .2 })!.distance;
    });
    const grille = heights.filter((h, i) => i && h - heights[i - 1]! > .015).length;
    return { openings, grille };
  } finally { mesh.free(); }
}

test.each([0, .02])('the roof vent has openings above and all around on the %s m wet deck', async water => {
  const roof = new Set4();
  deck(roof, { water }, false);
  expect(roof.solids.filter(inside)).toEqual(old.solids);
  expect(roof.light.filter(inside)).toEqual(old.light);
  expect(roof.shape.lamps.filter(l => inside({ x: l.at[0], z: l.at[2] }))).toHaveLength(0);
  expect(await profiles(old)).toEqual({ openings: [[], [], [], []], grille: 0 });
  const actual = await profiles(roof);
  // Four folded edges and then the overhang of the lid at 532 mm.
  expect(actual.openings).toEqual(Array(4).fill([150, 245, 340, 435, 535]));
  expect(actual.grille).toBe(7);
});
