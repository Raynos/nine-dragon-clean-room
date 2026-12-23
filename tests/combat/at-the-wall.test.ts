// No room behind him, and nobody to fight: on top of a stall among its goods the lens finds a place beside him, and he is in the picture.
import { beforeAll, describe, expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { G_PLATFORM, G_SHELL, G_VEIL, G_WORLD, Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { stair } from '../../src/look/terrace/stair';

const DT = 1 / 60;
let phys: Physics;
beforeAll(async () => {
  const parts = await stair({ gone: 0, speed: 0, to: 0 }); phys = await Physics.create();
  new Place(phys, { solids: parts.ground.solids, veils: parts.lens ?? [], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0.05, z: 2 } }); phys.world.step();
});

/** is his chest or his head in the picture, and is he drawn at all? */
function seen(cam: SpringCamera, h: { x: number; y: number; z: number }, aspect: number): boolean {
  const { eye: e, look: { yaw, pitch } } = cam, tv = Math.tan((cam.fov * Math.PI) / 360), sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), x = h.x - e.x, z = h.z - e.z;
  const at = [1.2, 1.6].map((up) => {
    const y = h.y + up - e.y, far = -sy * cp * x + sp * y - cy * cp * z, d = Math.hypot(x, y, z);
    return { in: far > 0 && Math.abs((cy * x - sy * z) / far) < tv * aspect && Math.abs((sy * sp * x + cp * y + cy * sp * z) / far) < tv, free: d < 0.35 || !phys.cast(e.x, e.y, e.z, x / d, y / d, z / d, d - 0.35, G_WORLD | G_PLATFORM | G_SHELL | G_VEIL) };
  });
  return cam.heroShown && at.some((p) => p.in) && at.some((p) => p.free);
}

describe.each([['wide', 1.6], ['on a phone upright', 0.462]] as const)('%s', (_, aspect) => {
  it('shows him when he has jumped up on the noodle stall, with nobody to fight', () => {
    for (const yaw of [14.44, 12.9, 0.2, 3.2]) {
      const cam = new SpringCamera(phys), at = { x: -4.04, y: -6.408, z: 35.848 }; cam.yaw = yaw; cam.pitch = -0.113; let run = 0, most = 0;
      for (let i = 0; i < 300; i++) { cam.update(DT, at, aspect); /* (a lens put there out of nowhere has a second to find its place) */ run = i < 60 || seen(cam, at, aspect) ? 0 : run + 1; most = Math.max(most, run); }
      // (it was five seconds. Nobody hits him here, so it may take its time)
      expect(most * DT, `looking to ${yaw}`).toBeLessThanOrEqual(0.5);
    }
  });
});
