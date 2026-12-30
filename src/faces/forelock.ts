// A few locks pressed flat under Ho's helmet. The forehead is measured
// in mm in the frame of the fitted head (origin between the eyes), so
// the same ends show below its crooked peak in both close sizes.
import { BufferAttribute, BufferGeometry, Float32BufferAttribute, Vector3 } from 'three/webgpu';
import { joints } from '../draw/joints';
import { rng } from '../look/rng';

const locks = [
  // root x, tip x, tip height, sideways bow, width at the part
  [-46, -56, 23, -1, 4], [-43, -46, 24, 1, 5], [-41, -37, 23, 2, 3],
  [-32, -35, 28, -1, 4], [-27, -19, 21, -2, 2],
  [-8, -2, 20, 2, 2], [3, 10, 27, -3, 4], [16, 23, 26, -3, 3],
  [23, 31, 25, 2, 4], [30, 35, 20, 3, 3], [33, 41, 24, 2, 5],
  [39, 49, 25, 2, 4], [43, 53, 20, 3, 3], [46, 57, 24, 4, 4],
];

// Profile from the centre out in 10 mm steps. A fringe sits a few
// mm above this surface. Only the roots disappear into the scalp.
const brow = [
  [19, 18.5, 16.4, 13.5, 9.4, 3.1, -11], // 20 mm above the eyes
  [17, 17, 15.6, 13, 7.9, -.1, -18],
  [13, 13, 11.9, 9.4, 3.1, -6, -24],
  [9, 8.5, 7.3, 3.7, -2.5, -12, -32],
  [4.6, 3.9, 1.7, -2.5, -9.1, -21, -42],
];
function profile(x: number, y: number): number {
  const u = Math.min(5.999, Math.abs(x) * .1), i = Math.floor(u);
  const v = Math.max(0, Math.min(3.999, y * .1 - 2)), j = Math.floor(v);
  const a = brow[j][i] * (i + 1 - u) + brow[j][i + 1] * (u - i);
  const b = brow[j + 1][i] * (i + 1 - u) + brow[j + 1][i + 1] * (u - i);
  return a + (b - a) * (v - j);
}

export function forelock(close: boolean): BufferGeometry {
  const p: number[] = [], shade: number[] = [], n: number[] = [], way: number[] = [], idx: number[] = [];
  const bone: number[] = [], weight: number[] = [], sections = close ? 7 : 5;
  const tangent = new Vector3(), normal = new Vector3(), prior = new Vector3();
  for (const [x0, x1, y1, bow, width] of locks) {
    // Draw the clump and two flyaways at play size. Closer, resolve
    // more hairs curling away from the same clump, without replacing it.
    const rand = rng(23407 + x0);
    for (let j = 0; j < (close ? 9 : 3); j++) {
      const across = j ? rand.range(-.86, .86) : 0;
      const end = j ? rand.range(-.6, .86) : 0;
      const up = j ? rand.range(-2, 8) : 0, lift = rand.range(.8, 2.6);
      const thick = j ? rand.range(.041, .098) : .57 * width, tint = rand.int(12, 244);
      // Leave a few individual threads just outside a broader lock.
      // The first four columns on the sheet separate as they taper.
      const column = j ? 255 : Math.round(255 * (tint % 4) / 7);
      for (let k = 0; k <= sections; k++) {
        const t = k / sections, arc = Math.sin(Math.PI * t);
        // Wet locks cling at the root and fan apart at the bend.
        const wave = Math.sin(7 * t + tint) * arc;
        const x = x0 + (x1 - x0) * t + bow * arc + width * ((1 - t) * across + t * end)
          + wave * (j ? .88 : .57);
        const y = 60 + (y1 + up - 60) * t;
        const edge = Math.max(0, 1 - Math.abs(Math.abs(x) - 55) * .1);
        const z = profile(x, y) + 2.1 + lift * arc - 6.2 * (1 - t) ** 5 + edge * 1.12 * t ** 3;
        if (k) tangent.set(x, y, z).sub(prior).normalize();
        else tangent.set(x1 - x0 + Math.PI * bow, y1 - 60, 17).normalize();
        prior.set(x, y, z);
        normal.set(x / 65, .26, 1).normalize();
        const first = p.length / 3;
        for (const side of [-1, 1]) {
          const dx = side * thick * (1 - (j ? .95 : .90) * t ** 1.6);
          p.push(.001 * (x + dx), .001 * y, .001 * (z - dx * x / 64));
          n.push(normal.x, normal.y, normal.z);
          way.push(Math.round(127 * tangent.x), Math.round(127 * tangent.y), Math.round(127 * tangent.z), 127);
          shade.push(side > 0 ? 255 : 0, Math.round(t * 255), column, tint);
          bone.push(1, 0, 0, 0); weight.push(255, 0, 0, 0);
        }
        if (k) idx.push(first - 2, first, first - 1, first, first + 1, first - 1);
      }
    }
  }
  const mesh = new BufferGeometry();
  mesh.setIndex(idx);
  mesh.setAttribute('position', new Float32BufferAttribute(p, 3));
  mesh.setAttribute('normal', new Float32BufferAttribute(n, 3));
  mesh.setAttribute('tangent', new BufferAttribute(new Int8Array(way), 4, true));
  mesh.setAttribute('strip', new BufferAttribute(new Uint8Array(shade), 4, true));
  mesh.setAttribute('skinIndex', joints(bone));
  mesh.setAttribute('skinWeight', new BufferAttribute(new Uint8Array(weight), 4, true));
  return mesh;
}
