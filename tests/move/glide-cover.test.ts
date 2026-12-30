import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { create } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import { idleState } from '../../src/hero/state';
import { M } from '../../src/metrics';
import { floor, yard } from './hands';

it('a quick downward thumb stroke stays under the rim without springing back', async () => {
  const place = await yard([]);
  const cam = new SpringCamera(place.phys), feet = { x: 0, y: 18, z: 0 };
  cam.gliding = true;
  cam.pitch = -.12;
  let low = 0;
  try {
    for (let i = 0; i < 98; i++) {
      feet.z -= .1;
      if (i >= 26 && i < 32) cam.turn(0, .22);
      cam.update(1 / 30, feet, 390 / 844);
      if (i === 26) expect(cam.look.pitch).toBeLessThan(-.27);
      low = Math.min(low, cam.look.pitch);
    }
    expect(cam.pitch).toBe(-1.35);
    expect(cam.look.pitch).toBeLessThan(-.78);
    expect(low).toBeGreaterThan(cam.look.pitch - .04);
  } finally { place.phys.world.free(); }
});

it.each([390 / 844, 1.6])('can see the glider and his landing at full downward input, aspect %f', async aspect => {
  const place = await yard([floor(-12, 10, 0)]);
  const actor = create(HIM.params, HIM.seed, aspect < 1 ? 'heroPhone' : 'hero'), st = idleState();
  const material = new MeshBasicMaterial({ side: DoubleSide });
  const wing = actor.umbrella!, mesh = new Mesh(wing.geometry, material);
  const cam = new SpringCamera(place.phys);
  cam.gliding = true;
  cam.yaw = 0;
  cam.pitch = -1.35;
  cam.shot.boom = 1.36;
  cam.shot.rise = .27;
  st.mode = 'glide'; st.grounded = false;
  st.facing = Math.PI;
  const cast = new Raycaster(), hit = new Vector3();
  // The near-vertical look on the lantern ride. The centre ray used
  // to clear the umbrella while the canopy hid even the toes.
  const clear = (to: Vector3) => {
    cast.far = cast.ray.origin.distanceTo(to);
    cast.ray.direction.subVectors(to, cast.ray.origin).normalize();
    return cast.intersectObject(mesh, false).length === 0;
  };
  let hidden = 0, sampled = 0;
  try {
    for (let i = 0; i < 120; i++) {
      st.vel.x = -2.6;
      st.vel.y = i < 80 ? 3.5 : -2.6;
      st.vel.z = -1.2;
      st.pos.x += st.vel.x * M.tick;
      st.pos.y += st.vel.y * M.tick;
      st.pos.z += st.vel.z * M.tick;
      actor.update(M.tick, st);
      cam.update(M.tick, st.pos, aspect);
      if (i < 40 || i % 8) continue;
      actor.group.updateMatrixWorld(true);
      mesh.matrixWorld.copy(wing.matrixWorld);
      const { x, y, z } = cam.eye;
      cast.ray.origin.set(x, y, z);
      const body = (['chest', 'hips', 'shinL', 'shinR'] as const).map(id =>
        clear(actor.bones[actor.rig.id[id]].getWorldPosition(hit)));
      expect(clear(hit.set(st.pos.x, -12, st.pos.z))).toBe(true);
      expect(cam.sees(st.pos, aspect)).toBe(true);
      expect(cam.pitch).toBe(-1.35);
      expect(cam.look.yaw).toBeCloseTo(0, 2);
      if (aspect < 1) {
        // At the top of the arc the net is 38 m down and just behind
        // him. Keep its hub on screen, clear of the portrait controls.
        const aim = Math.atan2(st.pos.y - 38 - y, z - st.pos.z - 4);
        const offset = Math.tan(cam.look.pitch - aim) / Math.tan(cam.fov * Math.PI / 360);
        expect(offset).toBeGreaterThan(0);
        expect(offset).toBeLessThan(.74);
      }
      sampled++;
      if (!body[0] || !body[1] || (!body[2] && !body[3])) hidden++;
    }
    expect(hidden).toBeLessThan(sampled * .25);
    cam.gliding = false;
    for (let i = 0; i < 90; i++) cam.update(M.tick, st.pos, aspect);
    expect(cam.look.pitch).toBeCloseTo(-1.35, 2);
  } finally {
    material.dispose();
    place.phys.world.free();
  }
});
