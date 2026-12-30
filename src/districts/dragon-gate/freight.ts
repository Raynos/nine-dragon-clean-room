import { plasticCrate } from '../../look/things/market';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { PLANK, dye, dyed, plain } from '../../look/things/make';

const kraft = dyed([.34, .215, .113], { grime: .43 });
const lid = dyed([.385, .28, .16], { grime: .36 });
const ink = plain([.045, .027, .014]);
const bands = [[.58, .036, .012], [.024, .28, .215], [.7, .465, .055]] as const;
const H = .28;

function carton(s: Shape, kind: number, worn: boolean): void {
  const strap = plain(bands[kind]!, { wet: .65 });
  s.box([-.26, 0, -.18], [.26, .251, .18], worn ? dye(kraft, .74) : kraft, { skip: 'yY', bevel: .006 });
  s.box([-.265, .221, -.185], [.265, H, .185], worn ? dye(lid, .82) : lid, { top: dye(lid, .26), skip: 'y' });

  // The freight office in the Goods Yard uses the same name and colours.
  s.board({ id: 'carter', at: [-.126, .056, .181], wide: .252, tall: .098, glow: 0 });
  const strip = (x: number, y: number, z: number, width: number, high: number, paint: Paint) =>
    s.quad([x,y,z], [x+width,y,z], [x+width,y+high,z], [x,y+high,z], paint);
  strip(-.265, .237, .186, .53, .018, strap);
  for (const side of [-1,1]) {
    const x = side * .181 + (worn ? -.012 : .008);
    strip(x, .002, .182, .014, .219, strap);
    strip(x, .22, .187, .014, .06, strap);
    s.quad([x,H+.001,.185], [x+.014,H+.001,.185], [x+.014,H+.001,-.185], [x,H+.001,-.185], strap);
    // Vent holes along the fold, a handhold at either end.
    for (let j = 0; j < 3; ++j) strip(side * .087 - .035 + j * .03, .18, .181, .017, .011, ink);
    s.at([side * .261,0,0], side * 90, () => {
      strip(-.066, .162, 0, .132, .036, ink);
      strip(-.064, .16, .001, .128, .005, lid);
      strip(-.184, .237, .005, .368, .018, strap);
    });
  }
}

// The seller uses his last blue return crate for silk, paper cores and
// bamboo spars. A bound roll shows the hollow end of its cardboard tube.
function rolls(s: Shape): void {
  const blue = plain([.039, .13, .23], { wet: .3 });
  const red = plain([.61, .023, .04], { wet: .27 });
  const jade = plain([.028, .39, .24], { wet: .21 });
  const bamboo = dyed([.34, .24, .11]);
  const tie = plain([.69, .43, .12]);
  const roll = (x: number, z: number, lean: number, h: number, r: number, silk: Paint) => {
    const a = (y: number): V3 => [x + lean * y, y, z + y * .04];
    // End the fabric before the cardboard core. Match the facets of
    // each tie to the roll so it stays outside at grazing angles.
    s.tube([a(.025), a(h - .001)], r, silk, 16);
    s.tube([a(h-.001), a(h)], r, dye(silk, .34), 16, true);
    for (const y of [.12, h - .083]) s.tube([a(y), a(y + .01)], r + .0015, tie, 16);
    s.tube([a(h), a(h + .015)], .021, lid, 10, true);
    s.tube([a(h + .015), a(h + .016)], .015, ink, 10, true);
  };
  roll(-.129, .064, -.18, .56, .052, red);
  roll(-.032, .041, -.04, .51, .042, jade);
  roll(-.074, -.073, -.13, .603, .061, lid);
  roll(.071, -.064, .204, .49, .064, blue);
  for (let j = 0; j < 9; ++j) {
    const x = .084 + (j % 3) * .016, z = .04 + Math.floor(j / 3) * .016;
    s.tube([[x, .026, z], [x + .048 + .009 * j, .594 + Math.sin(j * 4) * .035, z + .027]], .005, bamboo, 6, true);
  }
  s.tube([[.138, .34, .072], [.14, .354, .073]], .037, red, 9);
}

/** Fruit boxes arrive strapped in pairs. The other handlers have taken
 * the top one already. Offcuts keep the cardboard out of the wash water. */
export function freight(s: Shape, i: number): void {
  if (i % 2) {
    const choose = (high: boolean) => plasticCrate(s, { seed: i, colour: high ? 'yellow' : i === 3 || i === 7 ? 'red' : 'blue' });
    s.at([1.202, .015, .474], 90, () => {
      choose(false);
      if (i === 1) rolls(s);
      else if (i !== 5) s.at([0, .28, 0], 0, () => choose(true));
    });
  }
  if (i !== 1 && i !== 3 && i !== 4 && i !== 6) return;
  const end = i === 3 || i === 6 ? -1 : 1;
  s.at([1.224 * end, .015, -.472], end * 90, () => {
    for (const x of [-.21,.21]) s.box([x-.035,0,-.202], [x+.035,.053,.202], PLANK, { skip: 'y' });
    for (const z of [-.124,.124]) s.box([-.28,.053,z-.054], [.28,.071,z+.054], PLANK, { skip: 'y' });
    s.at([0,.071,0], i-4, () => carton(s, i%3, true));
    if (i === 1 || i === 4) s.at([.012,.071+H,.008], i+1, () => carton(s, i === 1 ? 0 : 2, false));
  });
}
