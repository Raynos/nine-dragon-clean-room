// Painted plates and paper bills on a wall, each a flat picture of its own file (row L23): all of a place are put on one sheet when it is
// loaded, so that they are one mesh, one material and one draw.
//
//   const mesh = await prints([{ url, at, wide, tall }, ...]);          or, for the cable car:  await cabinPrints({ car: 3 })
import * as THREE from 'three/webgpu';
import blades from '../../screens/art/notice-no-blades-512.webp?url';
import reward from '../../screens/art/notice-reward-512.webp?url';
import line from '../../screens/art/sign-cable-car.webp?url';
import three from '../../screens/art/sign-car-3.webp?url';
import five from '../../screens/art/sign-car-5.webp?url';
import rail from '../../screens/art/sign-hold-the-rail.webp?url';
import type { V3 } from '../parts/shape';
import { paintedOnce, SHARE } from '../painted-once';
import { attribute } from '../tsl';
import { CABIN } from './car';

export interface Print { url: string; /** its middle */ at: V3; wide: number; tall: number; /** degrees about the upright; 0 faces +z */ turn?: number; /** paper is matt, enamel shines */ paper?: boolean }

interface Sheet { map: THREE.Texture; W: number; H: number; /** where each picture lies on it, in points of the whole sheet: x, y, wide, high */ at: ReadonlyMap<string, readonly [number, number, number, number]> }
/** Each picture once, however often it hangs there. (The plates of a cable car, one on either side, lay on its sheet twice) */
async function paints(urls: readonly string[]): Promise<Sheet> {
  const load = async (url: string): Promise<ImageBitmap> => createImageBitmap(await (await fetch(url)).blob()), art = await Promise.all(urls.map(load));
  // side by side in rows, the tallest first, with 8 clear points between them
  const W = Math.max(1024, ...art.map((a) => a.width)) + 16, order = art.map((_, i) => i).sort((a, b) => art[b]!.height - art[a]!.height), spots: [number, number][] = []; let x = 8, y = 8, row = 0;
  for (const i of order) { const a = art[i]!; if (x + a.width + 8 > W) { x = 8; y += row + 8; row = 0; } spots[i] = [x, y]; x += a.width + 8; row = Math.max(row, a.height); } const H = y + row + 8;
  const sheet = document.createElement('canvas'); sheet.width = Math.ceil(W * SHARE); sheet.height = Math.ceil(H * SHARE); const ink = sheet.getContext('2d')!; ink.scale(sheet.width / W, sheet.height / H); ink.imageSmoothingQuality = 'high'; art.forEach((a, i) => { ink.drawImage(a, ...spots[i]!); });
  const map = paintedOnce(new THREE.CanvasTexture(sheet)), at = new Map(urls.map((u, i) => [u, [...spots[i]!, art[i]!.width, art[i]!.height] as const])); for (const a of art) a.close(); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; return { map, W, H, at };
}

/** one for all, so that their shader is written once (one-text.ts) */ const SHINE = attribute('aShine', 'float');
export async function prints(list: readonly Print[]): Promise<THREE.Mesh> {
  const sheet = await paints([...new Set(list.map((q) => q.url))]), { map, W, H } = sheet;
  const p: number[] = [], n: number[] = [], t: number[] = [], shine: number[] = [], index: number[] = [];
  list.forEach((q) => { const a = (q.turn ?? 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), [u, v, w, h] = sheet.at.get(q.url)!, k = p.length / 3; for (const [X, Y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { p.push(q.at[0] + c * X * q.wide / 2, q.at[1] + Y * q.tall / 2, q.at[2] - s * X * q.wide / 2); n.push(s, 0, c); t.push((u + (X + 1) / 2 * w) / W, 1 - (v + (1 - Y) / 2 * h) / H); shine.push(q.paper ? .92 : .36); } index.push(k, k + 1, k + 2, k, k + 2, k + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setAttribute('aShine', new THREE.Float32BufferAttribute(shine, 1)); g.setIndex(index);
  const m = new THREE.MeshStandardNodeMaterial({ map, alphaTest: .5, metalness: 0 }); m.name = 'prints'; m.roughnessNode = SHINE; const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.name = 'prints'; return mesh;
}
/** What hangs in the cabin, in the car's own frame. `reward`: the bill that hangs there only after mission 1 */
export const cabinPrints = (o: { car: 3 | 5; reward?: boolean }): Promise<THREE.Mesh> => prints([{ url: blades, ...CABIN.prints.blades }, { url: line, ...CABIN.prints.line }, { url: o.car === 3 ? three : five, ...CABIN.prints.number }, { url: rail, ...CABIN.prints.rail }, ...(o.reward ? [{ url: reward, ...CABIN.prints.reward, paper: true }] : [])]);
/** The same for whoever can't wait: a group that is empty until the pictures are there */
export const carPrints = (o: { car: 3 | 5; reward?: boolean } = { car: 3 }): THREE.Group => { const g = new THREE.Group(); void cabinPrints(o).then((m) => g.add(m)); return g; };
