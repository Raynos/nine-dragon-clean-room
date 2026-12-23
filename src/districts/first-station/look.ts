// The First Station as the city calls it when he comes near (src/zone/city/district.ts): what is drawn and solid (shapes.ts), and what hangs and stands in
// it out of the art catalogue.
import type * as THREE from 'three/webgpu';
import { openFirstStation } from '../../look/catalogue/first-station';
import { openKitchenStreet, type KitchenStreetName } from '../../look/catalogue/kitchen-street';
import { openStore } from '../../look/catalogue/store';
import { Green } from '../../look/green/green';
import type { V3 } from '../../look/hall/paints';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card as wheels } from '../first-station-wheels/card';
import { card } from './card';
import { DIAL, dials } from './dials';
import { doors, shuts } from './doors';
import { HUNG, STORED, plates } from './dressing';
import { WHITE, whiteness } from './hall';
import { AMBER, LIGHT } from './now';
import { FLOOR as F } from './where';
import { zone } from './zone';

/** the kitchen at the head of the tables, before the steps: which, where, how it is turned */
const GEAR: readonly (readonly [KitchenStreetName, V3, number])[] = [['noodle-stove', [-66.7, F, -1.3], 180], ['noodle-stove', [-64.5, F, -1.3], 180], ['stock-pot', [-64.3, F + 0.86, -3], 0], ['steamers', [-66.8, F + 0.86, -3], 12], ['steamer-shelf', [-68.7, F, -1.2], 180], ['pot-trolley', [-72.9, F, -5.7], 0]];
/** (all in one go would hold the game up as he comes near) */
const pause = (): Promise<void> => new Promise((done) => { setTimeout(done, 16); });
/** a kit that doesn't come leaves its things out, and nothing else */
const comes = async <T>(kit: () => Promise<T>, without: string): Promise<T | null> => { if (typeof document === 'undefined') return null; try { return await kit(); } catch (e) { console.warn(`the station has no ${without}:`, e); return null; } };
const laid = (mesh: THREE.Object3D): THREE.Object3D => { mesh.castShadow = false; return mesh; };

export async function load({ phone = false, done }: Partial<Asked> = {}): Promise<Looks> {
  const [{ prints: _, ...drawn }, set, kitchen, store] = await Promise.all([shapesOf(card.id, { phone }), comes(openFirstStation, 'set'), comes(openKitchenStreet, 'kitchen'), comes(openStore, 'rice')]), things: THREE.Object3D[] = [...plates(), dials()];
  if (set) { await pause(); const g = new Green(); for (const [name, at, turn, near] of HUNG()) g.at(at, turn, () => set.put(g, name, { dirt: 0.75, ...(near === undefined ? {} : { near }) })); things.push(laid(set.mesh(g))); }
  if (kitchen) { await pause(); const g = new Green(); for (const [name, at, turn] of GEAR) g.at(at, turn, () => kitchen.put(g, name, { dirt: 0.6 })); things.push(laid(kitchen.mesh(g))); }
  if (store) { await pause(); const g = new Green(); for (const [name, at, turn] of STORED()) g.at(at, turn, () => store.put(g, name, { dirt: 0.5 })); things.push(laid(store.mesh(g))); }
  // (the station's white lamps are there from the start, dark until the water gate opens: mission 12, and for good after it. In the middle of it the mission says how they are)
  if (done?.(wheels.ways![0]!.until!)) LIGHT.white = 1; const lamps = drawn.lamps ?? [], first = lamps.length; let last = -1;
  return {
    ...drawn, lamps: [...lamps, ...WHITE], look: { ...drawn.look, movers: doors() }, things, zone, begin: shuts,
    carries(hands) {
      // (every picture: when a district comes or goes the city puts all its lamps back to full)
      const { white } = LIGHT, rest = white !== last && (white === 0 || white === 1); last = white;
      WHITE.forEach((l, i) => { hands.level(first + i, AMBER.white * whiteness(white, l), rest); }); /* (the wall of dials is somewhere else) */ lamps.forEach((l, i) => { if (Math.abs(l.at[0] - DIAL.x - 1.5) > 2 || Math.abs(l.at[2] - DIAL.z) > 6) hands.level(i, 1 - (1 - AMBER.keeps) * whiteness(white, l), rest); });
    },
  };
}
