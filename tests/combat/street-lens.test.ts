// The fight's lens anywhere in the free stair street, against the triangles that are really drawn there, and not against the boxes it is told of: he can be
// seen, and no roof, cage or canopy right before the lens fills the picture.
import RAPIER from '@dimforge/rapier3d-compat';
import { expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { Hand } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import { Framing } from '../../src/combat/framing';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { GridNav } from '../../src/foes/nav';
import { Climber } from '../../src/move/climber';
import { groundAt, stair } from '../../src/look/terrace/stair';

const FROM = 1, TO = 45, STEP = 4;
it.each([['wide', 1.6], ['upright', 0.462]] as const)('sees him wherever he fights in the stair street (%s)', async (_, ASPECT) => {
  const parts = await stair({ gone: 0, speed: 0, to: 0 }), phys = await Physics.create(), place = new Place(phys, { solids: parts.ground.solids, veils: parts.lens ?? [], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0.05, z: 2 } });
  const drawn = new RAPIER.World({ x: 0, y: 0, z: 0 }); 
  for (const s of Object.values(parts.look!.shapes)) { const g = s.build(), p = [...g.attributes.position!.array], index = [...g.index!.array]; if (!index.length) continue; drawn.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(p), new Uint32Array(index))); }
  drawn.step();
  const hit = (e: number[], d: number[], far: number, from = 0): number => { if (far <= from) return Infinity; const h = drawn.castRay(new RAPIER.Ray({ x: e[0] + d[0] * from, y: e[1] + d[1] * from, z: e[2] + d[2] * from }, { x: d[0], y: d[1], z: d[2] }), far - from, false); return h ? h.timeOfImpact + from : Infinity; };
  const out: string[] = []; let n = 0, bad = 0;
  for (let z = FROM + 2; z < TO; z += STEP) for (const x of [-3.2, -1.6, 0, 1.6, 3.2]) {
    const at = { x, y: groundAt(z) + 0.05, z };
    if (phys.holds(0.33, { ...at, y: at.y + 0.95 }, 0xffff)) continue;
    for (let a = 0; a < 8; a++) {
      const w = (a / 8) * 2 * Math.PI, fx = x + Math.sin(w) * 1.8, fz = z + Math.cos(w) * 1.8; if (Math.abs(fx) > 3.6 || fz < 0.8 || fz > 45) continue;
      const hero = new Climber(place, at, w), fight = new Fight({ level: 3, seed: 3, hero, place, nav: new GridNav(phys, { min: { x: -4, y: at.y - 2, z: z - 3 }, max: { x: 4, y: at.y + 3, z: z + 3 } }) }), foe = fight.spawn('cleaver_boy', 3, { x: fx, y: groundAt(fz) + 0.05, z: fz }, { committed: true }); foe.wake(); foe.begin = () => {}; foe.hold(1e6);
      const cam = new SpringCamera(phys), framing = new Framing(cam, fight), hand = new Hand(), look = { yaw: 0, pitch: 0 }, dt = 1 / 30; cam.yaw = Math.atan2(x - fx, z - fz); cam.pitch = -0.12; cam.cut();
      for (let i = 0; i < 40; i++) { hand.now += dt; look.yaw = cam.yaw; fight.tick(hand, look); framing.update(dt, hero.pos, ASPECT); cam.update(dt, hero.pos, ASPECT); }
      n++; const e = [cam.eye.x, cam.eye.y, cam.eye.z], { yaw, pitch } = cam.look, sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), tv = Math.tan((cam.fov * Math.PI) / 360);
      const begin = (d: number[]): number => cam.near / Math.max(0.05, -sy * cp * d[0] + sp * d[1] - cy * cp * d[2]);
      const free = (p: { x: number; y: number; z: number }, ups: number[]): number => ups.filter((up) => { const d = [p.x - e[0], p.y + up - e[1], p.z - e[2]], l = Math.hypot(d[0], d[1], d[2]); const q = d.map((v) => v / l); return hit(e, q, l - 0.25, begin(q)) === Infinity; }).length / ups.length;
      const his = free(hero.pos, [0.7, 1.2, 1.6]), theirs = free(foe.pos, [0.7, 1.2, 1.6]); let near = 0, all = 0;
      for (let i = -4; i <= 4; i++) for (let j = -3; j <= 3; j++) { const u = (i / 4.5) * tv * ASPECT, v = (j / 3.5) * tv, d = [-sy * cp + cy * u + sy * sp * v, sp + cp * v, -cy * cp - sy * u + cy * sp * v], l = Math.hypot(...d), c = d.map((q) => q / l), b = begin(c), t = hit(e, c, b + 1, b); all++; if (t < b + 1) near++; }
      if (his < 0.6 || theirs < 0.3 || near / all > 0.3) { bad++; out.push(`z ${z} x ${x} foe at ${a * 45}: he ${his.toFixed(1)}, foe ${theirs.toFixed(1)}, filled ${(near / all).toFixed(1)}`); }
      phys.world.removeCollider((hero as unknown as { cap: { collider: RAPIER.Collider } }).cap.collider, false);
    }
  }
  // (twenty in five hundred before 22 December; those that are left stand by a stair, where the boxes end 5.6 m over the ground)
  phys.world.free(); drawn.free(); expect(n).toBeGreaterThan(90); expect(bad / n, out.join('\n')).toBeLessThan(0.02);
}, 110_000);
