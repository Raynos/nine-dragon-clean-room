// The signs people have painted for themselves (src/screens/art, street-* and house-*): over a shop, hung out over the street, beside a
// door. All of a street are on one page and in one draw. Three have glass tubes, lit from a mask on a small page of its own.
//
//   const signs = signsOf(prints);      // a group, empty until the pictures are there
import * as THREE from 'three/webgpu';
import { attribute, float, texture, uv } from '../tsl';
import type { Trade } from '../doors/fronts';
import dog from '../../screens/art/house-dog.webp';
import room from '../../screens/art/house-room.webp';
import rubbish from '../../screens/art/house-rubbish.webp';
import step from '../../screens/art/house-step.webp';
import barber from '../../screens/art/street-barber.webp';
import bones from '../../screens/art/street-bones.webp';
import boot from '../../screens/art/street-boot.webp';
import grocer from '../../screens/art/street-grocer.webp';
import key from '../../screens/art/street-key.webp';
import neonFishTubes from '../../screens/art/street-neon-fish-tubes.webp';
import neonFish from '../../screens/art/street-neon-fish.webp';
import neonScissorsTubes from '../../screens/art/street-neon-scissors-tubes.webp';
import neonScissors from '../../screens/art/street-neon-scissors.webp';
import neonTeaTubes from '../../screens/art/street-neon-tea-tubes.webp';
import neonTea from '../../screens/art/street-neon-tea.webp';
import noodles from '../../screens/art/street-noodles.webp';
import radio from '../../screens/art/street-radio.webp';
import roast from '../../screens/art/street-roast.webp';
import tailor from '../../screens/art/street-tailor.webp';
import tea from '../../screens/art/street-tea.webp';
import umbrella from '../../screens/art/street-umbrella.webp';
import bulb from '../../screens/art/work-bulb.webp';
import fan from '../../screens/art/work-fan.webp';
import washing from '../../screens/art/work-washing.webp';
import wire from '../../screens/art/work-wire.webp';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
type RGB = readonly [number, number, number];
const PAGE = [2048, 1024] as const, MASK = .25;
interface Cut { url: string; x: number; y: number; w: number; h: number; /** its true size (m) */ size: readonly [number, number]; /** dull like cloth, paper and raw wood, or shining like enamel */ dull: number; tubes?: string; /** the colour its light throws on the street */ light?: RGB }
/** where each lies on the page (pixels) */
export const CUT = {
  grocer: { url: grocer, x: 0, y: 0, w: 508, h: 127, size: [2.4, .6], dull: .7 }, tea: { url: tea, x: 512, y: 0, w: 508, h: 127, size: [2.4, .6], dull: .42 }, radio: { url: radio, x: 1024, y: 0, w: 508, h: 127, size: [2.4, .59], dull: .4 }, roast: { url: roast, x: 1536, y: 0, w: 508, h: 127, size: [2.4, .6], dull: .7 },
  noodles: { url: noodles, x: 0, y: 131, w: 508, h: 127, size: [2.4, .6], dull: .28 }, tailor: { url: tailor, x: 512, y: 131, w: 508, h: 141, size: [2.4, .67], dull: .95 }, key: { url: key, x: 1024, y: 131, w: 340, h: 136, size: [1, .4], dull: .55 },
  neonTea: { url: neonTea, x: 0, y: 276, w: 384, h: 384, size: [1.2, 1.2], dull: .45, tubes: neonTeaTubes, light: [.35, 1, .75] }, neonFish: { url: neonFish, x: 388, y: 276, w: 384, h: 384, size: [1.2, 1.2], dull: .45, tubes: neonFishTubes, light: [1, .5, .25] }, neonScissors: { url: neonScissors, x: 776, y: 276, w: 384, h: 384, size: [1.2, 1.2], dull: .45, tubes: neonScissorsTubes, light: [1, .45, .8] },
  barber: { url: barber, x: 1164, y: 276, w: 184, h: 511, size: [.54, 1.5], dull: .7 }, bones: { url: bones, x: 1352, y: 276, w: 174, h: 511, size: [.51, 1.5], dull: .9 }, boot: { url: boot, x: 1530, y: 276, w: 264, h: 384, size: [.55, .8], dull: .6 }, umbrella: { url: umbrella, x: 1798, y: 276, w: 246, h: 246, size: [.8, .8], dull: .6 },
  step: { url: step, x: 0, y: 664, w: 256, h: 172, size: [.4, .27], dull: .92 }, rubbish: { url: rubbish, x: 260, y: 664, w: 256, h: 172, size: [.4, .27], dull: .4 }, room: { url: room, x: 520, y: 664, w: 256, h: 172, size: [.4, .27], dull: .97 }, dog: { url: dog, x: 780, y: 664, w: 256, h: 172, size: [.4, .27], dull: .85 },
  bulb: { url: bulb, x: 0, y: 840, w: 112, h: 180, size: [.37, .6], dull: .6 }, fan: { url: fan, x: 116, y: 840, w: 166, h: 180, size: [.55, .6], dull: .5 }, washing: { url: washing, x: 286, y: 840, w: 256, h: 170, size: [.45, .3], dull: .45 }, wire: { url: wire, x: 546, y: 840, w: 508, h: 122, size: [1.6, .39], dull: .85 },
} as const satisfies Record<string, Cut>;
export type SignName = keyof typeof CUT;

/** which trades have a board somebody painted for them */
export const PAINTED: Partial<Record<Trade, SignName>> = { fruit: 'grocer', tea: 'tea', electric: 'radio', roast: 'roast', noodles: 'noodles', tailor: 'tailor', coats: 'tailor', hardware: 'wire' };
/** those that hang from an iron arm over the street, and whether they are a board or cut to a shape */
export const HUNG_OUT: readonly { name: SignName; shape: boolean }[] = [{ name: 'barber', shape: false }, { name: 'bones', shape: false }, { name: 'key', shape: true }, { name: 'boot', shape: true }, { name: 'umbrella', shape: true }, { name: 'bulb', shape: true }, { name: 'fan', shape: true }];
export const TUBES: readonly SignName[] = ['neonTea', 'neonFish', 'neonScissors'];
export const BY_DOORS: readonly SignName[] = ['step', 'rubbish', 'room', 'dog', 'washing'];

/** `at` is its middle; it looks along +z of the matrix. A sign seen from both sides is two of them, back to back */
export interface StreetPrint { name: SignName; at: THREE.Matrix4 }

/** each sheet is painted once for the page: whoever comes back finds it as he left it */
const SHEETS = new Map<string, Promise<THREE.Texture>>();
function page(all: Parameters<typeof paint>[0], scale: number, color: boolean): Promise<THREE.Texture> {
  const key = JSON.stringify([all.map((q) => [q.url, q.x, q.y]), scale, color]); let t = SHEETS.get(key); if (!t) SHEETS.set(key, (t = paint(all, scale, color))); return t;
}
async function paint(all: readonly { url: string; x: number; y: number; w: number; h: number }[], scale: number, color: boolean): Promise<THREE.Texture> {
  const c = document.createElement('canvas'); c.width = PAGE[0] * scale; c.height = PAGE[1] * scale; const g = c.getContext('2d')!;
  await Promise.all(all.map(async (q) => { const i = new Image(); i.src = q.url; await i.decode(); g.drawImage(i, q.x * scale, q.y * scale, q.w * scale, q.h * scale); }));
  const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}

/** `power`: how much of the street's light is on, 0 to 1 */
export async function streetPrints(prints: readonly StreetPrint[], power: N = float(1)): Promise<THREE.Mesh> {
  const used = [...new Set(prints.map((q) => q.name))].map((n): Cut => CUT[n]), lit = used.flatMap((q) => (q.tubes ? [{ ...q, url: q.tubes }] : []));
  const [sheet, mask] = await Promise.all([page(used, 1, true), page(lit, MASK, false)]), p: number[] = [], n: number[] = [], t: number[] = [], look: number[] = [], index: number[] = [], v = new THREE.Vector3();
  prints.forEach((q, i) => {
    const c: Cut = CUT[q.name], [w, h] = c.size, out = new THREE.Vector3(0, 0, 1).transformDirection(q.at);
    for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) { v.set((x - .5) * w, (y - .5) * h, 0).applyMatrix4(q.at); p.push(v.x, v.y, v.z); n.push(out.x, out.y, out.z); t.push((c.x + 1 + x * (c.w - 2)) / PAGE[0], 1 - (c.y + 1 + (1 - y) * (c.h - 2)) / PAGE[1]); look.push(c.dull, c.tubes ? 1 : 0); }
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setAttribute('aLook', new THREE.Float32BufferAttribute(look, 2)); g.setIndex(index);
  const mat = new THREE.MeshStandardNodeMaterial({ alphaTest: .5 }), picture: N = texture(sheet, uv()), how: N = attribute('aLook', 'vec2'); mat.name = 'StreetPrints';
  mat.colorNode = picture.rgb.mul(.72); mat.opacityNode = picture.a; mat.roughnessNode = how.x; mat.metalnessNode = float(0);
  if (lit.length) mat.emissiveNode = picture.rgb.mul(texture(mask, uv()).r).mul(how.y).mul(power).mul(2.4);
  const m = new THREE.Mesh(g, mat); m.name = 'StreetPrints'; m.receiveShadow = true; m.castShadow = false; m.frustumCulled = false; return m;
}
/** The same for whoever can't wait */
export function signsOf(prints: readonly StreetPrint[], power?: N): THREE.Group { const g = new THREE.Group(); g.name = 'StreetSigns'; if (prints.length) void streetPrints(prints, power).then((m) => g.add(m)); return g; }
