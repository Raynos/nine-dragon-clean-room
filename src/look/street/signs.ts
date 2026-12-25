// The signs people have painted for themselves (src/screens/art, street-* and house-*): over a shop, hung out over the street, beside a
// door. All of a street are on one page and in one draw. Three have glass tubes, lit from a mask on a small page of its own.
//
//   const signs = signsOf(prints);      // a group, empty until the pictures are there
import * as THREE from 'three/webgpu';
import { attribute, float, texture, uv } from '../tsl';
import type { Trade } from '../doors/fronts';
import { once } from '../one-text';
import { compressed } from '../pictures';
import sheetFile from './signs.ktx2?url';
import tubesFile from './tubes.ktx2?url';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
type RGB = readonly [number, number, number];
const PAGE = [2048, 1024] as const;
interface Cut { /** its picture in src/screens/art */ art: string; x: number; y: number; w: number; h: number; /** its true size (m) */ size: readonly [number, number]; /** dull like cloth, paper and raw wood, or shining like enamel */ dull: number; tubes?: string; /** the colour its light throws on the street */ light?: RGB }
/** where each lies on the page (pixels) */
export const CUT = {
  grocer: { art: 'street-grocer', x: 0, y: 0, w: 508, h: 127, size: [2.4, .6], dull: .7 }, tea: { art: 'street-tea', x: 512, y: 0, w: 508, h: 127, size: [2.4, .6], dull: .42 }, radio: { art: 'street-radio', x: 1024, y: 0, w: 508, h: 127, size: [2.4, .59], dull: .4 }, roast: { art: 'street-roast', x: 1536, y: 0, w: 508, h: 127, size: [2.4, .6], dull: .7 },
  noodles: { art: 'street-noodles', x: 0, y: 131, w: 508, h: 127, size: [2.4, .6], dull: .28 }, tailor: { art: 'street-tailor', x: 512, y: 131, w: 508, h: 141, size: [2.4, .67], dull: .95 }, key: { art: 'street-key', x: 1024, y: 131, w: 340, h: 136, size: [1, .4], dull: .55 },
  neonTea: { art: 'street-neon-tea', x: 0, y: 276, w: 384, h: 384, size: [1.2, 1.2], dull: .45, tubes: 'street-neon-tea-tubes', light: [.35, 1, .75] }, neonFish: { art: 'street-neon-fish', x: 388, y: 276, w: 384, h: 384, size: [1.2, 1.2], dull: .45, tubes: 'street-neon-fish-tubes', light: [1, .5, .25] }, neonScissors: { art: 'street-neon-scissors', x: 776, y: 276, w: 384, h: 384, size: [1.2, 1.2], dull: .45, tubes: 'street-neon-scissors-tubes', light: [1, .45, .8] },
  barber: { art: 'street-barber', x: 1164, y: 276, w: 184, h: 511, size: [.54, 1.5], dull: .7 }, bones: { art: 'street-bones', x: 1352, y: 276, w: 174, h: 511, size: [.51, 1.5], dull: .9 }, boot: { art: 'street-boot', x: 1530, y: 276, w: 264, h: 384, size: [.55, .8], dull: .6 }, umbrella: { art: 'street-umbrella', x: 1798, y: 276, w: 246, h: 246, size: [.8, .8], dull: .6 },
  step: { art: 'house-step', x: 0, y: 664, w: 256, h: 172, size: [.4, .27], dull: .92 }, rubbish: { art: 'house-rubbish', x: 260, y: 664, w: 256, h: 172, size: [.4, .27], dull: .4 }, room: { art: 'house-room', x: 520, y: 664, w: 256, h: 172, size: [.4, .27], dull: .97 }, dog: { art: 'house-dog', x: 780, y: 664, w: 256, h: 172, size: [.4, .27], dull: .85 },
  bulb: { art: 'work-bulb', x: 0, y: 840, w: 112, h: 180, size: [.37, .6], dull: .6 }, fan: { art: 'work-fan', x: 116, y: 840, w: 166, h: 180, size: [.55, .6], dull: .5 }, washing: { art: 'work-washing', x: 286, y: 840, w: 256, h: 170, size: [.45, .3], dull: .45 }, wire: { art: 'work-wire', x: 546, y: 840, w: 508, h: 122, size: [1.6, .39], dull: .85 },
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

/** All of them on one sheet, and the tubes' glass on a small one, baked by tools/look/sheets.py. All streets share the two; they go when no street wears them */
let sheets = new WeakRef<Promise<readonly [THREE.Texture, THREE.Texture]>>(Promise.resolve([] as never)), none = true;
function pages(): Promise<readonly [THREE.Texture, THREE.Texture]> {
  const there = none ? undefined : sheets.deref(); if (there) return there;
  const both = Promise.all([compressed(sheetFile), compressed(tubesFile)]).then(([sheet, tubes]) => { sheet.anisotropy = 8; tubes.colorSpace = THREE.NoColorSpace; return [sheet, tubes] as const; });
  sheets = new WeakRef(both); none = false; return both;
}

const FULL: N = float(1), NONE: N = float(0);
/** `power`: how much of the street's light is on, 0 to 1 */
export async function streetPrints(prints: readonly StreetPrint[], power: N = FULL): Promise<THREE.Mesh> {
  const lit = prints.some((q) => (CUT[q.name] as Cut).tubes), wears = pages(), [sheet, mask] = await wears, p: number[] = [], n: number[] = [], t: number[] = [], look: number[] = [], index: number[] = [], v = new THREE.Vector3();
  prints.forEach((q, i) => {
    const c: Cut = CUT[q.name], [w, h] = c.size, out = new THREE.Vector3(0, 0, 1).transformDirection(q.at);
    for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) { v.set((x - .5) * w, (y - .5) * h, 0).applyMatrix4(q.at); p.push(v.x, v.y, v.z); n.push(out.x, out.y, out.z); t.push((c.x + 1 + x * (c.w - 2)) / PAGE[0], 1 - (c.y + 1 + (1 - y) * (c.h - 2)) / PAGE[1]); look.push(c.dull, c.tubes ? 1 : 0); }
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setAttribute('aLook', new THREE.Float32BufferAttribute(look, 2)); g.setIndex(index);
  const mat = new THREE.MeshStandardNodeMaterial({ alphaTest: .5 }), { picture, how, light } = once([streetPrints, sheet, mask, power], () => { const seen: N = texture(sheet, uv()), look2: N = attribute('aLook', 'vec2'); return { picture: { colour: seen.rgb.mul(.72), whole: seen.a }, how: look2.x, light: seen.rgb.mul(texture(mask, uv()).r).mul(look2.y).mul(power).mul(2.4) }; }); mat.name = 'StreetPrints'; mat.userData.wears = wears; mat.userData.hangs = true;
  mat.colorNode = picture.colour; mat.opacityNode = picture.whole; mat.roughnessNode = how; mat.metalnessNode = NONE; if (lit) mat.emissiveNode = light;
  const m = new THREE.Mesh(g, mat); m.name = 'StreetPrints'; m.receiveShadow = true; m.castShadow = false; m.frustumCulled = false; return m;
}
/** The same for whoever can't wait */
export function signsOf(prints: readonly StreetPrint[], power?: N): THREE.Group { const g = new THREE.Group(); g.name = 'StreetSigns'; if (prints.length) void streetPrints(prints, power).then((m) => g.add(m)); return g; }
