// The round table by the window of the old palace, with everything on it, and what is left of it (missions/m11-m15.md, M15, parts 5 to 7): his foot goes under it, and it
// goes over with the plates. Also the few small things that lie on that floor afterwards: a stool, a telephone that still rings, a white card. Metres, y up.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { clamp } from '../../core/rng';
import { dice } from '../../look/stand/street';

const G = 9.8, HIGH = 0.76, R = 0.95, SHARDS = 7;
/** s: his foot is under it; it lies there */
export const OVER = { kick: 0.45, takes: 0.62, /** the picture stays so long, all in all */ all: 2.1 } as const;
const plain = (color: number, roughness: number, metalness = 0): THREE.MeshStandardNodeMaterial => new THREE.MeshStandardNodeMaterial({ color, roughness, metalness });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; return q; };
/** something of porcelain, turned on a wheel: radius and height, from the foot to the rim and back inside */
const turned = (at: readonly (readonly [number, number])[]): THREE.BufferGeometry => new THREE.LatheGeometry(at.map(([r, y]) => new THREE.Vector2(r, y)), 28);
const PLATE = [[0.001, 0], [0.06, 0], [0.065, 0.006], [0.115, 0.02], [0.117, 0.023], [0.066, 0.012], [0.001, 0.01]] as const, BOWL = [[0.001, 0], [0.028, 0], [0.03, 0.008], [0.056, 0.05], [0.058, 0.055], [0.053, 0.05], [0.027, 0.013], [0.001, 0.011]] as const;
interface Dish { readonly it: THREE.Object3D; readonly from: THREE.Vector3; readonly v: THREE.Vector3; readonly lands: number; readonly at: THREE.Vector3; readonly turns: THREE.Vector3 }

/** The table: upright, on its way over, or lying there with its plates in pieces. It goes over towards +x, away from him */
export class RoundTable {
  readonly group = new THREE.Group(); private readonly table = new THREE.Group(); private readonly dishes: Dish[] = []; private readonly shards: THREE.InstancedMesh; private readonly fish: THREE.Group; private broken = 0; private readonly at: Vec;
  constructor(at: Vec) {
    this.at = at; const { group, table } = this, r = dice(1571), red = plain(0x8a2118, 0.35), wood = plain(0x4a2a1a, 0.6), china = plain(0xe6e2d6, 0.22), blue = plain(0x31507a, 0.25), brass = plain(0xa8803c, 0.35, 0.8); group.name = 'the round table';
    table.add(mesh(new THREE.CylinderGeometry(R, R, 0.05, 48), red, 0, HIGH - 0.025), mesh(new THREE.TorusGeometry(R, 0.014, 8, 64).rotateX(Math.PI / 2), brass, 0, HIGH - 0.025), mesh(new THREE.CylinderGeometry(0.07, 0.13, HIGH - 0.09, 18), wood, 0, HIGH / 2 - 0.02), mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.05, 28), wood, 0, 0.025)); group.add(table);
    const put = (it: THREE.Object3D, x: number, z: number): void => { const from = new THREE.Vector3(at.x + x, HIGH, at.z + z), v = new THREE.Vector3(1.1 + 1.9 * r(), 1.7 + 1.5 * r(), z * 1.3 + (r() - 0.5) * 1.2), lands = (v.y + Math.sqrt(v.y * v.y + 2 * G * HIGH)) / G, end = from.clone().addScaledVector(v, lands); end.y = 0; it.position.copy(from); group.add(it); this.dishes.push({ it, from, v, lands, at: end, turns: new THREE.Vector3(4 + 6 * r(), 3 * r(), 5 + 7 * r()) }); };
    const plate = turned(PLATE), bowl = turned(BOWL); for (const [x, z] of [[-0.68, 0.02], [0.68, 0.02], [0.02, -0.68], [0.02, 0.68]] as const) { put(mesh(plate, china), x, z); put(mesh(bowl, x > 0.5 ? china : blue), x * 0.92, z * 0.92 + (z ? 0 : 0.24)); }
    for (const [x, z] of [[-0.3, -0.36], [0.34, -0.3], [-0.26, 0.42], [0.36, 0.34]] as const) put(mesh(plate, china), x, z); const pot = new THREE.Group(); pot.add(mesh(turned([[0.001, 0], [0.05, 0], [0.085, 0.045], [0.08, 0.09], [0.035, 0.115], [0.012, 0.125], [0.014, 0.14], [0.001, 0.146]]), china), mesh(new THREE.TorusGeometry(0.042, 0.007, 8, 18), china, -0.095, 0.06), mesh(new THREE.CylinderGeometry(0.008, 0.015, 0.085, 10).rotateZ(-0.9), china, 0.1, 0.075)); put(pot, 0.3, 0.02);
    // the fish on its long plate, its head towards him
    const long = new THREE.Group(), dish = mesh(plate, china); dish.scale.set(2.1, 1.4, 1.1); this.fish = new THREE.Group(); const skin = plain(0xb06a3c, 0.4), body = mesh(new THREE.SphereGeometry(1, 20, 12).scale(0.17, 0.028, 0.05), skin, 0, 0.045), tail = mesh(new THREE.ConeGeometry(0.045, 0.08, 4).rotateZ(-Math.PI / 2).scale(1, 0.25, 1), skin, 0.185, 0.045); this.fish.add(body, tail); long.add(dish, this.fish); put(long, -0.08, 0);
    this.shards = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.036, 0.031, 0.005, 3), china, this.dishes.length * SHARDS + CUPS.length * SHARDS); this.shards.frustumCulled = false; this.shards.castShadow = this.shards.receiveShadow = true; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
    [...this.dishes.map((d) => d.at), ...CUPS.map(([x, z]) => new THREE.Vector3(x, 0, z))].forEach((c, i) => { for (let k = 0; k < SHARDS; k++) { const a = r() * 7, far = 0.05 + 0.42 * r() * r(), size = 0.5 + 0.9 * r(); this.shards.setMatrixAt(i * SHARDS + k, m.compose(p.set(c.x + Math.sin(a) * far, 0.006, c.z + Math.cos(a) * far), q.setFromEuler(e.set((r() - 0.5) * 0.5, r() * 7, (r() - 0.5) * 0.5)), s.set(size, 1, size * (0.6 + 0.6 * r())))); } }); group.add(this.shards); this.stands();
  }
  /** as it was laid; `left`: how much of the fish there still is, 0 to 1 */
  stands(left = 1): void { this.goes(0); this.fish.scale.set(0.35 + 0.65 * left, left > 0.02 ? 0.25 + 0.75 * left : 0.12, 0.3 + 0.7 * left); }
  /** `t` seconds after his foot went under it. Gives how many plates have broken since it was asked last */
  goes(t: number): number {
    const { table, dishes, at } = this, k = clamp(t / OVER.takes, 0, 1), e = k * k * (3 - 2 * k), a = e * (Math.PI / 2 + 0.02); table.position.set(at.x + 0.75 * e, (R + 0.01) * Math.sin(a) + 0.2 * Math.sin(Math.PI * k), at.z); table.rotation.set(0, 0, -a); if (t <= 0) table.position.set(at.x, 0, at.z);
    let down = 0; for (const { it, from, v, lands, turns } of dishes) { const n = clamp(t - 0.08, 0, lands); it.visible = n < lands; if (n >= lands) down++; it.position.copy(from).addScaledVector(v, n); it.position.y = from.y + v.y * n - (G * n * n) / 2; it.rotation.set(turns.x * n, turns.y * n, turns.z * n); }
    // (the pieces are there one plate after the other; the cups of the eight go when all of it is over)
    const all = down === dishes.length ? this.shards.instanceMatrix.count : 0; let first = 0; while (first < dishes.length && !dishes[first]!.it.visible) first++; this.shards.count = all || first * SHARDS; this.shards.visible = this.shards.count > 0; const more = Math.max(0, down - this.broken); this.broken = down; return more;
  }
}
/** where the eight's cups fell: by their own table, and out on the floor he fights on */
const CUPS = [[2.9, -10.2], [0.4, -9.8], [2.2, -9.1], [-0.6, -11], [3.2, -8.2], [0.9, -7.4], [-1.6, -8.6], [2.6, -5.9]] as const;

/** a wooden stool, by the middle of its seat */
export function stool(): THREE.Group { const g = new THREE.Group(), wood = plain(0x5b3621, 0.6); g.name = 'the stool'; g.add(mesh(new THREE.CylinderGeometry(0.17, 0.165, 0.04, 24), wood)); for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2, leg = mesh(new THREE.CylinderGeometry(0.017, 0.021, 0.42, 9), wood, Math.sin(a) * 0.125, -0.22, Math.cos(a) * 0.125); leg.rotation.set(Math.cos(a) * -0.1, 0, Math.sin(a) * 0.1); g.add(leg); } for (const [x, z] of [[1, 0], [0, 1]] as const) g.add(mesh(new THREE.BoxGeometry(x ? 0.24 : 0.016, 0.02, z ? 0.24 : 0.016), wood, 0, -0.27)); g.visible = false; return g; }
/** Fei's telephone, face up: 21:10, until somebody turns it off */
export class Phone {
  readonly group = new THREE.Group(); private readonly face: THREE.MeshBasicNodeMaterial;
  constructor() {
    let map: THREE.CanvasTexture | null = null; if (typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const p = c.getContext('2d')!; p.fillStyle = '#0e2a33'; p.fillRect(0, 0, 128, 256); p.fillStyle = '#dff6ff'; p.textAlign = 'center'; p.font = '600 44px sans-serif'; p.fillText('21:10', 64, 96); p.beginPath(); p.arc(64, 190, 20, 0, 7); p.fillStyle = '#ff8a2a'; p.fill(); map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; }
    this.face = new THREE.MeshBasicNodeMaterial(map ? { map } : { color: 0x9fdcf0 }); const front = mesh(new THREE.PlaneGeometry(0.07, 0.14).rotateX(-Math.PI / 2), this.face, 0, 0.0102); front.castShadow = false; this.group.name = 'the telephone'; this.group.add(mesh(new THREE.BoxGeometry(0.078, 0.01, 0.152), plain(0x18191c, 0.3), 0, 0.005), front); this.group.visible = false;
  }
  set on(is: boolean) { this.face.color.setScalar(is ? 1.6 : 0.015); }
}
/** a white card with a gold edge, out of somebody's breast pocket */
export function card(): THREE.Group { const g = new THREE.Group(); g.name = 'the white card'; g.add(mesh(new THREE.BoxGeometry(0.1, 0.002, 0.066), plain(0xb98a34, 0.3, 0.9)), mesh(new THREE.BoxGeometry(0.094, 0.0024, 0.06), plain(0xf2efe6, 0.6), 0, 0.0003)); g.visible = false; return g; }
/** the table of a place that has one */
export const laid = (scene: THREE.Object3D): RoundTable | null => (scene.getObjectByName('the round table')?.userData.table as RoundTable | undefined) ?? null;
