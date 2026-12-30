// The air cell is a series of cane hoops with a continuous paper sleeve.
// Loose cloth on the lobes, dorsal crest, fins, whiskers and trailing knots
// bends independently of the sleeve. Local positive z goes to the snout.
import * as THREE from 'three/webgpu';
import { SWATCH } from './carp-ink';

type P = [number, number, number];
type Sample = (u: number, v: number) => number;
const TAU = Math.PI * 2;
const profile: readonly P[] = [
  [2.68, .047, .059], [2.52, .199, .143], [2.08, .456, .397],
  [1.69, .663, .642], [1.23, .768, .821], [.68, .829, .94],
  [.11, .814, .923], [-.53, .68, .784], [-.98, .54, .668],
  [-1.43, .366, .473], [-1.79, .254, .32], [-2.06, .197, .251],
];
const drop = (u: number) => -.079 + .164 * Math.sin(u * Math.PI * 1.75) - .135 * Math.exp(-48 * u * u);
const length = 4.74;
const zOf = (u: number) => 2.68 - u * length;
function shape(u: number): P {
  const z = zOf(u);
  let i = 1;
  while (i < profile.length - 1 && z < profile[i]![0]) i++;
  const a = profile[i - 1]!, b = profile[i]!, k = (z - a[0]) / (b[0] - a[0]);
  return [z, a[1] + k * (b[1] - a[1]), a[2] + k * (b[2] - a[2])];
}

export function paperBody(phone: boolean): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry();
  const positions: number[] = [], uv: number[] = [], loom: number[] = [], index: number[] = [];
  const point = (x: number, y: number, z: number, a: number, b: number, lamp: number, flex = 0, vane = 0) => {
    positions.push(x, y, z);
    uv.push(a / 1024, b / 512);
    loom.push(lamp, flex, vane);
    return positions.length / 3 - 1;
  };
  const cloth = (u: number, v: number, x: number, y: number, z: number, lamp: number, flex: number, vane = 0) =>
    point(x, y, z, 8 + u * 831, 385 + v * 122, lamp, flex, vane);
  const grid = (rows: number, cols: number, sample: Sample) => {
    const ids: number[] = [], stride = cols + 1;
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
      const k = ids.length;
      ids.push(sample(i / rows, j / cols));
      if (i && j) index.push(ids[k - stride - 1]!, ids[k - 1]!, ids[k]!, ids[k]!, ids[k - stride]!, ids[k - stride - 1]!);
    }
  };
  // The curve between two ligatures bulges a little with the pressure.
  const hoops = [0, 24, 96, 190, 315, 346, 496, 607, 714, 744, 856, 936, 987, 1024];
  const bands = phone ? 1 : 2;
  grid((hoops.length - 1) * bands, phone ? 18 : 32, (t, around) => {
    const m = t * (hoops.length - 1), h = Math.min(hoops.length - 2, Math.floor(m));
    const u = (hoops[h]! + (hoops[h + 1]! - hoops[h]!) * (m - h)) / 1024;
    const theta = around * TAU, sin = Math.sin(theta), cos = Math.cos(theta);
    const [z, w, height] = shape(u);
    const spring = Math.abs(Math.sin(m * Math.PI));
    const radius = (1 + .017 * spring) * (1 - .014 * Math.cos(12 * theta)) * (1 + .007 * Math.sin(51 * u + 7 * theta));
    const bulbs = .91 + .26 * spring + .11 * Math.sin(u * 19.1) + .075 * cos;
    const shade = .98 - .138 * Math.cos(12 * theta) + .044 * Math.cos(22 * theta + 8 * u);
    return point(w * sin * radius, drop(u) + height * cos * radius, z, 1 + u * 1022, 2 + Math.min(around, 1 - around) * 730, bulbs * shade);
  });
  const trim = (x: number, y: number, z: number, c: number, light: number, flex = 0) => point(x, y, z, c, 442, light, flex);
  // Brass throat and tail tie. Each cane ring shadows the paper beneath.
  for (const u of [0, .334, .716, 1]) {
    const [z, w, height] = shape(u);
    const band = u === 0 ? .04 : .018;
    grid(3, phone ? 14 : 26, (v, f) => {
      const h = 1.035 + .02 * Math.sin(Math.PI * v);
      return trim((w * h + .008) * Math.sin(f * TAU), drop(u) + (height * h + .008) * Math.cos(f * TAU),
        z + (v - .5) * 2 * band, v < .3 || v > .7 ? SWATCH.cane : SWATCH.ochre, .61);
    });
    if (u === 0 || u === 1) grid(1, 12, (v, f) => trim(w * v * Math.sin(f * TAU), drop(u) + height * v * Math.cos(f * TAU), z, SWATCH.soot, .18));
  }
  // Dorsal scallops grow from a shared base. The frayed tips lean aft.
  grid(phone ? 26 : 52, phone ? 3 : 6, (u, v) => {
    const root = .255 + .561 * u, [z, , height] = shape(root);
    const crest = Math.pow(.5 + .5 * Math.cos(6 * u * TAU), 1.43);
    const peak = (.38 + .56 * crest) * (.19 + .96 * Math.sin(u * Math.PI) ** .56);
    return cloth(u, 1 - v, .035 * Math.sin(21 * u) * v, drop(root) + height - .07 + peak * v, z - .8 * v * peak, .57 + .3 * crest, v * v);
  });
  for (const e of [-1, 1]) {
    // Split tail. The two lobes are joined by a small, darker sleeve.
    grid(phone ? 8 : 14, phone ? 4 : 8, (u, v) => {
      const a = Math.sin(u * Math.PI) ** .71;
      const fan = .1 + .52 * a + .24 * (1 - u);
      const high = .076 + .95 * u + .071 * Math.sin(TAU * u);
      return cloth(u, v, .15 * e * a + Math.sin(3 * Math.PI * v) * a * .068,
        drop(1) + e * (high + (v - .5) * fan), -1.93 - u * (1.69 + .44 * v), .69 + .21 * v, u);
    });
    // The long silk tips taper to threads. Their motion lags behind the
    // leading edge of each lobe as the tail changes direction.
    grid(phone ? 8 : 16, 1, (u, v) => trim(.074 * Math.sin(7 * u), drop(1) + e * (1.02 + u * .35 + .18 * Math.sin(5.8 * u)) + (v - .5) * (.092 - u * .074),
      -3.54 - u * (1.39 + .22 * e), SWATCH.red, .83, 1 + u));
    for (let i = 0; i < 2; i++) {
      const scale = i ? .55 : 1, x = i ? .44 : .63, z = i ? -.73 : 1.14;
      grid(phone ? 6 : 12, phone ? 4 : 6, (u, v) => {
        const fold = .17 * Math.sin(11 * v), spread = (.32 + .72 * Math.sin(u * Math.PI) ** .61) * (v - .5);
        return cloth(u, v, e * (x + scale * (1.05 * u + spread * .39)), -.275 - .41 * scale * u + (spread + fold) * .28,
          z + scale * (-1.32 * u + spread * .71), .58 + .35 * v, u * .61, e * u * scale);
      });
    }
    // A bend of gold cord at the lip and a trailing, frayed silk knot.
    grid(phone ? 7 : 13, 3, (u, v) => {
      const spin = v * TAU, d = (1 - .45 * u) * .021 + .028 * (u > .86 ? 1 : 0);
      return trim(e * (.08 + .642 * Math.sin(1.52 * u)) + d * Math.cos(spin),
        -.194 - u * .617 + .093 * Math.sin(6.28 * u) + d * Math.sin(spin), 2.579 + .334 * Math.sin(Math.PI * u) - .547 * u,
        u > .91 ? SWATCH.red : SWATCH.ochre, .98, .58 * u);
    });
    for (const t of [-1, 1]) {
      grid(phone ? 4 : 9, 1, (u, v) => {
        const r = .07 - .058 * u;
        return trim(e * (.721 + .12 * Math.sin(4.9 * u) + u * t * .163) + (v - .5) * r,
          -.811 - .353 * u + .053 * u * Math.sin(4 * u + t) + (v - .5) * r, 2.032 - u * (.89 + t * .18),
          u < .18 ? SWATCH.ochre : SWATCH.red, 1.23, .58 + .67 * u);
      });
    }
    // A pair of suspended ducted fans. Braces under the blades connect
    // each motor to the lower rim. aPress.z = ±2 marks just the blades.
    const fan = (x: number, y: number, z: number, c: number, light: number, rotor = 0) =>
      point(e * .43 + x, -1.028 + y, .26 + z, c, 442, light, 0, rotor);
    grid(phone ? 10 : 18, 5, (u, v) => {
      const a = u * TAU, b = v * TAU, radius = .266 + .038 * Math.cos(b);
      return fan(radius * Math.cos(a), .084 * Math.sin(b), radius * Math.sin(a),
        v < .5 ? SWATCH.cane : SWATCH.ochre, .16 + .164 * Math.max(0, Math.cos(a + b * .5)));
    });
    for (const t of [-1, 1]) {
      grid(1, 3, (u, v) => fan(-e * (.16 + u * .051) + .025 * Math.cos(TAU * v), .039 + .35 * u,
        t * (.216 + u * .035) + .028 * Math.sin(TAU * v), SWATCH.cane, .26));
    }
    grid(2, 6, (u, v) => {
      const d = u === 1 ? 0 : .054;
      return fan(d * Math.cos(TAU * v), .046 - .158 * u, d * Math.sin(TAU * v), SWATCH.ochre, .27);
    });
    for (let i = 0; i < 3; i++) {
      const a = i * TAU / 3;
      grid(1, 1, (u, v) => fan(u * .266 * Math.cos(a) - (v - .5) * .027 * Math.sin(a), -.056,
        u * .266 * Math.sin(a) + (v - .5) * .027 * Math.cos(a), SWATCH.cane, .19));
      grid(3, 1, (u, v) => {
        const r = .031 + u * .18, b = a + u * .479 + (.5 - v) * (.62 - u * .48);
        return fan(r * Math.cos(b), .011 + (v - .5) * .031, r * Math.sin(b),
          u === 1 ? SWATCH.ochre : SWATCH.soot, .32, 2 * e);
      });
    }
  }
  g.setIndex(index);
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aPress', new THREE.Float32BufferAttribute(loom, 3));
  g.computeVertexNormals();
  return g;
}
