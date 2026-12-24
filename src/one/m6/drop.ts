// C7 for as long as its film is not there (`film` in index.ts): the roof drops half a metre under the two of them, the crack opens with a lit room under it,
// she sends him in, and it tips. The roof itself stands: whoever is not on it, the lens and the city, goes up by as much as it drops, which looks the same.
import * as THREE from 'three/webgpu';
import type { Beat, Lens, Playing } from '../../../pages/one/types';
import { clamp } from '../../core/rng';
import type { Vec } from '../../core/hook';
import { idleState, type HeroState } from '../../hero/state';
import { Puffs } from '../../look/fx';
import { shot } from '../standing';
import { cartThings, painted } from '../../look/terrace/furnish';

/** where they stand; the crack runs behind them (roof.ts, `line`) */
const TAO: Vec = { x: -0.5, y: 0, z: 4.3 }, ZHEN: Vec = { x: 2.2, y: 0, z: 3.7 };
/** the dust out of the crack: half as bright as other dust */ const HAZE = [0.25, 0.225, 0.19] as const;
/** when (s): the first drop, high over it, the crack opens, she speaks, he slides, black, the end; and how far it drops (m) */
const AT = { drops: 1.1, high: 3, opens: 3.5, speaks: 6.2, slides: 9.2, black: 11.4, over: 12.2 } as const, DEEP = 0.5;
/** where the crack is, 0 to 1 from corner to corner */
export const crackAt = (u: number): Vec => ({ x: -11.6 + 23.2 * u, y: 0, z: 7 - 9.5 * u + Math.sin(u * 44 * 12.9) * 0.28 });
/** the crack as a strip on the roof, `wide` times as wide as it is at first */
export function crack(wide = 1, colour = 0x050403, up = 0.012): THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicNodeMaterial> {
  const pts: number[] = [], idx: number[] = [], n = 44; for (let i = 0; i <= n; i++) { const { x, z } = crackAt(i / n), w = wide * (0.05 + 0.09 * Math.abs(Math.sin(i * 7.3))); pts.push(x, up, z - w, x, up, z + w); }
  for (let i = 0; i < n; i++) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshBasicNodeMaterial({ color: colour, side: THREE.DoubleSide }));
}

/** what is seen in it when it is open: rooms, some with a lamp on, some dark, with the ends of the walls between them */
function rooms(wide: number): { mesh: THREE.Mesh; on(k: number): void } {
  const g = new THREE.BufferGeometry(), pts: number[] = [], own: number[] = [], n = 132; let seed = 5; const dice = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647, lamps = Array.from({ length: 14 }, () => (dice() < 0.3 ? 0.06 : 0.35 + 0.65 * dice()));
  const half = (u: number): number => { const i = u * 44, a = Math.floor(i), f = i - a, w = (k: number): number => 0.05 + 0.09 * Math.abs(Math.sin(k * 7.3)); return wide * (w(a) * (1 - f) + w(a + 1) * f); }, line = (u: number): Vec => { const i = u * 44, a = Math.floor(i), p = crackAt(a / 44), q = crackAt(Math.min(1, (a + 1) / 44)), f = i - a; return { x: p.x + (q.x - p.x) * f, y: 0, z: p.z + (q.z - p.z) * f }; };
  const put = (u: number, side: number, bright: number): void => { const p = line(u); pts.push(p.x, 0.016, p.z + side * half(u)); own.push(bright, bright * (0.42 + 0.1 * bright), bright * 0.13); };
  for (let k = 0; k < n; k++) {
    const u0 = k / n, u1 = (k + 1) / n, r = (u0 * lamps.length) % 1, lamp = lamps[Math.floor(u0 * lamps.length)] * (r < 0.1 ? 0.03 : 0.3 + 0.7 * Math.exp(-(((r - 0.55) / 0.22) ** 2)));
    // (the near lip shades it: dark at the front, lit against the far wall)
    for (const [u, side, b] of [[u0, -1, 1], [u0, 1, 0.12], [u1, -1, 1], [u0, 1, 0.12], [u1, 1, 0.12], [u1, -1, 1]] as const) put(u, side, lamp * b);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(own, 3)); const mat = new THREE.MeshBasicNodeMaterial({ vertexColors: true, side: THREE.DoubleSide }), mesh = new THREE.Mesh(g, mat);
  return { mesh, on(k) { mesh.visible = k > 0; mat.color.setScalar(2.8 * k); } };
}

export const c7: Beat = ({ game }) => {
  let t = 0, over = false, gone = false, hush: (() => void) | null = null; const was = game.armed, own = new THREE.Group(), puffs = new Puffs(400), dark = [crack(), crack(4.6)], lit = rooms(3.4), done = new Set<string>();
  const once = (what: string, from: number, f: () => void): void => { if (t >= from && !done.has(what)) { done.add(what); f(); } };
  const him: HeroState = { ...idleState(), pos: { ...TAO }, facing: Math.atan2(ZHEN.x - TAO.x, ZHEN.z - TAO.z), armed: true }, her: HeroState = { ...idleState(), pos: { ...ZHEN }, facing: him.facing + Math.PI, armed: true, tied: true };
  game.put({ at: { ...TAO, y: 0.03 }, facing: him.facing }); game.armed = true; if (game.zhen) game.scene.add(game.zhen.group); own.add(puffs.mesh, ...dark, lit.mesh); game.scene.add(own); dark[1].visible = false; lit.on(0);
  if (painted()) { const cart = new THREE.Group(); cart.position.set(-3, 0, 3.4); cart.rotation.z = -0.1; own.add(cart); void cartThings().then((c) => { if (!gone) cart.add(...c.cart); }).catch((e: unknown) => console.warn('the cart does not come:', e)); }
  // (many, wide and thin, from under the edge of it: a few dense ones lay on the roof like cushions, and the low sun is full on them)
  const pours = (n: number, size: number): void => { for (let i = 0; i < 3 * n; i++) puffs.dust({ ...crackAt(0.28 + 0.5 * Math.random()), y: -0.5 }, 1, 2 * size * (0.6 + 0.8 * Math.random()), HAZE, 0.07, 1.3); };
  /** how far the roof has gone (m), at once and with a jolt; and how far they still hang over it */
  const fell = (from: number): number => { const s = t - from; return s <= 0 ? 0 : Math.min(DEEP, 0.5 * 9.8 * s * s); }, hang = (from: number): number => { const s = t - from - 0.1; return s <= 0 || s > 0.32 ? 0 : 0.2 * Math.sin((Math.PI * s) / 0.32); };
  const shake = (from: number, k: number): number => { const s = t - from; return s < 0 ? 0 : k * Math.exp(-3.2 * s) * Math.sin(s * 47); };
  return {
    hands: 'none', get black() { return t > AT.black ? true as const : undefined; }, skip() { over = true; },
    tick(dt) {
      if (over) return 'done'; t += dt;
      once('drops', AT.drops, () => { game.sound('block_fall', { x: 0, y: 0, z: 0 }); game.sound('wall_crack', TAO); }); once('opens', AT.opens, () => { game.sound('groan', crackAt(0.5)); game.sound('wall_crack', crackAt(0.6)); });
      once('says', AT.speaks + 0.4, () => { hush = game.says('m6/roof-drops.inside'); }); once('slides', AT.slides, () => { game.sound('block_fall', { x: 0, y: 0, z: 0 }); });
      return t > AT.over ? 'done' : 'on';
    },
    draw(dt) {
      const opens = clamp((t - AT.opens) / 1.6, 0, 1); dark[1].visible = opens > 0; lit.on(opens);
      if (t > AT.drops && t < AT.drops + 0.5) pours(7, 1.8); else if (t > AT.opens) pours(1, 1.7); puffs.begin(dt); puffs.end();
      const up = hang(AT.drops) + hang(AT.opens); for (const s of [him, her]) { s.grounded = up < 0.02; s.vel = { x: 0, y: up > 0.02 ? -1.5 : 0, z: 0 }; }
      her.pos.y = up; her.lookAt = t > AT.speaks + 1.7 || (t > AT.high && t < AT.speaks) ? { ...crackAt(0.55), y: -1 } : { ...TAO, y: 1.6 }; her.speak = t > AT.speaks + 0.4 && t < AT.speaks + 1.6 ? 1 : 0; game.zhen?.update(dt, her);
    },
    body() {
      him.pos.y = hang(AT.drops) + hang(AT.opens); him.lookAt = t < AT.speaks ? { ...ZHEN, y: 1.5 } : { ...crackAt(0.55), y: -1 };
      // (the roof tips under him: he goes down it, weight back)
      const s = Math.max(0, t - AT.slides); him.teeter = s > 0; if (s > 0) { him.facing = Math.PI + 0.35; him.pos.z = TAO.z - 0.55 * s * s; him.pos.x = TAO.x + 0.15 * s; } return him;
    },
    lens: (): Lens => {
      const { aspect } = game.camera, y = fell(AT.drops), j = shake(AT.drops, 0.07) + shake(AT.opens, 0.05);
      // (upright: past his shoulder, with her behind him; and her face over the caption)
      if (t < AT.high && aspect < 1) return shot({ x: -2, y: 1.15 + y + j, z: 7 }, { x: 0.35, y: 1 + y * 0.4 + j, z: 4 }, 36, aspect);
      if (t < AT.high) return shot({ x: 0.95, y: 0.7 + y + j, z: 7.1 }, { x: 0.85, y: 0.98 + y * 0.4 + j, z: 4 }, 60, aspect);
      if (t < AT.speaks) { const s = t - AT.high; return { ...shot({ x: -2.6 + 0.2 * s, y: 6.6 + 0.25 * s + j, z: 9.6 }, { x: 0.9, y: 0.2, z: 2.6 }, 46, aspect), roll: 0.05 * clamp((t - AT.opens) / 1.6, 0, 1) }; }
      if (t < AT.slides) return { ...shot({ x: 0.55, y: 1.5 + j, z: 4.45 }, { x: ZHEN.x, y: aspect < 1 ? 1.12 : 1.44, z: ZHEN.z }, 34, aspect), roll: 0.05 };
      const s = t - AT.slides, z = him.pos.z; return { ...shot({ x: him.pos.x + 0.75, y: 1.75 + 0.1 * s + shake(AT.slides, 0.06), z: z + 3.1 }, { x: him.pos.x + 0.2, y: 0.85 - 0.25 * s, z: z - 1.5 }, 52, aspect), roll: 0.05 + 0.1 * s };
    },
    stop() { gone = true; hush?.(); game.armed = was; own.removeFromParent(); game.zhen?.group.removeFromParent(); },
  } satisfies Playing;
};
