import { expect, test } from 'vitest';
import { finds } from '../../src/districts/west-market/finds';
import { hooks } from '../../src/districts/west-market/hooks';
import { solidsOf } from '../../src/districts/west-market/look';
import { SHELF } from '../../src/districts/west-market/where';
import { Solids } from '../../src/zone/city/hooks-bake';
import { anchorOf } from '../../src/zone/hooks';

const all = new Solids(solidsOf().map(({ yaw, ...b }) => ({ ...b, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } })));
/** the floor there, ours or the city's shelf and road */
const floor = (x: number, y: number, z: number): number => all.floor(x, z, y + 0.3, 1) ?? SHELF;
test('every iron of the market lets him down on a free roof or floor, its ring in the open', () => {
  for (const h of hooks) { const { id, x, y, z, land } = anchorOf(h, 'market'); expect(Math.abs(floor(land.x, land.y, land.z) - land.y), id).toBeLessThan(0.08); expect(all.full(land.x, land.z, land.y + 0.12, land.y + 1.85, 0.36), id).toBe(false); expect(all.full(x, z, y - 0.3, y + 0.3, 0.12), `${id}, ring`).toBe(false); }
});
test('every hidden thing and the viewpoint can be stood at', () => {
  for (const { id, on } of [...finds.views, ...finds.hidden]) { const { x, y, z } = on!.at, f = floor(x, y, z); expect(Math.abs(f - y), id).toBeLessThan(0.3); expect(all.full(x, z, f + 0.12, f + 1.85, 0.36), id).toBe(false); }
});
