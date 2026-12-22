// C1, the valley: the first twelve seconds of the game (missions/m01-m05.md). The bucket for the knives goes down the packed car to a long
// thing in cloth; out of the window and back, until the car is a bead on a wire over the city; and in again, to rest behind his shoulder.
//
// It is no scene of the scene player: nobody speaks and nobody acts but Ho, who walks. The people are the cabin's own (src/one/cabin.ts), who
// stay for the talk after it, and the lens ends where the talk's first picture is, so nothing jumps.
import * as THREE from 'three/webgpu';
import type { Beat, Lens } from '../../pages/one/types';
import type { Vec } from '../core/hook';
import { cabinOf, wrap } from '../one/cabin';
import { readies } from './ready';
import { shot } from '../one/standing';

/** s: out of the window, in again, over */
export const T1 = { out: 4, in: 9, end: 12 } as const;
/** where on that clock it begins: the bucket alone is not worth more than three seconds */
const BEGINS = 0.5;
/** Ho's way with the bucket (m along the car), and how fast. It begins clear of the people by the doors: the lens goes behind him, and would stand in somebody's coat */
const FROM = -0.45, TO = 1.9, WALK = 0.86;
/** what people put into it, and when it lands (s) */
const KNIVES = [{ t: 0.95, what: 'cleaver', x: 0.02, z: 0.03 }, { t: 1.65, what: 'scissors', x: -0.05, z: -0.03 }, { t: 2.35, what: 'knife', x: 0.05, z: -0.05 }] as const;
const FALLS = 0.3, REAL = 380;
const ease = (k: number): number => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
const mix = (a: Vec, b: Vec, k: number): Vec => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k });

interface Key { t: number; eye: Vec; at: Vec; fov: number }
const v = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** Out through the window beside his seat, between the ropes of the two lines and up over them, back against the way it goes: the city lies ahead */
const OUT: readonly Key[] = [
  { t: 4, eye: v(0.98, 1.42, 1.0), at: v(0.02, 1.2, 3.4), fov: 46 }, { t: 4.7, eye: v(2.05, 1.6, 2.02), at: v(0, 1.25, 3.3), fov: 48 }, { t: 5.2, eye: v(4.6, 1.9, 0.9), at: v(0, 1.3, 2.8), fov: 50 },
  { t: 6, eye: v(9.5, 7.6, -9), at: v(0, 1.6, 2), fov: 50 }, { t: 7.2, eye: v(10.5, 22, -34), at: v(0, 0, 8), fov: 50 }, { t: 9.2, eye: v(9, 42, -76), at: v(-2, -9, 30), fov: 50 },
];
/** in again by the same window, behind his back; and the last is the first picture of the talk */
const IN: readonly Key[] = [{ t: 9, eye: v(5.4, 2.15, 6.3), at: v(0, 1.45, 3.2), fov: 50 }, { t: 9.9, eye: v(2.7, 1.8, 5), at: v(0, 1.3, 2.6), fov: 50 }, { t: 11.2, eye: v(0.95, 1.7, 4.25), at: v(0.05, 0.92, 1.9), fov: 50 }, { t: 12, eye: v(0.95, 1.7, 4.25), at: v(0.05, 0.92, 1.9), fov: 50 }];

/** through the keys without a corner in it (a Hermite curve, its slopes those of the neighbours) */
function along(keys: readonly Key[], t: number): Key {
  const n = keys.length, last = keys.findIndex((_, j) => j < n - 1 && t < keys[j + 1].t), i = last < 0 ? n - 2 : last, a = keys[i], b = keys[i + 1], d = b.t - a.t, k = Math.min(1, Math.max(0, (t - a.t) / d));
  const slope = (j: number, f: (k: Key) => number): number => j === 0 || j === n - 1 ? 0 : (f(keys[j + 1]) - f(keys[j - 1])) / (keys[j + 1].t - keys[j - 1].t);
  const on = (f: (k: Key) => number): number => { const k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * f(a) + (k3 - 2 * k2 + k) * d * slope(i, f) + (-2 * k3 + 3 * k2) * f(b) + (k3 - k2) * d * slope(i + 1, f); };
  return { t, eye: v(on((q) => q.eye.x), on((q) => q.eye.y), on((q) => q.eye.z)), at: v(on((q) => q.at.x), on((q) => q.at.y), on((q) => q.at.z)), fov: on((q) => q.fov) };
}

/** a kitchen's cleaver, a pair of scissors, a knife: point down, their middle at 0 */
function blade(what: (typeof KNIVES)[number]['what'], glint: THREE.Material): THREE.Group {
  const g = new THREE.Group(), steel = new THREE.MeshStandardNodeMaterial({ color: 0xd2d8dc, roughness: 0.26, metalness: 0.45 }), wood = new THREE.MeshStandardNodeMaterial({ color: 0x3b2314, roughness: 0.7 }), red = new THREE.MeshStandardNodeMaterial({ color: 0x8e1d18, roughness: 0.5 });
  const put = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, turn = 0): void => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, 0); q.rotation.z = turn; q.castShadow = true; g.add(q); };
  if (what === 'cleaver') { put(new THREE.BoxGeometry(0.085, 0.17, 0.004), steel, 0, -0.06); put(new THREE.BoxGeometry(0.004, 0.165, 0.0055), glint, -0.041, -0.06); put(new THREE.CylinderGeometry(0.012, 0.014, 0.115, 12), wood, 0.012, 0.08); }
  else if (what === 'knife') { put(new THREE.BoxGeometry(0.03, 0.17, 0.003), steel, 0, -0.06); put(new THREE.BoxGeometry(0.003, 0.165, 0.0045), glint, -0.0135, -0.06); put(new THREE.CylinderGeometry(0.01, 0.012, 0.11, 12), wood, 0, 0.08); }
  else for (const e of [-1, 1]) { put(new THREE.BoxGeometry(0.014, 0.13, 0.003), steel, e * 0.007, -0.05, e * 0.09); put(new THREE.BoxGeometry(0.0025, 0.12, 0.0045), glint, e * 0.0125, -0.05, e * 0.09); const r = new THREE.TorusGeometry(0.024, 0.006, 8, 20); r.scale(0.85, 1.25, 1); put(r, red, e * 0.026, 0.05); }
  return g;
}

export const c1: Beat = async ({ game }) => {
  const cabin = await cabinOf(game), { ho } = cabin, { drift } = game; game.put('seat'); wrap(game);
  ho.put(0, FROM, 0);
  const boy = ho.body, pail = new THREE.Vector3(), drops = KNIVES.map((k) => { const glint = new THREE.MeshBasicNodeMaterial({ color: 0x000000 }), g = blade(k.what, glint); g.traverse((o) => { o.frustumCulled = false; }); game.scene.add(g); return { ...k, g, glint, rang: false }; });
  // (ahead lies the drawn city, down to the market: this film is the only place where one sees the whole way)
  // (and it begins between two pylons, so that none stands before the car as the lens looks back at it)
  const end = drift.end; drift.gone = Math.ceil(drift.gone / 60) * 60 + 14; drift.end = drift.gone + REAL;
  // (what comes into the picture for the first time comes late, by as long as its shader takes: so all of them are drawn from the start)
  const drawn: THREE.Object3D[] = []; for (const g of [game.him.group, ...cabin.all.map((s) => s.body.group)]) g.traverse((o) => { if (o.frustumCulled) { drawn.push(o); o.frustumCulled = false; } });
  let t = BEGINS as number, over = false, back = false;
  const leave = (): void => { if (over) return; over = true; void readies(game).catch(() => undefined); for (const o of drawn) o.frustumCulled = true; if (!back) drift.end = end; for (const d of drops) d.g.removeFromParent(); };
  return {
    hands: 'none',
    tick(dt) {
      if (over) return 'done';
      if (t === BEGINS) ho.goes(0, TO, 0, WALK); t += dt;
      for (const d of drops) if (!d.rang && t >= d.t) { d.rang = true; game.sound('bucket', { ...ho.pos, y: 0.9 }); }
      if (!back && t >= T1.in) { back = true; drift.end = end; }
      if (t >= T1.end) { leave(); return 'done'; }
      return 'on';
    },
    draw() {
      if (over) return;
      boy.sockets.gripL.getWorldPosition(pail); const rim = pail.y - 0.175 * boy.body.s;
      for (const d of drops) {
        const n = t - d.t, fall = Math.max(0, -n), y = rim + 0.02 + (fall > 0 ? 4.9 * (fall + 0.12) ** 2 - 0.07 : 0);
        // (the lamp over them runs down the edge as it falls, and once more as it comes to rest)
        const flash = Math.exp(-(((n + 0.08) / 0.09) ** 2)) * 2.6 + Math.exp(-(((n - 0.34) / 0.1) ** 2)) * 1.5; d.glint.color.setRGB(0.28 + flash, 0.25 + flash * 0.9, 0.2 + flash * 0.72);
        d.g.visible = t < T1.out + 1; d.g.position.set(pail.x + d.x, n < -FALLS ? -3 : y, pail.z + d.z);
        d.g.rotation.set(d.z * 4, d.x * 30 + fall * 3, d.x * -5 + fall * 2.4 + (n > 0 ? Math.sin(n * 40) * 0.12 * Math.exp(-n * 9) : 0));
      }
    },
    lens(): Lens {
      let k: Key;
      if (t >= T1.in) k = along(IN, t); else if (t >= T1.out) k = along(OUT, t);
      else {
        // over the bucket, going with it; and as Ho stops the lens looks up, at what lies across the way
        const u = ease((t - 2.2) / 1.8), p = pail.lengthSq() ? pail : v(0.3, 0.8, FROM), eye = v(p.x + 0.34, p.y + 0.42, p.z - 0.4), at = v(p.x, p.y - 0.2, p.z + 0.06);
        k = { t, eye: mix(eye, OUT[0].eye, u), at: mix(at, OUT[0].at, u), fov: 42 + 4 * u };
      }
      return { ...shot(k.eye, k.at, k.fov, game.camera.aspect), near: 0.05 };
    },
    skip() { ho.put(0, TO, 0); leave(); }, stop() { leave(); },
  };
};
