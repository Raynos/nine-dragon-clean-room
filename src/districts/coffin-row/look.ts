// Coffin Row as the city calls it when he comes near (src/zone/city/district.ts). So far the bay of the climb; the rest of the two roads comes next, and the district is shut.
import * as THREE from 'three/webgpu';
import type { Solid } from '../../core/place';
import { Shape } from '../../look/parts/shape';
import type { Asked, Looks } from '../../zone/city/district';
import { HOMES, RISE, STANDS } from './climb';
import { balcony, curtain, insides, outsides, RAIL_GAP, railing } from './homes-look';
import { climbs, type Cut } from './life';
import { boards, boardSolids, DEEP } from './roads';
import { BAY, INTO_CITY, solidOf } from './where';

/** the railing's body, less the gap */
const rails = (): Solid[] => ([[-2.9, RAIL_GAP.x[0]], [RAIL_GAP.x[1], 2.9]] as const).map((x) => solidOf({ x, y: [RISE, RISE + 1.05], z: [RAIL_GAP.z - .04, RAIL_GAP.z + .04] }));
const CURTAINS = [{ home: 0, tint: [.5, .16, .12] }, { home: 1, tint: [.16, .32, .36] }] as const;

export async function load(_: Asked): Promise<Looks> {
  const cut: Cut = { inside: false, under: false }, inner = new Shape(), front = new Shape(), before = new Shape(), zero = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  inner.at(BAY.at, BAY.turn, () => { insides(inner); railing(inner); }); outsides(front); balcony(before);
  // the joints of both roads: planks laid across, a finger proud
  for (const { at, long, thick, turn } of boards()) inner.at(at, turn, () => { const n = Math.max(2, Math.round(long / .17)); for (let i = 0; i < n; i++) inner.box([-long / 2 + long * i / n + .006, -thick + .012, -DEEP / 2 + .02 * (i % 3)], [-long / 2 + long * (i + 1) / n - .006, .012, DEEP / 2 - .03 * (i % 2)], { scan: 'wood-planks', tint: [1.02, .8, .62], wet: .35, grime: .5 }, { bevel: .006, shift: i }); });
  const shown = (when: () => boolean) => (_s: number, m: THREE.Matrix4): void => { m.copy(INTO_CITY); if (!when()) m.scale(zero); };
  const hung = CURTAINS.map(({ home, tint }, i) => {
    const c = HOMES[home]!.cuts.find((q) => q.y[1] - q.y[0] > 1)!, s = new Shape(), at = new THREE.Vector3(c.x[0], c.y[1] - .02, HOMES[home]!.box.z[1] + .03), q = new THREE.Quaternion(), own = new THREE.Matrix4(), size = one.clone(); curtain(s, c.x[1] - c.x[0], c.y[1] - c.y[0] - .06, tint, i * 2.1);
    // (while he is inside it is drawn aside: he has just come through it, or is about to)
    let aside = 0; return { shape: s, at: (t: number, m: THREE.Matrix4) => { aside += ((cut.inside ? 1 : 0) - aside) * .12; q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), .04 * Math.sin(t * 1.1 + i)); size.set(1 - .74 * aside, 1, 1 + aside); m.copy(INTO_CITY).multiply(own.compose(at, q, size)); } };
  });
  return {
    look: { shapes: { 'coffin-row-homes': inner }, movers: [{ shape: front, at: shown(() => !cut.inside) }, { shape: before, at: shown(() => !cut.under) }, ...hung] },
    lamps: inner.lamps, solids: [...HOMES.map((h) => solidOf(h.box)), ...STANDS.filter((q) => q.what === 'balcony').map((b) => solidOf(b))], ground: { solids: [...rails(), ...boardSolids()] }, begin: (game) => climbs(game, cut),
  };
}
