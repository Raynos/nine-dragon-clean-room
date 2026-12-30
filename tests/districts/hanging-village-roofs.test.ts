import { expect, test } from 'vitest';
import { SHEDS, YARD } from '../../src/districts/hanging-village/across';
import { shapes } from '../../src/districts/hanging-village/shapes';
import { Bot, rig } from '../bot';

test('each tin sheet in the yards takes a foot at its uphill and downhill ends', async () => {
  const place = await rig(shapes({ phone: false }).ground!.solids.slice());
  try {
    for (const d of SHEDS) {
      const a = d.turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      for (const side of [-1, 1]) for (const end of [-1, 1]) {
        const u = side * (d.deep / 2 + .29), v = end * (d.wide / 2 + .29);
        const x = d.x + u*c + v*s, z = d.z + v*c - u*s;
        const y = YARD + .06 + d.high + .06 + .34*(.5 + u/(d.deep+.84));
        const hit = place.phys.cast(x, y+.084, z, 0, -1, 0, .24);
        expect(hit?.floor, JSON.stringify({x,y,z})).toBe('metal');
        expect(hit!.t, JSON.stringify({d, x, y, z, body: hit!.collider.translation()})).toBeCloseTo(.084, 3);
        expect(hit!.nx*c - hit!.nz*s).toBeCloseTo(-.34/Math.hypot(d.deep+.84, .34), 3);
      }
      const side = place.phys.cast(d.x+(d.deep/2+.12)*c, YARD+1.6, d.z-(d.deep/2+.12)*s, -c, 0, s, .22);
      expect(side?.t, 'yard wall at ' + d.z).toBeCloseTo(.12, 2);
    }
  } finally { place.phys.world.free(); }
});

test('the tin lid on the projecting room supports the courier on the Gold Street side of the gap', async () => {
  const place = await rig(shapes({ phone: true }).ground!.solids.slice());
  try {
    const x = -166.5, z = -128.75;
    const hit = place.phys.cast(x, 330.98, z, 0, -1, 0, .7);
    expect(hit?.floor).toBe('metal');
    expect(330.98 - hit!.t).toBeCloseTo(330.7314, 3);
    const rider = new Bot(place, { x, y: 331.18, z });
    rider.run(1.4);
    expect(rider.hero.grounded).toBe(true);
    expect(rider.hero.pos.y).toBeCloseTo(330.76, 1);
    rider.remove();
  } finally { place.phys.world.free(); }
});
