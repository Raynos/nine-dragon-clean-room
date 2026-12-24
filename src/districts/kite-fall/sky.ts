// The kites in the air over the yard. One after another is cut on the Kite Roofs, 65 m higher: it sails down in wide turns, wobbles, and lies where it fell until somebody has gathered it. And from the
// platform at the bridge's end the mended ones go up again. By formula and in two draws. Whoever stands under one as it comes down has it in his hand.
import * as THREE from 'three/webgpu';
import { vertexColor } from 'three/tsl';
import { vec3 } from '../../look/tsl';
import type { Extra, Game } from '../../../pages/one/types';
import { kiteShape } from '../kite-roofs/blown';
import { BRIDGE, PLATFORM, Y } from './where';

type V = readonly [x: number, y: number, z: number];
/** where each lands, on the way or beside it */ export const LANDS: readonly (readonly [x: number, z: number])[] = [[201.4, -27.4], [204.7, -13.2], [198.6, -47.4], [211, 3.6], [200.6, -42.4], [208.2, -9.4], [196, -51.6], [202.6, -21.8]];
/** s: a round of all of them, how long one falls, how long it lies there */ export const ROUND = 58, FALLS = 21, LIES = 9; const COUNT = LANDS.length, HIGH = 64;
const RISES = 3, UP = 48, COLOURS = [0xd8431f, 0xe9b23a, 0x3b8f97, 0xe8e0cc, 0xc23a6b] as const;
const soft = (k: number): number => k * k * (3 - 2 * k);
/** how far a falling one is, 0 at the top, 1 on the ground, and more while it lies; null: it isn't there */
export function fallen(i: number, t: number): number | null { const s = ((t - i * ROUND / COUNT) % ROUND + ROUND) % ROUND; return s < FALLS + LIES ? s / FALLS : null; }
/** where it is then: from over the gorge in to its place, its turns wide at first and narrow at last */
export function fall(i: number, k: number): V {
  const [x, z] = LANDS[i]!; if (k >= 1) return [x, Y + .1, z]; const r = 1 - k, a = i * 2.1 + k * 17, wide = 7.5 * r ** .8 * Math.min(1, k * 6); return [x - 24 * r ** 1.5 + Math.cos(a) * wide, Y + .1 + HIGH * r ** 1.12 + Math.sin(a * 1.9) * 1.3 * r, z - 16 * r + Math.sin(a) * wide * .8];
}
/** and the ones that go up again: they leave the platform along the wind, up the gorge */
export function risen(i: number, t: number): readonly [...V, k: number] { const k = (((t + i * UP / RISES) % UP) + UP) % UP / UP, { x, z } = PLATFORM, e = soft(Math.min(1, k * 1.15)); return [x - 2 - 12 * e + Math.sin(k * 21 + i) * 1.6 * k, BRIDGE + 2 + 66 * k ** 1.25, z - 2 - 44 * e * k ** .5 + Math.cos(k * 15 + i) * 1.4 * k, k]; }
export interface Sky { group: THREE.Group; draw(dt: number): void; begin(game: Game): Extra; end(): void }
export function sky(): Sky {
  const group = new THREE.Group(), shape = kiteShape(0xffffff), paper = new THREE.MeshStandardNodeMaterial({ roughness: .85, side: THREE.DoubleSide, vertexColors: true }), falling = new THREE.InstancedMesh(shape, paper, COUNT), rising = new THREE.InstancedMesh(shape, paper, RISES); /* (the evening shines through paper: seen from below they were brown) */ paper.emissiveNode = vertexColor(0).rgb.mul(vec3(.2, .11, .07)); group.name = 'the kites over the yard'; group.add(falling, rising);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), one = new THREE.Vector3(), colour = new THREE.Color(), /** the round in which he caught it */ caught = new Array<number>(COUNT).fill(-1); let t = 7;
  for (const all of [falling, rising]) { all.frustumCulled = false; for (let i = 0; i < all.count; i++) all.setColorAt(i, colour.setHex(COLOURS[(i + (all === rising ? 1 : 0)) % COLOURS.length]!)); }
  const round = (i: number): number => Math.floor((t - i * ROUND / COUNT) / ROUND), put = (all: THREE.InstancedMesh, i: number, at: V, size: number): void => { all.setMatrixAt(i, m.compose(p.set(...at), q, one.setScalar(size))); };
  return {
    group,
    draw(dt) {
      t += dt;
      for (let i = 0; i < COUNT; i++) {
        const k = fallen(i, t), gone = k === null || caught[i] === round(i); if (gone) { put(falling, i, [0, -50, 0], 0); continue; } const r = Math.max(0, 1 - k), [x, y, z] = fall(i, k), [nx, , nz] = fall(i, Math.min(1, k + .01));
        // (it flies on its belly, leans into the turn, and lies flat at last)
        const yaw = r > 0 ? Math.atan2(nx - x, nz - z) : i * 1.7, flat = -Math.PI / 2; q.setFromEuler(e.set(flat + Math.sin(t * 2.3 + i) * .34 * Math.min(1, r * 5), yaw, Math.sin(t * 1.7 + i * 2) * .5 * Math.min(1, r * 5), 'YXZ')); put(falling, i, [x, y, z], .86 * Math.min(1, k * 9));
      }
      for (let i = 0; i < RISES; i++) { const [x, y, z, k] = risen(i, t); q.setFromEuler(e.set(-.75 + Math.sin(t * 1.9 + i) * .14, 1.05 + Math.sin(t * .7 + i) * .3 - .8, Math.sin(t * 1.3 + i * 2) * .22, 'YXZ')); put(rising, i, [x, y, z], .95 * Math.min(1, k * 14, (1 - k) * 9)); }
      falling.instanceMatrix.needsUpdate = rising.instanceMatrix.needsUpdate = true;
    },
    begin: (game) => ({
      tick() { const { pos } = game.hero; for (let i = 0; i < COUNT; i++) { const k = fallen(i, t); if (k === null || k < .5 || k >= 1 || caught[i] === round(i)) continue; const [x, y, z] = fall(i, k); if (Math.hypot(x - pos.x, z - pos.z) < 1.35 && y > pos.y - .3 && y < pos.y + 2.6) { caught[i] = round(i); game.sound('cloth', pos); } } },
      stop() { /* nothing of it stays */ },
    }),
    end() { shape.dispose(); paper.dispose(); falling.dispose(); rising.dispose(); },
  };
}
