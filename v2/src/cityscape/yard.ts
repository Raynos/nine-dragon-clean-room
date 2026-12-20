// Joinery at arm's length. These props also recur on the next street,
// where the clock makers salvage the same packing cases and steel eyes.
import { Geo, S, V3 } from '../look/geo';
import { AMBER, BOTH, CIRCLE, JADE, LINEN, OXIDE, STEEL, TIMBER, garment } from './hoist';
import { FREIGHT, LOFTS } from '../places/stack/rack';

const DARK = 0x303b39, SPLIT = 0xbc8859, TIE = 0x6b513d, IRON = 0x454a47, BRASS = 0xb88442;

export function crate(g: Geo, x: number, y: number, z: number, cargo = false) {
  g.at(x, y, z);
  g.hex(TIE).post(1.134, 0.92, 1.041);
  for (const d of BOTH) {
    for (let n = 0; n < 4; n++) g.hex(n % 2 ? TIMBER : SPLIT)
      .box(1.146, 0.191, 0.041, 0, n * 0.205 + 0.17, d * 0.541);
    for (const r of BOTH) g.hex(TIMBER).post(0.096, 0.95, 0.11, 0.559 * r, 0, d * 0.527);
    for (const h of [0.073, 0.893]) g.hex(cargo ? JADE : TIMBER)
      .box(1.237, 0.13, 0.086, 0, h, d * 0.55).box(0.096, 0.13, 1.12, d * 0.564, h);
    if (cargo) g.hex(LINEN).box(0.426, 0.284, 0.032, 0.256, 0.565, d * 0.553);
    else g.hex(SPLIT).at(0, 0.478, d * 0.57, 0, 0, d * 0.611).box(1.21, 0.126, 0.052).pop();
    g.hex(STEEL).box(0.067, 0.927, 1.145, d * 0.351, 0.489);
  }
  g.pop();
}

export function ivy(g: Geo, x: number, y: number, z: number, w: number, h: number, phone: boolean, yaw = 0) {
  const n = Math.ceil(w * (phone ? 1.9 : 2.9));
  g.at(x, y, z, yaw);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, span = h * (0.32 + 0.68 * Math.abs(Math.sin(u * 12.93 + x)));
    const m = Math.ceil(span / (phone ? 0.44 : 0.3));
    for (let j = 0; j <= m; j++) {
      const a = (u - 0.5) * w + Math.sin(j * 0.49) * 0.16, b = (j / m) * span;
      g.hex([0x4b7046, 0x809540, 0x396548, 0x6e883f][(i * 13 + j) % 4])
        .leaves(0.193, a, -b, 0.16 * Math.sin(j * 0.34) + 0.12, phone ? 5 : 9, 0.196, 1.37, i * 1.56 + j, 2);
    }
  }
  g.pop();
}

export function hookEye(g: Geo, x: number, y: number, z: number, yaw = 0) {
  g.at(x, y, z, yaw);
  g.hex(AMBER).box(0.23, 0.25, 0.47, 0, -0.278, -0.139);
  g.surf(S.emissive).color(0.42, 2.47, 1.62).tube(Array.from({ length: 17 }, (_, i) =>
    V3(Math.cos(i / 16 * CIRCLE) * 0.215, Math.sin(i / 16 * CIRCLE) * 0.215, 0)), 0.048, 5).surf(S.concrete);
  g.pop();
}

function gallery(g: Geo) {
  for (const { x, y, z, top, reach } of LOFTS) {
    const h = top - y;
    g.at(x, y, z, reach === 1 ? 0 : Math.PI);
    for (const d of BOTH) {
      for (const t of BOTH) {
        g.hex(JADE).post(0.184, h, 0.184, d * 3.94, 0, t * 1.39);
        g.hex(STEEL).post(0.291, 0.42, 0.296, d * 3.94, 0, t * 1.39);
        g.hex(AMBER).box(0.204, 0.174, 0.211, d * 3.94, 1.24, t * 1.39);
        g.hex(STEEL).tube([V3(d * 3.94, h - 0.92, t * 1.39), V3(d * 3.21, h - 0.192, t * 1.39)], 0.078, 4);
      }
      g.hex(JADE).box(8.36, 0.22, 0.144, 0, h - 0.16, d * 1.493);
      g.hex(STEEL).box(8.36, 0.066, 0.176, 0, h - 0.258, d * 1.493);
    }
    for (let j = 0; j < 21; j++) g.hex(j % 4 ? TIMBER : SPLIT).box(0.389, 0.117, 3.14, (j - 10) * 0.396, h - 0.059);
    g.hex(DARK).box(8.25, 0.083, 2.99, 0, h - 0.146);
    for (let j = -3; j <= 3; j++) g.hex(STEEL).box(0.14, 0.136, 3.14, j * 1.12, h - 0.203);
    hookEye(g, 0, h + 0.19, 1.75);
    g.pop();
  }
}

export function pigeon(g: Geo, x: number, y: number, z: number, yaw: number, white: boolean) {
  g.at(x, y, z, yaw);
  const wing = white ? 0xe2d8ba : 0x596573;
  g.hex(wing).sphere(0.145, 0, 0.197, 0, 7, 5, 1, 1, 1.66);
  g.hex(white ? 0xc5b6a6 : 0x226663).sphere(0.11, 0, 0.292, 0.132, 7, 5, 1.48, 0.85, 0.87);
  g.hex(wing).sphere(0.095, 0, 0.403, 0.167, 7, 5);
  g.hex(AMBER).cyl(0.041, 0.011, 0.092, 5, 0, 0.393, 0.231, 'z');
  for (const d of BOTH) {
    g.hex(DARK).sphere(0.017, d * 0.085, 0.422, 0.189, 5, 3);
    g.hex(white ? LINEN : 0x8c969d).sphere(0.092, d * 0.119, 0.216, -0.041, 6, 4, 1.1, 0.49, 2.08);
    g.hex(OXIDE).post(0.021, 0.087, 0.018, d * 0.048);
  }
  g.hex(wing).at(0, 0.23, -0.256, 0, 0.14).box(0.136, 0.033, 0.214).pop();
  g.pop();
}

function loft(g: Geo, phone: boolean) {
  g.at(-82.5, 14, -22.77, Math.PI);
  g.hex(TIE).post(6.68, 2.53, 0.93);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) {
    g.at((i - 3) * 0.936, 0.061 + j * 0.806, 0.507);
    g.hex((i + j) % 5 ? TIMBER : JADE).post(0.917, 0.781, 0.13);
    g.hex(DARK).cyl(0.243, 0.243, 0.03, 10, 0, 0.43, 0.062, 'z');
    g.hex(SPLIT).box(0.84, 0.058, 0.26, 0, 0.11, 0.153);
    if (i % 3 !== j) for (let k = -1; k <= 1; k++) g.hex(STEEL).box(0.022, 0.46, 0.03, k * 0.13, 0.436, 0.111);
    g.pop();
  }
  for (let i = 0; i < 4; i++) g.hex(SPLIT).box(6.7, 0.059, 0.19, 0, 0.054 + i * 0.805, 0.556);
  for (const d of BOTH) g.hex(JADE).post(0.105, 3.37, 0.104, 3.86 * d, 3, -0.36);
  g.hex(STEEL).box(7.9, 0.161, 0.147, 0, 6.33, -0.36);
  g.hex(IRON).box(3.78, 0.96, 0.124, 0, 4.78, -0.29);
  for (const d of BOTH) g.hex(BRASS).box(0.057, 2.02, 0.045, d * 1.74, 5.37, -0.33);
  // The four birds on these sills are part of the live flock (town/stack-lives.ts).
  ivy(g, -3.51, 6.03, -0.05, 0.83, 1.93, phone);
  g.pop();
}

function board(g: Geo) {
  g.at(-91.85, 0, -45.5, Math.PI / 2);
  g.hex(TIMBER).post(4.06, 3.14, 0.18);
  g.hex(DARK).box(3.92, 2.93, 0.13, 0, 1.56, 0.085);
  for (const d of BOTH) {
    g.hex(d === -1 ? OXIDE : JADE).box(1.74, 1.93, 0.08, 0.93 * d, 1.29, 0.168);
    for (let j = 0; j < 5; j++) g.hex(LINEN).box(0.297, 0.039, 0.028, d * 0.45, 0.623 + j * 0.179, 0.21);
    g.hex(BRASS).cyl(0.402, 0.404, 0.038, 20, 1.26 * d, 0.934, 0.205, 'z');
    g.hex(DARK).cyl(0.352, 0.352, 0.018, 20, 1.26 * d, 0.934, 0.239, 'z');
    g.at(1.26 * d, 0.934, 0.257, 0, 0, d * 0.6);
    g.hex(AMBER).box(0.046, 0.306, 0.039, 0, 0.126).pop();
  }
  g.hex(SPLIT).box(4.11, 0.139, 0.39, 0, 0.26, 0.23);
  g.pop();
}

export function yard(g: Geo, phone: boolean) {
  gallery(g); loft(g, phone); board(g);
  for (const [x, y, z, n] of FREIGHT) for (let j = 0; j < n; j++) crate(g, x, y + j * 0.96, z, j === 0);
  const cotton = [LINEN, 0xd2965d, 0xb64a3d, 0x60969b, 0xb4c4bf, 0x617296];
  for (const [x, y, z, span] of [[-91.31, 6.88, -52.14, 15.39], [-91.36, 8.81, -53.38, 15.71], [-89.48, 22.66, -26.41, 15.6]]) {
    const path = [], n = Math.floor(span / 1.26);
    for (let i = 0; i <= n; i++) {
      const px = x + (i / n) * span, py = y - (1 - (i / n * 2 - 1) ** 2) * 0.69;
      path.push(V3(px, py, z));
      if (i > 0 && i < n && i % 7 !== 0) garment(g, px, py, z, i % 3 ? 0.86 : 1.17,
        i % 3 ? 1.168 : 1.64, cotton[(i * 5 + Math.ceil(y)) % cotton.length], i % 3 !== 0);
    }
    g.hex(DARK).tube(path, 0.031, 4);
    // The line returns across the standing seam above the loft. Keep
    // even the longest sheet over the arc from the ring to the deck.
    if (y>15) {
      g.hex(IRON).surf(S.bareMetal).box(span,.094,.119,x+span*.5,y+.181,z+.071);
      for(const d of BOTH) {
        const a=x+(d<0?span:0);
        g.hex(STEEL).tube([V3(a,y-1.765,z),V3(a+1.418*d,y+.141,z+.071)],.047,5);
        for(const h of [y-1.763,y-.164,y+.143]) {
          g.hex(JADE).surf(S.paintedMetal).box(.172,.133,.146,a,h,z);
          g.hex(AMBER).box(.181,.027,.151,a,h+.012,z);
        }
        g.hex(IRON).surf(S.bareMetal).cyl(.165,.165,.088,12,a,y+.069,z-.131,'z');
        g.hex(BRASS).cyl(.071,.071,.104,9,a,y+.069,z-.157,'z');
      }
    }
    for (const px of [x, x + span]) {
      const base = y > 15 ? 14 : 5.49;
      g.hex(STEEL).post(0.114, y - base + 0.23, 0.098, px, base, z);
      if (y < 15) g.hex(STEEL).box(0.094, 0.18, 3.54, px, 5.49, z - 1.74);
    }
  }
  for (const [x, y, z, yaw] of [[-86.39, 7.52, -55.54, 0], [-91.71, 8.93, -47.92, Math.PI / 2]]) {
    g.at(x, y, z, yaw);
    for (const d of BOTH) g.hex(STEEL).box(0.094, 2.1, 0.11, d * 1.03, -1.02, -0.09);
    g.hex(STEEL).box(3.16, 0.146, 0.49, 0, -0.3, -0.06);
    g.hex(TIMBER).box(3.08, 0.31, 0.47, 0, -0.09, 0);
    g.pop();
  }
  ivy(g, -86.39, 7.52, -55.54, 3.21, 3.73, phone);
  ivy(g, -91.71, 8.93, -47.92, 2.41, 2.54, phone, Math.PI / 2);
}
