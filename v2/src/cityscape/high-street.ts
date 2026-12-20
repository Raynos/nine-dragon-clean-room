// The back of the flats above the gate, as seen from the Covered Road.
// The shaft sits in the 1.2 m gap between the return wall and the bridge.
import * as THREE from 'three/webgpu';
import { Geo, S, V3, NZ, PX, NX } from '../look/geo';
import { streetSet } from '../look/ranges';
import { rng, type Rng } from '../look/rng';
import { cobblerWindow } from './day-off';

const IRON = 0x3c3934, BRASS = 0xe5b674, GREEN = 0x33766e, RUST = 0x943b24, SHADE = 0x141f22;
const CUT = PX | NX | NZ, WEST = -Math.PI / 2;

function trailing(g: Geo, r: Rng, x: number, y: number, z: number, n: number): void {
  g.hex(0x995339).box(1.36, .27, .3, x, y, z - .1, NZ);
  for (let i = 0; i < n; i++) {
    const at = x - .58 + i * 1.16 / n;
    const d = r.range(.24, 1.05);
    for (let j = 0; j < 4; j++) {
      const u = at + r.range(-.084, .084), v = y + .18 - d * (j / 4);
      g.hex(r.pick([0x41744a, 0x596b36, 0x729047, 0x9caa49])).at(u, v, z + .08, r.range(-.5, .5), 0, r.range(-.66, .66))
        .rectZ(-.114, -.12, .13, .24, j * .012).pop();
    }
  }
}

function sash(g: Geo, r: Rng, x: number, y: number, w: number, phone: boolean) {
  const half = w * .5, on = r.chance(.42);
  g.hex(SHADE).box(w, 2.13, .13, x, y + 1.46, .075, NZ);
  g.hex(0xc8b593).box(w + .12, .11, .4, x, y + .433, .19, CUT);
  g.hex(0x5a493c).box(w + .09, .11, .19, x, y + 2.54, .084, CUT);
  for (let i = 0; i < 3; i++) {
    const l = x - half + w * i / 3 + .048, h = l + w / 3 - .09;
    if (on && (i === 1 || r.chance(.65))) g.color(1.72, r.range(.65, 1.21), .29).surf(S.emissive);
    else g.hex(r.pick([0x44595e, 0x41646c, 0x344750, 0x667172]));
    g.rectZ(l, y + .53, h, y + 2.45, .147).surf(S.concrete);
    g.hex(IRON).rectZ(l, y + 1.84, h, y + 1.907, .16);
    if (r.chance(.44)) {
      g.hex(r.pick([0x827664, 0x9d4e34, 0x314e47, 0xb4b8a3])).rectZ(l, y + .53, l + (h - l) * .57, y + 2.46, .17);
      if (!phone) g.hex(SHADE).rectZ(l + .07, y + .53, l + .12, y + 2.46, .175);
    }
  }
  if (r.chance(.51)) {
    g.hex(r.pick([0x44766c, 0xa53826, 0xc48942, 0x4d6c80])).at(x, y + 2.56, .32, 0, .36)
      .box(w + .17, .1, .72, 0, 0, 0, CUT).pop();
    g.hex(0xead2a2).box(w + .16, .087, .05, x, y + 2.38, .645, CUT);
  }
  if (r.chance(.35)) trailing(g, r, x + r.range(-.22, .22), y + .65, .44, phone ? 4 : 8);
  if (r.chance(.48)) {
    g.hex(IRON).box(w, .065, .065, x, y + 1.12, .485, CUT);
    for (let i = -3; i <= 3; i++) g.rectZ(x + i * w / 7 - .025, y + .44, x + i * w / 7 + .025, y + 1.1, .478);
  }
}

function hoist(g: Geo) {
  g.hex(SHADE).box(2.51, 33.23, .11, 0, 16.64, .065, NZ);
  for (const side of [-1, 1]) {
    g.hex(0xbfb8a7).box(.082, 33.06, .093, side * 1.075, 16.58, .304, NZ);
    g.hex(RUST).box(.19, 33.06, .27, side * 1.23, 16.58, .429, NZ);
    g.hex(BRASS).box(.106, 33.06, .077, side * 1.217, 16.58, .573, NZ);
    g.hex(0xa48668).box(.043, 31.98, .043, side * .46, 16.11, .163, NZ);
  }
  for (let i = 0; i < 10; i++) {
    const y = i * 3.2;
    g.hex(GREEN).box(2.41, .28, .12, 0, y + .25, .192, NZ);
    for (const d of [-1, 1]) {
      g.hex(IRON).box(.32, .23, .63, d * 1.226, y + .26, .343, NZ);
      g.hex(0xc7ab89).box(.19, .13, .063, d * 1.226, y + .26, .67, CUT);
    }
    g.color(.91, .21, .048).surf(S.emissive).box(.14, .22, .042, -1.24, y + .74, .62).surf(S.concrete);
  }
  g.hex(RUST).box(2.85, .2, .89, 0, .04, .45, NZ).box(2.85, .28, .89, 0, 33.12, .45, NZ);
  for (const d of [-1, 1]) {
    g.hex(BRASS).cyl(.62, .62, .23, 12, d * .64, 32.27, .33, 'z');
    g.hex(IRON).cyl(.37, .37, .27, 10, d * .64, 32.27, .32, 'z');
  }
}

function cage() {
  const g = new Geo();
  g.hex(IRON).box(2.19, .19, .653, 0, .1, 0).box(2.19, .13, .66, 0, 2.18, 0);
  for (const sign of [-1, 1]) {
    g.hex(0xe2a33e).box(.13, 2.27, .47, sign * .97, 1.1, 0);
    for (let y = .26; y < 2; y += .43) g.hex(IRON).box(.14, .15, .517, sign * .97, y, 0);
    g.hex(sign > 0 ? GREEN : 0xa97748).box(.79, sign > 0 ? 1.33 : .86, .52, sign * .419, sign > 0 ? .85 : .624, -.039);
    g.hex(0x4a3b30).box(.61, .086, .61, sign * .419, .994, -.045);
    g.color(2.67, .24, .053).surf(S.emissive).box(.17, .21, .16, sign * .942, 2.32, .21).surf(S.concrete);
  }
  g.hex(0xb96c31).box(1.99, .108, .13, 0, .9, .274);
  g.color(4.8, 2.67, .97).surf(S.emissive).box(1.45, .1, .16, 0, 2.08, .19);
  return g;
}

function gate(g: Geo, phone: boolean) {
  const r = rng(283);
  g.at(-55.81, 260.05, -26.16, WEST);
  hoist(g); g.pop();
  g.at(-55.816, 260.05, -30.28, WEST);
  for (let j = 0; j < 9; j++) {
    const y = j < 4 ? j * 3.55 : 16.2 + (j - 4) * 3.55;
    if (j) {
      sash(g, r, -1.22, y, 2.12, phone);
      sash(g, r, 1.11, y, 2.03, phone);
    }
    g.hex(0x8f7969).box(5.19, .28, .51, 0, y + .09, .264, NZ);
    g.hex(0x402f23).box(5.21, .093, .11, 0, y + .21, .514, CUT);
    if (j === 3 || j === 5) g.color(2.61, 1.57, .59).surf(S.emissive).box(1.92, .067, .1, 0, y - .11, .48).surf(S.concrete);
  }
  for (const u of [-2.45, 2.32]) {
    g.hex(u < 0 ? RUST : GREEN).box(.143, 33.67, .22, u, 16.87, .315);
    for (let i = 1; i < 33; i += 3.5) g.hex(0xb09877).box(.23, .119, .42, u, i, .227);
  }
  g.pop();
}

function returns(g: Geo, phone: boolean) {
  const r = rng(1555);
  for (const d of [-1, 1]) for (const wall of [-1, 1]) {
    const x = d < 0 ? -92.788 : -71.212, z = wall < 0 ? -35.73 : -21.26;
    g.at(x, 263.5, z, d < 0 ? -WEST : WEST);
    for (let i = 0; i < (phone ? 7 : 12); i++) {
      const y = i * 3.5;
      sash(g, r, 0, y, 2.08, phone);
      g.hex(0x8f7662).box(2.74, .16, .31, 0, y + .11, .16, CUT);
    }
    g.hex(0x3a5251).box(.16, 44, .27, -1.09, 22, .123);
    g.pop();
  }
  // Two sagging utility lines cross just above Pigeon Roofs' clearance.
  for (const z of [-34.5, -22.78]) {
    const line = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8, y = 291.4 - 4.1 * Math.sin(t * Math.PI) - 1.4 * t;
      const x = -93.17 + t * 22.36;
      line.push(V3(x, y, z));
      if (i === 0 || i === 8) {
        g.hex(RUST).box(.51, .61, .87, x, y, z);
        g.hex(BRASS).box(.56, .13, .91, x, y, z);
      } else {
        g.hex(IRON).cyl(.029, .029, .44, 4, x, y - .439, z);
        g.hex(0xc4441e).cyl(.21, .32, .41, 7, x, y - .84, z);
        g.color(3.4, 1.4, .19).surf(S.emissive).cyl(.22, .22, .12, 7, x, y - .87, z).surf(S.concrete);
      }
    }
    g.hex(IRON).tube(line, .048, 4);
  }
}

/** The four storeys over Temple Court face the station. The road sees the
 * two-metre return and the entire rear wall, including the beam under it. */
function court(g: Geo, phone: boolean) {
  const r = rng(9401);
  g.at(.978, 263, -22.48, WEST);
  for (let i = 0; i < 4; i++) {
    const y = i * 3.55;
    sash(g, r, 0, y, 2.04, phone);
    g.hex(GREEN).box(2.99, .28, .53, 0, y, .22, NZ);
    g.hex(BRASS).box(3.01, .075, .074, 0, y + .126, .491, NZ);
    g.hex(IRON).box(2.78, .108, .73, 0, y + 2.89, .331, NZ);
    g.color(1.35, .68, .29).surf(S.emissive).box(1.51, .091, .128, 0, y + 2.81, .598).surf(S.concrete);
  }
  for (const sign of [-1, 1]) {
    g.hex(RUST).box(.14, 14.59, .21, sign * 1.223, 7.2, .33, NZ);
    g.hex(BRASS).box(.065, 14.61, .072, sign * 1.221, 7.2, .44, NZ);
  }
  g.pop();
  g.at(7.5, 263, -23.814, Math.PI);
  for (let i = 0; i < 4; i++) {
    const y = 3.55 * i;
    g.hex(0x6d5846).box(13.17, .21, .39, 0, y + .05, .19, NZ);
    for (let j = 0; j < 4; j++) sash(g, r, j * 3.21 - 4.86, y, 2.45, phone);
  }
  for (const x of [-6.08, .14, 6.13]) {
    g.hex(GREEN).box(.16, 14.5, .27, x, 7.1, .19, NZ);
    for (let y = 1; y < 14; y += 3.5) g.hex(BRASS).box(.24, .14, .36, x, y, .18, NZ);
  }
  // Two steel trusses reach the bearing wall above the courtyard lanterns.
  for (const z of [-.18, -2.42]) {
    g.hex(IRON).box(13.18, .31, .25, 0, -.16, z).box(12.83, .22, .24, 0, -1.26, z);
    g.hex(RUST).box(12.83, .1, .26, 0, -1.32, z);
    for (let j = 0; j < 10; j++) {
      const u = j * 1.28 - 6.4;
      g.hex(j % 2 ? GREEN : IRON).tube([V3(u, j % 2 ? -1.23 : -.26, z), V3(u + 1.28, j % 2 ? -.26 : -1.23, z)], .095, 4);
    }
  }
  g.pop();
}

function bunting(g: Geo) {
  const line = [], r = rng(393);
  for (let i = 0; i <= 14; i++) {
    const t = i / 14, x = -70.8 + 1.47 * t, y = 303.7 - Math.sin(Math.PI * t) * 1.35 + .89 * t, z = -33.61 + 10.27 * t;
    line.push(V3(x, y, z));
    if (i && i < 14 && i !== 4 && i !== 11) {
      const h = r.range(.54, .98);
      g.hex(r.pick([0xefaa32, 0xb73e1f, 0xcb4228, 0xdbdac1, 0x317f79])).grid(1, 2, (u, v, o) =>
        o.set(x + .15 * Math.sin(v * 3.14) + .23 * v, y - h * v + .05 * u, z + (u - .5) * (.6 - .53 * v)), .6, h, true);
    }
  }
  g.hex(IRON).tube(line, .034, 4);
}

export function highStreet(material: THREE.Material, phone: boolean) {
  const g = new Geo();
  gate(g, phone);
  returns(g, phone);
  cobblerWindow(g);
  court(g, phone);
  bunting(g);
  const fixed = streetSet(g.build(), material);
  fixed.name = 'Upper storeys • freight shaft';
  const lift = new THREE.Mesh(cage().build(), material);
  lift.name = 'Covered Road • cargo cage';
  lift.rotation.y = WEST;
  return { fixed, lift };
}

export function liftHeight(t: number): number {
  const phase = t % 35;
  const s = Math.min(1, Math.max(0, ((phase < 17.5 ? phase : 35 - phase) - 1.8) / 13.6));
  return 260.36 + 28.05 * s * s * (3 - 2 * s);
}
