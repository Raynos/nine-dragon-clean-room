// Anchor the small folds in the unmoved skin. They go with its points as
// the skeleton and the shapes pull them, including across seams in the UVs.
import * as THREE from 'three/webgpu';
import { curve } from './eyes';
import { own, once } from './own';
import { t, type N } from './tsl';

const unit = (k: number) => Math.min(1, Math.max(0, k));
const cheek = (smile: number, lift: number, round: number) => Math.min(1, Math.max(-1, smile * .94 + lift * .64 - round));
/** Lids x/y, sides of the mouth z/w. Positive compression, negative
 * stretch. As for the actual skin, only the small rigs share a squint. */
export function press(to: THREE.Vector4, m: Record<string, number>, paired = false): void {
  const l = m.eyeSquintLeft ?? 0, r = m.eyeSquintRight ?? 0, both = (l + r) * .5;
  const a = m.mouthSmileLeft ?? 0, b = m.mouthSmileRight ?? 0;
  const round = (m.mouthPucker ?? 0) * .74 + (m.mouthFunnel ?? 0) * .52 + (m.jawOpen ?? 0) * .32;
  const u = m.mouthUpperUpLeft ?? 0, v = m.mouthUpperUpRight ?? 0, lift = (u + v) * .5;
  to.set(
    unit((paired ? both : l) + .58 * (m.cheekSquintLeft ?? 0) + .3 * a),
    unit((paired ? both : r) + .58 * (m.cheekSquintRight ?? 0) + .3 * b),
    cheek(a, paired ? lift : u, round),
    cheek(b, paired ? lift : v, round),
  );
}

const { abs, clamp, cross, dFdx, dFdy, dot, max, mix, normalize, positionView, sign, smoothstep, step, vec3 } = t;
const slack = new THREE.Vector4(0, 0, 0, 0);
const arch = (side: number, lower: number) => own(new THREE.Vector3(), once(f => {
  const h = f.head.file;
  // The eye uses metres, the skin here is measured in millimetres.
  const a = curve(h.lids[(side ? 0 : 2) + lower], h.eyes[side]);
  return a.set(a.x * 1000, a.y, a.z * .001);
}));

interface Fold { height: N; pocket: N; oil: N }
/** Lids fold close to the lash line. The fine fold under the eye
 * gathers as the cheek rises. Opening the jaw stretches the skin
 * from beside the nose to the corner of the mouth. */
export function folds(p: N, eyes: N[], shut: N, seam: N, base: N, blotch: N, tired: N): Fold {
  const strain = own(slack, f => f.strain ?? slack), left = step(0, p.x);
  const c = mix(eyes[1], eyes[0], left), q = p.sub(c), x = q.x, d = abs(x);
  const parabola = vec3(1, x, x.mul(x));
  const lid = (i: number) => dot(parabola, mix(arch(1, i), arch(0, i), left));
  const blink = mix(shut.y, shut.x, left), squeeze = mix(strain.y, strain.x, left);
  const front = smoothstep(2, 11, q.z);
  const both = smoothstep(14, 7, d).mul(front);
  const upper = q.y.sub(lid(0)).add(blotch.mul(.34));
  const lower = lid(1).sub(q.y).add(blotch.mul(.57));
  const furrow = (dist: N, width: N) => smoothstep(width, 0, abs(dist));
  // The upper fold opens out with the lid. Keep a fine ridge above
  // the lashes all the way through a blink.
  const lash = furrow(upper.sub(.84), .84).mul(both);
  const crease = furrow(upper.sub(3.1), blink.mul(.7).add(1.28)).mul(both).mul(blink.mul(.84).oneMinus());
  const line = furrow(lower.sub(4.4), squeeze.mul(-.68).add(1.9)).mul(both);
  const cushion = furrow(lower.sub(2), 2.4).mul(both);
  const strength = squeeze.mul(.54).add(tired.mul(.2)).add(.26);
  const lidHeight = lash.mul(.074).sub(crease.mul(.16)).add(cushion.mul(.18).sub(line.mul(.22)).mul(strength));

  const smile = mix(strain.w, strain.z, left);
  const span = base.y.sub(seam.y).div(22);
  const y = p.y.sub(seam.y).div(span);
  const beside = abs(p.x.sub(seam.x)).div(span).sub(28).add(y.mul(.36)).add(y.mul(y).mul(.007));
  const side = smoothstep(-12, 5, y).mul(smoothstep(35, 20, y)).mul(smoothstep(-9, 7, p.z));
  const fold = furrow(beside.add(blotch.mul(.84)), smile.mul(-.76).add(2.8)).mul(side);
  const lifted = furrow(beside.sub(4), 5).mul(side);
  const roll = max(0, smile.mul(.78).add(.22));
  const cheekHeight = lifted.mul(.41).sub(fold.mul(.36)).mul(roll);
  const height = lidHeight.add(cheekHeight).toVar('skinFolds');
  const pocket = crease.mul(.64).add(line.mul(strength)).add(fold.mul(roll));
  const oil = lash.mul(.45).add(cushion.mul(.18)).add(lifted.mul(roll).mul(.53));
  return { height, pocket, oil };
}

/** Gradient of height in mm on the actual, deformed face. Differentiate
 * first, filter each band afterwards. Derivatives of the filter itself
 * would be undefined. Keep a sliver at a grazing angle well behaved. */
export function raised(n: N, height: N, visible: N, pores: N, fine: N): N {
  const x = dFdx(positionView).mul(1000), y = dFdy(positionView).mul(1000);
  const a = cross(y, n), b = cross(n, x), area = dot(x, a);
  const relief = (d: N) => d(height).mul(visible).add(d(pores).mul(fine));
  const g = a.mul(relief(dFdx)).add(b.mul(relief(dFdy))).mul(sign(area).div(max(.0001, abs(area))));
  return normalize(n.sub(clamp(g, -.38, .38)));
}
