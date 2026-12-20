// Working rooms. Each one has the counter and the two aisles from street-plan.
// Local x runs along the counter, +z points out into the street.
import { Geo, S, V3, xform, type KitChunk, type Look } from './index';
import { HATCH_REACH, type Trade } from './street-plan';
import { shopFit, type Trade as Stock } from './wares';
import { HATCH, worktop } from './worktop';
import { rng } from './rng';

const FIT: Record<Trade, { sign: string; stock: Stock | null; paint: number; cool?: boolean }> = {
  noodles: { sign: 'congee', stock: 'food', paint: 0xb52614 },
  radio: { sign: 'radio-repair', stock: null, paint: 0x32616b, cool: true },
  mei: { sign: 'tailor', stock: 'cloth', paint: 0xb64b38 },
  tea: { sign: 'teahouse', stock: 'jars', paint: 0x1f735c },
  produce: { sign: 'store', stock: 'rice', paint: 0xb58822 },
  laundry: { sign: 'laundry', stock: 'wash', paint: 0x345675, cool: true },
};

/** Fabric on bowed ribs. The front drips into a lower scalloped edge. */
export function awning(g: Geo, x: number, y: number, z: number, width: number, length: number, dye: number, stripe: boolean): void {
  g.at(x, y, z);
  const n = Math.ceil(width / 0.31), dx = width / n;
  const point = (u: number, t: number) => V3(u, -0.22 * t - 0.105 * Math.sin(Math.PI * t) - 0.035 * Math.cos(6 * u), t * length);
  g.surf(S.cloth);
  for (let i = 0; i < n; i++) {
    const a = -width / 2 + i * dx, b = a + dx, m = (a + b) / 2;
    g.hex(stripe && i % 3 === 1 ? 0xe8cf9d : dye);
    for (let j = 0; j < 3; j++) {
      const p = point(a, j / 3), q = point(b, j / 3), r = point(b, (j + 1) / 3), s = point(a, (j + 1) / 3);
      g.quad(p, q, r, s).quad(s, r, q, p);
    }
    const p = point(a, 1), q = point(b, 1), mid = point(m, 1);
    for (const [left, right] of [[p, mid], [mid, q]]) {
      const l = V3(left.x, left.y - (left === mid ? 0.21 : 0.16), left.z + 0.016);
      const r = V3(right.x, right.y - (right === mid ? 0.21 : 0.16), right.z + 0.016);
      g.quad(l, r, right, left).quad(left, right, r, l);
    }
  }
  g.hex(0x755942).surf(S.paintedMetal).cyl(0.035, 0.035, width + 0.12, 6, -width / 2 - 0.06, -0.25, length, 'x');
  for (const u of [-width / 2 + 0.08, width / 2 - 0.08]) {
    g.tube([V3(u, -0.64, 0), V3(u, -0.25, length), V3(u, 0, 0)], 0.022, 5);
    g.box(0.085, 0.79, 0.055, u, -0.34, 0.015);
  }
  g.pop();
}

/** A pendant made from a pressed metal shade with a glass bulb and a protective cage. */
export function pendant(g: Geo, x: number, y: number, z: number, drop: number, cold = false): void {
  g.at(x, y - drop, z);
  g.hex(0x251e1a).surf(S.rubber).cyl(0.012, 0.012, drop, 5, 0, 0, 0, 'y', false);
  g.hex(0x483d32).surf(S.bareMetal).lathe([[0.215, 0.03], [0.18, 0.095], [0.07, 0.14], [0.05, 0.22], [0, 0.225]], 12);
  g.hex(0xc29354).surf(S.gold).cyl(0.215, 0.215, 0.027, 10, 0, 0.01, 0);
  g.color(cold ? 3 : 7, cold ? 5 : 3.8, cold ? 6.2 : 1.3).surf(S.emissive).sphere(0.087, 0, -0.043, 0, 9, 5, 1.23);
  g.hex(0x533e2b).surf(S.bareMetal);
  for (const t of [0, Math.PI / 2]) {
    g.at(0, 0, 0, t).tube([V3(-0.102, 0.026, 0), V3(-0.1, -0.12, 0), V3(-0.06, -0.16, 0), V3(0.06, -0.16, 0), V3(0.1, -0.12, 0), V3(0.102, 0.026, 0)], 0.007, 4).pop();
  }
  g.pop();
}

function repairShop(g: Geo, w: number, d: number, light: boolean): void {
  const r = rng(84);
  const radio = (x: number, y: number, z: number, paint: number, size: number): void => {
    g.at(x, y, z, r.range(-0.07, 0.07));
    g.hex(paint).surf(S.paintedMetal).post(size, size * 0.6, size * 0.48);
    g.hex(0x202324).surf(S.rubber).box(size * 0.88, size * 0.47, 0.025, 0, size * 0.3, size * 0.24);
    g.hex(0x746d5e).surf(S.bareMetal).cyl(size * 0.18, size * 0.17, 0.035, 12, -size * 0.209, size * 0.3, size * 0.24, 'z');
    g.color(0.18, 0.8, 0.7).surf(S.emissive).box(size * 0.36, 0.037, 0.02, size * 0.22, size * 0.41, size * 0.26);
    for (const i of [0.11, 0.29]) g.hex(0xceb894).surf(S.bareMetal).cyl(size * 0.05, size * 0.055, 0.07, 6, i * size, size * 0.19, size * 0.22, 'z');
    if (!light) for (let i = -2; i <= 2; i++) g.hex(0x252728).box(0.011, size * 0.3, 0.015, size * (-0.209 + 0.052 * i), size * 0.3, size * 0.24 + 0.034);
    g.pop();
  };
  for (const h of [0.87, 1.54, 2.21]) {
    g.hex(0x815b37).surf(S.timber).box(w - 0.3, 0.05, 0.62, 0, h - 0.02, -d + 0.52);
    for (let x = -w / 2 + 0.56; x < w / 2 - 0.52; x += 0.79) {
      if (r.chance(0.2)) continue;
      radio(x, h + 0.008, -d + 0.54, r.pick([0x674937, 0xbcb89f, 0x31554f, 0x75524b]), r.range(0.52, 0.73));
    }
  }
  radio(-1.56, 0.94, -0.32, 0x784134, 0.78);
  radio(0.14, 0.94, -0.42, 0xb28957, 0.62);
  g.hex(0x494237).surf(S.bareMetal).tube([V3(0.33, 1.29, -0.5), V3(0.52, 1.84, -0.5)], 0.012, 4);
  for (let i = 0; i < 3; i++) {
    const x = -2.4 + i * 0.83;
    g.hex(i === 1 ? 0xae3825 : 0x242525).surf(S.rubber);
    g.tube([V3(x, 3.3, -1.2), V3(x, 2.52, -1.2), V3(x + 0.2, 2.33, -1.1), V3(x + 0.47, 2.44, -1.15), V3(x + 0.52, 3.3, -1.2)], 0.019, 5);
  }
}

/** Bamboo steamers, a striped ceramic bowl and a fan of chopsticks. */
function dumplings(g: Geo, x: number, z: number, top: number): void {
  g.at(x, top, z);
  for (let i = 0; i < 4; i++) {
    g.hex(i % 2 ? 0xb06e32 : 0xca8d52).surf(S.timber).cyl(0.216, 0.222, 0.135, 14, 0, 0.136 * i, 0);
    g.hex(0x764629).cyl(0.224, 0.224, 0.016, 14, 0, 0.124 + 0.136 * i, 0);
  }
  for (let i = -2; i <= 2; i++) g.hex(0xe2c9a6).surf(S.paper).sphere(0.049, Math.sin(i * 1.25) * 0.121, 0.568, Math.cos(i * 1.25) * 0.121, 7, 4, 0.8);
  g.hex(0xede2c9).surf(S.tile).lathe([[0.06, 0], [0.065, 0.02], [0.12, 0.072], [0.132, 0.108], [0.12, 0.11], [0.1, 0.09], [0.02, 0.036]], 12, -0.46, 0, 0.12);
  g.hex(0x235473).cyl(0.13, 0.133, 0.014, 12, -0.46, 0.09, 0.12, 'y', false);
  g.hex(0x9a2b15).surf(S.lacquer).cyl(0.056, 0.065, 0.15, 9, 0.39, 0.0, 0.07);
  for (let i = -3; i <= 3; i++) g.hex(0xd7ac77).surf(S.timber).tube([V3(0.39 + i * 0.01, 0.08, 0.07), V3(0.39 + i * 0.021, 0.3 + Math.cos(i * 5) * 0.02, 0.09)], 0.006, 4);
  g.pop();
}

export interface ShopSpace {
  id: Trade; x: number; y: number; wall: number; yaw: number; width: number; depth: number;
  counterX: number; counterZ: number;
}

export function streetShop(look: Look, chunk: KitChunk, s: ShopSpace, Y: number, detail: Geo, cloth: Geo): void {
  const { x, y, wall, width, depth, yaw, id, counterX: cm, counterZ: cz } = s, base = y + Y;
  const fit = FIT[id], cold = !!fit.cool, phone = look.tier.name === 'phone';
  const g = detail.at(x, y, wall, yaw), len = width - 4, sin = Math.sin(yaw), cos = Math.cos(yaw);
  const wx = (u: number, w: number) => x + u * cos + w * sin, wz = (u: number, w: number) => wall - u * sin + w * cos;
  const location = (u: number, v: number, w: number) => xform(wx(u, w), base + v, wz(u, w), yaw);
  const light = (u: number, v: number, w: number, power: number, radius: number) =>
    look.lamp({ x: wx(u, w), y: base + v, z: wz(u, w), r: cold ? 0.48 : 1, g: cold ? 0.84 : 0.63, b: cold ? 1 : 0.3, power, radius });
  const word = (key: string, u: number, v: number, w: number, h: number) => look.sign(chunk, key, location(u, v, w), h, { depth: 0.078 });
  // An open bay has a roller tucked up over the door, side tracks and alternating
  // glaze bands at hand height. The room remains open behind the operator.
  for (const side of [-1, 1]) {
    const a = side * (width / 2 - 0.12);
    g.hex(fit.paint).surf(S.paintedMetal).box(0.19, 3.2, 0.21, a, 1.6, 0.02);
    g.hex(0x51423a).surf(S.bareMetal).box(0.064, 3.04, 0.08, a, 1.52, 0.14);
    for (const v of [0.12, 1.05, 1.19, 2.72]) g.hex(fit.paint).surf(S.tile).box(0.036, 0.07, depth - 0.19, side * (width / 2 - 0.18), v, -depth / 2);
    for (const u of [0, 0.12, 0.24, 0.36]) {
      g.hex(0x847968).surf(S.bareMetal).box(0.045, 2.7, 0.07, a - side * u, 1.35, -0.12);
    }
  }
  for (let i = 0; i < 5; i++) g.hex(0x858581).surf(S.bareMetal).box(width - 0.4, 0.075, 0.13, 0, 2.85 + i * 0.084, 0.05);
  if (fit.stock) {
    const steam = shopFit(g, { wide: width - 0.37, deep: depth - 0.19, c0: cm - len / 2, c1: cm + len / 2,
      cz, top: 0.94, trade: fit.stock, seed: Math.abs(x * 0.31) % 1, light: phone });
    if (steam) {
      look.air.addSteam(wx(steam[0], steam[2]), base + steam[1], wz(steam[0], steam[2]), 0.64);
      dumplings(g, cm + 0.65, cz + 0.095, 0.94);
      look.air.addSteam(wx(cm + 0.65, cz + 0.095), base + 1.48, wz(cm + 0.65, cz + 0.095), 0.34);
    }
  } else repairShop(g, width, depth, phone);
  if (id !== 'mei') {
    g.at(cm, HATCH.y, cz - HATCH_REACH + HATCH.z);
    worktop(g, id);
    g.pop();
  }
  // The underside of the actual counter lamp, in front of the operator.
  light(cm + (id === 'noodles' ? .5 : 0), 2.29, cz + .02, 4.5, 2.35);
  for (const u of [-width * 0.26, 0, width * 0.26]) {
    pendant(g, u, 3.27, -1.75, 0.73, cold);
    light(u, 2.26, -1.58, 10, 4.6);
  }
  const apron = id === 'noodles' ? 2.24 : id === 'laundry' ? 0.52 : 1.16;
  cloth.at(x, y, wall, yaw);
  awning(cloth, 0, 3.16, apron - 1.05, width - 0.08, 1.07, fit.paint, id === 'noodles' || id === 'produce');
  cloth.pop();
  // The laundry's door is above the large awning, over the same striped counter.
  const signZ = apron - 0.7;
  g.hex(0x332d28).surf(S.bareMetal).box(width - 0.14, 0.5, 0.15, 0, 3.02, signZ - 0.1);
  for (const a of [-1, 1]) {
    const m = a * (width / 2 - 0.24);
    g.hex(0x332d28).surf(S.bareMetal).box(0.064, 0.086, apron, m, 3.22, apron / 2);
    if (id === 'tea' || id === 'noodles') chunk.add('lantern', location(m, 2.82, apron - 0.15), a > 0 ? 0.2 : 0.7, { lampScale: 0.48 });
    g.color(cold ? 2.2 : 4.8, cold ? 4.1 : 3.3, cold ? 5.4 : 1.45).surf(S.emissive).box(1.42, 0.05, 0.057, a * width * 0.22, 2.69, apron - 0.45);
    light(a * width * 0.22, 2.53, apron - 0.37, 13, 5.9);
  }
  word(fit.sign, 0, 2.98, apron + 0.07, id === 'noodles' ? 0.72 : 0.53);
  if (id === 'noodles') {
    for (const [u, w, angle] of [[-1.86, 1.83, -0.06], [-0.98, 1.87, 0.16], [0.33, 1.78, -0.12]]) {
      chunk.add('stool', xform(wx(u, w), base + 0.03, wz(u, w), angle + yaw), 0.38);
    }
    word('hot-soup', width / 2 - 1.22, 1.82, 0.15, 0.54);
    for (let i = 0; i < 3; i++) chunk.add('crate', location(width / 2 - 0.62, i * 0.32 + 0.03, 0.42), i * 0.24, { tint: [0.8, 0.33, 0.06] });
  }
  if (id === 'mei') {
    // Mei's painted-over notice is still visible at the foot of the rolled shutter.
    word('chalk-31', -width / 2 + 0.58, 1.69, 0.19, 0.26);
    g.hex(0x9a3929).surf(S.paintedMetal).box(1.15, 2.78, 0.07, -width / 2 + 0.75, 1.39, -0.02);
    for (let i = 0; i < 19; i++) g.hex(0x743427).box(1.14, 0.018, 0.04, -width / 2 + 0.75, i * 0.145 + 0.08, 0.027);
  }
  g.pop();
}
