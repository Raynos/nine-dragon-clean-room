import { expect, it } from 'vitest';
import { silkPanels } from '../../src/cityscape/silk';
import { SILK_SPAN, canvasTop } from '../../src/core/canvas-roof';
import { Geo } from '../../src/look/geo';
import { StackCity } from '../../src/ground/stack';
import { SQUARE_Y } from '../../src/ground/atlas';
import { BOLTS } from '../../src/places/stack/market';

for (const phone of [false, true]) it('pins both faces of each print to the sheltered surface on ' + (phone ? 'phone' : 'desktop'), () => {
  const cloth = new Geo(), poles = new Geo();
  silkPanels(cloth, poles, phone);
  expect(cloth.triangleCount).toBeLessThan(phone ? 4500 : 12000);
  expect(cloth.col.length).toBe(cloth.vertexCount * 4);
  expect(cloth.col.length).toBe(cloth.face.length);
  expect(poles.triangleCount).toBeLessThan(4600);
  const market = new StackCity().builds.get('west-market')!;
  const roofs = market.parts.filter(p => p.canopy?.kind === 'silk');
  expect(roofs.length).toBe(BOLTS.length);
  const half = cloth.vertexCount / roofs.length / 2;
  let gap = 0, backError = 0;
  for (const [i, r] of roofs.entries()) {
    for (let j = 0; j < half; j++) {
      const k = 2*i*half + j;
      const [x, y, z] = cloth.pos.slice(3*k, 3*k+3);
      gap = Math.max(gap, Math.abs(y + SQUARE_Y - canvasTop(r.canopy!, r, x-r.x, z-r.z)));
      for (let d = 0; d < 4; d++) backError = Math.max(backError, Math.abs(cloth.face[4*(k+half)+d] - cloth.face[4*k+d]));
    }
  }
  expect(gap).toBeLessThan(1e-6);
  expect(backError).toBe(0);
});

it('hangs each bulb out beyond the curved silk edge, clear of the next length', () => {
  const build = new StackCity().builds.get('west-market')!;
  for (let i = 0; i < BOLTS.length; i += 2) {
    const near = SILK_SPAN.z(BOLTS[i], .5, 1);
    const lamp = build.marks.find(m => m.kind === 'street-lamp' && m.at[0] === -88 && Math.abs(m.at[2] - near) < 1);
    expect(lamp!.at[2] - .215).toBeGreaterThan(near);
    if (i+1 < BOLTS.length) expect(lamp!.at[2] + .215).toBeLessThan(BOLTS[i+1] + SILK_SPAN.start);
  }
});
