import { Matrix4, SkinnedMesh, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Physics } from '../../src/core/physics';
import { footfall, tread } from '../../src/game/treads';
import { SQUARE_Y } from '../../src/ground/atlas';
import { create } from '../../src/hero/hero';
import { COURIER } from '../../src/hero/params';
import { idleState } from '../../src/hero/state';
import { COVERED_ROAD, stairFlight } from '../../src/look/street-plan';
import { M } from '../../src/metrics';
import { Shadows } from '../../src/town/light';

function world(height: (x: number, z: number) => number) {
  return {
    cast(x: number, y: number, z: number, _dx: number, _dy: number, _dz: number, max: number) {
      const t = y - height(x, z);
      return t > 0 && t < max ? { t, ny: 1 } : null;
    },
  } as unknown as Physics;
}

it('centres both directions of the shoe on every steel tread without affecting the balconies above it', () => {
  for (const s of COVERED_ROAD.stairs) {
    const f = stairFlight(s),
      z = (s.z0 + s.z1) / 2,
      sign = Math.sign(f.step);
    const phys = world(x => SQUARE_Y + s.y0 + (f.rise * (x - s.x0)) / f.step);
    for (let i = 0; i < f.n; i++) {
      const x = s.x0 + f.step * (i + 0.5),
        y = SQUARE_Y + s.y0 + f.rise * (i + 0.5);
      for (const way of [-1, 1]) {
        const ball = footfall(x, z, y, Math.PI * 0.5 * way)!;
        expect(tread(phys, ball.x, z, y + M.bodySkin)).toBeCloseTo(y + 0.002, 5);
        const high = s.x0 + f.step * (i + 1);
        // The ball lies 12 cm beyond the ankle. More of the sole is
        // behind the ball when climbing down than ahead on the way up.
        expect(sign * (high - ball.x)).toBeGreaterThan(sign === way ? 0.102 : 0.208);
      }
      expect(footfall(x, z, y + 3.2, 0)).toBeNull();
    }
  }
});

for (const tier of ['hero', 'heroPhone'] as const)
  it(tier + ' lands on the paving, and plants each sole and its shadow on its own step', () => {
    const h = create(COURIER, 1, tier),
      st = idleState(),
      shade = new Shadows(3, null);
    const shoe = h.costume.find(p => p.part === 'boots')!;
    const m = h.meshes.find(p => p.name === shoe.mesh) as SkinnedMesh;
    const rest = m.geometry.getAttribute('position'),
      v = new Vector3(),
      matrix = new Matrix4();
    const s = COVERED_ROAD.stairs[0],
      f = stairFlight(s),
      z = (s.z0 + s.z1) / 2;
    const ramp = (x: number) => SQUARE_Y + s.y0 + (f.rise * (x - s.x0)) / f.step;
    const phys = world((x, z) => (z < s.z0 ? SQUARE_Y : Math.min(ramp(x), SQUARE_Y + s.y1)));
    st.travelling = true;
    h.ground = Object.assign((x: number, z: number) => tread(phys, x, z, st.pos.y), { plant: footfall });
    function inspect() {
      shade.begin();
      shade.end(shade.feet(0, h, true));
      expect(shade.count).toBe(3);
      for (const [n, sd] of (['L', 'R'] as const).entries()) {
        const foot = h.anim.feet[sd];
        expect(foot.planted).toBe(true);
        const floor = st.pos.z < s.z0 ? SQUARE_Y + 0.03 : SQUARE_Y + s.y0 + f.rise * (0.5 + Math.floor((foot.x - s.x0) / f.step));
        let sole = Infinity;
        for (let i = shoe.first; i < shoe.end; i++) {
          if (rest.getY(i) > 0.013 || rest.getX(i) > 0 !== (sd === 'L')) continue;
          m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld);
          sole = Math.min(sole, v.y);
        }
        expect(Math.abs(sole - floor)).toBeLessThan(0.005);
        shade.getMatrixAt(n + 1, matrix);
        v.fromBufferAttribute(shade.geometry.getAttribute('position'), 0).applyMatrix4(matrix);
        expect(v.y - floor).toBeGreaterThan(0);
        expect(v.y - floor).toBeLessThan(0.009);
      }
    }
    const settle = () => {
      for (let i = 0; i < 30; i++) h.update(1 / 30, st);
      inspect();
    };
    st.pos = { x: -104, y: SQUARE_Y + 0.18, z: -28.5 };
    st.grounded = false;
    st.vel.y = -4;
    h.update(0.03, st);
    st.pos.y = SQUARE_Y + M.bodySkin;
    st.grounded = true;
    st.vel.y = 0;
    settle();
    for (const yaw of [Math.PI * 0.5, 0, -Math.PI * 0.5]) {
      const x = s.x0 + 6.53 * f.step;
      st.pos = { x, y: ramp(x) + 0.093, z };
      st.facing = yaw;
      settle();
    }
    // The final plate is only half a rise below the landing. Both
    // feet come to rest level after the hips have caught up with them.
    st.facing = Math.PI * 0.5;
    st.vel.x = 3;
    for (let i = 20; i >= 0; i--) {
      const x = s.x1 - 0.19 - i * 0.05;
      st.pos = { x, y: ramp(x) + 0.092, z };
      h.update(1 / 60, st);
    }
    st.vel.x = 0;
    settle();
    expect([h.anim.feet.L.slope, h.anim.feet.R.slope]).toEqual([0, 0]);
  });
