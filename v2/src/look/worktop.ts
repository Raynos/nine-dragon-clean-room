// Tools worked by the named operators. Coordinates are metres, looking
// out of the shop. The zero of each task is the centre of its work surface,
// directly in front of the worker, at the finished height of the counter.
import type { Counter } from '../places/stack/counters';
import { Geo, S, V3 } from './geo';
import { HATCH_REACH, type Trade } from './street-plan';

export type Task = Exclude<Trade, 'mei'> | Counter['id'];
export const HATCH = { y: 0.94, z: HATCH_REACH - .198 };
export const CART = { y: 0.978, z: 0.518 };

const iron = 0x272d31,
  steel = 0x9eb4b7,
  copper = 0xb06a43,
  gold = 0xe8b048,
  vermilion = 0xbe3520;
const jade = 0x365951,
  clay = 0x763225,
  blue = 0x205679,
  rice = 0xf5e5bb,
  bamboo = 0xd19c62;
const wood = 0x653627,
  leather = 0x3d2922,
  ivory = 0xf0ece0,
  sage = 0x94a483,
  chalk = 0xe9c59b;

function cup(g: Geo, x: number, y: number, z: number, r: number) {
  g.at(x, y, z);
  g.surf(S.tile)
    .hex(ivory)
    .lathe(
      [
        [r * 0.5, 0],
        [r * 0.5, r * 0.2],
        [r * 0.9, r * 0.56],
        [r, r * 0.86],
        [r * 0.96, r * 0.9],
        [r * 0.91, r * 0.9],
        [r * 0.82, r * 0.57],
        [r * 0.4, r * 0.26],
        [0, r * 0.26],
      ],
      12
    );
  g.hex(blue).cyl(0.979 * r, 1.017 * r, 0.079 * r, 12, 0, 0.757 * r, 0, 'y', false);
  g.hex(0x8b4723).cyl(0.86 * r, 0.87 * r, 0.002, 12, 0, r * 0.664, 0);
  g.pop();
}

function board(g: Geo, x: number, y: number, z: number, w: number, d: number, h: number, c: number) {
  g.hex(wood)
    .surf(S.timber)
    .box(w - 0.018, h * 0.32, d - 0.012, x, y + h * 0.16, z);
  g.hex(c).box(w, h * 0.68, d, x, y + h * 0.66, z);
}

function radioBoard(g: Geo) {
  board(g, 0, 0, 0.018, 0.413, 0.245, 0.018, 0x704e36);
  g.hex(jade).surf(S.lacquer).box(0.36, 0.012, 0.207, 0, 0.024, 0.018);
  for (let i = 0; i < 6; i++) {
    const x = 0.064 - i * 0.044;
    g.hex(gold).box(0.004, 0.002, 0.16, x, 0.031, 0.02).box(0.019, 0.002, 0.01, x, 0.032, -0.041);
    g.hex(i % 2 ? copper : ivory).cyl(0.006, 0.006, 0.027, 6, x - 0.007, 0.038, 0.037, 'x');
    g.hex(iron).box(0.015, 0.014, 0.026, x - 0.013, 0.038, 0.075);
  }
  for (let i = 0; i < 3; i++) {
    const x = 0.159 - i * 0.043;
    g.hex(iron).cyl(0.016, 0.016, 0.043, 9, x, 0.03, 0.089).hex(steel).cyl(0.015, 0.015, 0.002, 9, x, 0.073, 0.089);
    g.hex([vermilion, blue, ivory][i]).tube([V3(x, 0.046, 0.024), V3(x * 0.8, 0.093, -0.004), V3(x - 0.09, 0.032, -0.033)], 0.003, 4);
  }
  g.hex(copper).cyl(0.031, 0.031, 0.067, 12, -0.236, 0, 0.074).hex(iron).cyl(0.013, 0.013, 0.008, 8, -0.236, 0.068, 0.074);
  g.hex(copper).tube([V3(-0.237, 0.065, 0.065), V3(-0.183, 0.049, -0.028), V3(-0.124, 0.034, -0.039)], 0.002, 4);
}

export function worktop(g: Geo, id: Task) {
  if (id === 'tea') {
    board(g, 0, 0, 0.035, 0.492, 0.312, 0.032, wood);
    for (let i = -5; i <= 5; i++) g.hex(bamboo).box(0.033, 0.006, 0.277, i * 0.042, 0.035, 0.035);
    for (const side of [-1, 1]) g.hex(clay).box(0.012, 0.022, 0.309, side * 0.235, 0.042, 0.035);
    cup(g, 0.114, 0.038, -0.039, 0.05);
    cup(g, 0.116, 0.038, 0.084, 0.05);
    cup(g, -0.034, 0.038, 0.098, 0.05);
    const x = -0.348;
    g.hex(0xb0714a).surf(S.lacquer).cyl(0.063, 0.063, 0.163, 12, x, 0, 0.034).hex(gold).cyl(0.067, 0.067, 0.026, 12, x, 0.16, 0.034);
    g.hex(jade).cyl(0.064, 0.064, 0.083, 12, x, 0.032, 0.034);
  }
  if (id === 'noodles') {
    const x = -0.104,
      z = 0.019;
    g.surf(S.bareMetal).hex(iron).cyl(0.151, 0.154, 0.054, 14, x, 0, z);
    g.hex(copper).lathe(
      [
        [0.108, 0.05],
        [0.13, 0.083],
        [0.145, 0.177],
        [0.153, 0.18],
        [0.153, 0.194],
        [0.144, 0.194],
        [0.137, 0.177],
        [0.124, 0.091],
        [0.097, 0.063],
        [0, 0.061],
      ],
      16,
      x,
      0,
      z
    );
    g.hex(0x8d491e).cyl(0.137, 0.137, 0.004, 16, x, 0.164, z);
    for (let i = 0; i < 8; i++)
      g.hex(i % 2 ? 0x5c8934 : 0xd19e4d).sphere(0.012, x + Math.sin(i * 2.4) * 0.117, 0.165, z + Math.cos(i * 2.4) * 0.117, 5, 3, 0.54, 1, 1.7);
    for (const d of [-1, 1]) g.hex(iron).box(0.075, 0.018, 0.032, x + 0.167 * d, 0.125, z);
    cup(g, 0.178, 0, -0.002, 0.103);
    for (let i = -2; i <= 2; i++)
      g.hex(i % 2 ? 0x5b852f : rice).sphere(0.014, 0.178 + i * 0.024, 0.07, -0.004 + 0.037 * Math.sin(i * 2), 6, 3, 0.74, 1, 1.3);
  }
  if (id === 'radio') radioBoard(g);
  if (id === 'laundry' || id === 'ho') {
    const cloth = id === 'laundry' ? blue : clay;
    board(g, 0, 0, 0.041, 0.537, 0.277, 0.029, bamboo);
    g.surf(S.cloth).hex(cloth).box(0.502, 0.021, 0.245, 0, 0.04, 0.043);
    for (const s of [-1, 1]) {
      g.hex(id === 'laundry' ? rice : gold).box(0.49, 0.002, 0.01, 0, 0.052, 0.043 + s * 0.099);
      g.box(0.49, 0.002, 0.004, 0, 0.052, 0.043 + s * 0.087);
    }
    if (id === 'ho') {
      g.hex(gold).box(0.418, 0.006, 0.044, 0, 0.054, -0.011);
      for (let i = 0; i < 23; i++) g.hex(iron).box(0.002, 0.001, i % 4 ? 0.012 : 0.023, i * 0.018 - 0.195, 0.058, -0.024);
    }
  }
  if (id === 'produce') {
    g.surf(S.timber).hex(wood).cyl(0.114, 0.132, 0.133, 13, -0.115, 0, 0.02);
    for (const y of [0.017, 0.114]) g.hex(bamboo).cyl(y > 0.1 ? 0.131 : 0.118, y > 0.1 ? 0.134 : 0.119, 0.012, 13, -0.115, y, 0.02);
    g.hex(rice).surf(S.paper).sphere(0.126, -0.115, 0.132, 0.02, 13, 5, 0.282);
    g.hex(0xd8aa68).cyl(0.06, 0.089, 0.125, 9, 0.137, 0.002, 0.003).hex(wood).cyl(0.081, 0.082, 0.004, 9, 0.137, 0.125, 0.003);
    g.hex(vermilion).box(0.051, 0.06, 0.013, 0.137, 0.078, 0.076).hex(gold).box(0.024, 0.023, 0.004, 0.137, 0.079, 0.086);
  }
  if (id === 'smith') {
    board(g, 0, 0, 0.018, 0.427, 0.202, 0.032, wood);
    g.hex(sage).surf(S.bareMetal).box(0.298, 0.041, 0.117, 0, 0.052, 0.012);
    for (const d of [-1, 1]) g.hex(gold).box(0.024, 0.047, 0.109, d * 0.162, 0.053, 0.012);
    for (let i = 0; i < 3; i++) g.hex(0xb6bea9).box(0.236, 0.001, 0.002, 0.015, 0.073, -0.014 + i * 0.014);
  }
  if (id === 'pang') {
    board(g, 0, 0, 0, 0.365, 0.169, 0.039, iron);
    for (let i = 0; i < 6; i++) {
      const x = -0.114 + i * 0.046;
      g.surf(S.bareMetal).hex(copper).box(0.027, 0.008, 0.123, x, 0.043, 0);
      g.hex(steel).cyl(0.01, 0.01, 0.017, 7, x, 0.046, 0.031);
    }
    for (const d of [-1, 1])
      g.hex(d > 0 ? vermilion : jade).tube(
        [V3(0.083, 0.052, d * 0.024), V3(0.177, 0.076, d * 0.068), V3(0.267, 0.027, d * 0.064), V3(0.281, 0.009, -0.032)],
        0.008,
        6
      );
  }
  if (id === 'fei') {
    g.surf(S.timber).hex(wood).box(0.32, 0.034, 0.15, 0, 0.017, 0.026);
    g.hex(iron).box(0.278, 0.018, 0.116, -0.011, 0.043, 0.026);
    g.hex(leather).surf(S.rubber).sphere(1, -0.043, 0.077, 0.026, 12, 6, 0.048, 0.121, 0.065);
    g.box(0.123, 0.098, 0.113, 0.067, 0.098, 0.026);
    g.hex(clay).box(0.13, 0.02, 0.122, 0.067, 0.153, 0.026);
    for (let i = 0; i < 3; i++) g.hex(bamboo).box(0.023, 0.006, 0.101, 0.018 - i * 0.017, 0.139 - i * 0.01, 0.026);
    g.hex(gold).cyl(0.042, 0.042, 0.022, 9, 0.235, 0, 0.064).hex(iron).cyl(0.038, 0.038, 0.004, 9, 0.235, 0.022, 0.064);
  }
  if (id === 'fong') {
    g.hex(sage)
      .surf(S.tile)
      .lathe(
        [
          [0.061, 0],
          [0.061, 0.024],
          [0.097, 0.071],
          [0.106, 0.134],
          [0.112, 0.149],
          [0.092, 0.153],
          [0.084, 0.1],
          [0.061, 0.057],
          [0, 0.052],
        ],
        16,
        0,
        0,
        0.011
      );
    g.hex(jade).cyl(0.109, 0.113, 0.011, 16, 0, 0.138, 0.011, 'y', false);
    g.hex(0xb78a53).cyl(0.065, 0.068, 0.009, 12, 0, 0.057, 0.011);
    g.hex(chalk).box(0.089, 0.009, 0.132, -0.17, 0.006, 0.094);
    for (let i = 0; i < 6; i++) g.hex(i % 2 ? clay : sage).sphere(0.006, -0.186 + i * 0.007, 0.014, 0.088 + 0.023 * Math.cos(i), 5, 3);
  }
  if (id === 'chow') {
    g.hex(iron).surf(S.bareMetal).box(0.29, 0.057, 0.163, 0, 0.03, 0.028);
    g.hex(steel).box(0.234, 0.026, 0.11, 0, 0.068, 0.024);
    g.hex(copper).cyl(0.068, 0.068, 0.058, 10, -0.023, 0.08, 0.015);
    g.hex(gold).cyl(0.038, 0.038, 0.031, 6, -0.023, 0.139, 0.015);
    g.hex(steel).cyl(0.018, 0.018, 0.015, 9, -0.023, 0.17, 0.015);
    g.hex(copper).cyl(0.03, 0.03, 0.151, 8, 0.041, 0.104, 0.015, 'x');
  }
}
