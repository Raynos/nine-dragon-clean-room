// The skirting at the foot of a solid perimeter wall gives its inward normal.
// Attach fittings to that face only, staying inside the kerb below head height.
import { Matrix4, Vector3 } from 'three/webgpu';
import { Geo, NX, NY, NZ, PX, PY, PZ, S } from './geo';
import type { Look } from './index';
import type { KitChunk } from './kit';
import type { PlacePart } from './place';
import { rng } from './rng';
import { tenancy, workroom } from '../cityscape/workrooms';

const sides = NX | PX | NZ;
const back = NZ | NY;
const panels = [0x24635b, 0x64382c, 0x374958, 0x62664b, 0x5a4838];

// A trapped gully sits flush with the existing floor. Only the top of the
// ironwork is drawn. The black bed shows through between the raised bars.
function gully(g: Geo, anchor: number, phone: boolean) {
  const top = NX | PX | NY | NZ | PZ;
  g.at(anchor, 0.03, 0);
  g.surf(S.rubber).hex(0x131919).box(0.91, 0.009, 0.29, 0, 0.003, 0.26, top);
  g.surf(S.bareMetal).hex(0x71523c);
  for (const k of [-1, 1]) {
    g.box(0.9, 0.012, 0.021, 0, 0.009, 0.26 + k * 0.129, top);
    g.box(0.064, 0.012, 0.239, k * 0.415, 0.009, 0.26, top);
    if (!phone) g.hex(0xb69762).box(0.024, 0.009, 0.024, k * 0.415, 0.016, 0.26, top).hex(0x71523c);
  }
  const n = phone ? 10 : 15;
  g.hex(0x4d534d);
  for (let j = 0; j < n; j++) g.box(0.39 / n, 0.008, 0.24, ((j + 0.5) / n - 0.5) * 0.76, 0.011, 0.26, top);
  g.box(0.77, 0.006, 0.019, 0, 0.008, 0.26, top);
  g.hex(0x494840).surf(S.paintedMetal).cyl(0.073, 0.062, 0.32, phone ? 6 : 9, 0, 0.05, 0.117, 'y', false);
  g.hex(0x815031).surf(S.bareMetal).cyl(0.081, 0.081, 0.035, phone ? 6 : 9, 0, 0.07, 0.117, 'y', false);
  g.pop();
}

// A weatherproof motor, with the swept blades seen through a guard.
// Keep it in the same kit batch as the slats and the plaster.
function extractor(g: Geo, u: number, at: number, colour: number, phone: boolean) {
  const n = phone ? 12 : 18;
  g.at(u, at, 0);
  g.surf(S.paintedMetal).hex(colour).box(1.45, 1.015, 0.3, 0, 0, 0.149, NZ);
  g.hex(0x181d1b).surf(S.rubber).box(1.46, 0.035, 0.31, 0, -0.49, 0.156, NZ | NY);
  g.hex(0xc0a980).surf(S.paintedMetal).box(1.56, 0.053, 0.38, 0, 0.53, 0.189, NZ);
  g.hex(0x263534).box(0.281, 0.83, 0.029, 0.49, 0, 0.313, NZ);
  for (let j = 0; j < 6; j++)
    g.hex(j === 5 ? 0xe1a54c : 0x829287).box(0.23, j === 5 ? 0.094 : 0.048, 0.026, 0.49, -0.315 + j * 0.126, 0.339, back);
  g.at(-0.145, 0, 0.30);
  g.hex(0x141819).surf(S.rubber).cyl(0.462, 0.435, 0.038, n, 0, 0, 0, 'z');
  g.hex(0x9f9884).surf(S.bareMetal).cyl(0.48, 0.443, 0.09, n, 0, 0, 0, 'z', false);
  g.hex(0x768087);
  for (let j = 0; j < 5; j++) {
    g.at(0, 0, 0.052, 0, 0, j * 2 * Math.PI / 5);
    g.quad(new Vector3(-0.048, 0.06, 0), new Vector3(0.046, 0.06, 0),
      new Vector3(0.204, 0.326, 0.019), new Vector3(-0.021, 0.387, 0.004));
    g.pop();
  }
  const bars = phone ? 3 : 5;
  g.hex(0x363f40);
  for (let j = 0; j < bars; j++) g.at(0, 0, 0, 0, 0, j * Math.PI / bars)
    .box(0.022, 0.89, 0.023, 0, 0, 0.083, back).pop();
  g.hex(0x8b6741).cyl(0.11, 0.082, 0.067, phone ? 6 : 10, 0, 0, 0.057, 'z');
  g.pop().pop();
}

/** Assemble the fixed utility strip beside an existing run of wall.
 * A thin crown sits behind the services and receives their shadows. */
export function serviceWall(g: Geo, look: Look, chunk: KitChunk, p: PlacePart, skirt: PlacePart | undefined, seed: number) {
  if (p.rot || p.soft || p.hy < 1.72 || Math.abs(Math.min(p.hx, p.hz) - 0.105) > 0.003 || skirt?.shade !== 'trim') return;
  const dx = skirt.x - p.x, dz = skirt.z - p.z, len = Math.hypot(dx, dz);
  if (len < 0.1 || len > 0.2) return;
  const yaw = Math.atan2(dx, dz), x = p.x + dx * 0.105 / len, z = p.z + dz * 0.105 / len;
  const y = p.y - p.hy + 0.3, width = Math.max(p.hx, p.hz) * 2 - 0.08, h = p.hy * 2 - 0.3;
  if (width < 2.55) return;
  const phone = look.tier.name === 'phone', r = rng(Math.floor(seed * 100003));
  const yard = x < -73 && x > -93 && z < -37 && z > -57 && Math.abs(y - 250) < 0.4;
  const sub = x < -39 && x > -58 && z < -23 && z > -47 && Math.abs(y - 242) < 0.4;
  const hero = yard || sub || (x > -53 && x < -2 && z < -10 && z > -49 && Math.abs(y - 250) < 0.4);
  const tile = yard ? 0x2d675d : sub ? 0x395060 : r.pick(panels);
  const strip = sub ? 0xd4933a : r.pick([0xa89472, 0x77552f, 0x887454, 0x634634]);
  g.at(x, y, z, yaw);
  // The concrete foot is already solid. The chamfered coping, glazed splash
  // course and brass pencil tile give it weight at the floor.
  g.hex(tile).surf(S.tile).box(width, 0.62, 0.021, 0, 0.624, 0.009, NZ | NY);
  g.hex(0x262923).surf(S.bareMetal).box(width, 0.052, 0.051, 0, 0.923, 0.023, sides);
  g.hex(strip).surf(S.paintedMetal).box(width, 0.032, 0.058, 0, 0.958, 0.026, sides);
  g.hex(0x8c816a).surf(S.stone).box(width, 0.052, 0.119, 0, 0.328, 0.057, sides);
  if (hero) {
    g.hex(0x151d20).surf(S.rubber).box(width, 0.048, 0.124, 0, 0.054, 0.061, sides | NY);
    for (let u = -width / 2 + 0.75; u < width / 2 - 0.1; u += 1.2) {
      g.box(0.019, 0.246, 0.119, u, 0.19, 0.06, sides | PY | NY);
    }
  }
  const lease = tenancy(x,y,z);
  if (lease) {
    if (hero && width > 5.2 && !sub) gully(g, width / 2 - .71, phone);
    workroom(g, look, chunk, { x, y, z, yaw, width, h }, lease, Math.floor(seed * 100003));
    g.pop();
    return;
  }
  // A pipe rack in the shadow of the slab. Its down leg lands beside
  // a drain and sits close enough to the wall to pass a shoulder.
  if (width > 5.2 && (hero || r.chance(0.56))) {
    const top = h - 0.53, left = width / 2 - 0.05, anchor = (r.chance(0.5) ? -1 : 1) * (left - r.range(0.48, 1.18));
    const pipe = sub ? 0x91512c : r.pick([0x6d3820, 0x395455, 0x57463b, 0x43464c]);
    g.hex(pipe).surf(S.paintedMetal);
    if (hero || !phone) {
      g.cyl(0.061, 0.061, 2 * left, phone ? 5 : 7, -left, top, 0.087, 'x', true);
      g.cyl(0.047, 0.047, top - 0.31, phone ? 5 : 7, anchor, 0.36, 0.067, 'y', true);
    } else {
      g.box(width, 0.108, 0.119, 0, top, 0.06, sides);
      g.box(0.086, top - 0.35, 0.10, anchor, (top + 0.35) / 2, 0.05, NZ | PY | NY);
    }
    g.hex(0x393935).surf(S.bareMetal);
    for (let t = 0.47; t < top; t += 1.89) g.box(0.119, 0.066, 0.129, anchor, t, 0.064, NZ);
    if (hero) {
      if (!sub) gully(g, anchor, phone);
      g.hex(0x222526).surf(S.rubber).cyl(0.026, 0.026, 2 * left, 5, -left, top + 0.139, 0.082, 'x', true);
      for (let u = -left + 0.55; u < left; u += 2.68) {
        g.hex(0x323835).surf(S.bareMetal).box(0.062, 0.31, 0.146, u, top + 0.075, 0.073, NZ);
        g.hex(0x85735b).box(0.08, 0.049, 0.167, u, top - 0.062, 0.084, NZ);
      }
    }
  }
  if (width > 4.7 && (hero || r.chance(phone ? 0.19 : 0.37))) {
    const bays = hero ? Math.max(1, Math.floor(width / 4.34)) : 1;
    for (let i = 0; i < bays; i++) {
      const u = ((i + 0.5) / bays - 0.5) * width + r.range(-0.4, 0.4);
      const at = Math.min(h - 1.47, sub ? 3.55 : 3.14 + 0.27 * r());
      if (hero && i === Math.floor(bays / 2) && (yard || sub) && width > 8) {
        const pose = new Matrix4().makeRotationY(yaw);
        pose.setPosition(new Vector3(u, at + 0.17, 0.119).applyMatrix4(pose).add(new Vector3(x, y, z)));
        const word = sub ? 'transformer' : width > 15 ? 'carter' : 'freight';
        const size = sub ? 1.05 : 1.24, w = size * look.atlas.rect(word).aspect;
        g.hex(0x282725).surf(S.bareMetal).box(w + 0.16, size + 0.16, 0.094, u, at + 0.17, 0.047, NZ);
        look.sign(chunk, word, pose, size, { depth: 0.043, gain: 0.15, lamp: false });
        continue;
      }
      // Recessed ventilation slats, a metal hood and the conduit to the fan.
      const w = Math.min(width * 0.51, r.range(1.25, 2.31));
      if (hero && at > 2.9 && (i + Math.round(x + z)) % 3 === 0) {
        extractor(g, u, at, sub ? 0x766450 : yard ? 0x818777 : 0x647572, phone);
        continue;
      }
      g.hex(0x101619).surf(S.bareMetal).box(w, 0.88, 0.081, u, at, 0.04, NZ);
      g.hex(r.pick([0x586459, 0x534638, 0x495858, 0x575e64])).surf(S.paintedMetal);
      const n = phone ? 5 : 8;
      for (let j = 0; j < n; j++) g.box(w - 0.05, 0.50 / n, 0.056, u, at - 0.39 + (j + 0.5) * 0.78 / n, 0.109, sides);
      for (const j of [-1, 0, 1]) g.box(0.041, 0.91, 0.143, u + j * (w / 2 - 0.02), at, 0.07, NY | PY | NZ);
      g.box(w + 0.18, 0.067, 0.245, u, at + 0.489, 0.121, NZ);
      g.hex(0x262525).box(w + 0.09, 0.057, 0.164, u, at - 0.45, 0.081, NZ);
      if (hero && !phone) {
        const a = u + (r.chance(0.5) ? 1 : -1) * (w / 2 + 0.135);
        g.hex(0x332a22).surf(S.rubber).cyl(0.017, 0.017, h - at - 0.37, 5, a, at - 0.11, 0.033, 'y', false);
        g.hex(0x494e45).surf(S.paintedMetal).box(0.195, 0.257, 0.089, a, at - 0.14, 0.045, NZ);
        g.hex(strip).box(0.117, 0.047, 0.008, a, at - 0.096, 0.094, back);
      }
    }
  }
  g.pop();
}
