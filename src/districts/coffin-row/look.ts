// Coffin Row as the city calls it when he comes near (src/zone/city/district.ts). The two roads with their homes, the way up through three of them, and what stands between.
// What stands still is in shapes.ts; here is what moves: whatever hides itself from a lens inside, and the curtains.
import * as THREE from 'three/webgpu';
import { Shape } from '../../look/parts/shape';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { HOMES } from './climb';
import { CURTAIN, hall } from './hall';
import { balcony, curtain, outsides } from './homes-look';
import { climbs, type Cut } from './life';
import { DOORWAY } from './racks';
import { things } from './things';
import { INTO_CITY } from './where';
import { zone } from './zone';

const CURTAINS = [{ home: 0, tint: [.5, .16, .12] }, { home: 1, tint: [.16, .32, .36] }] as const;

export async function load({ phone }: Asked): Promise<Looks> {
  const cut: Cut = { inside: false, under: false, door: false, hall: false }, { prints: _, ...drawn } = await shapesOf(card.id, { phone }), front = new Shape(), before = new Shape(), chows = new Shape(), zero = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  outsides(front); balcony(before); hall(chows);
  const shown = (when: () => boolean) => (_s: number, m: THREE.Matrix4): void => { m.copy(INTO_CITY); if (!when()) m.scale(zero); };
  const hung = CURTAINS.map(({ home, tint }, i) => {
    const c = HOMES[home]!.cuts.find((q) => q.y[1] - q.y[0] > 1)!, s = new Shape(), at = new THREE.Vector3(c.x[0], c.y[1] - .02, HOMES[home]!.box.z[1] + .03), q = new THREE.Quaternion(), own = new THREE.Matrix4(), size = one.clone(); curtain(s, c.x[1] - c.x[0], c.y[1] - c.y[0] - .06, tint, i * 2.1);
    // (while he is inside it is drawn aside: he has just come through it, or is about to)
    let aside = 0; return { shape: s, at: (t: number, m: THREE.Matrix4) => { aside += ((cut.inside ? 1 : 0) - aside) * .12; q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), .04 * Math.sin(t * 1.1 + i)); size.set(1 - .74 * aside, 1, 1 + aside); m.copy(INTO_CITY).multiply(own.compose(at, q, size)); } };
  });
  // Chow's curtain is held aside for whoever comes to it, and what lies behind is drawn only then
  const cloth = new Shape(), side = new THREE.Matrix4().compose(new THREE.Vector3(DOORWAY.x, DOORWAY.y, DOORWAY.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), DOORWAY.turn * Math.PI / 180), one), place = new THREE.Matrix4(), at = new THREE.Vector3(...CURTAIN.at), turned = new THREE.Quaternion(), wide = one.clone(); let aside = 0; curtain(cloth, CURTAIN.wide, CURTAIN.long, [.27, .07, .055], 3.3);
  const drape = (t: number, m: THREE.Matrix4): void => { aside += ((cut.door ? 1 : 0) - aside) * .12; turned.setFromAxisAngle(new THREE.Vector3(1, 0, 0), .03 * Math.sin(t * .9)); wide.set(1 - .76 * aside, 1, 1 + aside); m.copy(side).multiply(place.compose(at, turned, wide)); };
  return {
    ...drawn, look: { ...drawn.look, movers: [{ shape: front, at: shown(() => !cut.inside) }, { shape: before, at: shown(() => !cut.under) }, { shape: chows, at: (_s, m) => { m.identity(); if (!cut.hall) m.scale(zero); } }, { shape: cloth, at: drape }, ...hung] },
    things: typeof document === 'undefined' ? [] : await things(), lamps: [...drawn.lamps ?? [], ...chows.lamps], zone, begin: (game) => climbs(game, cut),
  };
}
