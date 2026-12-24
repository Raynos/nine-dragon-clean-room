// The signs the electricians have painted for their twelve fronts (src/screens/art), on one page and in one draw, as the street kit does it
// (src/look/street/signs.ts). Two have glass tubes, lit from a mask of their own.
import * as THREE from 'three/webgpu';
import { imageAt } from '../../look/plain';
import { attribute, float, texture, uv } from '../../look/tsl';
import danger from '../../screens/art/m5-danger.webp';
import line from '../../screens/art/m5-line.webp';
import rubber from '../../screens/art/m5-rubber.webp';
import noodles from '../../screens/art/street-noodles.webp';
import radio from '../../screens/art/street-radio.webp';
import battery from '../../screens/art/work-battery.webp';
import bulb from '../../screens/art/work-bulb.webp';
import fan from '../../screens/art/work-fan.webp';
import livePlate from '../../screens/art/work-live.webp';
import meter from '../../screens/art/work-meter.webp';
import motor from '../../screens/art/work-motor.webp';
import boltTubes from '../../screens/art/work-neon-bolt-tubes.webp';
import bolt from '../../screens/art/work-neon-bolt.webp';
import lampTubes from '../../screens/art/work-neon-lamp-tubes.webp';
import lamp from '../../screens/art/work-neon-lamp.webp';
import sets from '../../screens/art/work-sets.webp';
import wet from '../../screens/art/work-wet.webp';
import wire from '../../screens/art/work-wire.webp';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
interface Cut { url: string; x: number; y: number; w: number; h: number; /** its true size (m) */ size: readonly [number, number]; /** dull like cardboard, or shining like enamel */ dull: number; tubes?: string }
const PAGE = [2048, 1024] as const, MASK = .5;
export const CUT = {
  radio: { url: radio, x: 0, y: 0, w: 768, h: 188, size: [2.7, .66], dull: .4 }, sets: { url: sets, x: 0, y: 192, w: 768, h: 191, size: [2.6, .65], dull: .8 }, wire: { url: wire, x: 0, y: 387, w: 768, h: 185, size: [1.6, .39], dull: .85 }, noodles: { url: noodles, x: 0, y: 576, w: 768, h: 191, size: [2.6, .65], dull: .28 },
  bolt: { url: bolt, x: 772, y: 0, w: 512, h: 512, size: [1.5, 1.5], dull: .45, tubes: boltTubes }, lamp: { url: lamp, x: 1288, y: 0, w: 512, h: 512, size: [1.35, 1.35], dull: .45, tubes: lampTubes },
  battery: { url: battery, x: 772, y: 516, w: 384, h: 255, size: [1.3, .86], dull: .9 }, meter: { url: meter, x: 1160, y: 516, w: 380, h: 384, size: [.92, .93], dull: .35 }, motor: { url: motor, x: 1544, y: 516, w: 380, h: 384, size: [.98, .99], dull: .5 },
  live: { url: livePlate, x: 0, y: 771, w: 256, h: 170, size: [.46, .31], dull: .95 }, wet: { url: wet, x: 260, y: 771, w: 256, h: 170, size: [.42, .28], dull: .25 }, line: { url: line, x: 516, y: 775, w: 256, h: 170, size: [.66, .44], dull: .35 }, rubber: { url: rubber, x: 776, y: 775, w: 256, h: 170, size: [.6, .4], dull: .35 },
  danger: { url: danger, x: 1036, y: 775, w: 120, h: 181, size: [.42, .63], dull: .35 }, fan: { url: fan, x: 1804, y: 0, w: 236, h: 256, size: [.86, .93], dull: .5 }, bulb: { url: bulb, x: 1804, y: 260, w: 156, h: 250, size: [.6, .96], dull: .6 },
} as const satisfies Record<string, Cut>;
export type PrintName = keyof typeof CUT;
/** `at` is its middle, and it looks along +z of the matrix. One that is seen from both sides is two of them, back to back */
export interface Print { name: PrintName; at: THREE.Matrix4 }

async function page(all: readonly Cut[], scale: number, color: boolean): Promise<THREE.Texture> {
  const c = document.createElement('canvas'); c.width = PAGE[0] * scale; c.height = PAGE[1] * scale; const g = c.getContext('2d')!;
  await Promise.all(all.map(async (q) => { g.drawImage(await imageAt(q.url), q.x * scale, q.y * scale, q.w * scale, q.h * scale); }));
  const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
/** all signs of the street, and what frees them again */
export async function printed(prints: readonly Print[]): Promise<{ mesh: THREE.Mesh; end(): void }> {
  const used = [...new Set(prints.map((q) => q.name))].map((n): Cut => CUT[n]), tubes = used.flatMap((q) => (q.tubes ? [{ ...q, url: q.tubes }] : []));
  const [sheet, mask] = await Promise.all([page(used, 1, true), page(tubes, MASK, false)]), p: number[] = [], n: number[] = [], t: number[] = [], how: number[] = [], index: number[] = [], v = new THREE.Vector3();
  prints.forEach((q, i) => {
    const c: Cut = CUT[q.name], out = new THREE.Vector3(0, 0, 1).transformDirection(q.at);
    for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) { v.set((x - .5) * c.size[0], (y - .5) * c.size[1], 0).applyMatrix4(q.at); p.push(v.x, v.y, v.z); n.push(out.x, out.y, out.z); t.push((c.x + 1 + x * (c.w - 2)) / PAGE[0], 1 - (c.y + 1 + (1 - y) * (c.h - 2)) / PAGE[1]); how.push(c.dull, c.tubes ? 1 : 0); }
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setAttribute('aLook', new THREE.Float32BufferAttribute(how, 2)); g.setIndex(index);
  const m = new THREE.MeshStandardNodeMaterial({ alphaTest: .5 }), picture: N = texture(sheet, uv()), look: N = attribute('aLook', 'vec2'); m.name = 'Hum Street signs';
  m.colorNode = picture.rgb.mul(.75); m.opacityNode = picture.a; m.roughnessNode = look.x; m.metalnessNode = float(0); m.emissiveNode = picture.rgb.mul(texture(mask, uv()).r).mul(look.y).mul(2.6);
  const mesh = new THREE.Mesh(g, m); mesh.name = 'Hum Street signs'; mesh.receiveShadow = true; return { mesh, end() { sheet.dispose(); mask.dispose(); m.dispose(); } };
}
