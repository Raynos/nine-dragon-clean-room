// The faces of boards that wear words. The words are set in type from src/look/signs.ts, never painted by a model.
import * as THREE from 'three/webgpu';
import { sheet } from '../sheet';
import { once, ownPicture } from '../one-text';
import { attribute, float, mix, positionWorld, smoothstep, texture, uv, vec2 } from '../tsl';
import { paintedOnce } from '../painted-once';
import { SIGNS, SignAtlas } from '../signs';
import type { Weather } from '../scans/material';
import type { Board } from './shape';
import billsUrl from '../painted/bills.webp?url';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

/** `size`: px of its sheet; 512 do for one sign over one door */
export async function boardAtlas(boards: readonly Board[], size = 1024): Promise<SignAtlas> {
  const ids = new Set(boards.map((b) => b.id)), atlas = new SignAtlas(size); paintedOnce(atlas.texture);
  await atlas.load(SIGNS.filter((w) => ids.has(w.id)));
  return atlas;
}

interface Cell { u: number; v: number; du: number; dv: number }
export const boardMesh = (boards: readonly Board[], atlas: SignAtlas): THREE.BufferGeometry => faces(boards, (id) => atlas.rect(id));
/** Pasted bills: twelve painted pictures, four across and three down, none with a word on it. */
export const billMesh = (bills: readonly Board[]): THREE.BufferGeometry => faces(bills, (id) => ({ u: (Number(id) % 4) / 4, v: 1 - (Math.floor(Number(id) / 4) + 1) / 3, du: 1 / 4, dv: 1 / 3 }));

function faces(boards: readonly Board[], cell: (id: string) => Cell): THREE.BufferGeometry {
  const p: number[] = [], n: number[] = [], t: number[] = [], g: number[] = [], index: number[] = [];
  boards.forEach((b, i) => {
    const r = cell(b.id), out = [b.right[1] * b.up[2] - b.right[2] * b.up[1], b.right[2] * b.up[0] - b.right[0] * b.up[2], b.right[0] * b.up[1] - b.right[1] * b.up[0]];
    for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { for (let c = 0; c < 3; c++) p.push(b.at[c] + b.right[c] * x * b.wide + b.up[c] * y * b.tall); n.push(...out); t.push(r.u + x * r.du, r.v + y * r.dv); g.push(b.glow, y * b.tall); }
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); geo.setAttribute('aGlow', new THREE.Float32BufferAttribute(g, 2)); geo.setIndex(index);
  return geo;
}

export function boardMaterial(atlas: SignAtlas, noise: THREE.Texture, sky: Weather): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial(); mat.name = 'Boards'; mat.userData.picture = atlas.texture; return Object.assign(mat, once([boardMaterial, noise, sky], () => boardNodes(atlas.texture, noise, sky)));
}
function boardNodes(like: THREE.Texture, noise: THREE.Texture, sky: Weather): Pick<THREE.MeshStandardNodeMaterial, 'colorNode' | 'roughnessNode' | 'metalnessNode' | 'emissiveNode'> {
  const P: N = positionWorld, glow: N = attribute('aGlow', 'vec2');
  const word: N = ownPicture(like).rgb, run: N = texture(noise, vec2(P.x.add(P.z).mul(.9), P.y.mul(.11))).b, spot: N = texture(noise, vec2(P.x.add(P.z), P.y).mul(.8)).r;
  const dirt: N = mix(float(1), float(.32), smoothstep(.35, .85, run.mul(.7).add(spot.mul(.5)))).mul(sky.dirt).add(float(1).sub(sky.dirt));
  return { colorNode: word.mul(dirt).mul(.8), roughnessNode: mix(float(.22), float(.6), spot), metalnessNode: float(0), emissiveNode: word.mul(word.mul(.6).add(.4)).mul(dirt.mul(.6).add(.4)).mul(glow.x).mul(1.7).mul(sky.power) };
}

export async function billMaterial(noise: THREE.Texture, sky: Weather): Promise<THREE.MeshStandardNodeMaterial> {
  const mat = new THREE.MeshStandardNodeMaterial({ alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), P: N = positionWorld, bills = await sheet(billsUrl, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; });
  mat.name = 'Bills';
  const picture: N = texture(bills, uv()), spot: N = texture(noise, vec2(P.x.add(P.z), P.y).mul(.43)), run: N = texture(noise, vec2(P.x.add(P.z).mul(1.7), P.y.mul(.21))).b;
  // rain has washed and torn them: some of the paper is gone, the rest is grey
  mat.colorNode = picture.rgb.mul(mix(float(.85), float(.3), smoothstep(.45, .95, run.mul(.6).add(spot.r.mul(.5))).mul(sky.dirt)));
  mat.opacityNode = picture.a.mul(smoothstep(.2, .3, spot.g.add(run.mul(.35))));
  mat.roughnessNode = float(.62); mat.metalnessNode = float(0);
  return mat;
}
