// Surface detail made in code: one array texture, a tileable layer per
// material. RG is the normal, B the height (cavities dark), A a slow variation
// used for colour and roughness.
import * as THREE from 'three/webgpu';
import { fbm, noise3 } from './rng';
import { carrier } from './carrier';
import { handPrint } from './hand-print';

export const LAYER = { cloth: 0, wool: 1, leather: 2, straw: 3, metal: 4, skin: 5, hair: 6, rough: 7, carrier: 8, hand: 9 } as const;
const LAYERS = Object.keys(LAYER).length;

let cache: { size: number; tex: THREE.DataArrayTexture } | null = null;

/** The shared detail array; size is the edge of a layer in texels. */
export function detailTextures(size = 256): THREE.DataArrayTexture {
  if (cache && cache.size === size) return cache.tex;
  const S = size, n = S * S;
  // two tileable noise tiles, reused by every layer
  const tileA = new Float32Array(n), tileB = new Float32Array(n);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    tileA[y * S + x] = fbm((x / S) * 8, (y / S) * 8, 0.5, 4, 11, 8);
    tileB[y * S + x] = noise3((x / S) * 64, (y / S) * 64, 0.5, 5, 64);
  }
  const A = (u: number, v: number) => tileA[((Math.floor(v * S) % S + S) % S) * S + ((Math.floor(u * S) % S + S) % S)];
  const Bn = (u: number, v: number) => tileB[((Math.floor(v * S) % S + S) % S) * S + ((Math.floor(u * S) % S + S) % S)];
  const tri = (x: number) => Math.abs(((x % 1) + 1) % 1 - 0.5) * 2;       // 0..1..0
  const bump = (x: number) => Math.sin(Math.PI * (((x % 1) + 1) % 1));     // a rounded thread

  type H = (u: number, v: number) => [number, number]; // height 0..1, variation 0..1
  const heights: H[] = [];
  heights[LAYER.cloth] = (u, v) => {
    const N = 48, cx = Math.floor(u * N), cy = Math.floor(v * N);
    const over = ((cx + cy) % 4 + 4) % 4 < 2;
    const warp = bump(u * N), weft = bump(v * N);
    const h = over ? 0.55 + 0.45 * warp * (0.6 + 0.4 * weft) : 0.25 + 0.45 * weft * (0.6 + 0.4 * warp);
    return [h * 0.85 + 0.15 * (Bn(u, v) * 0.5 + 0.5), 0.5 + A(u, v)];
  };
  heights[LAYER.wool] = (u, v) => {
    const N = 20, row = Math.floor(v * N), k = bump(v * N);
    const st = bump(u * N * 0.5 + (row % 2) * 0.5 + 0.12 * Math.sin(v * N * Math.PI * 2));
    const fuzz = Bn(u * 2, v * 2) * 0.5 + 0.5;
    return [0.2 + 0.55 * k * (0.45 + 0.55 * st) + 0.25 * fuzz, 0.5 + A(u * 2, v * 2)];
  };
  heights[LAYER.leather] = (u, v) => {
    const a = A(u * 3, v * 3), b = A(u * 7 + 0.3, v * 7 + 0.7), c = Bn(u, v);
    const cells = 1 - Math.min(1, Math.abs(a) * 5) * 0.6 - Math.min(1, Math.abs(b) * 6) * 0.3;
    const crease = Math.pow(1 - Math.min(1, Math.abs(A(u * 0.9 + 0.2, v * 1.6)) * 7), 3);
    return [Math.max(0, cells * 0.75 + 0.2 * (c * 0.5 + 0.5) - 0.55 * crease), 0.5 + A(u + 0.5, v + 0.25)];
  };
  heights[LAYER.straw] = (u, v) => {
    // coiled rows running along u, bound by slanted stitches; fibres along the coil
    const N = 12, row = Math.floor(v * N), k = bump(v * N);
    const fibre = Bn(u * 0.25, v * 3) * 0.5 + 0.5;
    const stitch = Math.pow(tri(u * N * 2 + v * N * 0.5 + (row % 2) * 0.5), 6);
    return [Math.pow(k, 0.7) * (0.62 + 0.3 * fibre) + 0.12 * stitch * k, 0.5 + A(u * 0.5, row / N + 0.01) * 1.6];
  };
  heights[LAYER.metal] = (u, v) => {
    const streak = A(u * 0.12, v * 6) * 0.5 + Bn(u * 0.05, v * 2) * 0.25;
    const scratch = Math.pow(1 - Math.min(1, Math.abs(A(u * 4 + v * 0.7, v * 0.35)) * 14), 4);
    return [0.5 + 0.35 * streak - 0.4 * scratch, 0.5 + A(u, v)];
  };
  heights[LAYER.skin] = (u, v) => {
    const a = Math.abs(A(u * 4, v * 4)), b = Math.abs(A(u * 4 + 0.37, v * 4 + 0.61));
    const lines = Math.min(1, Math.min(a, b) * 9);        // fine crossing creases
    const pore = Math.pow(Math.max(0, Bn(u * 1.5, v * 1.5)), 3);
    return [0.25 + 0.75 * lines - 0.5 * pore, 0.5 + A(u + 0.2, v + 0.4)];
  };
  heights[LAYER.hair] = (u, v) => {
    // Follow a periodic path through the noise in the long direction.
    // A fraction of a noise tile leaves a hard band across the hairline.
    const phase = v * Math.PI * 2, flow = Math.sin(phase), cross = Math.cos(phase);
    const x = u + 0.0038 * flow + 0.0017 * Math.sin(phase * 2 + u * Math.PI * 8);
    const strand = Bn(x * 2, 0.03 + 0.012 * cross);
    const section = A(x * 2, 0.71 + 0.045 * flow);
    const fibre = Math.sin(Math.PI * 2 * (x * 93 + section * 0.32));
    return [0.53 + 0.37 * strand + 0.19 * section + 0.12 * fibre,
      0.5 + 0.45 * section + 0.33 * strand + 0.058 * fibre];
  };
  heights[LAYER.rough] = (u, v) => [0.5 + A(u * 2, v * 2) * 0.8 + Bn(u, v) * 0.1, 0.5 + A(u, v)];
  heights[LAYER.carrier] = (u, v) => carrier(u, v, A(u, v), Bn(u, v));
  heights[LAYER.hand] = (u,v) => handPrint(u,v,A(u,v),Bn(u,v));

  const data = new Uint8Array(n * 4 * LAYERS), hbuf = new Float32Array(n);
  const strength = [2.2, 3.2, 2.4, 3.4, 0.9, 1.6, 2.6, 2.0, 1.85, 2.45];
  for (let l = 0; l < LAYERS; l++) {
    const fn = heights[l], off = l * n * 4;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const [h, a] = fn((x + 0.5) / S, (y + 0.5) / S);
      hbuf[y * S + x] = h;
      data[off + (y * S + x) * 4 + 3] = Math.max(0, Math.min(255, a * 255));
    }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const xm = (x + S - 1) % S, xp = (x + 1) % S, ym = (y + S - 1) % S, yp = (y + 1) % S;
      const dx = (hbuf[y * S + xp] - hbuf[y * S + xm]) * strength[l], dy = (hbuf[yp * S + x] - hbuf[ym * S + x]) * strength[l];
      const il = 1 / Math.hypot(dx, dy, 1), o = off + (y * S + x) * 4;
      data[o] = Math.round((-dx * il * 0.5 + 0.5) * 255); data[o + 1] = Math.round((-dy * il * 0.5 + 0.5) * 255);
      data[o + 2] = Math.max(0, Math.min(255, hbuf[y * S + x] * 255));
    }
  }
  const tex = new THREE.DataArrayTexture(data, S, S, LAYERS);
  tex.format = THREE.RGBAFormat; tex.type = THREE.UnsignedByteType;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true; tex.anisotropy = 4;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  cache = { size, tex };
  return tex;
}
