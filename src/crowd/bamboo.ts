// Split bamboo on the shoulder and bent reeds at the ends. These are built
// once into the same vertex colours and draw as the rest of a porter's load.
import { BufferGeometry, Color, Float32BufferAttribute } from 'three/webgpu';
import { hash2 } from '../core/rng';
import { bow } from './yoke';

const TAU = Math.PI * 2;
const straw = new Color(0xb8894d), cane = new Color(0xad8046), rind = new Color(0x705233);

/** A row of points joins to the one below it. Each course starts on a fresh
 * edge so the narrow shadow under a reed stays sharp. */
class Skin {
  readonly p: number[] = [];
  readonly c: number[] = [];
  readonly index: number[] = [];
  constructor(readonly count: number) {}
  point(x: number, y: number, z: number, color: Color, k: number): void {
    this.p.push(x, y, z);
    this.c.push(color.r * k, color.g * k, color.b * k);
  }
  join(): void {
    const n = this.count, start = this.p.length / 3 - 2 * n;
    for (let i = 0; i < n; i++) {
      const a = start + i, b = start + (i + 1) % n;
      this.index.push(a, b, a + n, a + n, b, b + n);
    }
  }
  finish(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.c, 3));
    g.setIndex(this.index);
    g.computeVertexNormals();
    return g;
  }
}

/** The weft snakes over and under alternating uprights. At the foot the
 * reeds darken from being set down on wet paving. */
export function basket(seed: number): BufferGeometry {
  const skin = new Skin(32), rows = 12;
  const course = [[0, -.001, .31], [.42, .002, 1], [1, -.001, .72]] as const;
  for (let row = 0; row < rows; row++) {
    const dye = .73 + .34 * hash2(seed, row);
    for (const [part, rise, shade] of course) {
      const t = (row + part) / rows, stain = .43 + .57 * Math.min(1, t * 3.5);
      const width = .149 + .067 * t + .007 * Math.sin(Math.PI * t);
      for (let i = 0; i < skin.count; i++) {
        const a = TAU * i / skin.count, front = (row + i) % 2 === 0;
        // The two courses meet on a common edge even where the weave reverses.
        const r = width + rise + (rise > 0 ? front ? .0018 : -.0018 : 0) + .0015 * Math.sin(a * 5 + seed);
        const y = -.9 + .2 * t + .0018 * Math.sin(3 * a + seed + t * 2);
        const k = dye * shade * stain * (front ? 1.1 : .71) * (.85 + .29 * hash2(seed, row, i));
        skin.point(r * Math.sin(a), y, r * Math.cos(a), straw, k);
      }
      if (part) skin.join();
    }
  }
  // Every third stay is wider and takes a rope. It bends over the rolled lip.
  for (let i = 0; i < 9; i++) {
    const a = .4 + TAU * i / 9, broad = i % 3 === 0, half = broad ? .04 : .024;
    const start = skin.p.length / 3;
    const band = (r: number, y: number, k: number): void => {
      const b = skin.p.length / 3;
      for (const edge of [a - half, a + half]) skin.point(r * Math.sin(edge), y, r * Math.cos(edge), broad ? rind : straw, k);
      if (b > start) skin.index.push(b - 2, b - 1, b, b, b - 1, b + 1);
    };
    for (let j = 0; j < 10; j++) {
      const t = j / 10, proud = broad || j % 2;
      band(.149 + .067 * t + .007 * Math.sin(Math.PI * t) + (proud ? .006 : -.001), -.9 + .2 * t, (proud ? 1 : .32) * (.66 + .44 * hash2(seed, i, j)));
    }
    band(.228, -.703, .83);
    band(.221, -.686, 1.19);
    band(.207, -.685, 1);
    band(.198, -.707, .55);
  }
  return skin.finish();
}

/** A flatter split stave with a worn upper face, rind below, and
 * dark ridges at the nodes. */
export function stave(): BufferGeometry {
  const skin = new Skin(10);
  const section = (z: number, size: number, brightness: number): void => {
    for (let i = 0; i < skin.count; i++) {
      const a = TAU * i / skin.count, up = Math.sin(a);
      const h = size * (.91 + .08 * Math.cos(4 * z));
      const k = brightness * (.8 + .27 * hash2(15, i) + .12 * up);
      skin.point(.024 * h * Math.cos(a), .015 * h * up - bow(z), z, up < -.5 ? rind : cane, k);
    }
    if (z > -.78) skin.join();
  };
  section(-.78, .92, .6);
  for (const node of [-.615, -.354, -.106, .128, .39, .636]) {
    section(node - .011, 1, 1);
    section(node - .005, 1.07, .5);
    section(node, 1.13, 1.27);
    section(node + .004, 1.03, .6);
    section(node + .011, 1, 1);
  }
  section(.78, .91, .6);
  return skin.finish();
}
