// Under the hatch: two forks, a shaft forty metres deep and the iron door at its foot, on the ground of the drains (ground.ts), and behind that door the dry stair. Drawn here once
// for everybody who plays in it: mission 11 (src/one/m11/under.ts), and whatever comes down after it.
//
// Metres, y up. The tunnels lie at y 100, the shaft's foot at y 60.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import { BEAM, SLINGS, type Descent } from './down';
import type { DrainGame } from './game';
import { BOTTOM, buildDrains, DOOR, GRATE, RINGS, ROOMS, RUNGS, SHAFT, SUMP, TOP } from './ground';
import { Rope } from './rope';
import type { Perch } from '../foes/field';
import { block } from '../kit/grey';
import type { Set4 } from '../look/hall/build';
import { P, type Paint } from '../look/hall/paints';
import { Above, GRATING, round } from './above';
import type { Glow } from './closed';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** pipes across the shaft that a slinger stands on: the far wall, and the north one */
const PIPES = [[50.6, 52, 46, 48.6, 92], [48.6, 51, 54.7, 56, 86], [50.6, 52, 52.2, 54.6, 80], [48.6, 51, 54.7, 56, 74], [50.6, 52, 46, 48.6, 69]] as const;
export const PERCHES: readonly Perch[] = PIPES.map(([x0, x1, z0, z1, y]) => ({ at: V((x0 + x1) / 2, y, (z0 + z1) / 2), foot: V(49, BOTTOM, (z0 + z1) / 2) }));
/** thick pipes along the long bend's wall, on brackets, high over his knee: whoever drops from there needs something to sit on. His way beside them stays free */
export const SHELVES: readonly Perch[] = [20, 29, 38].map((z) => ({ at: V(10.55, TOP + 1.5, z), foot: V(9.2, TOP, z) }));
/** the stair behind the door: half its width along z, and where he stands on it */
export const STAIR = { x0: 64.4, x1: 74.4, z: 50.5, half: 1.5, y: BOTTOM, wall: V(69.4, BOTTOM + 1.3, 49) } as const;
export const IRONS = 'rungs, rings and ropes';

/** the feet of whoever is lowest on the rungs, or null */
export function leads(people: Descent): Vec | null { let low: Vec | null = null; for (const p of people.people) if (p.hangs && !p.sling && (!low || p.pos.y < low.y)) low = p.pos; return low; }

/** What moves in the shaft: the ring that is next glows, the end of its rope is on his belt until it is tied, and the slings go down. One lamp does for all: it stands at the lowest rope that holds, and goes down with the slings */
export class Irons {
  readonly group = new THREE.Group(); private readonly light = { at: V(44, TOP, RUNGS.z), power: 0 }; private readonly ropes: Rope[] = []; private readonly rings: THREE.MeshStandardNodeMaterial[] = []; private readonly heads: THREE.Mesh[] = []; private readonly slings: { rope: THREE.Mesh; seat: THREE.Mesh }[] = []; private readonly belt = new THREE.Vector3(); private t = 0;
  /** the river that follows them, at the shaft's foot: how high it stands (m) */ water = 0; private readonly flood: THREE.Mesh; private readonly lamp: THREE.Mesh;
  constructor() {
    const iron = new THREE.MeshStandardNodeMaterial({ color: 0x5a4a3e, roughness: 0.7, metalness: 0.35 }), hemp = new THREE.MeshStandardNodeMaterial({ color: 0xa08a62, roughness: 0.95 }), wick = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color().setRGB(4, 2.4, 0.9) }), g = this.group; g.name = IRONS; g.userData.irons = this; 
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number): THREE.Mesh => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); g.add(o); return o; };
    const n = Math.round((TOP - BOTTOM) / 0.3), rungs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.016, 0.016, RUNGS.half * 2, 7).rotateX(Math.PI / 2), iron, n), m = new THREE.Matrix4(); for (let i = 0; i < n; i++) rungs.setMatrixAt(i, m.makeTranslation(RUNGS.x + 0.13, BOTTOM + 0.3 * (i + 1), RUNGS.z)); rungs.frustumCulled = false; g.add(rungs);
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.05, TOP - BOTTOM, 0.03), iron, RUNGS.x + 0.13, (TOP + BOTTOM) / 2, RUNGS.z + s * RUNGS.half);
    let from = new THREE.Vector3(SHAFT.x0 + 0.1, TOP - 0.05, RUNGS.z - 1.1);
    for (const r of RINGS) {
      const at = new THREE.Vector3(r.at.x + 0.06, r.at.y, r.at.z), own = iron.clone(); add(new THREE.TorusGeometry(0.15, 0.024, 8, 24), own, at.x, at.y - 0.12, at.z).rotation.y = Math.PI / 2; own.emissive = new THREE.Color().setRGB(1, 0.5, 0.12); own.emissiveIntensity = 0; this.rings.push(own);
      const line = new Rope(hemp, from, new THREE.Vector3(at.x, at.y - 0.24, at.z)); g.add(line.group); this.ropes.push(line); const head = add(new THREE.SphereGeometry(0.07, 10, 8), wick, at.x + 1.2, at.y + 0.9, at.z); head.visible = false; this.heads.push(head); from = at;
    }
    for (const s of SLINGS) { add(new THREE.BoxGeometry(0.3, 0.3, 0.3), iron, s.x, BEAM, s.z); this.slings.push({ rope: add(new THREE.CylinderGeometry(0.018, 0.018, 1, 6), hemp, s.x, 0, s.z), seat: add(new THREE.BoxGeometry(0.46, 0.05, 0.24), hemp, s.x, 0, s.z) }); } for (const z of [47, 53.6]) add(new THREE.BoxGeometry(SHAFT.x1 - SHAFT.x0, 0.35, 0.3), iron, (SHAFT.x0 + SHAFT.x1) / 2, BEAM + 0.3, z);
    for (let i = 0; i < 7; i++) add(new THREE.CylinderGeometry(0.018, 0.018, GRATE.high * 2, 8), iron, GRATE.x + 0.07, GRATE.y, GRATE.z + (i / 3 - 1) * (GRATE.half - 0.05));
    this.lamp = add(new THREE.SphereGeometry(0.06, 10, 8), wick, RUNGS.x, TOP, RUNGS.z); this.lamp.visible = false;
    const wet = new THREE.MeshStandardNodeMaterial({ color: 0x060c0e, roughness: 0.08, metalness: 0.2 }); add(new THREE.PlaneGeometry(SUMP.x1 - SUMP.x0, SUMP.z1 - SUMP.z0).rotateX(-Math.PI / 2), wet, (SUMP.x0 + SUMP.x1) / 2, SUMP.top, (SUMP.z0 + SUMP.z1) / 2);
    this.flood = add(new THREE.PlaneGeometry(DOOR.x - SHAFT.x0, SHAFT.z1 - SHAFT.z0).rotateX(-Math.PI / 2), wet, (DOOR.x + SHAFT.x0) / 2, BOTTOM - 1, (SHAFT.z0 + SHAFT.z1) / 2);
  }
  draw(game: DrainGame, dt: number, feet: Readonly<{ x: number; y: number; z: number }>): void {
    this.t += dt; const { next, people } = game, near = feet.x > SHAFT.x0 - 5; let low = -1;
    RINGS.forEach((_, i) => { const on = game.tied.has(i); this.heads[i].visible = on; if (on) low = i; this.rings[i].emissiveIntensity = i === next && near ? 1.6 + 1.1 * Math.sin(this.t * 3.2) : 0; this.ropes[i].draw(dt, on, i === next && near && !on ? this.belt.set(feet.x, feet.y + 0.98, feet.z) : null); });
    const down = this.slung(people), lead = people.running ? leads(people) : null, l = this.light; /* (who goes down first has it at his belt) */ this.lamp.visible = !!lead; if (lead) { Object.assign(l.at, V(RUNGS.x + 1.3, lead.y + 1.5, RUNGS.z - 0.3)); this.lamp.position.set(RUNGS.x + 0.78, lead.y + 1, RUNGS.z - 0.3); } else if (down !== null) Object.assign(l.at, V(47.6, down + 0.6, 50.5)); else if (low >= 0) { const { x, y, z } = this.heads[low].position; Object.assign(l.at, V(x, y, z)); } l.power += ((lead ? 22 : down !== null || low >= 0 ? 14 : 0) - l.power) * (1 - Math.exp(-4 * dt));
    this.flood.position.y = this.water > 0 ? BOTTOM + this.water : BOTTOM - 1;
  }
  /** that one light, for the room */ get glow(): Glow | null { const { at, power } = this.light; return power > 0.2 ? { at, colour: [1, 0.62, 0.3], power } : null; }
  private slung(people: Descent): number | null {
    const sit = people.people.filter((p) => p.sling); let sum = 0, n = 0;
    sit.forEach((p, i) => { const { rope, seat } = this.slings[i], y = p.hangs ? p.pos.y + 0.46 : p.phase === 'waits' ? TOP + 2.4 : BOTTOM + 0.5; rope.visible = seat.visible = people.running; seat.position.y = y - 0.03; const low = y + 0.95; rope.scale.y = BEAM - low; rope.position.y = (BEAM + low) / 2; if (p.hangs) { sum += p.pos.y; n++; } }); return people.running && n ? sum / n : null;
  }
}

/** all of it, into that set; and what moves in it */
export function laid(s: Set4): readonly THREE.Object3D[] {
  const { shape } = s, built = buildDrains(1.2), COLD = [0.55, 0.72, 1] as const;
  const BRICK: Paint = { scan: 'paving-blocks', tint: [0.27, 0.23, 0.2], wet: 0.5, grime: 1 }, FLOOR: Paint = { ...P.stone, tint: [0.27, 0.28, 0.28], wet: 0.9 }, IRON: Paint = { ...P.iron, tint: [0.24, 0.2, 0.17] }, DRY: Paint = { ...P.stone, tint: [0.42, 0.38, 0.33], wet: 0, grime: 0.4 };
  for (const b of built.geo.solids) { const paint = b.tone === 'floor' ? FLOOR : BRICK; s.solids.push(b); for (const [min, max] of round([[b.x - b.hx, b.y - b.hy, b.z - b.hz], [b.x + b.hx, b.y + b.hy, b.z + b.hz]])) shape.box([...min], [...max], paint, { top: FLOOR }); }
  // the storm grating in the second fork's roof, and what is over it
  { const { x, z, half: h, y } = GRATING; for (let i = 0; i <= 9; i++) { const k = -h + (i / 9) * 2 * h; shape.box([x + k - 0.022, y - 0.02, z - h], [x + k + 0.022, y + 0.07, z + h], IRON); } for (const k of [-0.6, 0.6]) shape.box([x - h, y + 0.07, z + k - 0.04], [x + h, y + 0.13, z + k + 0.04], IRON); shape.lamp({ at: [x, y - 0.6, z], colour: COLD, power: 9, reach: 8, kind: 'lamp' }); }
  for (const [x0, x1, z0, z1, y] of PIPES) { s.solids.push(block(x0, x1, y - 0.25, y, z0, z1, 'floor')); const along = x1 - x0 > z1 - z0; for (const k of [0.25, 0.75]) shape.tube(along ? [[x0, y - 0.14, z0 + (z1 - z0) * k], [x1, y - 0.14, z0 + (z1 - z0) * k]] : [[x0 + (x1 - x0) * k, y - 0.14, z0], [x0 + (x1 - x0) * k, y - 0.14, z1]], 0.14, IRON, 12, true); }
  for (const { at } of SHELVES) { s.solids.push(block(ROOMS.bend.x1 - 0.9, ROOMS.bend.x1, at.y - 0.3, at.y, at.z - 1.1, at.z + 1.1, 'floor')); for (const x of [0.22, 0.66]) shape.tube([[ROOMS.bend.x1 - x, at.y - 0.21, at.z - 1.1], [ROOMS.bend.x1 - x, at.y - 0.21, at.z + 1.1]], 0.21, IRON, 14, true); for (const z of [-0.8, 0.8]) shape.box([ROOMS.bend.x1 - 0.92, at.y - 0.5, at.z + z - 0.05], [ROOMS.bend.x1, at.y - 0.42, at.z + z + 0.05], IRON); }
  // pipes along the tunnels, and a hoop of iron every few metres
  for (const r of [ROOMS.right1, ROOMS.right2, ROOMS.wrong1]) { const y = r.ceil - 0.35; shape.tube([[r.x0, y, r.z0 + 0.2], [r.x1, y, r.z0 + 0.2]], 0.13, IRON, 10); for (let x = r.x0 + 1.2; x < r.x1; x += 3.4) { shape.box([x, r.floor, r.z0], [x + 0.12, r.ceil, r.z0 + 0.07], IRON); shape.box([x, r.floor, r.z1 - 0.07], [x + 0.12, r.ceil, r.z1], IRON); } }
  for (const r of [ROOMS.bend, ROOMS.north]) { shape.tube([[r.x0 + 0.2, r.ceil - 0.35, r.z0], [r.x0 + 0.2, r.ceil - 0.35, r.z1]], 0.13, IRON, 10); for (let z = r.z0 + 1.2; z < r.z1; z += 3.4) shape.box([r.x0, r.floor, z], [r.x0 + 0.07, r.ceil, z + 0.12], IRON); }
  // evening falls down the shaft from very far up; and a cold lamp over the iron door
  shape.lamp({ at: [46, TOP + 10, 50.5], colour: COLD, power: 42, reach: 30, kind: 'lamp' }); s.lamp([DOOR.x - 0.3, BOTTOM + 2.6, DOOR.z], COLD, 13, 9); for (const [x, z] of [[53.2, 48.15], [50.6, 55.8], [50.6, 45.2]]) s.lamp([x, BOTTOM + 2.5, z], [1, 0.62, 0.3], 11, 9); shape.box([DOOR.x - 0.1, BOTTOM, DOOR.z - 1.7], [DOOR.x + 0.04, BOTTOM + 2.1, DOOR.z - 0.6], IRON, { bevel: 0.02 }); shape.box([DOOR.x - 0.02, BOTTOM, DOOR.z - 0.55], [DOOR.x + 0.02, BOTTOM + 2.1, DOOR.z + 0.55], { ...P.dark, tint: [0.02, 0.02, 0.02] });
  // the stair behind it: dry, narrow, and its wall is warm
  const { x0, x1, z, half, y } = STAIR; s.floor(x0, x1, y, z - half, z + half, DRY); s.box(x0, x1, y, y + 3, z - half - 0.4, z - half, DRY); s.box(x0, x1, y, y + 3, z + half, z + half + 0.4, DRY); s.box(x0, x1, y + 3, y + 3.4, z - half, z + half, DRY); s.box(x0 - 0.4, x0, y, y + 3, z - half, z + half, IRON); s.box(x1, x1 + 0.4, y, y + 3, z - half, z + half, DRY); for (let i = 0; i < 7; i++) s.box(x1 - 2.4 + i * 0.34, x1, y, y + (i + 1) * 0.18, z - half, z + half, DRY, { tone: 'floor' });
  shape.lamp({ at: [STAIR.wall.x, y + 0.5, STAIR.wall.z + 0.35], colour: [1, 0.4, 0.16], power: 3.2, reach: 5, kind: 'lamp' });
  return [new Irons().group, new Above().group];
}
