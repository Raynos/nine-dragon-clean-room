import { expect, it } from 'vitest';
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { PLAN } from '../../src/districts/dragon-gate/plan';
import { shapes } from '../../src/districts/dragon-gate/shapes';
import { create } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import { Block } from '../../src/look/kit/block';
import { dress } from '../../src/look/street/dress';
import { M } from '../../src/metrics';
import { bodyState } from '../../src/move/body';
import { findLip, fits, OFF_WALL } from '../../src/move/feel-walls';
import { floor, Hands, yard } from '../move/hands';

// On the west tailor's door the lip used to be the floor above. The roof
// went straight through his chest while he hung from that one.
it.each([false, true])('grips the tile nose over the tailor without closing his door, phone %s', async phone => {
  const { ground } = shapes({ phone });
  const { phys } = await yard(ground.solids);
  const z = 117.06;
  const lip = findLip(phys, { x: -17.75, y: 251.2, z }, -1, 0, .45, 2.2, .55);
  expect(lip).toBeTruthy();
  expect(Math.abs(lip!.x + 18.21)).toBeLessThan(.04);
  expect(Math.abs(lip!.y - 253.01)).toBeLessThan(.05);
  expect(lip!.nx).toBeGreaterThan(.96);
  expect(fits(phys, lip!.x + OFF_WALL, lip!.y - 1.92, z)).toBe(true);
  for (let x = -17; x >= -18.8; x -= .1) expect(fits(phys, x, 250.09, z)).toBe(true);
  phys.world.free();
});

it('a jump in the covered passage keeps the crown of the hat below the actual tin', async () => {
  const shop = dress(PLAN).pieces.flatMap(p => p.hung).find(q => q.part === 'shop'
    && Math.abs(q.at[0] + 10.47) < .1 && Math.abs(q.at[2] - 95.6) < .25)!;
  const b = new Block();
  b.walls.panels = [];
  b.draw('shop', shop.at, shop.turn, shop.ask);
  const mesh = new Mesh(b.walls.build(), new MeshBasicMaterial());
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, .9);
  const z = 94.67;
  const { ground } = shapes({ phone: true });
  const place = await yard([floor(250, 10, -10, z), ...ground.solids]);
  const h = new Hands(place, { x: -10.25, y: 250.03, z });
  try {
    const top = (x: number) => {
      ray.ray.origin.set(x, 253.08, z);
      ray.ray.direction.set(0, -1, 0);
      const y = ray.intersectObject(mesh, false)[0]!.point.y;
      const hit = place.phys.cast(x, 253.08, z, 0, -1, 0, .9);
      expect(hit?.floor).toBe('metal');
      expect(Math.abs(253.08 - hit!.t - y)).toBeLessThan(.012);
      return y;
    };
    const rear = top(-10.25), slope = (top(-9.65) - rear) / .6;
    ray.ray.origin.set(-10.25, 252.3, z);
    ray.ray.direction.set(0, 1, 0);
    const under = ray.intersectObject(mesh, false)[0]!.point.y;
    expect(rear - under).toBeGreaterThan(.08);
    expect(rear - under).toBeLessThan(.11);
    const actor = create(HIM.params, HIM.seed, 'heroPhone'), sample = new Vector3();
    let gap = Infinity, up = 0;
    for (let i = -8; i < 52; i++) {
      if (i === 0) h.pad.press('jump');
      if (i === 5) h.pad.release('jump');
      h.tick();
      const hero = h.hero;
      actor.update(M.tick, bodyState(hero, hero.pos));
      actor.group.updateMatrixWorld(true);
      up = Math.max(up, hero.pos.y - 250);
      const k = actor.rig.m.hk;
      for (let j = 0; j <= 12; j++) {
        const r = j ? .294 * k : 0, a = j * Math.PI / 6;
        actor.sockets.head.localToWorld(sample.set(r * Math.cos(a), (j ? -.08 : .07) * k, .004 + r * Math.sin(a)));
        gap = Math.min(gap, under + slope * (sample.x + 10.25) - sample.y);
      }
    }
    expect(up).toBeGreaterThan(.65);
    expect(gap).toBeGreaterThan(0);
    expect(gap).toBeLessThan(.095);
    expect(h.hero.grounded).toBe(true);
    for (let d = 94; d <= 97; d += .2) expect(fits(place.phys, -9.82, 250.05, d)).toBe(true);
    // The same piece of tin supports a traveller crossing the seams above.
    h.remove();
    const roof = new Hands(place, { x: -9.75, y: top(-9.75) + .1, z });
    roof.stick(0, 1);
    roof.run(.24);
    expect(roof.hero.grounded).toBe(true);
    expect(roof.hero.pos.z).toBeGreaterThan(z + .8);
    expect(roof.hero.pos.y).toBeGreaterThan(252.6);
  } finally {
    mesh.geometry.dispose(); mesh.material.dispose();
    place.phys.world.free();
  }
});
