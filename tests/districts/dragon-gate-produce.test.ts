import { expect, it } from 'vitest';
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three/webgpu';
import { Block } from '../../src/look/kit/block';
import { KIOSKS, FLOOR } from '../../src/districts/dragon-gate/plan';
import { middle } from '../../src/districts/dragon-gate/square';

it('shades the kite seller’s bulb from the side but lights the fruit below', () => {
  const b = new Block();
  middle(b);
  const [x,z] = KIOSKS[1];
  const g = b.walls.build(), m = new Mesh(g, new MeshBasicMaterial());
  const ray = (from: Vector3, dir: Vector3) => {
    const hit = new Raycaster(from, dir).intersectObject(m)[0]!;
    expect(hit).toBeDefined();
    const i = hit.face!.a;
    const tint = g.getAttribute('aTint');
    return { d: hit.distance, glow: g.getAttribute('aSurf').getZ(i), red: tint.getX(i), green: tint.getY(i) };
  };
  const side = ray(new Vector3(x+.5,FLOOR+2.56,z), new Vector3(-1,0,0));
  expect(side.d).toBeLessThan(.355);
  expect(side.red).toBeGreaterThan(5 * side.green);
  expect(side.glow).toBeLessThan(.18);
  const bulb = ray(new Vector3(x,FLOOR+2,z), new Vector3(0,1,0));
  expect(bulb.glow).toBeGreaterThan(.74);
  expect(bulb.d).toBeGreaterThan(.38);
  expect(bulb.d).toBeLessThan(.56);
  const lamps = b.walls.lamps.filter(l => Math.hypot(l.at[0]-x,l.at[2]-z) < .3 && l.at[1] < FLOOR + 3);
  expect(lamps).toHaveLength(1);
  expect(lamps[0]!.at[1]).toBeLessThan(FLOOR + 2 + bulb.d);
  g.dispose();
  m.material.dispose();
});
