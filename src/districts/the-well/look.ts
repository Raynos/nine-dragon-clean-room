// The Well as the city calls it when he comes near (src/zone/city/district.ts): the art out of the catalogues, and what moves. What is drawn and what is
// solid is in shapes.ts, which a worker reckons; where the art stands, in stands.ts.
import type * as THREE from 'three/webgpu';
import { between } from '../../core/breath';
import { openKitchenStreet } from '../../look/catalogue/kitchen-street';
import { layLuggage } from '../../look/catalogue/luggage';
import { openNightMarket } from '../../look/catalogue/night-market';
import { openWell } from '../../look/catalogue/well';
import { openWestMarket } from '../../look/catalogue/west-market';
import { Green } from '../../look/green/green';
import type { V3 } from '../../look/parts/shape';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { GANGWAY } from './guards';
import { hoist } from './hoist';
import { PEEL, SIGN, onSide } from './marks';
import { moving, type Load } from './ropes';
import { BAGS, KITCHEN, LOADS, NIGHT, WEST, type Put } from './stands';
import { AT, on } from './where';
import { zone } from './zone';

function lay<K extends string>(g: Green, props: { put(g: Green, name: K, o?: { dirt?: number }): number }, all: readonly Put<K>[]): void { for (const [name, deg, r, turn, y = 0, by = 0] of all) g.at([...on(deg, r, y, by)] as [number, number, number], deg + turn, () => props.put(g, name, { dirt: 0.65 })); }
export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> {
  const { prints: _, ...s } = await shapesOf(card.id, { phone });
  const things: THREE.Object3D[] = []; let draw: ((dt: number) => void) | undefined, end: (() => void) | undefined, ride: ReturnType<typeof hoist> | undefined;
  if (typeof document !== 'undefined') try {
    const [west, kitchen, night, own, bags, school] = await Promise.all([openWestMarket(), openKitchenStreet(), openNightMarket(), openWell(), layLuggage(BAGS), layLuggage([{ name: 'satchel', at: [0, -0.5, 0], paint: 'brown' }])]);
    await between((function* (): Generator<undefined, void> {
      const [a, b, c, w] = [new Green(), new Green(), new Green(), new Green()];
      yield; lay(a, west, WEST); for (const [name, x, z, turn, y = 0] of LOADS) a.at([x, y, z], turn, () => west.put(a, name, { dirt: 0.65 })); yield; lay(b, kitchen, KITCHEN); lay(c, night, NIGHT); if (GANGWAY.shut) w.at([GANGWAY.at[0], 0, GANGWAY.at[1]], GANGWAY.turn, () => own.put(w, 'lift-gate', { dirt: 0.3 })); onSide(w, () => { for (const [name, { u, y }] of [['rope-neon', SIGN], ['rope-tubes', SIGN], ['teal-peel', PEEL]] as const) w.at([u, y, 0.1], 0, () => own.put(w, name, { dirt: 0.3 })); }); yield;
      /** what hangs on a hook: its own top just under it */
      const hung = <K extends string>(props: { put(g: Green, name: K, o?: { dirt?: number }): number; mesh(g: Green): THREE.Object3D }, all: readonly (readonly [K, V3, number])[]): THREE.Object3D => { const g = new Green(); for (const [name, at, turn] of all) g.at([...at] as [number, number, number], turn, () => props.put(g, name, { dirt: 0.6 })); const m = props.mesh(g); m.frustumCulled = true; return m; };
      const loads: Record<Load, THREE.Object3D> = {
        dinner: hung(west, [['hamper', [0, -0.62, 0], 10]]), chicken: hung(night, [['bird-cages', [0, -1.72, 0], 0]]), school: school.mesh,
        sacks: hung(west, [['crate-sling', [0, -1.82, 0], 0]]), goods: hung(west, [['loading-basket', [0, -0.95, 0], 0], ['greens-basket', [0, -0.42, 0], 30]]), crate: hung(west, [['crate-sling', [0, -1.82, 0], 45]]), basket: hung(own, [['well-basket', [0, 0, 0], 0]]), tin: hung(own, [['well-tin', [0, 0, 0], 0]]), satchel: hung(own, [['well-satchel', [0, 0, 0], 0]]),
      };
      yield; const m = moving(loads), g = new Green(); g.at([0, 0, 0], 0, () => own.put(g, 'hoist-cradle', { dirt: 0.3 })); const cradle = own.mesh(g), up = (ride = hoist(cradle)); draw = (dt) => { m.draw(dt); up.draw(dt); }; end = m.end; things.push(m.group, cradle); for (const made of [() => west.mesh(a), () => kitchen.mesh(b), () => night.mesh(c), () => own.mesh(w), () => bags.mesh]) { yield; const q = made(); q.castShadow = false; things.push(q); }
    })());
  } catch (e) { console.warn('the ropes of The Well hang empty:', e); }
  return { ...s, look: { ...s.look, movers: ride?.movers ?? [] }, at: AT, things, zone, draw, end, ...(ride && { begin: ride.begin }) };
}
