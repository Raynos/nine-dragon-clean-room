import type { Paint, Shape } from '../../look/parts/shape';
import { BLACK, plain, turned } from '../../look/things/make';

const milk = plain([1, .77, .46], { glow: .85 });
const skirt = (glow: number): Paint => plain([.78, .013, .003], { wet: .87, glow });

// Moulded plastic market shades with a rolled lip, warm underside and
// four vents between the shoulder and the lampholder. The bulb hangs
// below the rim. Seen from the side, the shop is lit through the red shell.
export function produceLamp(s: Shape, i: number, wire: Paint): void {
  const red = i === 1 || i === 3 || i === 4 || i === 6 || i === 8;
  const y = red ? 2.52 + ((i * 3) % 5 - 3) * .032 : 2.61;
  s.tube([[0, y + .17, 0], [0, 3, 0]], .008, wire, 4);
  if (red) {
    const hot = plain([1, .28, .073], { glow: .18, wet: .6 });
    const c = skirt(.14), rim = skirt(.042), shoulder = skirt(.1);
    const n = i === 1 ? 24 : 10;
    turned(s, [0, y, 0], [
      [.184, 0], [.193, 0], [.187, .054], [.166, .1], [.122, .134],
      [.054, .149], [.119, .125], [.164, .086], [.184, 0],
    ], c, n, { paints: [rim, c, c, c, shoulder, hot, hot, hot] });
    turned(s, [0, y, 0], [[.016, .199], [.016, .23], [0, .23]], BLACK, 6);
    // Little openings show the white socket and reflected light.
    turned(s, [0, y, 0], [[.056, .14], [.038, .199]], plain([.85, .35, .095], { glow: .24 }), 8);
    turned(s, [0, y, 0], [[.041, .195], [.016, .206]], c, 8);
    for (let j = 0; j < 4; ++j) s.at([0, 0, 0], j * 90 + 24, () =>
      s.quad([-.013, y + .147, .061], [.013, y + .147, .061], [.01, y + .199, .041], [-.01, y + .199, .041], shoulder));
    turned(s, [0, y, 0], [[0, -.039], [.028, -.033], [.049, -.012], [.056, .014],
      [.049, .041], [.025, .074], [.016, .147]], milk, i === 1 ? 16 : 8);
  } else {
    turned(s, [0, y, 0], [[0, 0], [.052, .018], [.067, .073], [.025, .136]], milk, 8);
    turned(s, [0, y, 0], [[.026, .132], [.026, .176], [0, .18]], BLACK, 6);
  }
  // The point light is outside the glass so the grid can reach the counter.
  s.lamp({ at: [0, y - .086, 0], colour: red ? [1, .515, .236] : [1, .62, .3], power: 48, reach: 7, kind: 'lamp' });
}
