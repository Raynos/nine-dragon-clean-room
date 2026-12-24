// The boards on the low road that say where it goes, in plain letters: a post each, and a board with two faces. One picture and one draw for all of them.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SIGNS, Y } from './where';

const W = 1024, ROW = 170, WIDE = 2.3, HIGH = WIDE * ROW / W;
/** the western half (../low-road) hangs the same boards from a list of its own */
export function signs(list: readonly (readonly [x: number, z: number, turn: number, first: string, second: string])[] = SIGNS): THREE.Object3D[] {
  if (typeof document === 'undefined') return [];
  const says = [...new Set(list.flatMap(([, , , a, b]) => [a, b]))], c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = W; c.height = ROW * (says.length + 1); g.fillStyle = '#16382f'; g.fillRect(0, 0, c.width, c.height); g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [i, text] of says.entries()) { g.strokeStyle = '#d9c79a'; g.lineWidth = 5; g.strokeRect(14, i * ROW + 14, W - 28, ROW - 28); g.fillStyle = '#efe2bd'; g.font = '600 74px Georgia, serif'; g.fillText(text, W / 2, i * ROW + ROW / 2 + 4, W - 80); }
  // (the last row is bare paint: posts and edges take their colour from there)
  const all: THREE.BufferGeometry[] = [], bare = (q: THREE.BufferGeometry): THREE.BufferGeometry => { const uv = q.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setXY(i, .5, .5 / (says.length + 1)); return q; };
  for (const [x, z, turn, first, second] of list) {
    const put = (q: THREE.BufferGeometry): void => { all.push(q.rotateY(turn * Math.PI / 180).translate(x, Y, z)); }, face = (text: string, back: boolean): void => { const q = new THREE.PlaneGeometry(WIDE, HIGH), uv = q.getAttribute('uv'), row = says.indexOf(text); for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (row + 1 - uv.getY(i)) / (says.length + 1)); if (back) q.rotateY(Math.PI); put(q.translate(0, 2.55, back ? -.035 : .035)); };
    put(bare(new THREE.BoxGeometry(.09, 2.85, .09).translate(-WIDE / 2 + .15, 1.42, -.09))); put(bare(new THREE.BoxGeometry(.09, 2.85, .09).translate(WIDE / 2 - .15, 1.42, -.09))); put(bare(new THREE.BoxGeometry(WIDE + .06, HIGH + .06, .06).translate(0, 2.55, 0))); face(first, false); face(second, true);
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const m = new THREE.Mesh(mergeGeometries(all), new THREE.MeshStandardNodeMaterial({ map, roughness: .6, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: .16 })); m.name = 'the low road\'s boards'; m.castShadow = m.receiveShadow = true; return [m];
}
