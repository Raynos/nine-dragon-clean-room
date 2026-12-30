// A few workers share a voice and occupation. Their brows, cheeks, cut
// and ornaments come from the slot that owns the head, never from a frame
// number or a second random choice when the body is lent again.
import { isCut } from '../hero/cuts';
import { Quaternion, Vector3 } from 'three/webgpu';
import type { Outfit, Wardrobe } from '../hero/garments';
import type { FaceParams } from '../hero/params';
import { MAT } from '../hero/geo';
import { earOf } from '../hero/pinna';
import { Forge, JADE, BONE, WINE, RED, GOLD, BRASS, HIDE, STEEL, INDIGO } from '../hero/raider';
import { cut } from './clothes';
import { frogs } from './fastenings';
import { LOOKS, BODIES, type LookId, type LookSpec } from './looks';

type Shape = { face: Partial<FaceParams>; skin: number; age?: number; hair?: Outfit['hair']['style']; cut?: Outfit['hair']['cut'] };

function shape(id: LookId, i: number): Shape {
  switch (id) {
    case 'shop':
      if (i === 0)
        return {
          face: {
            jawWidth: -0.43,
            chin: -0.21,
            cheek: 0.36,
            eyeSize: 0.53,
            eyeTilt: 0.46,
            lidFold: 0.49,
            noseBridge: 0.09,
            lips: 0.36,
            browTilt: 0.19,
          },
          skin: 0.41,
          hair: 'bun',
          cut: 'parted',
        };
      if (i === 1)
        return {
          face: { jawWidth: 0.16, chin: 0.16, cheek: 0.61, eyeSpace: 0.49, eyeSize: 0.31, noseWidth: 0.46, browTilt: -0.22, fat: 0.54 },
          age: 31,
          skin: 0.52,
          hair: 'bun',
          cut: 'brushed',
        };
      return {
        face: { jawWidth: -0.32, cheek: 0.82, fat: -0.31, eyeTilt: -0.24, eyeSize: 0.52, mouthWidth: 0.32, lidFold: 0.68 },
        skin: 0.34,
        hair: 'short',
        cut: 'brushed',
      };
    case 'porter':
      if (i === 0)
        return {
          face: { jawWidth: 0.65, chin: 0.53, cheek: 0.37, eyeTilt: 0.19, noseBridge: 0.44, brow: 0.41, lips: 0.16 },
          skin: 0.61,
          cut: 'brushed',
        };
      if (i === 1)
        return {
          face: { jawWidth: -0.12, chin: -0.36, fat: 0.49, cheek: 0.26, eyeSize: 0.39, browTilt: -0.22, noseWidth: 0.46, lips: 0.22 },
          skin: 0.48,
          age: 23,
          cut: 'parted',
        };
      return { face: { jawWidth: 0.76, chin: 0.64, noseWidth: 0.68, cheek: 0.73, brow: 0.65, fat: -0.21 }, skin: 0.69, age: 34 };
    case 'tiles':
      return i === 0
        ? { face: { jawWidth: 0.41, eyeSpace: -0.28, cheek: 0.76, brow: 0.72, noseLen: 0.49, noseWidth: 0.56, fat: -0.21 }, skin: 0.55 }
        : { face: { jawWidth: -0.49, fat: 0.72, lips: 0.25, mouthWidth: 0.39, eyeTilt: -0.23 }, skin: 0.45, age: 71 };
    case 'granny':
      return i === 0
        ? { face: { chin: -0.4, cheek: 0.61, fat: 0.46, lips: 0.11, eyeTilt: -0.25, eyeSize: 0.26 }, skin: 0.43 }
        : { face: { chin: 0.34, cheek: 0.82, fat: -0.33, eyeSize: 0.11, eyeSpace: 0.25, noseBridge: 0.4 }, skin: 0.53, age: 69, cut: 'brushed' };
    case 'bun':
      return { face: { fat: 0.36, cheek: 0.61, mouthWidth: 0.39, eyeSize: 0.21, browTilt: 0.27, eyeTilt: 0.35 }, skin: 0.49 };
    case 'skewer':
      return {
        face: { jawWidth: i ? 0.54 : -0.18, fat: i ? 0.22 : -0.42, cheek: 0.61, brow: 0.43, eyeSize: 0.13, noseBridge: 0.24 },
        skin: i ? 0.51 : 0.65,
        age: i ? 41 : 34,
        cut: i ? 'parted' : 'brushed',
      };
    case 'child':
      return {
        face: { eyeSize: 0.39, eyeTilt: i === 2 ? 0.28 : -0.08, cheek: 0.22, fat: i ? 0.46 : 0.29, jawWidth: -0.4, chin: -0.41 },
        skin: i === 2 ? 0.43 : i ? 0.49 : 0.39,
        cut: i === 2 ? 'brushed' : i ? 'parted' : undefined,
      };
  }
}

/** A role's first body is also its far figure, with a stable seed across both tiers. */
export function portrait(tier: keyof typeof BODIES, slot: number) {
  const roster = BODIES[tier],
    id = roster[slot],
    role: LookSpec = LOOKS[id];
  const i = roster.slice(0, slot).filter(v => v === id).length;
  const seed = role.seed + (i ? 1000 * slot : 0),
    a = shape(id, i),
    age = a.age ?? role.age;
  const outfit = cut(seed, age, { ...role, work: id });
  if (a.cut) outfit.hair.cut = a.cut;
  if (a.hair) outfit.hair.style = a.hair;
  if (id === 'shop') outfit.hair.col = i === 1 ? [0.041, 0.021, 0.013] : i === 2 ? [0.015, 0.013, 0.016] : [0.024, 0.013, 0.01];
  const params = { sex: role.sex, age, ...(role.height ? { height: role.height } : {}), ...role.more, face: a.face, skin: a.skin };
  return { outfit, params, seed, variation: i };
}

/** Attached to the skin mesh so the tiny fittings share the pose, lighting
 * and camera fade of their owner and do not cost another draw. */
export function ornaments(w: Wardrobe, id: LookId, i: number) {
  const p = new Forge(w, 'head');
  if (!isCut(w.out.hair.cut) && (id === 'shop' || id === 'porter' || id === 'bun' || id === 'child')) forelock(w, i, id === 'shop');
  if (id === 'shop' || id === 'granny' || id === 'bun') {
    const metal = id === 'granny' ? STEEL : BRASS,
      drop = id === 'bun' ? RED : i === 1 ? BONE : JADE;
    for (const s of [-1, 1]) eardrop(w, s, metal, drop);
    if (id === 'shop' && i === 0) {
      // Two enamel pins sliding against the part.
      p.rod([0.058, 0.095, 0.078], [0.085, 0.081, 0.034], 0.0045, BRASS, 5);
      p.rod([0.058, 0.106, 0.075], [0.085, 0.092, 0.031], 0.0045, JADE, 5);
    }
    frogs(w, drop, id === 'granny' ? BONE : i ? BRASS : JADE);
  }
  if (id === 'porter') {
    if (i === 0) {
      // A delivery clerk's pencil over the right ear.
      p.rod([-0.087, 0.054, -0.031], [-0.087, 0.071, 0.035], 0.006, RED, 6);
      p.rod([-0.087, 0.071, 0.035], [-0.087, 0.075, 0.049], 0.006, BONE, 6, MAT.straw, 0.001);
    }
    p.forearm('R');
    p.collar(0.21, 0.028, 0.048, i === 1 ? INDIGO : HIDE, MAT.leather);
    p.collar(0.23, 0.009, 0.047, BRASS);
  }
  if (id === 'child') {
    p.rod([0.062, 0.1, 0.068], [0.081, 0.078, 0.035], 0.006, i ? WINE : JADE, 5);
    p.rod([0.069, 0.092, 0.061], [0.074, 0.087, 0.065], 0.012, GOLD, 6);
  }
}

/** Hook, crimp and a polished drop. Fit the hook to the same contour as
 * the pierced lobe. The head and the body have independent scales. */
function eardrop(w: Wardrobe, side: number, metal: number[], stone: number[]) {
  const r = w.B.rig, pin = new Vector3(), q = new Quaternion(), mm = .001 * r.m.hk;
  earOf(w.B.p, side).place(pin, 5, 12);
  pin.multiplyScalar(r.m.hk).add(r.restPos[r.id.head]);
  const start = w.gear.mark();
  const profile = [
    // Height, reach and radius in millimetres, bottom to top.
    [-36, 6, 1.8], [-34, 6, 4.9], [-30, 6, 5.7], [-21, 6, 2.8],
    [-19, 6, 2], [-17, 6, 1.2], [-5, 5, 1.1], [0, 3, 2.3], [1, -.8, 1.4],
  ];
  // A promoted figure on the phone keeps the same stud and stone,
  // with fewer facets and without the extra turn on the wire.
  const coarse = w.B.q < .45;
  const rows = coarse ? [0, 2, 4, 7, 8] : [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const rings = rows.map(i => {
    const [y, x, radius] = profile[i];
    const c = new Vector3(side * x * mm, y * mm, x * .34 * mm).add(pin);
    return { c, q, rx: radius * mm, rz: radius * mm, v: y * mm };
  });
  w.gear.tube(rings, coarse ? 4 : 6, {
    mat: MAT.metal, cap0: true, cap1: true,
    skin: (_, _i, _a, _p, out) => out.one(r.id.head),
    col: (_, index, a, out) => {
      const i = rows[index], c = i < 4 ? stone : metal;
      const k = i === 0 ? .58 : i === 4 || i === 8 ? .67 : 1 + .115 * Math.sin(a * 2 + i);
      for (let j = 0; j < 3; j++) out[j] = c[j] * k;
    },
  });
  w.gear.smooth(start);
}

/** A swept lock at the temple, on the same bones and scale as the scalp.
 * Each profile runs up from a fine tip to the part at the crown. */
function forelock(w: Wardrobe, i: number, shop: boolean) {
  const g = w.gear,
    { rig } = w.B,
    h = rig.id.head,
    hk = rig.m.hk,
    c = rig.restPos[h],
    hc = w.out.hair.col;
  function lock(side: number, rows: number[][]) {
    const a = g.mark();
    const rings = rows.map(([x, y, z, b, d]) => ({
      c: new Vector3(x * side, y, z).multiplyScalar(hk).add(c),
      q: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), x * side * 11),
      rx: b * hk,
      rz: d * hk,
      v: y * hk,
    }));
    g.tube(rings, 6, {
      mat: MAT.hair,
      skin: (_r, _i, _a, _p, skin) => skin.one(h),
      col: (_r, n, theta, out) => {
        const k = (n === 0 ? 0.53 : 1.03) + 0.15 * Math.cos(2 * theta + 0.4 * n);
        out[0] = hc[0] * k;
        out[1] = hc[1] * k;
        out[2] = hc[2] * k;
        out[3] = 0.94;
      },
      cap0: true,
      cap1: true,
    });
    g.smooth(a);
  }
  if (shop)
    for (const sign of [-1, 1]) {
      const sweep = i === 1 ? 0.028 : 0;
      lock(sign, [
        [0.071, 0.003 - sweep, 0.031, 0.0006, 0.0006],
        [0.077, 0.018 - sweep, 0.037, 0.002, 0.0015],
        [0.078, 0.037 - sweep * 0.5, 0.042, 0.003, 0.002],
        [0.076, 0.063, 0.051, 0.006, 0.004],
        [0.073, 0.088, 0.055, 0.008, 0.005],
        [0.064, 0.107, 0.057, 0.018, 0.009],
        [0.046, 0.13, 0.057, 0.021, 0.01],
      ]);
      if (i === 2) {
        lock(sign, [
          [0.062, -0.045, -0.017, 0.006, 0.002],
          [0.067, -0.037, -0.022, 0.022, 0.012],
          [0.073, -0.006, -0.026, 0.026, 0.015],
          [0.075, 0.043, -0.026, 0.028, 0.014],
          [0.067, 0.084, -0.021, 0.028, 0.01],
          [0.056, 0.107, -0.015, 0.021, 0.008],
        ]);
        lock(sign, [
          [0.04, -0.035, -0.052, 0.015, 0.003],
          [0.042, -0.029, -0.054, 0.028, 0.011],
          [0.047, 0.009, -0.058, 0.039, 0.024],
          [0.052, 0.048, -0.056, 0.038, 0.028],
          [0.043, 0.085, -0.051, 0.031, 0.022],
          [0.034, 0.107, -0.038, 0.021, 0.007],
        ]);
      }
    }
  const side = i === 0 ? -1 : 1;
  const fall = i === 1 ? 0.005 : i === 2 ? -0.003 : 0;
  if (shop || !i)
    lock(side, [
      [0.038, 0.087 - fall, 0.087, 0.0009, 0.0007],
      [0.03, 0.098 - fall, 0.091, 0.005, 0.003],
      [0.013, 0.11 - fall, 0.093, 0.009, 0.005],
      [-0.018, 0.13, 0.079, 0.019, 0.009],
      [-0.023, 0.146, 0.051, 0.014, 0.005],
    ]);
  lock(side, [
    [0.068, 0.061, 0.059, 0.001, 0.001],
    [0.068, 0.087, 0.062, 0.009, 0.006],
    [0.055, 0.1 - fall, 0.078, 0.015, 0.009],
    [0.028, 0.109 - fall, 0.084, 0.026, 0.011],
    [0.013, 0.126 - fall, 0.077, 0.039, 0.017],
    [-0.019, 0.145, 0.06, 0.031, 0.012],
    [-0.029, 0.157, 0.029, 0.019, 0.009],
  ]);
  lock(side, [
    [0.069, 0.083, 0.063, 0.001, 0.001],
    [0.063, 0.107, 0.065, 0.018, 0.012],
    [0.044, 0.127, 0.064, 0.027, 0.014],
    [0.03, 0.146, 0.049, 0.03, 0.014],
    [0.021, 0.153, 0.025, 0.026, 0.007],
  ]);
  if (i !== 2)
    lock(-side, [
      [0.078, 0.044, 0.043, 0.001, 0.001],
      [0.077, 0.081, 0.045, 0.008, 0.005],
      [0.07, 0.102, 0.057, 0.011, 0.007],
      [0.056, 0.118, 0.064, 0.015, 0.009],
      [0.03, 0.14, 0.06, 0.024, 0.01],
      [0.021, 0.153, 0.033, 0.014, 0.009],
    ]);
}
