// The post of a travel stop: a round lit sign with the word for stop on a dark pole, and under it a lit board with the place's own name, to be read from
// both sides. It glows by itself and throws no light on the ground. One mesh and one small picture for all posts of a place, about 400 triangles each.
//
//   const post = await travelStop([{ at: [x, floor, z], turn: 90, name: 'Red Door' }]);   // turn in degrees: 0 faces +z
//   scene.add(post);   ...   post.removeFromParent(); endStop(post);
//
// It stands on a foot .5 m wide and is 2.62 m high; the board is .92 m wide, its lower edge 1.5 m over the floor. For his feet: a box of .1 x 1.3 x .1.
import * as THREE from 'three/webgpu';
import { attribute, texture, uv, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import '../letters/signs.css';
import { paintedOnce, SHARE } from '../painted-once';

export interface StopPost { at: readonly [number, number, number]; /** degrees */ turn: number; name: string; /** a line of signs under it, if src/look/letters has them */ signs?: string }
const DISC = 256, WIDE = 512, HIGH = 208, RED = '#8c1c12', CREAM = '#f3dfb4', LACQUER = '#1c100c', GOLD = '#b98a42';

/** Where each board lies on the picture: in columns, none taller than `TALL`. (24 December 2026: all in one column, at the 39th stop the picture was over 8,192 pixels high. No graphics
 *  chip has to take more, and it refused everything that was drawn with it: the whole city stayed black. Phones may take 4,096) */
const TALL = 4096, ROWS = Math.floor((TALL - DISC) / HIGH);
export function sheetOf(n: number): { wide: number; high: number; at: (i: number) => readonly [number, number] } { const columns = Math.max(1, Math.ceil(n / ROWS)), rows = Math.ceil(n / columns); return { wide: WIDE * columns, high: DISC + rows * HIGH, at: (i) => [Math.floor(i / rows) * WIDE, DISC + i % rows * HIGH] }; }

function picture(posts: readonly StopPost[], canvas: HTMLCanvasElement): void {
  const { at } = sheetOf(posts.length);
  const g = canvas.getContext('2d')!; /* (the places are those of the whole sheet, however large it is painted) */ g.scale(SHARE, SHARE); g.fillStyle = '#17171a'; g.fillRect(0, 0, canvas.width / SHARE, canvas.height / SHARE); g.textAlign = 'center'; g.textBaseline = 'middle';
  const c = DISC / 2; for (const [r, colour] of [[c, RED], [c * .8, CREAM]] as const) { g.fillStyle = colour; g.beginPath(); g.arc(c, c, r, 0, 7); g.fill(); }
  g.fillStyle = RED; g.font = `900 ${DISC * .56}px "Nine Dragon Song", "Songti TC", "Noto Serif CJK TC", serif`; g.fillText('站', c, c * 1.02);
  posts.forEach(({ name, signs }, i) => {
    const [x, y] = at(i), fit = (text: string, font: (px: number) => string, px: number): void => { g.font = font(px); const w = g.measureText(text).width; if (w > WIDE - 64) g.font = font(px * (WIDE - 64) / w); };
    g.fillStyle = LACQUER; g.fillRect(x, y, WIDE, HIGH); g.strokeStyle = GOLD; g.lineWidth = 5; g.strokeRect(x + 12, y + 12, WIDE - 24, HIGH - 24); g.fillStyle = CREAM;
    fit(name, (px) => `700 ${px}px Georgia, "Times New Roman", serif`, 78); g.fillText(name, x + WIDE / 2, y + HIGH * (signs ? .66 : .5));
    if (signs) { fit(signs, (px) => `900 ${px}px "Nine Dragon Song", "Songti TC", serif`, 62); g.fillText(signs, x + WIDE / 2, y + HIGH * .32); }
  });
}

/** all of it reads from the picture: `dark` is a spot of the plain colour, `glow` how much light it gives */
function wears(g: THREE.BufferGeometry, glow: number, at?: (x: number, y: number) => [number, number]): THREE.BufferGeometry {
  const n = g.toNonIndexed(), p = n.getAttribute('position'), t = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) t.set(at ? at(p.getX(i), p.getY(i)) : [.98, .02], i * 2);
  const out = new THREE.BufferGeometry(); out.setAttribute('position', p); out.setAttribute('normal', n.getAttribute('normal')); out.setAttribute('uv', new THREE.BufferAttribute(t, 2)); out.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(p.count).fill(glow), 1)); return out;
}
const DISC_AT = 2.34, R = .27, BOARD_AT = 1.72, HALF = [.46, .187] as const;

export async function travelStop(posts: readonly StopPost[]): Promise<THREE.Mesh> {
  const canvas = document.createElement('canvas'), sheet = sheetOf(posts.length), W = sheet.wide, H = sheet.high; canvas.width = W * SHARE; canvas.height = H * SHARE;
  await Promise.race([document.fonts.load(`900 100px "Nine Dragon Song"`, `站${posts.map((p) => p.signs ?? '').join('')}`).catch(() => null), new Promise((r) => setTimeout(r, 2000))]);
  picture(posts, canvas); const page = paintedOnce(new THREE.CanvasTexture(canvas)); page.colorSpace = THREE.SRGBColorSpace; page.anisotropy = 4; page.flipY = false;
  const parts: THREE.BufferGeometry[] = []; posts.forEach(({ at, turn }, i) => {
    const m = new THREE.Matrix4().makeRotationY(turn * Math.PI / 180).setPosition(...at), one: THREE.BufferGeometry[] = [];
    const foot = new THREE.LatheGeometry(([[.25, 0], [.25, .05], [.1, .1], [.055, .22], [.04, .3]] as const).map(([r, y]) => new THREE.Vector2(r, y)), 14), pole = new THREE.CylinderGeometry(.034, .04, DISC_AT - R - .28, 9, 1, true).translate(0, (DISC_AT - R + .28) / 2, 0);
    one.push(wears(foot, 0), wears(pole, 0), wears(new THREE.CylinderGeometry(R + .018, R + .018, .1, 28, 1, true).rotateX(Math.PI / 2).translate(0, DISC_AT, 0), 0), wears(new THREE.BoxGeometry(HALF[0] * 2 + .05, HALF[1] * 2 + .05, .09).translate(0, BOARD_AT, 0), 0));
    for (const side of [0, Math.PI]) {
      const disc = new THREE.CircleGeometry(R + .018, 28).translate(0, 0, .05), board = new THREE.PlaneGeometry(HALF[0] * 2, HALF[1] * 2).translate(0, 0, .047), [x0, y0] = sheet.at(i);
      one.push(wears(disc, 1, (x, y) => [(DISC / 2 + x / (R + .018) * DISC * .498) / W, (DISC / 2 - y / (R + .018) * DISC * .498) / H]).rotateY(side).translate(0, DISC_AT, 0), wears(board, .8, (x, y) => [(x0 + (x / HALF[0] * .498 + .5) * WIDE) / W, (y0 + (.5 - y / HALF[1] * .497) * HIGH) / H]).rotateY(side).translate(0, BOARD_AT, 0));
    }
    parts.push(mergeGeometries(one).applyMatrix4(m));
  });
  const paint = new THREE.MeshStandardNodeMaterial({ metalness: 0 }), own = texture(page, uv()).rgb, glow = attribute<'float'>('aGlow', 'float'); paint.name = 'travel stop'; paint.colorNode = own.mul(glow.oneMinus().max(.15)); paint.emissiveNode = own.mul(vec3(1, .9, .74)).mul(glow).mul(1.5); paint.roughnessNode = glow.mul(-.15).add(.5);
  const mesh = new THREE.Mesh(mergeGeometries(parts), paint); mesh.name = 'travel stop'; mesh.castShadow = mesh.receiveShadow = true; mesh.userData.page = page; return mesh;
}
export function endStop(mesh: THREE.Mesh): void { mesh.removeFromParent(); mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); (mesh.userData.page as THREE.Texture).dispose(); }
