// The old auction floor. The public can get to all four sides of the ring
// from either stair. Keep the centre open for the weighmaster's moving gear.
import { Geo, S, V3 } from '../look/geo';
import { POLES, RING, RING_EYES } from '../places/stack/market';
import { AMBER, BOTH, CIRCLE, LINEN, STEEL } from './hoist';
import { hookEye, ivy } from './yard';

const OXIDE = 0x972b1c, RED = 0xce4321, MAROON = 0x601f18;
const IRON = 0x212629, COPPER = 0xa17c47, OLD = 0x593d33;

function floor(g: Geo, phone: boolean) {
  g.at(-48, -12, 21);
  for (const [r, w, c] of [[7.87, 0.053, AMBER], [7.71, 0.174, OXIDE], [7.51, 0.031, LINEN], [3.163, 0.079, OXIDE], [3, 0.036, AMBER]]) {
    g.hex(c).grid(96, 1, (u, v, out) => {
      const d = r + w * v;
      out.set(Math.sin(u * CIRCLE) * d, 0.015, Math.cos(u * CIRCLE) * d);
    }, 1, 1, true);
  }
  for (let j = 0; j < 64; j++) {
    g.at(0, 0, 0, j * CIRCLE / 64);
    g.hex(j % 8 ? 0xc1a078 : AMBER).box(j % 8 ? 0.041 : 0.129, 0.009, j % 8 ? 0.176 : 0.521, 0, 0.013, 7.185);
    if (!phone && j % 4 === 0) for (const d of BOTH)
      g.hex(OXIDE).box(0.061, 0.009, 0.267, d * 0.153, 0.013, 7.136);
    if (j % 8 === 0) {
      for (const d of BOTH) g.at(d * 0.378, 0.012, 2.231, d * 1.15).hex(COPPER).box(0.077, 0.018, 0.824).pop();
      g.hex(RED).box(0.093, 0.018, 0.739, 0, 0.012, 1.713);
      g.hex(COPPER).box(0.226, 0.018, 0.161, 0, 0.012, 1.123);
    }
    g.pop();
  }
  g.pop();
}

function girder(g: Geo, x: number, z: number, length: number, yaw: number, phone: boolean) {
  g.at(x, -7.498, z, yaw);
  // The awning hangs on cantilevered beams above the public walk.
  g.hex(MAROON).box(length, 0.398, 0.212, 0, -0.231);
  g.hex(COPPER).box(length, 0.053, 0.257, 0, -0.049);
  g.hex(IRON).box(length, 0.127, 0.259, 0, -0.429);
  g.hex(OXIDE).box(length, 0.291, 0.271, 0, 3.216);
  g.hex(COPPER).box(length, 0.046, 0.321, 0, 3.051);
  g.hex(IRON).box(length, 0.089, 2.793, 0, 3.465, -1.292);
  const n = Math.floor(length / 1.56);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, x = length * (u - 0.5);
    g.hex(OLD).box(0.11, 0.161, 2.859, x, 3.341, -1.285);
    g.hex(i % 3 ? OXIDE : RED).box(0.096, 0.154, 2.981, x, -0.493, -1.363);
    g.hex(COPPER).box(0.089, 0.389, 0.255, x, -0.228);
    g.hex(IRON).box(1.369, 0.102, 0.22, x, -0.56, -0.286);
    g.surf(S.emissive).color(2.716, 1.489, 0.648).box(1.234, 0.061, 0.144, x, -0.619, -0.286).surf(S.concrete);
    if (i % 3 === 1) {
      g.hex(OXIDE).box(0.304, 0.219, 0.519, x, 3.051);
      g.hex(OLD).box(0.259, 0.089, 0.383, x, 2.953);
      for (const d of BOTH) {
        g.hex(AMBER).box(0.099, 0.212, 0.381, x + d * 0.256, 3.113);
        g.hex(OXIDE).tube([V3(x, 2.846, 0), V3(x + d * 0.771, 3.185, 0)], 0.071, 4);
      }
    }
    if (i === 2 || i === n - 3) ivy(g, x, 3.231, 0.17, 1.611, 1.83, phone);
  }
  g.pop();
}

export function ring(g: Geo, phone: boolean) {
  floor(g, phone);
  for (const [x, z] of POLES) {
    g.at(x, -12, z);
    g.hex(OXIDE).post(0.299, 4.419, 0.318);
    g.hex(IRON).post(0.379, 0.51, 0.419);
    for (const y of [0.298, 0.582, 2.927, 3.029, 3.871]) g.hex(COPPER).box(0.389, 0.079, 0.427, 0, y);
    g.hex(OLD).box(0.56, 0.279, 0.66, 0, 4.081);
    g.hex(IRON).box(0.79, 0.086, 0.86, 0, 4.197);
    for (const d of BOTH) {
      g.hex(MAROON).tube([V3(0, 3.181, 0), V3(d * 1.127, 4.236, 0)], 0.094, 4);
      g.hex(STEEL).tube([V3(0, 3.319, 0), V3(0, 4.198, d * 0.691)], 0.079, 4);
    }
    g.pop();
  }
  for (const [l, r, a, b] of RING) {
    const wide = r - l > b - a;
    const x = wide ? (l + r) / 2 : r < -50 ? r : l, z = wide ? b < 20 ? b : a : (a + b) / 2;
    const yaw = wide ? b < 20 ? 0 : Math.PI : r < -50 ? Math.PI / 2 : -Math.PI / 2;
    girder(g, x, z, wide ? r - l : b - a, yaw, phone);
  }
  for (const [x, z, dx, dz] of RING_EYES) hookEye(g, x, -7.268, z, Math.atan2(dx, dz));
  // Wire cages keep the vendors' stock behind the outer rail.
  for (const z of [8.18, 35.78]) {
    const d = z < 21 ? 1 : -1;
    for (let i = -3; i <= 3; i++) {
      const x = -48 + i * 3.871;
      g.at(x, -7.5, z, d === 1 ? 0 : Math.PI);
      g.hex(IRON).post(3.861, 3.34, 0.149);
      for (let k = 0; k < 3; k++) {
        g.hex(k % 2 ? OLD : COPPER).box(3.721, 0.154, 0.197, 0, 0.946 * k + 0.359, 0.089);
        for (let j = -2; j <= 2; j++)
          g.hex([OLD, OXIDE, 0x546155, 0x837256][(i + k + j + 5) % 4]).box(0.641, 0.62, 0.081, j * 0.703, 0.946 * k + 0.757, 0.124);
      }
      for (let j = -5; j <= 5; j++) g.hex(j ? STEEL : COPPER).post(0.042, 3.164, 0.043, j * 0.365, 0.111, 0.22);
      g.pop();
    }
  }
}
