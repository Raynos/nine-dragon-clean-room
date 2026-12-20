// Millimetre-scale fittings, worn in head-bone space. The head measure
// scales them for any of the pooled adult rigs. No extra face or cloth pass.
import { Geo, V3 } from '../look/geo';
import type { Task } from '../look/worktop';

const ink = 0x252323,
  red = 0xa82c28,
  milk = 0xf2ead7,
  teal = 0x207378,
  steel = 0x8eafb8,
  brass = 0xd69b41;
const leather = 0x67372b,
  blue = 0x183659,
  sun = 0xecd681;
const TAU = Math.PI * 2;

function rim(g: Geo, x: number, y: number, z: number, w: number, h: number, r: number, c: number, short = false) {
  const n = short ? 10 : 14;
  g.hex(c).tube(
    Array.from({ length: n + 1 }, (_, i) => V3(x + Math.sin((TAU * i) / n) * w, y + Math.cos((TAU * i) / n) * h, z)),
    r,
    4
  );
}

function spectacles(g: Geo, task: 'ho' | 'radio' | 'tea', phone: boolean) {
  const thick = task === 'radio',
    frame = thick ? ink : task === 'ho' ? leather : brass,
    y = task === 'tea' ? 0.041 : 0.049;
  for (const d of [-1, 1]) {
    const x = d * 0.033;
    rim(g, x, y, 0.105, 0.025, 0.021, thick ? 0.00285 : 0.00196, frame, phone);
    g.hex(frame).tube([V3(d * 0.056, y + 0.003, 0.104), V3(d * 0.065, y + 0.003, 0.086), V3(d * 0.077, 0.046, -0.012)], 0.002, 4);
    g.hex(brass).box(0.005, 0.006, 0.009, d * 0.059, y + 0.003, 0.102);
    if (thick && d === -1) {
      // A swing-down inspection lens, clear through the centre.
      rim(g, x, y, 0.133, 0.018, 0.018, 0.003, brass, phone);
      g.hex(ink).tube([V3(x - 0.02, y, 0.105), V3(x - 0.021, y, 0.129), V3(x - 0.017, y, 0.134)], 0.005, 5);
      g.hex(steel).box(0.01, 0.004, 0.01, x, y + 0.019, 0.13);
    }
    if (task === 'tea') {
      const chain = [
        V3(0.067 * d, 0.045, 0.075),
        V3(0.078 * d, -0.014, 0.068),
        V3(0.083 * d, -0.067, 0.047),
        V3(0.074 * d, -0.083, 0.002),
        V3(0.048 * d, -0.049, -0.041),
      ];
      g.hex(brass).tube(chain, 0.0013, 4);
      for (const p of chain.slice(1, 3)) g.hex(teal).sphere(0.004, p.x, p.y, p.z, 5, 3, 1.4);
    }
  }
  g.hex(frame).tube([V3(-0.012, y + 0.008, 0.105), V3(0, y + 0.012, 0.112), V3(0.012, y + 0.008, 0.105)], 0.00215, 5);
}

function band(g: Geo, c: number, seam: number, top: number, wide: number, phone: boolean, long = false) {
  const n = phone ? 16 : 24,
    warp = (a: number) => top - 0.014 * (1 - Math.cos(a)) + 0.003 * Math.sin(3 * a);
  function path(v: number) {
    return Array.from({ length: n + 1 }, (_, i) => {
      const a = (TAU * i) / n;
      return V3((long ? 0.094 : 0.088) * Math.sin(a), warp(a) - v * wide, 0.11 * Math.cos(a) - 0.007);
    });
  }
  g.hex(c).grid(
    n,
    3,
    (u, v, p) => {
      const a = TAU * u,
        w = 0.003 * Math.sin(Math.PI * v);
      p.set(((long ? 0.094 : 0.088) + w) * Math.sin(a), warp(a) - (1 - v) * wide, (0.11 + w) * Math.cos(a) - 0.007);
    },
    1,
    1,
    true
  );
  g.hex(seam).tube(path(0.82), 0.003, 4).hex(c).tube(path(0.08), 0.005, 4);
}
function knot(g: Geo, d: number, c: number) {
  g.hex(c).sphere(0.018, 0.089 * d, 0.083, -0.041, 7, 4, 0.88, 1.26);
  for (const p of [-1, 1]) {
    const x = 0.091 * d;
    g.grid(
      3,
      4,
      (u, v, o) => {
        const h = 0.5 - u;
        o.set(x + d * (0.031 * v + 0.008 * Math.sin(v * 7)), 0.08 + 0.029 * h + p * 0.034 * v - 0.05 * v * v, -0.045 - 0.08 * v + 0.017 * h);
      },
      1,
      1,
      true
    );
  }
}

export function workHat(id: Task, phone: boolean) {
  const g = new Geo();
  if (id === 'tea' || id === 'ho' || id === 'radio') {
    spectacles(g, id, phone);
    if (id === 'radio') {
      g.hex(red).tube([V3(-0.076, 0.052, 0.044), V3(-0.088, 0.077, -0.086)], 0.005, 5, true);
      g.hex(milk).tube([V3(-0.076, 0.052, 0.044), V3(-0.075, 0.051, 0.051)], 0.0052, 5, true);
    }
  }
  if (id === 'laundry' || id === 'fei' || id === 'noodles') {
    const c = id === 'laundry' ? teal : id === 'fei' ? red : milk;
    band(g, c, id === 'noodles' ? teal : milk, 0.128, 0.039, phone, id !== 'noodles');
    knot(g, id === 'fei' ? -1 : 1, c);
    if (id === 'noodles') {
      // The striped end of the kitchen towel is folded over the brow.
      g.at(0.036, 0.112, 0.098, 0.43, 0, -0.26);
      g.hex(milk).box(0.038, 0.026, 0.006);
      for (const i of [-1, 0, 1]) g.hex(i ? teal : red).box(0.004, 0.027, 0.002, i * 0.009, 0, 0.004);
      g.pop();
    }
  }
  if (id === 'smith' || id === 'chow') {
    band(g, leather, brass, 0.124, 0.029, phone);
    if (id === 'smith') {
      for (const d of [-1, 1]) {
        g.at(d * 0.036, 0.123, 0.091, d * 0.366, -0.31);
        g.hex(ink).cyl(0.033, 0.032, 0.022, 12, 0, 0, -0.013, 'z');
        g.hex(0x926141).cyl(0.031, 0.031, 0.008, 14, 0, 0, 0.009, 'z');
        g.hex(0x192e33).cyl(0.026, 0.026, 0.005, 14, 0, 0, 0.017, 'z');
        g.hex(0x28434b).cyl(0.023, 0.023, 0.002, 14, 0, 0, 0.021, 'z');
        g.hex(steel).at(-0.01, 0.011, 0.0235, 0, 0, 0.41).box(0.014, 0.002, 0.001).box(0.006, 0.001, 0.001, 0.009, -0.004).pop();
        g.pop();
      }
      g.hex(ink).box(0.022, 0.012, 0.018, 0, 0.121, 0.101);
    } else {
      g.hex(ink).cyl(0.028, 0.029, 0.025, 12, 0, 0.114, 0.099, 'z');
      g.hex(brass).cyl(0.031, 0.03, 0.006, 12, 0, 0.114, 0.12, 'z');
      g.hex(sun).cyl(0.023, 0.02, 0.006, 10, 0, 0.114, 0.126, 'z');
    }
  }
  if (id === 'pang' || id === 'fong' || id === 'produce') {
    const color = id === 'pang' ? blue : id === 'fong' ? 0x96b4ae : 0x873c26;
    g.hex(color).sphere(1, 0, 0.132, -0.007, phone ? 12 : 18, phone ? 5 : 8, 0.063, 0.097, 0.112);
    band(g, color, id === 'fong' ? milk : id === 'pang' ? brass : 0xdf9245, 0.133, 0.039, phone, id === 'pang');
    if (id === 'pang') {
      g.hex(ink).sphere(1, 0, 0.095, 0.079, 14, 4, 0.008, 0.079, 0.068);
      g.hex(brass).cyl(0.015, 0.015, 0.007, 10, 0, 0.117, 0.104, 'z');
      g.hex(red).cyl(0.01, 0.01, 0.005, 10, 0, 0.117, 0.11, 'z');
    } else if (id === 'produce') knot(g, -1, color);
    else g.hex(teal).box(0.006, 0.026, 0.006, 0, 0.116, 0.106).box(0.026, 0.006, 0.006, 0, 0.116, 0.106);
  }
  return g;
}
