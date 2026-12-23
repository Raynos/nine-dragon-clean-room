// Coffin Row as the city calls it when he comes near (src/zone/city/district.ts). The two roads with their homes, the way up through three of them, and what stands between.
import * as THREE from 'three/webgpu';
import { hash2 } from '../../core/rng';
import type { Solid } from '../../core/place';
import { Green } from '../../look/green/green';
import { line } from '../../look/green/washing';
import { Shape } from '../../look/parts/shape';
import type { Asked, Looks } from '../../zone/city/district';
import { HOMES, RISE, STANDS } from './climb';
import { CURTAIN, doorway, doorwaySolids, hall, hallSolids, shadeOfHall } from './hall';
import { balcony, curtain, doorLamps, insides, outsides, RAIL_GAP, WARM } from './homes-look';
import { letters, letterSolids } from './letters';
import { climbs, type Cut } from './life';
import { INSIDE, lived } from './lived';
import { cells, DOORWAY, frame, FULL, hung as hangs, RACKS } from './racks';
import { linings, mouths } from './mouths';
import { boardSolids } from './roads';
import { growth, rock } from './rock';
import { stairs } from './stairs';
import { counters, stalls } from './stalls';
import { things } from './things';
import { balconyGuard, guards, railSolids, roads, roofGuard, workLamps } from './way';
import { BAY, INTO_CITY, on, solidOf } from './where';
import { zone } from './zone';

/** the railing's body, less the gap */
const rails = (): Solid[] => ([[-2.9, RAIL_GAP.x[0]], [RAIL_GAP.x[1], 2.9]] as const).map((x) => solidOf({ x, y: [RISE, RISE + 1.05], z: [RAIL_GAP.z - .04, RAIL_GAP.z + .04] }));
/** One light to a rack: its homes' small lamps together. On a road it reaches the planks and whoever walks there, higher up only the homes round it */
const COOL = [.7, .87, 1] as const;
const lamps = (): Shape['lamps'] => { const s = new Shape(); for (const r of RACKS) { const lit = cells(r).filter((c) => c.lit);
  // (at the foot of the climb each row has its own small lamp, inside: one before the rack burned its beams yellow and left the beds dark)
  if (FULL.includes(r.id)) { s.at([r.x, r.y, r.z], r.turn, () => { for (const c of cells(r)) if (INSIDE(c)) s.lamp({ at: [c.at[0], c.at[1] + .6, .8], colour: c.row === 2 && r.id === 8 ? COOL : WARM, power: 1.7, reach: 1.7, kind: 'lamp' }); s.lamp({ at: [0, 1.7, 2.1], colour: WARM, power: 2.6, reach: 6, kind: 'lamp' }); }); continue; }
  if (lit.length) s.at([r.x, r.y, r.z], r.turn, () => s.lamp({ at: [0, r.up ? 1.2 : 1.7, 1.8], colour: hash2(r.id, 87) < .14 ? COOL : WARM, power: (r.up ? 2 : 3) + 1.5 * lit.length, reach: r.up ? 5 : 7.5, kind: 'lamp' })); } return s.lamps; };
const CURTAINS = [{ home: 0, tint: [.5, .16, .12] }, { home: 1, tint: [.16, .32, .36] }] as const;

/** Washing outside the upper road's railing, as high as its hand rail: whoever stands on the lower road has it against the sky. Two iron arms hold each line */
const DRY = [[-99.2, -94.7, 11], [-83.6, -79.4, 12]] as const;
function washing(c: Green, s: Shape): void {
  for (const [z0, z1, seed] of DRY) { const [a, b] = [z1, z0].map((z): [number, number, number] => { const p = on('high', z, 2.62), q = on('high', z, 2.15); s.tube([[q.x, q.y + 1.02, q.z], [p.x, p.y + 1.06, p.z]], .014, { scan: 'plain', tint: [.05, .045, .04], metal: 1, wet: .4 }, 5, true); return [p.x, p.y + 1.05, p.z]; }) as [[number, number, number], [number, number, number]]; line(c, s, a, b, { seed, near: 1, only: 'faded', pegs: 2, sag: .045 }); }
}
export async function load(_: Asked): Promise<Looks> {
  const cut: Cut = { inside: false, under: false, door: false, hall: false }, inner = new Shape(), way = new Shape(), low = new Shape(), high = new Shape(), front = new Shape(), before = new Shape(), chows = new Shape(), zero = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  inner.at(BAY.at, BAY.turn, () => { insides(inner); doorLamps(inner); }); outsides(front); balcony(before); hall(chows); doorway(way);
  roads(way); workLamps(way); mouths(way); linings(way); stairs(way); stalls(way); letters(way); const dries = new Green(); washing(dries, way); for (const r of RACKS) { const into = r.y > 155 ? high : low; into.at([r.x, r.y, r.z], r.turn, () => { hangs(into, r); lived(into, r); frame(into, r, !RACKS.some((q) => q.up === r.up + 1 && Math.hypot(q.x - r.x, q.z - r.z) < 1 && Math.abs(q.y - r.y) < 4)); }); }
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
    look: { rock: rock(142.5, 173, -126.5, -49.5), green: growth(), cloth: dries, shapes: { 'coffin-row-homes': inner, 'coffin-row-way': way, 'coffin-row-low': low, 'coffin-row-high': high }, movers: [{ shape: front, at: shown(() => !cut.inside) }, { shape: before, at: shown(() => !cut.under) }, { shape: chows, at: (_s, m) => { m.identity(); if (!cut.hall) m.scale(zero); } }, { shape: cloth, at: drape }, ...hung] },
    things: typeof document === 'undefined' ? [] : await things(), lamps: [...inner.lamps, ...way.lamps, ...lamps(), ...chows.lamps], solids: [...HOMES.map((h) => solidOf(h.box)), ...STANDS.filter((q) => q.what === 'balcony').map((b) => solidOf(b)), ...doorwaySolids(), ...shadeOfHall()], ground: { solids: [...rails(), ...railSolids(), ...guards(), balconyGuard(), ...roofGuard(), ...boardSolids(), ...counters(), ...letterSolids(), ...doorwaySolids(), ...hallSolids()] }, zone, begin: (game) => climbs(game, cut),
  };
}
