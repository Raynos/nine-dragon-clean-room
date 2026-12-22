// The market's painted signs (src/screens/art): all on one page, drawn in one go. The one face of 夜市 that still burns has its glass tubes
// from a mask of their own and goes out with the rest of the market.
import * as THREE from 'three/webgpu';
import { attribute, float, texture, uv } from '../tsl';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
import buns from '../../screens/art/board-buns.webp';
import fish from '../../screens/art/board-fish.webp';
import knives from '../../screens/art/board-knives.webp';
import noodles from '../../screens/art/board-noodles.webp';
import tea from '../../screens/art/board-tea.webp';
import snacks from '../../screens/art/cloth-snacks.webp';
import hour from '../../screens/art/sign-light-by-the-hour.webp';
import tubes from '../../screens/art/sign-market-tubes.webp';
import city from '../../screens/art/sign-market.webp';
import night from '../../screens/art/sign-night-broken.webp';

const PAGE = [2048, 1024] as const;
/** where each lies on the page (pixels), and its true size (m) */
const CUT = {
  market: { url: city, x: 0, y: 0, w: 696, h: 696, size: [1.6, 1.6] }, night: { url: night, x: 700, y: 0, w: 696, h: 696, size: [1.6, 1.6] }, hour: { url: hour, x: 1400, y: 0, w: 566, h: 696, size: [.57, .7] },
  noodles: { url: noodles, x: 0, y: 700, w: 212, h: 320, size: [.42, .63] }, knives: { url: knives, x: 216, y: 700, w: 212, h: 320, size: [.38, .57] }, fish: { url: fish, x: 432, y: 700, w: 426, h: 320, size: [.6, .45] },
  buns: { url: buns, x: 862, y: 700, w: 490, h: 320, size: [.6, .39] }, tea: { url: tea, x: 1356, y: 700, w: 426, h: 320, size: [.6, .45] }, snacks: { url: snacks, x: 1786, y: 700, w: 116, h: 320, size: [.44, 1.2] },
} as const;
export type PrintName = keyof typeof CUT;
/** `at` is its middle; it looks along +z of the matrix. `burns` lights its tubes */
export interface Print { name: PrintName; at: THREE.Matrix4; burns?: number }

async function page(all: readonly { url: string; x: number; y: number; w: number; h: number }[], scale: number, color: boolean): Promise<THREE.Texture> {
  const c = document.createElement('canvas'), g = (c.width = PAGE[0] * scale, c.height = PAGE[1] * scale, c.getContext('2d')!), load = async (url: string): Promise<HTMLImageElement> => { const i = new Image(); i.src = url; await i.decode(); return i; };
  await Promise.all(all.map(async (q) => { g.drawImage(await load(q.url), q.x * scale, q.y * scale, q.w * scale, q.h * scale); }));
  const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}

/** `power`: how much of the market's light is on, 0 to 1 */
export async function printed(prints: readonly Print[], power: N = float(1)): Promise<THREE.Mesh> {
  const [sheet, mask] = await Promise.all([page(Object.values(CUT), 1, true), page([{ ...CUT.market, url: tubes }], .5, false)]), p: number[] = [], n: number[] = [], t: number[] = [], b: number[] = [], index: number[] = [], v = new THREE.Vector3();
  prints.forEach((q, i) => {
    const c = CUT[q.name], [w, h] = c.size, out = new THREE.Vector3(0, 0, 1).transformDirection(q.at);
    for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) { v.set((x - .5) * w, (y - .5) * h, 0).applyMatrix4(q.at); p.push(v.x, v.y, v.z); n.push(out.x, out.y, out.z); t.push((c.x + 1 + x * (c.w - 2)) / PAGE[0], 1 - (c.y + 1 + (1 - y) * (c.h - 2)) / PAGE[1]); b.push(q.burns ?? 0); }
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setAttribute('aBurns', new THREE.Float32BufferAttribute(b, 1)); g.setIndex(index);
  const mat = new THREE.MeshStandardNodeMaterial({ alphaTest: .5, side: THREE.DoubleSide }), picture: N = texture(sheet, uv()), burns: N = attribute('aBurns', 'float'); mat.name = 'Prints';
  mat.colorNode = picture.rgb.mul(float(.72).sub(burns.min(1).mul(.36))); mat.opacityNode = picture.a; mat.roughnessNode = float(.5); mat.metalnessNode = float(0);
  const glass: N = texture(mask, uv()).r; mat.emissiveNode = glass.mul(burns).mul(power).mul(2.2).toVar().mul(new THREE.Vector3(1, .38, .2) as unknown as number);
  const m = new THREE.Mesh(g, mat); m.name = 'Prints'; m.receiveShadow = true; m.castShadow = false; m.frustumCulled = false; return m;
}
