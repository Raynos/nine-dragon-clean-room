// The dining arcade hangs off the outside of the rail. The two short
// posts at the ends of the lights hold the tea sign and the last socket.
import { Geo, S, V3 } from '../look/geo';
import { DINING_TABLES, FOOD_FRAMES } from '../places/stack/market';
import { BOTH, JADE, LINEN, OXIDE, STEEL, TIMBER } from './hoist';

const IRON = 0x273438, TEA = 0x713320, GOLD = 0xcb9953, JADE_DARK = 0x194541, RED = 0xae281b;
const RAIL = -10.069;
const PI = Math.PI;

function mast(g: Geo, z: number, y: number) {
  g.at(RAIL, -2, z);
  g.hex(JADE_DARK).cyl(.092, .067, y + 2.101, 8);
  for (const h of [.053, .94, 1.064, y + 2, y + 2.128])
    g.hex(h < .4 ? IRON : GOLD).cyl(.114, .111, .074, 8, 0, h - .037);
  g.hex(IRON).box(.204, .318, .339, 0, -.077);
  for (const d of BOTH) g.hex(STEEL)
    .tube([V3(0, .697, 0), V3(0, -.134, .677 * d)], .041, 4);
  g.pop();
}

function frames(g: Geo, phone: boolean) {
  for (const z of [13.89, 42.07]) {
    mast(g, z, 2.656);
    g.hex(OXIDE).box(1.153, .104, .102, -10.576, 2.671, z);
    g.hex(IRON).tube([V3(RAIL, 2.263, z), V3(-10.81, 2.669, z)], .033, 4);
  }
  // The bridge mouth and giant lantern both need a clear view across
  // the rail. Two deeper girders carry the opening with no centre post.
  for (const x of [RAIL, -11.684]) {
    const z0 = FOOD_FRAMES[0], z1 = FOOD_FRAMES[4];
    g.hex(JADE_DARK).box(.096, .229, z1 - z0, x, 3.36, (z0 + z1) / 2);
    for (const d of BOTH) g.hex(GOLD).box(.149, .042, z1 - z0, x, 3.36 + d * .113, (z0 + z1) / 2);
  }
  for (const [j, z] of FOOD_FRAMES.entries()) {
    if (j !== 1) mast(g, z, 3.214);
    g.at(-15, 3.259, z);
    // Pad into the masonry above the awnings. The shop side also
    // receives the bundled telecom line that runs the full arcade.
    g.hex(IRON).box(.155, 1.163, .397, -4.937, .025);
    g.hex(JADE_DARK).box(10.14, .226, .145);
    for (const d of BOTH) g.hex(d === 1 ? STEEL : RED).box(10.197, .068, .242, 0, d * .107);
    for (const d of BOTH) {
      if (j === 1 && d > 0) continue;
      g.hex(IRON).tube([V3(4.932 * d, -.817, 0), V3(3.692 * d, -.091, 0)], .072, 4);
      if (!phone) for (const s of BOTH)
        g.hex(GOLD).box(.226, .075, .033, 4.16 * d, 0, .079 * s);
    }
    if (j === 0 || j === FOOD_FRAMES.length - 1) {
      const left = j === 0;
      g.hex(IRON).tube([V3(left ? -2.34 : -1.91, 0, 0), V3(left ? -2.34 : -1.91, .781, left ? -.217 : .208)], .053);
    }
    for (const x of [-.278, 1.127, 2.447]) g.hex(GOLD).cyl(.072,.072,.18,6,x,-.18);
    g.pop();
  }
  // A second string of smaller warm bulbs between the paper lanterns.
  for (let j = 0; j < FOOD_FRAMES.length - 1; j++) {
    const a = FOOD_FRAMES[j], length = FOOD_FRAMES[j + 1] - a;
    const cord = (v: number) => V3(-13.873, 3.146 - .307 * Math.sin(v * PI), a + length * v);
    g.hex(IRON).tube(Array.from({ length: 9 }, (_, i) => cord(i / 8)), .017, 3);
    const count = Math.round(length * 1.37);
    for (let i = 0; i < count; i++) {
      const p = cord((i + .5) / count);
      g.hex(TEA).cyl(.059, .046, .142, 6, p.x, p.y - .134, p.z);
      g.surf(S.emissive).color(5.43, 2.134, .578)
        .sphere(.091, p.x, p.y - .197, p.z, phone ? 5 : 7, phone ? 3 : 4, 1.28).surf(S.concrete);
    }
  }
}

function table(g: Geo, z: number, phone: boolean) {
  // One hook over each table. Keep the centre with the stair landing open.
  g.hex(IRON).cyl(.133, .133, .109, 7, -11.684, 3.176, z);
  g.hex(GOLD).cyl(.094, .094, .058, 7, -11.684, 3.137, z);
  g.at(-11.68, -1.24, z);
  g.hex(STEEL).cyl(.529, .529, .047, 20, 0, -.054, 0, 'y', false);
  g.hex(JADE_DARK).cyl(.527, .527, .014, 20, 0, -.019, 0, 'y', false);
  // Chopstick pot, napkin packet and a little lidded jar of chilli.
  g.hex(LINEN).cyl(.077,.089,.194,9,-.02,0,-.294);
  g.hex(JADE).cyl(.092,.092,.024,9,-.02,.151,-.294);
  for (let j = -2; j <= 2; j++) g.hex(j % 2 ? TIMBER : GOLD)
    .tube([V3(-.017, .14, -.294), V3(-.017 + j * .044, .329 + .041 * (j % 3), -.287 + .043 * (j % 2))], .009, 4);
  g.hex(JADE).box(.18, .102, .111, -.026, .051, .108);
  g.hex(LINEN).at(-.041, .127, .126, .218, -.249).box(.096, .081, .018).pop();
  g.hex(RED).cyl(.077, .081, .137, 8, .167, 0, -.276);
  g.hex(GOLD).cyl(.085, .085, .027, 8, .167, .137, -.276);
  if (!phone) {
    for (const d of BOTH) {
      g.hex(0xce8a46).sphere(.037, d*.31, .117, d*.128, 7, 4, .62, 1.52);
      for (let i = -1; i < 2; i++) g.hex(i === -1 ? JADE : 0x628636)
        .box(.041,.013,.026, d*.277 + i*.03, .129, d*.19 + (i % 2) * .036);
    }
  }
  // The seats and pedestal are already built. The low round base and
  // cross stays give each stool a real connection to the paving.
  for (let i=0; i<4; i++) {
    g.at(.868 * Math.sin(i * PI / 2), -.76, .868 * Math.cos(i * PI / 2));
    g.hex(IRON).cyl(.175, .089, .054, phone ? 6 : 10);
    if (!phone) g.cyl(.102, .168, .08, 10, 0, .346);
    if (!phone) g.hex(GOLD).cyl(.11, .11, .022, 9, 0, .362);
    g.pop();
  }
  g.pop();
}

// Stock faces out toward both approaches. Each cabinet is shallow enough
// to leave the way through the two neighbouring shops open.
function cupboard(g: Geo, z: number, reverse: boolean, pantry: boolean, phone: boolean) {
  g.at(-18.466, -2, z, reverse ? PI : 0);
  g.hex(pantry ? JADE_DARK : TEA).box(2.948,3.421,.07,0,1.738,.029);
  g.hex(IRON).box(2.408,1.634,.058,0,1.709,.061);
  for (const d of BOTH) {
    g.hex(TIMBER).box(.108,3.465,.147,1.383*d,1.762,.074);
    g.hex(pantry ? JADE : RED).box(1.224,.669,.064,.619*d,.483,.072);
    g.hex(GOLD).box(.047,.165,.042,.156*d,.531,.129);
  }
  for (const y of [.117,.863,1.414,1.966,2.526,3.264]) {
    g.hex(TIMBER).box(2.734,.087,.167,0,y,.088);
    g.hex(GOLD).box(2.724,.018,.017,0,y-.021,.174);
  }
  // Alternating rows of tins, stained ladles and small earthenware
  // teapots. Tins receive rice-paper bands and stamped brass lids.
  for (let j=0; j<3; j++) {
    const y = .906 + j*.552;
    const count = phone ? 2 : 3;
    for (let i=-count; i<=count; i++) {
      const u = i * (phone ? .478 : .351), ink = (i+j)%2 ? JADE : RED;
      if (j === 0 || pantry && j === 2) {
        const h = .328 + Math.cos(5*i+j)*.045;
        g.hex(ink).box(.293,h,.137,u,y+h/2,.088);
        g.hex(GOLD).box(.306,.05,.154,u,y+h,.088);
        g.hex(LINEN).rectZ(u-.104,y+.134,u+.104,y+.233,.161);
        if (!phone) for (const a of BOTH) g.hex(TEA).box(.028,.048,.009,u+.042*a,y+.188,.176);
      } else if (j === 1) {
        g.hex(i%3 ? LINEN : JADE).sphere(.134,u,y+.121,.108,phone ? 6 : 8,phone ? 3 : 5,.813,1,.568);
        if (phone) g.hex(TEA).box(.118,.043,.082,u,y+.238,.114);
        else g.cyl(.064,.042,.057,7,u,y+.204,.108).hex(TEA).cyl(.031,.031,.026,6,u,y+.254,.108);
        g.hex(GOLD).box(.166,.039,.045,u,y+.169,.151);
      } else {
        g.hex(STEEL).tube([V3(u,y+.537,.12),V3(u+.021,y+.18,.107)],.016,4);
        g.hex(i%2 ? STEEL : GOLD).sphere(.11,u+.028,y+.139,.114,phone ? 5 : 8,phone ? 3 : 4,1,1,.516);
      }
    }
  }
  g.hex(IRON).box(2.924,.119,.517,0,3.357,.221);
  g.surf(S.emissive).color(2.821,1.467,.555).box(2.393,.047,.059,0,3.292,.349).surf(S.concrete);
  if (pantry) {
    g.hex(JADE).box(2.626,.551,.101,0,2.89,.088);
    for (let i=-7; i<=7; i++) g.hex(GOLD).box(.051,.549,.044,i*.163,2.891,.147);
  }
  g.pop();
}

export function dining(g: Geo, phone: boolean) {
  frames(g, phone);
  for (const z of DINING_TABLES) table(g, z, phone);
  cupboard(g, 18.397, true, false, phone);
  cupboard(g, 25.063, false, true, phone);
  cupboard(g, 31.743, true, true, phone);
  cupboard(g, 44.479, false, false, phone);
}
