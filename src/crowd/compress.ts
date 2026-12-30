// A folded hand towel with a threadfin bream in it, as prescribed at
// Black Eyes. In the frame of his right palm the tail sticks out past
// his thumb. The same centre locates the wrist and the carried bundle.
import { BufferAttribute, BufferGeometry, Color, PlaneGeometry, Vector3 } from 'three/webgpu';

export const PAD = new Vector3(0, .074, -.03);

export function offEye(t: number, habit: number): number {
  const u = t / (7.1 + habit) % 1;
  const k = Math.max(0, Math.min(1, (u - .27) / .17, (.80 - u) / .24));
  return k * k * (3 - 2 * k);
}

/** Sections along +x. The colour and shape meet across the seam of
 * the damp towel, rounded back into the palm. All dimensions in mm. */
function sections(rows: number[][], sides: number, fish: boolean): BufferGeometry {
  const v: number[] = [], c: number[] = [], faces: number[] = [];
  for (const [i, [x, y, h, w]] of rows.entries()) {
    for (let k = 0; k < sides; k++) {
      const a = k * 2 * Math.PI / sides, u = Math.cos(a), t = Math.sin(a);
      const j = i * sides + k, r = i * sides + (k + 1) % sides;
      if (i > 1) faces.push(j - sides, r - sides, j);
      if (i && h) faces.push(j, r - sides, r);
      const wave = fish || !h ? 0 : Math.sin(i * 1.6 + 3 * a);
      const cut = fish ? 1 : 1 + .28 * Math.abs(t * u) + .036 * wave;
      const py = y + h * u * cut, pz = w * t * cut + wave;
      // A thumb-sized tuck under the fish. On the palm side, thin the
      // towel at the heel and let it fill the shallow cup of the fingers.
      const tuck = 17 * Math.max(0, -py / 42) * Math.max(0, Math.min(1, (-x - 6) / 21));
      const rim = 2.4 * Math.min(1, (x / 28) ** 2);
      const pad = Math.max(0, pz / 15) * Math.max(-6, Math.min(9, 2.2 + rim + .28 * py));
      v.push((x + 1.3 * wave) * .001, (fish ? py : py + tuck) * .001, (fish ? pz : pz + pad) * .001);
      const ink = fish ? u > .9 ? 0x7a5661 : u > .62 ? 0xdf887b : Math.abs(u) < .15 ? 0xe0aa40 : 0xe8e9e1
        : i === 2 || i === 4 ? 0x427d9b : 0xe6e1ce;
      const shade = fish ? 1 - Math.max(0, (x + 62) * .023) : .85 + .12 * wave - .24 * Math.max(0, t);
      c.push(...new Color(ink).multiplyScalar(shade).toArray());
    }
  }
  const g = new BufferGeometry();
  g.setIndex(faces);
  g.setAttribute('position', new BufferAttribute(new Float32Array(v), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(c), 3));
  g.computeVertexNormals();
  return g;
}

export function compress(): BufferGeometry[] {
  const cloth = sections([
    [-44, 7, 0, 0], [-45, 4, 31, 11], [-39, 3, 43, 15], [-36, 4, 44, 15],
    [-33, 3, 44, 15], [-30, 2, 45, 14], [-8, 0, 46, 15], [7, 1, 44, 14],
    [24, 3, 43, 14], [37, 0, 38, 11], [39, 0, 0, 0],
  ], 12, false);
  const bream = sections([[-94, 9, 0, 0], [-89, 10, 7, 4], [-74, 10, 10, 5], [-55, 10, 18, 10], [-36, 9, 22, 13]], 10, true);
  const tail = new PlaneGeometry(1, 1, 2, 10), p = tail.attributes.position;
  const c: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + .5, v = p.getY(i) * 2, k = Math.abs(v);
    const lobe = .015 + .027 * k + (v > .8 ? .013 : 0);
    const rib = Math.floor(i / 3) % 2;
    p.setXYZ(i, -.087 - u * lobe, .01 + (.005 + .022 * u) * v, u * (.002 * rib - .005 * v));
    c.push(...new Color(rib ? 0xc75447 : 0xf08664).multiplyScalar(1 - .25 * u).toArray());
  }
  tail.setAttribute('color', new BufferAttribute(new Float32Array(c), 3));
  tail.computeVertexNormals();
  return [cloth, bream, tail];
}
