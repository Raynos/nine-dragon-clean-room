import { expect, it, vi } from 'vitest';
import { Triangle } from 'three';
import { HO } from '../../src/foes/clips/crew';
import { makeBody } from '../../src/hero/body';
import { ClothGeo } from '../../src/hero/cloth';
import { ClothSim } from '../../src/hero/clothsim';
import { boots, coatUpper, sleeves, trousers } from '../../src/hero/garments';
import { Geo } from '../../src/hero/geo';
import { resolveParams, TIERS } from '../../src/hero/params';
import { buildRig } from '../../src/hero/skeleton';

it('stitches both shoulders without searching the entire opposite panel', () => {
  const p = resolveParams(HO.params, HO.seed), out = HO.outfit, tier = TIERS.hero;
  const B = makeBody(buildRig(p, out.boots.sole, tier.fingers), p, tier.q);
  const gear = new Geo(), fit = { B, out, gear, cloth: new ClothGeo(), sim: new ClothSim(), sheets: [] };
  trousers(fit);
  boots(fit);
  coatUpper(fit);
  const normals = gear.nrm.slice(), colours = gear.col.slice(), weights = gear.sw.slice();
  const probe = vi.spyOn(Triangle.prototype, 'closestPointToPoint');
  let count = 0;
  try {
    sleeves(fit);
    count = probe.mock.calls.length;
  } finally {
    probe.mockRestore();
  }
  // Ho's two seams used to require 236,687 exact point-triangle distances.
  expect(count).toBeLessThan(25_000);
  for (const side of [-1, 1]) {
    let stitched = 0;
    for (let i = 0; i < normals.length / 3; i++) {
      if (gear.pos[3 * i] * side <= 0 || normals[3 * i] === gear.nrm[3 * i]) continue;
      stitched++;
      expect(gear.col[4 * i]).not.toBe(colours[4 * i]);
      expect(gear.sw[4 * i]).not.toBe(weights[4 * i]);
      expect(Math.hypot(...gear.nrm.slice(3 * i, 3 * i + 3))).toBeCloseTo(1, 6);
    }
    expect(stitched).toBeGreaterThan(30);
  }
});
