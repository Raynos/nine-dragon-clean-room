// What a train's page draws, as something a ray can hit: every triangle of the scenery and every coach, where they are drawn.
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three/webgpu';
import { SpringCamera } from '../../src/actors/camera';
import { feel } from '../../src/combat/feel';
import { Framing } from '../../src/combat/framing';
import type { Vec } from '../../src/core/hook';
import type { Quat } from '../../src/core/physics';
import { clamp } from '../../src/core/rng';
import { about, BEAM, type Course } from '../../src/rides/line';
import { RoofLens } from '../../src/rides/roof-lens';
import { Rider, Run, type RunOptions } from '../../src/rides/run';
import { AIR, Scenery } from '../../src/rides/scenery';
import { alongAt, CAR, carAt, CARS } from '../../src/rides/train';

export interface Block { x: number; y: number; z: number; hx: number; hy: number; hz: number; rot: Quat }
export class Drawn {
  private constructor(readonly world: RAPIER.World, readonly view: Scenery, private readonly what: Map<number, { name: string; mesh: THREE.Object3D | null }>) {}
  /** what stood in the way the last time */
  last = '';
  /** `also`: something put there on purpose, for the check to see */
  static async of(course: Course, also: Block[] = []): Promise<Drawn> {
    await RAPIER.init(); const world = new RAPIER.World({ x: 0, y: 0, z: 0 }), view = new Scenery(course), m = new THREE.Matrix4(), at = new THREE.Vector3(), rot = new THREE.Quaternion(), size = new THREE.Vector3();
    const what = new Map<number, { name: string; mesh: THREE.Object3D | null }>(), block = (b: Block, name: string, mesh: THREE.Object3D | null = null): void => { what.set(world.createCollider(RAPIER.ColliderDesc.cuboid(b.hx, b.hy, b.hz).setTranslation(b.x, b.y, b.z).setRotation(b.rot)).handle, { mesh, name: `${name} at ${[b.x, b.y, b.z].map((q) => q.toFixed(0)).join(', ')}, ${[b.hx, b.hy, b.hz].map((q) => (2 * q).toFixed(1)).join(' by ')}` }); };
    view.group.traverse((o) => {
      const mesh = o as THREE.Mesh, many = o as THREE.InstancedMesh; if (!mesh.isMesh || mesh.geometry instanceof THREE.SphereGeometry && !many.isInstancedMesh || mesh.geometry instanceof THREE.PlaneGeometry) return; // (not the sky, nor the river)
      if (!many.isInstancedMesh) { what.set(world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(mesh.geometry.attributes.position.array), new Uint32Array(mesh.geometry.index!.array))).handle, { mesh, name: mesh.name }); return; }
      mesh.geometry.computeBoundingBox(); const { max } = mesh.geometry.boundingBox!;
      for (let i = 0; i < many.count; i++) { many.getMatrixAt(i, m); m.decompose(at, rot, size); if (size.x * size.y * size.z > 1e-6) block({ x: at.x, y: at.y, z: at.z, hx: max.x * size.x, hy: max.y * size.y, hz: max.z * size.z, rot }, mesh.name, mesh); }
    });
    also.forEach((b) => { block(b, 'put there'); }); world.step(); return new Drawn(world, view, what);
  }
  /** (of a line that goes the same way twice only the part he is on is drawn) */
  private readonly shown = (c: RAPIER.Collider): boolean => { for (let o = this.what.get(c.handle)!.mesh; o; o = o.parent) if (!o.visible) return false; return true; };
  /** how far one sees from `a` towards `b` before something is in the way: 0 (in it) to 1 (all the way) */
  sees(a: Vec, b: Vec): number {
    const d = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }, hit = this.world.castRay(new RAPIER.Ray(a, d), 1, true, undefined, undefined, undefined, undefined, this.shown); if (!hit) return 1; this.last = this.what.get(hit.collider.handle)!.name; return Math.min(1, hit.timeOfImpact);
  }
  /** the same, but only of what is drawn while he is at metre `s` */
  met(b: Block, s: number): string | null { this.view.update(0, s, AIR.rock, 1); const c = this.world.intersectionWithShape(b, b.rot, new RAPIER.Cuboid(b.hx, b.hy, b.hz), undefined, undefined, undefined, undefined, this.shown); return c && this.what.get(c.handle)!.name; }
  touches(b: Block): boolean { return this.world.intersectionWithShape(b, b.rot, new RAPIER.Cuboid(b.hx, b.hy, b.hz)) !== null; }
}

export interface Gone { from: number; pictures: number; s: number; why: string }
/** The whole ride by somebody who rides it, looked at through the page's own lens sixty times a second: every time he is out of the picture, and how far the lens strays from the rails */
export async function watch(o: RunOptions, secs: number, also: Block[] = [], aspect = 16 / 9): Promise<{ bends: { pictures: number; of: number }; gone: Gone[]; pictures: number; arrived: boolean; most: { left: number; right: number; up: number }; run: Run; beams: { s: number; crossing: number; seen: number; off: boolean; /** what it was last behind */ hid: string }[]; /** those that went by while the picture was black and he lay there, and what they took of him */ dark: { s: number; took: number }[]; fills: { crossing: number; pictures: number; of: number }[]; /** while the King warns within 4 m of him: in how many his chest is out of the picture, and the most without a break while he is so near */ beside: { out: number; of: number; longest: number } }> {
  const run = await Run.open(o), drawn = await Drawn.of(run.course, also), cam = new SpringCamera(run.place.phys), framing = new Framing(cam, run.fight), rider = new Rider(run), { fight, ride, hero } = run;
  feel(fight, cam); cam.riding = true; cam.yaw = ride.cars[CARS - 1].pose.yaw + Math.PI; cam.pitch = -0.16; run.onTurn = (by) => { cam.ease(by); rider.look.yaw += by; };
  run.on((e) => { if (e.type === 'up') { cam.cut(); cam.yaw = ride.cars[CARS - 1].pose.yaw + Math.PI; cam.pitch = -0.16; } });
  const lens = new RoofLens(run, cam, framing, rider), gone: Gone[] = [], most = { left: 0, right: 0, up: 0 }, dt = 1 / 60, beams: { s: number; crossing: number; seen: number; off: boolean; hid: string }[] = [], hid = new Map<number, string>(), since = new Map<number, number>(), fills = [1, 2, 3].map((crossing) => ({ crossing, pictures: 0, of: 0 })); const bends = { pictures: 0, of: 0 }, beside = { out: 0, of: 0, longest: 0 }; let without = 0; const dark: { s: number; took: number }[] = []; let hp = fight.fighter.hp; let thrown = -9, last = run.at, now: Gone | null = null, pictures = 0;
  for (let i = 0; i < secs * 60 && !run.arrived; i++) {
    const world = fight.pace(dt * hero.pace) > 0; if (world) { lens.before(); rider.think(); run.tick(rider.hand, rider.look); fight.fighter.drawn = 'melee'; }
    lens.update(dt, 1, aspect, rider.hand.move); drawn.view.update(dt, run.at, AIR.rock, 1); if (run.black > 0.6) { now = null; for (const b of run.course.beams) if (last < b.s && run.at >= b.s) dark.push({ s: b.s, took: Math.max(0, hp - fight.fighter.hp) }); last = run.at; hp = fight.fighter.hp; continue; }
    hp = fight.fighter.hp;
    pictures++; const e = lens.stands, p = lens.his, { pitch, yaw } = { pitch: lens.turned.pitch, yaw: lens.turned.yaw + lens.mine.yaw }, tv = Math.tan((cam.fov * Math.PI) / 360), sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
    const inside = (b: Vec, share = 1): boolean => { const dx = b.x - e.x, dy = b.y - e.y, dz = b.z - e.z, ahead = -sy * cp * dx + sp * dy - cy * cp * dz; return ahead > 0.1 && Math.abs(cy * dx - sy * dz) < ahead * tv * aspect * share && Math.abs(sy * sp * dx + cp * dy + cy * sp * dz) < ahead * tv * share; };
    // every beam ahead of him: since when it has been in the picture without a break, and whether he was thrown off the train in the last 1.2 s before it
    if (run.passing.slip) thrown = run.time;
    for (const b of run.course.beams) {
      const far = b.s - run.at; if (far < -3 || far > 80) continue;
      const m = drawn.view.at(b.s), sees = [-1.2, 0, 1.2].some((x) => { const q = new THREE.Vector3(x, CAR.roof + CAR.rails + BEAM.low - 0.1, -0.3).applyMatrix4(m); if (!inside(q)) { if (x === 0) hid.set(b.s, `beside the picture at ${far.toFixed(0)} m`); return false; } const yes = drawn.sees(e, q) > 0.97; if (!yes) hid.set(b.s, `behind ${drawn.last} at ${far.toFixed(0)} m`); return yes; });
      if (!sees && far > 4) since.delete(b.s); else if (!since.has(b.s)) since.set(b.s, run.time);
      if (last < b.s && run.at >= b.s) beams.push({ s: b.s, crossing: about(run.course, b.s).stretch.crossing ?? 0, seen: run.time - (since.get(b.s) ?? run.time), off: run.time - thrown < 1.2, hid: hid.get(b.s) ?? '' });
    }
    last = run.at;
    // and whether the King stands before the middle of it, nearer than he is
    const K = run.king, over = fills.find((f) => f.crossing === run.stretch.crossing); if (K?.alive && !K.yielded && over) { over.of++; const c = K.chest; if (inside(c, 0.3) && Math.hypot(c.x - e.x, c.z - e.z) < Math.min(4, Math.hypot(p.x - e.x, p.z - e.z))) over.pictures++; }
    if (K?.alive && !K.yielded && Math.abs(run.course.bank(run.at)) > 0.02) { bends.of++; if (inside(K.chest)) bends.pictures++; }
    if (K?.alive && !K.yielded && !run.passing.slip && Math.hypot(K.pos.x - hero.pos.x, K.pos.z - hero.pos.z) < 4) { const out = !inside(K.chest); without = out ? without + 1 : 0; beside.longest = Math.max(beside.longest, without); if (fight.director.tells.some((t) => t.foe === K && !t.struck)) { beside.of++; if (out) beside.out++; } } else without = 0;
    let seen = 0, why = 'out of the picture';
    for (const up of [0.5, 1.1, 1.6]) {
      const b = { x: p.x, y: p.y + up, z: p.z }, dx = b.x - e.x, dy = b.y - e.y, dz = b.z - e.z, ahead = -sy * cp * dx + sp * dy - cy * cp * dz;
      if (ahead < 0.1 || Math.abs(cy * dx - sy * dz) > ahead * tv * aspect || Math.abs(sy * sp * dx + cp * dy + cy * sp * dz) > ahead * tv) continue;
      const k = drawn.sees(e, b); if (k >= 0.999) seen++; else why = `${drawn.last}: ${k === 0 ? 'the lens is in it' : `${(k * Math.hypot(dx, dy, dz)).toFixed(1)} m before the lens, he at ${Math.hypot(dx, dy, dz).toFixed(1)}`}`;
    }
    if (!run.passing.slip) { const c = carAt(ride, e), m = drawn.view.at(alongAt(ride, c.i, c.l.z)).invert(), q = new THREE.Vector3(e.x, e.y, e.z).applyMatrix4(m); if (hero.grounded) { most.left = Math.max(most.left, q.x); most.right = Math.max(most.right, -q.x); most.up = Math.max(most.up, q.y - CAR.roof - CAR.rails); } }
    if (seen) { now = null; continue; }
    if (!now) gone.push(now = { from: run.time, pictures: 0, s: run.at, why }); now.pictures++;
    if (now.pictures === 1) now.why += ` (${hero.st}${run.passing.slip ? ', thrown off' : ''}${fight.fighter.down ? ', down' : ''}${hero.grounded ? '' : ', in the air'}, lens ${Math.hypot(e.x - p.x, e.y - p.y, e.z - p.z).toFixed(1)} m off)`;
  }
  void clamp; return { dark, bends, beside, gone, pictures, arrived: run.arrived, most, run, beams, fills };
}
