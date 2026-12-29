// Nobody stands between the lens and whoever is looked at: what people, their things and the street's furniture put in that
// way goes out in a fine grain. A person and anything they carry use the same amount of grain. Walls are not
// asked: the camera keeps clear of those by itself (actors/camera.ts).
// And one rule for all people drawn, wherever they come from (`beforeLens`, once a picture): whoever stands in the lens goes out, and under his own
// lens whoever takes more than a quarter of the picture before him. The crowd's shader and the finished bodies (`fadeBodies`) go by one sum.
import * as THREE from 'three/webgpu';
import { abs, attribute, clamp, dot, float, fract, length, max, min, mix, positionWorld, screenCoordinate, smoothstep, step, uniform, vec2, vec3 } from 'three/tsl';
import type { Vec } from '../core/hook';

/** how wide the way is, and over how much more it closes (m); how far before whoever is looked at it ends; how little height counts (who is in the way goes from hat to shoe: half of somebody is worse than nobody) */
const WIDE = 0.42, SOFT = 0.3, SHORT = 0.75, FLAT = 0.2;
const eye: any = uniform(new THREE.Vector3()), to: any = uniform(new THREE.Vector3(0, -1, 0)), least: any = uniform(0);
/** m from the lens at which somebody is gone, and over how much more they come back; the share of the picture somebody may take before him, and where it begins to show; half as wide and as high as they are taken to be, and how far before him it ends (m) */
export const LENS = { gone: 0.6, soft: 0.35, share: 0.27, from: 0.19, wide: 0.27, high: 0.88, short: 0.7, talks: 0.35 } as const;
const seen = { eye: new THREE.Vector3(0, -1e6, 0), ahead: new THREE.Vector3(0, 0, -1), right: new THREE.Vector3(1, 0, 0), up: new THREE.Vector3(0, 1, 0), /** the half picture's width and height a metre before the lens, and how deep he stands in it; 0: nobody is asked about their share */ size: new THREE.Vector3(1, 1, 0), talks: new THREE.Vector3(0, -1e6, 0), /** where he stands, and whether anybody is asked if they hide him */ him: new THREE.Vector3(), asks: false };
const at_: any = { eye: uniform(seen.eye), ahead: uniform(seen.ahead), right: uniform(seen.right), up: uniform(seen.up), size: uniform(seen.size), talks: uniform(seen.talks) };
/** Once a picture, when the lens stands. `him`: where he stands, while the lens is his own; null in a scene, whose lens has its places from whoever made it: there only those go out who stand in the lens itself. `talks`: whom he talks to; never goes out */
export function beforeLens(camera: THREE.PerspectiveCamera, him: Vec | null): void {
  const m = camera.matrixWorld, e = camera.projectionMatrix.elements; seen.eye.setFromMatrixPosition(m); seen.right.setFromMatrixColumn(m, 0); seen.up.setFromMatrixColumn(m, 1); seen.ahead.setFromMatrixColumn(m, 2).negate();
  seen.asks = !!him; if (him) seen.him.set(him.x, him.y, him.z);
  seen.size.set(1 / e[0], 1 / e[5], him ? Math.max(0, _v.set(him.x, him.y + 1, him.z).sub(seen.eye).dot(seen.ahead)) : 0);
}
export function talksTo(who: Vec | null): void { if (who) seen.talks.set(who.x, who.y, who.z); else seen.talks.set(0, -1e6, 0); }
const _v = new THREE.Vector3(), soft = (a: number, b: number, x: number): number => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
/** what stays of somebody whose feet are there, 0 to 1: the same sum as the shader's */
export function staysOf(feet: Vec): number {
  if (Math.hypot(feet.x - seen.talks.x, feet.z - seen.talks.z) < LENS.talks && Math.abs(feet.y - seen.talks.y) < 1) return 1;
  const v = _v.set(feet.x, feet.y + 1, feet.z).sub(seen.eye), off = Math.max(Math.hypot(v.x, v.z), Math.abs(v.y) - 0.6), d = v.dot(seen.ahead), deep = Math.max(0.15, d), { x: w, y: h, z: his } = seen.size, part = (c: number, r: number): number => (Math.min(1, Math.max(-1, c + r)) - Math.min(1, Math.max(-1, c - r))) / 2;
  const share = part(v.dot(seen.right) / (deep * w), LENS.wide / (deep * w)) * part(v.dot(seen.up) / (deep * h), LENS.high / (deep * h)), asked = d > 0 ? 1 - soft(his - LENS.short, his - LENS.short + 0.3, d) : 0;
  return Math.min(soft(LENS.gone, LENS.gone + LENS.soft, off), 1 - soft(LENS.from, LENS.share, share) * asked);
}
/** Whoever fights him has to be seen, and so has he: on an upright phone one back is enough to hide him. So a fighter goes out only if he covers him, and never more than `most` of him. `half`: the hero's half width; `wide`, `high`: a fighter's; `edge`: over so much of a step to the side it comes (m) */
export const COVERS = { most: 0.62, half: 0.22, wide: 0.35, high: 1.75, edge: 0.25, nearer: 0.45, looks: [0.5, 1.1, 1.65] } as const;
/** 0 to 1: how much of the hero a fighter hides whose feet are there */
export function covers(feet: Vec): number {
  const { eye: e, him, asks } = seen; if (!asks) return 0; const wx = him.x - e.x, wz = him.z - e.z, l = Math.hypot(wx, wz); if (l < 0.3) return 0;
  const along = ((feet.x - e.x) * wx + (feet.z - e.z) * wz) / l; if (along < 0 || along > l - COVERS.nearer) return 0;
  const t = along / l, aside = Math.abs((feet.x - e.x) * wz - (feet.z - e.z) * wx) / l, near = soft(0, COVERS.edge, COVERS.wide + COVERS.half * t - aside); if (!near) return 0;
  return near * COVERS.looks.reduce((n, up) => { const y = e.y + (him.y + up - e.y) * t - feet.y; return n + soft(-0.2, 0, y) * (1 - soft(COVERS.high - 0.2, COVERS.high + 0.1, y)); }, 0) / COVERS.looks.length;
}
const part = (c: any, r: any): any => clamp(c.add(r), -1, 1).sub(clamp(c.sub(r), -1, 1)).mul(0.5);
/** `at`: a metre over their feet */
function staysHere(at: any): any {
  const v = at.sub(at_.eye), off = max(length(v.xz), abs(v.y).sub(0.6)), d = dot(v, at_.ahead), deep = max(d, 0.15), w = deep.mul(at_.size.x), h = deep.mul(at_.size.y), end = at_.size.z.sub(LENS.short);
  const share = part(dot(v, at_.right).div(w), float(LENS.wide).div(w)).mul(part(dot(v, at_.up).div(h), float(LENS.high).div(h))), asked = smoothstep(end, end.add(0.3), d).oneMinus().mul(step(0, d));
  const keep = min(smoothstep(LENS.gone, LENS.gone + LENS.soft, off), smoothstep(LENS.from, LENS.share, share).mul(asked).oneMinus());
  return max(keep, step(length(at.xz.sub(at_.talks.xz)), LENS.talks).mul(step(abs(at.y.sub(1).sub(at_.talks.y)), 1)));
}

/** Finished bodies (hero/hero.ts: his friends, whoever talks, foes): each has its own dots (`userData.gone`). `never`: his own body; `fights`: where those stand who still fight him: they thin out only as far as they hide him (covers) */
export function fadeBodies(scene: THREE.Object3D, never: THREE.Object3D, fights: readonly Vec[]): void {
  for (const o of scene.children) {
    if (o === never || !o.visible) continue; let own = bodies.get(o); if (own === undefined || (own === null && o.children.length && !asked.has(o))) { own = (o.children.find((c) => c.name === 'skin' && c.userData.gone)?.userData.gone as Gone | undefined) ?? null; bodies.set(o, own); if (o.children.length) asked.add(o); }
    if (!own) continue; const p = o.position, his = fights.some((f) => Math.hypot(f.x - p.x, f.z - p.z) < 0.4 && Math.abs(f.y - p.y) < 1), k = his ? COVERS.most * Math.min(1, 1.5 * covers(p)) : 1 - staysOf(p); if (k === 0 && own.value === 0) continue;
    own.value = k;
    // (what they carry has no dots of its own, nor have the shades of their eyes: it goes when the half of them has gone)
    o.traverse((c) => { if (!(c as THREE.Mesh).isMesh || (c.userData.gone && c.name !== 'eyeShade')) return; const off = k > (c.name === 'eyeShade' ? 0.02 : /* (a fighter's blade always shows: it says what comes) */ his ? 1 : 0.5); if (off && c.visible) { c.visible = false; hidden.add(c); } else if (!off && hidden.delete(c)) c.visible = true; });
  }
}
interface Gone { value: number }
const bodies = new WeakMap<THREE.Object3D, Gone | null>(), asked = new WeakSet<THREE.Object3D>(), hidden = new WeakSet<THREE.Object3D>();

type Cover = 'surface' | 'body' | 'figure';
const masks: Partial<Record<Cover, any>> = {};
// Most props sit directly in the person's group. A hat on a head bone,
// or a tool on a worktop, must follow the same fade as the body.
const carriers = new WeakMap<THREE.Object3D, THREE.Vector3>();
export function carriedBy(prop: THREE.Object3D, carrier: THREE.Object3D): void { carriers.set(prop, carrier.position); }
const origin = new THREE.Vector3();
const feet = uniform(origin).onObjectUpdate(({ object }) => (object && carriers.get(object)) ?? object?.parent?.position ?? origin);

/** what stays of a point, 0 to 1: the same sum as the shader's */
export function stays(p: Vec, a: Vec, b: Vec, rest = 0): number {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, long = Math.max(.01, Math.hypot(dx, dy, dz)), end = Math.max(0, long - SHORT), x = p.x - a.x, y = p.y - a.y, z = p.z - a.z;
  const t = Math.min(end, Math.max(0, (x * dx + y * dy + z * dz) / long)) / long, off = Math.hypot(x - dx * t, (y - dy * t) * FLAT, z - dz * t), k = Math.min(1, Math.max(0, (off - WIDE) / SOFT));
  return rest + (1 - rest) * k * k * (3 - 2 * k);
}
/** A hand prop in an opaque scenery batch has no grain mask. Show it while the
 * majority of its holder remains, using the two tests of the body shader. */
export function handsShown(feet: Vec): boolean {
  return staysOf(feet) >= .5 && stays(_v.set(feet.x, feet.y + 1, feet.z), eye.value, to.value, least.value) >= .5;
}
/** Furniture clears at each surface. People clear about their waist, right out to a ladle or the edge of a hat. */
export function givesWay<T extends THREE.Material>(m: T, cover: Cover = 'surface'): T {
  if (!masks[cover]) {
    const root: any = cover === 'body' ? feet : (attribute('iAt', 'vec4') as any).xyz;
    const at = cover === 'surface' ? positionWorld : root.add(vec3(0, 1, 0));
    const d = to.sub(eye), long = length(d).max(0.01), v = at.sub(eye), t = clamp(dot(v, d).div(long), 0, long.sub(SHORT).max(0)).div(long), off = length(v.sub(d.mul(t)).mul(vec3(1, FLAT, 1)));
    const way = mix(least, float(1), smoothstep(WIDE, WIDE + SOFT, off)), keep = cover === 'surface' ? way : min(way, staysHere(at)), grain = fract(float(52.9829189).mul(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715)))));
    masks[cover] = keep.greaterThan(grain.mul(0.98).add(0.005));
  }
  (m as any).maskNode = masks[cover];
  return m;
}
/** Once a frame, before anything is drawn. `rest`: so much of them stays however much they are in the way (a foe has to be seen) */
export function clearWay(a: Vec, b: Vec, rest = 0): void { eye.value.set(a.x, a.y, a.z); to.value.set(b.x, b.y, b.z); least.value = rest; }
