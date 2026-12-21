// Qiao's table is filmed at thirty centimetres. Bake this meal into its room
// so it is still there if the player circles the table or comes back later.
import { Geo, S, V3 } from './index';

function riceBowl(g: Geo, x: number, z: number, yaw: number, tint: number, full: boolean) {
  g.at(x, 0, z, yaw);
  g.surf(S.lacquer).hex(0xe3decc).lathe([
    [.048, .002], [.053, .002], [.054, .013], [.081, .027], [.103, .054],
    [.117, .086], [.12, .102], [.116, .104], [.112, .095], [.096, .062], [.074, .035], [0, .019],
  ], 34);
  g.hex(tint).lathe([[.118, .09], [.12, .094], [.121, .097]], 34);
  g.hex(0x9c7526).lathe([[.119, .1], [.12, .103], [.117, .105]], 34);
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    g.at(0, 0, 0, a).surf(S.lacquer).hex(tint);
    for (const s of [-1, 1]) g.at(.005 * s, .068, .11, 0, .42, .72 * s).sphere(.008, 0, 0, 0, 5, 4, 1.56, .54, .23).pop();
    g.pop();
  }
  g.surf(S.lacquer).hex(0x9a491b).cyl(.106, .108, .006, 32, 0, .085, 0);
  for (let i = 0; i < 10; i++) {
    const path = [];
    for (let j = 0; j <= 14; j++) {
      const t = j * .36 + i * .53;
      path.push(V3(.077 * Math.sin(t) - .016 * Math.cos(t * 4 + i), .089 + .006 * Math.cos(t * 2 + i),
        .061 * Math.cos(t * 1.25 + i) + .012 * Math.sin(t * 2)));
    }
    g.hex(i % 2 ? 0xd99739 : 0xecc56c).tube(path, .0031, 4);
  }
  if (full) {
    for (let i = 0; i < 3; i++) {
      g.at(-.051 + .015 * i, .101 + i * .004, .008 + .022 * i, .4, -.16, .08);
      g.hex(0x9a3a22).sphere(.04, 0, 0, 0, 10, 5, .17, 1.13, .49);
      g.hex(0xe6a87f).sphere(.032, .004, .002, 0, 10, 4, .12, 1.22, .47);
      g.pop();
    }
    g.hex(0xfef7d1).sphere(.035, .044, .104, -.028, 12, 6, .31, .97, 1.15);
    g.hex(0xffaf14).sphere(.021, .042, .112, -.03, 12, 6, .38);
  }
  for (let i = 0; i < 15; i++) {
    const a = i * 7.12, r = .054 + Math.sin(a * 2) * .024;
    g.hex(i % 2 ? 0x659a35 : 0x29591e).sphere(.006, r * Math.sin(a), .102 + .004 * Math.sin(a), r * Math.cos(a), 5, 3, .5);
  }
  // Two ivory rests and a pair of tapered red lacquer sticks.
  g.hex(0xddd9cf).box(.052, .016, .018, .164, .009, -.068);
  for (const side of [-1, 1]) {
    g.at(.165 + side * .008, .024, -.009, side * .02, .055)
      .hex(0x842813).cyl(.0052, .0028, .255, 7, 0, 0, 0, 'z')
      .hex(0xd79838).cyl(.0054, .0054, .012, 7, 0, 0, -.074, 'z').pop();
  }
  g.pop();
}

function steamer(g: Geo) {
  g.at(.431, 0, -.027);
  g.surf(S.timber).hex(0xbf7a34).lathe([[0, .003], [.143, .003], [.146, .072], [.138, .073], [.137, .028], [0, .028]], 32);
  for (const y of [.014, .061]) g.hex(0x64321b).lathe([[.146, y], [.147, y + .005]], 32);
  for (let i = -5; i <= 5; i++) g.hex(0xd09345).box(.018, .01, 2 * Math.sqrt(.127 ** 2 - (i * .021) ** 2), i * .021, .035, 0);
  for (const [x, z, yaw] of [[-.064, -.032, .5], [.043, -.047, -.3], [.013, .05, .1]]) {
    g.at(x, .051, z, yaw).surf(S.lacquer).hex(0xf1d9ac).sphere(.038, 0, 0, 0, 13, 7, .78, 1.18, .79);
    for (let i = -4; i <= 4; i++) {
      const h = .01 + .017 * Math.cos(i * .32);
      g.at(i * .009, h, .002 * Math.sin(i), -.3, .41, -.17 * i).sphere(.011, 0, 0, 0, 6, 4, 1.37, .64, .61).pop();
    }
    g.pop();
  }
  g.pop();
}

export function meal(g: Geo, x: number, y: number, z: number): void {
  g.at(x, y + .761, z);
  g.hex(0x3f251a).surf(S.lacquer).lathe([[.743, -.057], [.745, -.014], [.743, 0], [.734, .003]], 52);
  g.hex(0xaf733b).lathe([[.745, -.039], [.746, -.034]], 52);
  // A dark celluloid table mat separates the case from the grain of the table.
  g.hex(0x21413c).surf(S.cloth).box(.49, .005, .34, .04, .003, .037);
  for (const side of [-1, 1]) g.hex(0xbc993e).box(.46, .002, .004, .04, .006, .037 + .151 * side);
  riceBowl(g, 0, -.465, 0, 0x17436e, true);
  riceBowl(g, -.451, .038, Math.PI / 2, 0x6a2118, false);
  riceBowl(g, .051, .482, Math.PI, 0x162f5a, true);
  steamer(g);
  for (const [x, z] of [[-.279, -.494], [.375, .345], [-.422, .332]]) {
    g.at(x, .002, z).surf(S.lacquer).hex(0xe8e0c9).lathe([[.027, 0], [.029, .008], [.043, .071], [.04, .072], [.037, .064], [.027, .01]], 16);
    g.hex(0x453119).cyl(.036, .038, .004, 16, 0, .061, 0);
    g.hex(0x0e4777).lathe([[.041, .057], [.043, .062]], 16).pop();
  }
  g.pop();
}
