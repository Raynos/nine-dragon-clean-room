// The small derrick on the western roofs moves cargo between the dye loft
// and the tank house. Measure the sheave from the same beam as the rails.
import * as THREE from 'three/webgpu';
import { Geo, NZ, NY, S, V3 } from '../look/geo';
import { streetSet } from '../look/ranges';
import { rng, type Rng } from '../look/rng';
import { BOTH } from './hoist';
import { ivy } from './yard';
import { kiteVillage } from './kite-village';

const INK = 0x212928, SHADE = 0x34383b, IRON = 0x59524c, RED = 0xb43a1e;
const BRASS = 0xde9841, JADE = 0x307262, PAPER = 0xe9d29c, STEEL = 0x697273;
const X = 50.23, Y = 320, Z = -60.5, SHEAVE = Y + 21.64;
const LOFT = -57.14, TANK = -42.45, LOAD_HEIGHT = 4.213;
const HAUL = 4.83, LOFT_DROP = 17.24, TANK_DROP = 22.37;

function lattice(g: Geo, phone: boolean) {
  g.at(X, Y, Z);
  // Four bolted footings, paired diagonal ties and a service ladder.
  for (const i of BOTH) for (const j of BOTH) {
    const x = i * 1.1, z = j * 1.1;
    g.hex(0x90887d).post(.94, .79, .94, x, 0, z, NY);
    g.hex(INK).box(.72, .23, .72, x, .82, z);
    g.hex(RED).post(.24, 21.23, .24, x, .91, z);
    g.at(0, 0, 0, Math.atan2(i, j) + Math.PI / 4);
    for (let k = 0; k < 8; k++) {
      const y = .94 + 2.6 * k, d = k % 2 ? 1 : -1;
      g.hex(k % 4 ? RED : PAPER).box(2.47, .18, .34, 0, y, 1.1);
      g.hex(k % 2 ? BRASS : RED).tube([V3(-1.1 * d, y, 1.1), V3(1.1 * d, y + 2.6, 1.1)], .113, 4);
      if (!phone) g.hex(INK).box(.38, .31, .055, -1.09, y, 1.284);
    }
    g.pop();
  }
  for (const a of BOTH) g.hex(STEEL).post(.068, 20.28, .066, 1.46, .65, a * .304);
  for (let k = 0; k < 50; k++) g.hex(STEEL).box(.066, .052, .68, 1.46, .84 + k * .402);
  for (const y of [6.26, 14.08, 20.26]) {
    g.hex(IRON).box(4.16, .18, 3.5, 0, y);
    for (const i of BOTH) {
      for (const j of BOTH) g.hex(BRASS).post(.08, 1.05, .08, i * 2, y, j * 1.71);
      g.hex(BRASS).box(4.1, .07, .076, 0, y + 1.05, i * 1.71);
      g.box(.076, .07, 3.48, i * 2, y + 1.05);
    }
  }
  g.hex(SHADE).cyl(1.83, 1.83, .38, 12, 0, 21.57);
  g.hex(RED).box(4.84, .36, 4.26, 0, 22.11);
  // Operators' cab and brake box on the east footway.
  g.hex(INK).box(2.27, .28, 3.62, 2.13, 20.25, .3);
  g.hex(JADE).box(1.77, 1.05, 2.19, 2.29, 20.87, .25);
  g.color(.62, .96, 1.28).surf(S.emissive).box(1.68, 1.31, 2.12, 2.29, 22.04, .25).surf(S.concrete);
  for (const dx of BOTH) for (const dz of [-1, 0, 1])
    g.hex(INK).box(.11, 1.51, .108, 2.29 + dx * .837, 22.06, .25 + dz * 1.054);
  g.hex(BRASS).box(2.08, .18, 2.64, 2.29, 22.78, .25);
  g.hex(SHADE).box(.72, 1.03, .92, 2.75, 20.93, -1.18);

  // Double box truss and the two real running flanges under the jib.
  for (const side of BOTH) {
    const x = .817 * side;
    for (const y of [22.4, 24.17]) g.hex(RED).box(.182, .236, 40.3, x, y, 11.48);
    g.hex(IRON).box(.25, .18, 40.33, x, 22.216, 11.48);
    for (let k = 0; k < 20; k++) {
      const z = k * 2 - 8.5;
      g.hex(k % 4 ? RED : PAPER).box(.21, 1.88, .15, x, 23.33, z);
      g.hex(BRASS).tube([V3(x, 22.39, z), V3(x, 24.17, z + 2)], .087, 4);
      if (side > 0) g.hex(INK).box(1.62, .151, .145, 0, 24.06, z);
    }
    g.hex(RED).tube([V3(x, 24.17, -2), V3(x * .33, 30.94, .35), V3(x, 24.17, 3.18)], .16, 5);
    for (const dz of [-7.62, 13.5, 29.49])
      g.hex(INK).tube([V3(x, 24.17, dz), V3(x * .33, 30.87, .35)], .062, 4);
  }
  g.hex(BRASS).box(1.47, .32, .65, 0, 30.92, .35);
  g.hex(IRON).box(2.56, .44, 4.36, 0, 22.13, -6.48);
  for (let k = 0; k < 4; k++) g.hex(k % 2 ? 0x8f765f : 0x615752).box(2.19, .77, 3.99, 0, 21.61 - k * .806, -6.46);
  g.hex(RED).box(1.91, 1.84, .32, 0, 23.28, 31.5);
  for (const i of BOTH) for (const z of [-8.57, 31.5]) {
    g.color(4.7, .28, .022).surf(S.emissive).box(.249, .351, .24, i * .823, 24.48, z).surf(S.concrete);
  }
  g.pop();
}

function load(phone: boolean) {
  const g = new Geo();
  // The lifting eye is the local origin. Ropes terminate at the straps.
  g.hex(BRASS).box(.42, .65, .46, 0, -.28);
  g.hex(INK).box(.47, .104, .48, 0, -.385);
  g.hex(SHADE).box(2.89, 2.13, 2.365, 0, -3.04);
  for (const s of BOTH) {
    for (const d of BOTH) {
      g.hex(INK).tube([V3(.083 * s, -.546, d * .115), V3(1.41 * s, -1.91, d * 1.164)], .041, 4);
      g.hex(BRASS).box(.126, 2.3, .113, s * 1.433, -3.03, d * 1.187);
    }
    for (let k = 0; k < 7; k++) {
      g.hex(k % 3 ? 0xb8814c : 0x9f5c31).box(2.88, .261, .09, 0, -2.1 - k * .316, 1.187 * s);
      g.box(.09, .261, 2.35, s * 1.467, -2.1 - k * .316);
    }
    g.hex(RED).box(.193, 2.28, 2.55, .981 * s, -3.03);
    g.hex(IRON).box(3.07, .164, 2.52, 0, -3.04 + 1.091 * s);
    if (!phone) g.hex(PAPER).box(.56, .47, .061, 0, -2.85, s * 1.237);
    g.hex(JADE).box(.11, .62, 1.1, 1.533 * s, -2.91);
  }
  return g;
}

function trolley() {
  const cart = new Geo(), ropes = new Geo();
  cart.hex(IRON).box(2.12, .26, 1.41, 0, .13);
  for (const d of BOTH) {
    cart.hex(BRASS).box(.22, .45, 1.29, 1.11 * d, .33);
    for (const j of BOTH) cart.hex(INK).cyl(.182, .182, .35, 8, 1.031 * d - .175, .525, .438 * j, 'x');
    cart.color(3.78, 2.22, .61).surf(S.emissive).box(.24, .154, .214, 1.11 * d, .145).surf(S.concrete);
    ropes.hex(INK).box(.043, 1, .043, .119 * d, -.5);
  }
  return {cart, ropes};
}

// The trolley dwells at either end. Haul vertically before travelling
// across the service roofs, then pay the line back out over the hatch.
export function hoistPose(seconds: number) {
  const period = 42, t = seconds % period, u = Math.min(t, period - t);
  const ramp = (a: number) => a <= 0 ? 0 : a >= 1 ? 1 : a * a * (3 - 2 * a);
  const z = LOFT + (TANK - LOFT) * ramp((u - 6) / 9);
  const drop = HAUL + (LOFT_DROP - HAUL) * (1 - ramp((u - 1) / 5)) + (TANK_DROP - HAUL) * ramp((u - 15) / 5);
  return { z, drop };
}

function hatch(g: Geo, z: number, base: number, top: number, phone: boolean) {
  g.at(X, base, z);
  const h = top - base;
  if (h > 1) g.hex(SHADE).post(3.34, h - .42, 3.44, 0, 0, 0, NY);
  for (const side of BOTH) {
    if (h > 1) for (const d of BOTH) {
      g.hex(RED).post(.27, h - .3, .27, 1.665 * side, 0, 1.72 * d, NY);
      g.at(0, 0, 0, Math.atan2(side, d) + Math.PI / 4);
      const n = Math.round(h / 3);
      for (let i = 0; i < n; i++) {
        g.hex(STEEL).box(3.47, h / n - .26, .14, 0, (i + .5) * (h - .3) / n, 1.72, NZ);
        for (const a of BOTH) g.hex(INK).box(1.25, .83, .085, a * .722, (i + .58) * (h - .3) / n, 1.803, NZ);
        if (!phone) for (let j = 1; j <= 3; j++)
          g.hex(IRON).box(2.78, .066, .21, 0, (i + .58) * (h - .3) / n + j * .204 - .41, 1.823, NZ);
      }
      g.pop();
    }
    g.color(3.17, .788, .132).surf(S.emissive).box(.21, .119, 3.91, side * 1.993, h - .3).surf(S.concrete);
    g.hex(BRASS).box(.178, .103, 4, side * 1.956, h - .05);
  }
  g.hex(IRON).box(4.01, .35, 4.013, 0, h - .279);
  g.hex(INK).box(3.68, .11, 3.74, 0, h - .055);
  g.pop();
}

function cistern(g: Geo, x: number, y: number, z: number, r: Rng, phone: boolean) {
  g.at(x, y, z);
  const h = r.range(1.8, 3.67), steel = r.pick([0x4b817f, 0x8b3e21, 0x4f6464]);
  g.hex(SHADE).post(2.32, 1.91, 2.32, 0, 0, 0, NY);
  for (const i of BOTH) for (const j of BOTH) g.hex(IRON).post(.25, 1.94, .26, i * 1.15, 0, j * 1.15, NY);
  g.hex(steel).cyl(1.55, 1.55, h, 14, 0, 1.93);
  g.hex(SHADE).cyl(1.64, 1.68, .18, 14, 0, h + 1.81);
  g.hex(steel).cyl(1.69, .28, .64, 14, 0, h + 1.97);
  g.hex(IRON).cyl(.265, .268, .34, 10, 0, h + 2.59);
  g.hex(BRASS).cyl(.38, .297, .18, 10, 0, h + 2.89);
  for (let i = 0; i < 3; i++) g.hex(i===1 ? STEEL : INK).cyl(1.601, 1.601, .122, 14, 0, 1.95 + i * (h - .22) / 3, 0, 'y', false);
  g.hex(RED).tube([V3(1.91, 0, 0), V3(1.91, h + 1.04, 0), V3(1.68, h + 1.33, 0), V3(1.41, h + 1.33, 0)], .122);
  if (!phone) {
    for (const a of BOTH) g.hex(BRASS).post(.066, h + 2.73, .061, a * .35, 0, 1.71);
    for (let i = 0; i < (h + 2.5) / .42; i++) g.hex(STEEL).box(.75, .058, .07, 0, .22 + i * .42, 1.71);
  }
  g.pop();
}

function sunHouse(g: Geo, r: Rng, x: number, y: number, z: number, yaw: number, phone: boolean) {
  g.at(x, y, z, yaw);
  const cloth = r.pick([0xa13427, 0xd28c2d, 0x398171, 0x357a88]), trim = r.pick([JADE, BRASS, RED]);
  g.hex(r.pick([0x686052, 0x755541, 0x71807c])).post(7.4, 2.99, 3.24, 0, 0, 0, NY);
  g.hex(INK).box(7.28, 1.74, .21, 0, 1.43, 1.653, NZ);
  for(let j=0; j<9; j++) {
    const a = (j-4)*.783;
    if (r.chance(.26)) g.color(1.98, 1.28, .416).surf(S.emissive);
    else g.hex(r.pick([0x3e7873, 0x658490, 0x424c52, 0x323e44]));
    g.rectZ(a-.345, .657, a+.345, 2.211, 1.769).surf(S.concrete);
    g.hex(j % 3 ? STEEL : trim).box(.064, 1.86, .105, a-.38, 1.45, 1.817, NZ);
  }
  g.hex(trim).box(7.69, .167, .45, 0, .555, 1.794, NZ);
  g.hex(INK).box(7.87, .16, 3.87, 0, 3, 0);
  g.hex(0x8f8b78).box(7.82, .13, 3.81, 0, 3.14, 0);
  if (!phone) for(let j=-9; j<=9; j++) g.hex(0x695b50).box(.113, .063, 3.82, j*.41, 3.227, 0, NY);
  g.hex(cloth).at(0,2.45,2.28,0,.35).box(7.94,.127,1.37);
  for (let j=-5;j<=5;j++) g.hex(PAPER).box(.142,.14,1.35,j*.73);
  g.pop();
  g.hex(cloth).box(7.94,.234,.104,0,2.14,2.91);
  for(const i of BOTH) {
    g.hex(IRON).post(.098,2.31,.098,i*3.71,0,2.76);
    g.hex(RED).cyl(.29,.27,.59,8,i*3.41,1.45,2.46);
    g.color(2.6,.88,.112).surf(S.emissive).cyl(.3,.29,.17,8,i*3.41,1.55,2.46).surf(S.concrete);
  }
  g.hex(STEEL).post(.103, 6.44, .098, -3.53, 3.12);
  for(let i=0; i<3; i++) g.box(.92+i*.61,.107,.111,-3.53,9.16-i*.68);
  g.hex(RED).box(.161,.28,.16,-3.53,9.68);
  g.pop();
}

function marketGarden(g: Geo, r: Rng, x: number, y: number, z: number, yaw: number, phone: boolean) {
  g.at(x,y,z,yaw);
  g.hex(0x915239).box(6.47,.61,1.14,0,.31,0,NY);
  g.hex(0xc58f62).box(6.64,.19,1.25,0,.69);
  for (let k = 0; k < 7; k++) {
    const a = (k-3)*.889, h = r.range(.49,2.08);
    g.hex(0x734834).post(.105,h,.16,a,.75);
    g.hex(r.pick([0x557a39, 0x697a32, 0x3b6b40, 0x819d4c])).sphere(.694, a, .71+h, 0, 6, 4, r.range(1,1.7), 1, 1.13);
    g.hex(0x6e933e).sphere(.62,a+.27,.88+h,.24,5,3);
  }
  ivy(g,0,.68,.69,5.87,2.43,phone);
  g.pop();
}

const west = -Math.PI / 2, north = Math.PI;
export const PORT_ROOFS = {
  sunHouse: [
    [72, 320, -24, north], [57, 320, -12, north], [30, 315, -42.24, north],
    [68, 350, -85, 0], [95, 350, -30, west], [17, 325, -39, -west],
    [33, 300, 4.6, -west], [78, 310, -53.03, 0],
  ],
  cistern: [
    [56.5,320,-65.5], [53.5,320,-3], [61,320,4], [79.5,320,-26],
    [63,350,-88], [95,350,-38], [16,325,-32], [56.8,305,-47.56],
  ],
  marketGarden: [
    [72,320,-29.4,north], [30,315,-49.4,north], [78,350,-80.61,0],
    [81.56,320,-29.4,north], [64.39,320,-10,-west], [21.5,325,-44.4,north],
  ],
} as const;

function rooftops(g: Geo, phone: boolean) {
  // Freestanding buildings sit on individual terrace faces. Leave the
  // north stair, the downwind ride and the shutter's view unobstructed.
  const r = rng(11348);
  for (const [x, y, z, a] of PORT_ROOFS.sunHouse) sunHouse(g, r, x, y, z, a, phone);
  for (const [x,y,z] of PORT_ROOFS.cistern) cistern(g,x,y,z,r,phone);
  for (const [x,y,z,a] of PORT_ROOFS.marketGarden) marketGarden(g,r,x,y,z,a,phone);
}

export function highPort(material: THREE.Material, phone: boolean) {
  const g = new Geo(), { cart, ropes } = trolley();
  lattice(g, phone);
  hatch(g, LOFT, 320, SHEAVE - LOFT_DROP - LOAD_HEIGHT, phone);
  hatch(g, TANK, 300, SHEAVE - TANK_DROP - LOAD_HEIGHT, phone);
  rooftops(g, phone);
  kiteVillage(g, phone);
  const fixed = streetSet(g.build(), material);
  const car = new THREE.Mesh(cart.build(), material);
  const line = new THREE.Mesh(ropes.build(), material);
  const crate = new THREE.Mesh(load(phone).build(), material);
  fixed.name = 'Dyer’s Walk and the tank house';
  car.name = 'Carrier on the crane beam';
  line.name = 'Hoist tackle';
  crate.name = 'Crated dye';
  return { fixed, car, line, crate };
}

export function movePort(assembly: ReturnType<typeof highPort>, seconds: number) {
  const { car, line, crate } = assembly, { z, drop } = hoistPose(seconds);
  car.position.set(X, SHEAVE, z);
  line.position.copy(car.position);
  line.scale.y = drop;
  crate.position.set(X, SHEAVE - drop, z);
}
