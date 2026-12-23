// What is seen through the storm grating over the second fork: the whole big shaft, four hundred metres of it, on its evening. Lit windows, bridges, neon, and very
// small, going up, a lift full of people who wave. It is a picture and no place: nobody ever stands there, so it has no solids, no lamps and no shadows.
import * as THREE from 'three/webgpu';
import type { Extra } from '../../../pages/one/types';
import { ROOMS, TOP } from '../../drains/ground';
import { dice } from '../../look/stand/street';

/** the grating: its middle and half its width; how thick the rock is over it, how wide the big shaft and how high (m) */
export const GRATING = { x: 8, z: 51, half: 1.8, y: TOP + 5, rock: 1.2, wide: 34, high: 400 } as const;
export const ABOVE = 'the big shaft over the grating';
/** the lift: how high over the rock it is when he looks up, m/s, and how many are in it */
const LIFT = { from: 30, pace: 4.2, at: [-7, -9], wave: 9 } as const;
type Box = readonly [min: readonly [number, number, number], max: readonly [number, number, number]];
/** a block with the grating's hole cut out of it, as the blocks that are left. The rock over the second fork is thin: right over it the big shaft begins */
export function round([a, top]: Box): Box[] {
  const { hub } = ROOMS, thin = Math.abs(a[1] - GRATING.y) < 0.01 && a[0] >= hub.x0 - 0.01 && top[0] <= hub.x1 + 0.01 && a[2] >= hub.z0 - 0.01 && top[2] <= hub.z1 + 0.01, b = thin ? ([top[0], GRATING.y + GRATING.rock, top[2]] as const) : top;
  const { x, z, half } = GRATING, x0 = x - half, x1 = x + half, z0 = z - half, z1 = z + half; if (a[1] < GRATING.y - 0.01 || b[0] <= x0 || a[0] >= x1 || b[2] <= z0 || a[2] >= z1) return [[a, b]];
  const left = Math.max(a[0], x0), right = Math.min(b[0], x1), out: Box[] = [];
  if (a[0] < x0) out.push([a, [x0, b[1], b[2]]]); if (b[0] > x1) out.push([[x1, a[1], a[2]], b]); if (a[2] < z0) out.push([[left, a[1], a[2]], [right, b[1], z0]]); if (b[2] > z1) out.push([[left, a[1], z1], [right, b[1], b[2]]]); return out;
}

export class Above implements Extra {
  readonly group = new THREE.Group(); private readonly lift = new THREE.Group(); private readonly arms: THREE.InstancedMesh; private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly at = new THREE.Vector3(); private t = 0; private readonly who: { x: number; z: number; s: number }[] = [];
  constructor() {
    const { x, z, y, rock, wide, high } = GRATING, r = dice(1190), g = this.group, foot = y + rock, half = wide / 2, m = this.m, tint = new THREE.Color(); g.name = ABOVE; g.userData.above = this; g.position.set(x, foot, z); g.visible = false;
    const plain = (o: THREE.MeshBasicNodeMaterialParameters = {}): THREE.MeshBasicNodeMaterial => { const p = new THREE.MeshBasicNodeMaterial(o); p.fog = false; return p; };
    /** many boxes of one kind in one draw: middle, size, colour */
    const many = (all: readonly (readonly [THREE.Vector3Tuple, THREE.Vector3Tuple, THREE.Vector3Tuple])[]): void => { const o = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), plain(), all.length); o.frustumCulled = false; all.forEach(([at, size, c], i) => { o.setMatrixAt(i, m.makeScale(...size).setPosition(...at)); o.setColorAt(i, tint.setRGB(...c)); }); g.add(o); };
    // the walls take the evening's blue from above, and go black toward the foot
    const walls = new THREE.BoxGeometry(wide, high, wide, 1, 12, 1).translate(0, high / 2, 0), p = walls.attributes.position!, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = (p.getY(i) / high) ** 1.6; c.set([0.010 + 0.10 * k, 0.014 + 0.11 * k, 0.022 + 0.19 * k], i * 3); } walls.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.add(new THREE.Mesh(walls, plain({ vertexColors: true, side: THREE.BackSide }))); const sky = new THREE.Mesh(new THREE.PlaneGeometry(wide, wide).rotateX(Math.PI / 2), plain({ color: new THREE.Color(0.36, 0.34, 0.62) })); sky.position.y = high - 0.5; g.add(sky);
    /** a spot on one of the four walls: `u` along it, `h` up it, `out` from it */
    const on = (side: number, u: number, h: number, out: number): THREE.Vector3Tuple => (side < 2 ? [(side ? 1 : -1) * (half - out), h, u] : [u, h, (side === 2 ? 1 : -1) * (half - out)]), flat = (side: number, w: number, t: number, d: number): THREE.Vector3Tuple => (side < 2 ? [d, t, w] : [w, t, d]);
    many(Array.from({ length: 900 }, () => { const side = Math.floor(r() * 4), h = 6 + r() ** 0.8 * (high - 20), k = 0.5 + r() * 1.1, warm = r(); return [on(side, (Math.round(r() * 14) / 14 - 0.5) * (wide - 3), Math.round(h / 3.1) * 3.1, 0.1), flat(side, 0.9 + r() * 0.7, 1.2, 0.2), warm < 0.68 ? [1.5 * k, 0.8 * k, 0.32 * k] : warm < 0.86 ? [0.8 * k, 1.05 * k, 1.1 * k] : [1.1 * k, 0.25 * k, 0.3 * k]] as const; }));
    // galleries along the walls, and bridges from one to another, with a string of lamps on each
    many(Array.from({ length: 44 }, (_, i) => { const side = i % 4, h = 12 + i * 8.6; return [on(side, (r() - 0.5) * 8, h, 0.8), flat(side, wide * (0.45 + r() * 0.4), 0.5, 1.6), [0.012 + h / 9000, 0.014 + h / 8000, 0.022 + h / 5000]] as const; }));
    const bridges = Array.from({ length: 13 }, (_, i) => ({ h: 22 + i * 26 + r() * 9, along: r() < 0.5, off: (r() < 0.5 ? -1 : 1) * (3.5 + r() * 9) }));
    many(bridges.map(({ h, along, off }) => [along ? [0, h, off] : [off, h, 0], along ? [wide, 0.7, 2.6] : [2.6, 0.7, wide], [0.02, 0.022, 0.035]] as const));
    many(bridges.flatMap(({ h, along, off }) => Array.from({ length: 12 }, (_, k) => { const u = (k / 11 - 0.5) * (wide - 4); return [along ? [u, h - 0.5, off + 1.3] : [off + 1.3, h - 0.5, u], [0.3, 0.3, 0.3], [2.6, 1.5, 0.6]] as const; })));
    // neon, upright down the walls and out from them
    const NEON: readonly THREE.Vector3Tuple[] = [[3, 0.35, 0.5], [0.3, 2.2, 2.3], [2.8, 1.7, 0.3], [0.5, 2.4, 0.9], [2.2, 0.5, 2.4]]; many(Array.from({ length: 34 }, (_, i) => { const side = Math.floor(r() * 4), tall = 5 + r() * 9; return [on(side, (r() - 0.5) * (wide - 6), 16 + i * 10.5, 1.2), r() < 0.7 ? flat(side, 0.35, tall, 1.5) : flat(side, tall, 1.1, 0.3), NEON[i % NEON.length]!] as const; }));
    // the lift: a lit cage on its rope, and at its rail eleven people. From under it one sees its floor, the lamps round that, heads and arms over the edge
    const cage = (at: THREE.Vector3Tuple, size: THREE.Vector3Tuple, col: THREE.Vector3Tuple): void => { const o = new THREE.Mesh(new THREE.BoxGeometry(...size), plain({ color: new THREE.Color(...col) })); o.position.set(...at); this.lift.add(o); };
    cage([0, 0, 0], [3, 0.2, 3], [0.16, 0.1, 0.06]); cage([0, 3.1, 0], [3.2, 0.2, 3.2], [2.2, 1.45, 0.75]); for (const s of [-1, 1]) { cage([s * 1.55, 0, 0], [0.12, 0.24, 3.2], [3, 1.9, 0.8]); cage([0, 0, s * 1.55], [3.2, 0.24, 0.12], [3, 1.9, 0.8]); for (const e of [-1, 1]) cage([s * 1.5, 1.55, e * 1.5], [0.1, 3, 0.1], [0.5, 0.33, 0.18]); } cage([0, 200, 0], [0.09, 394, 0.09], [0.1, 0.1, 0.13]);
    for (let i = 0; i < 11; i++) { const side = i % 4, u = (Math.floor(i / 4) - 1) * 0.95 + (r() - 0.5) * 0.3; this.who.push({ x: side < 2 ? (side ? 1.75 : -1.75) : u, z: side < 2 ? u : side === 2 ? 1.75 : -1.75, s: r() * 6 }); }
    const folk = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.2, 0.75, 3, 8), plain(), this.who.length), heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 8, 6), plain({ color: new THREE.Color(0.75, 0.47, 0.32) }), this.who.length); this.arms = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.8, 0.1).translate(0, 0.4, 0), plain({ color: new THREE.Color(0.8, 0.5, 0.34) }), this.who.length);
    this.who.forEach((w, i) => { folk.setMatrixAt(i, m.makeTranslation(w.x * 0.86, 0.75, w.z * 0.86)); folk.setColorAt(i, tint.setHSL(r(), 0.45, 0.3)); heads.setMatrixAt(i, m.makeTranslation(w.x, 1.5, w.z)); }); for (const o of [folk, heads, this.arms]) { o.frustumCulled = false; this.lift.add(o); }
    this.lift.position.set(LIFT.at[0], LIFT.from, LIFT.at[1]); g.add(this.lift);
  }
  /** he looks up now: the lift is where he sees it best */ looks(): void { this.t = 0; }
  /** `near`: he is under it or in sight of it; else it costs nothing */
  see(near: boolean, dt: number): void {
    this.group.visible = near; if (!near) return; this.t += dt; const { lift, arms, who, m, q, at } = this; lift.position.y = LIFT.from + (this.t * LIFT.pace) % (GRATING.high - LIFT.from - 12);
    who.forEach((w, i) => { const a = Math.sin(this.t * LIFT.wave + w.s) * 0.55; at.set(w.z, 0, -w.x).normalize(); arms.setMatrixAt(i, m.compose(this.out.set(w.x, 1.15, w.z), q.setFromAxisAngle(at, 0.9 + a * 0.5).multiply(this.turn.setFromAxisAngle(this.up.set(0, 0, 1), a)), this.one)); }); arms.instanceMatrix.needsUpdate = true;
  }
  private readonly out = new THREE.Vector3(); private readonly one = new THREE.Vector3(1, 1, 1); private readonly up = new THREE.Vector3(); private readonly turn = new THREE.Quaternion();
  stop(): void { this.group.visible = false; }
}
