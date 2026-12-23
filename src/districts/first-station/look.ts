// The First Station as the city calls it when he comes near (src/zone/city/district.ts): the supper hall (hall.ts), and the kitchens' gear out of the
// art catalogue. Missions 12 and 13 take the hall from the same file.
import type * as THREE from 'three/webgpu';
import { openKitchenStreet, type KitchenStreetName } from '../../look/catalogue/kitchen-street';
import { Green } from '../../look/green/green';
import { Set4 } from '../../one/m4/build';
import type { V3 } from '../../one/m4/paints';
import type { Asked, Looks } from '../../zone/city/district';
import { openFirstStation } from '../../look/catalogue/first-station';
import { HUNG, plates } from './dressing';
import { floors } from './floors';
import { parts } from './hall';
import { FLOOR as F } from './where';
import { zone } from './zone';

/** the kitchen at the head of the tables, before the steps: which, where, how it is turned */
const GEAR: readonly (readonly [KitchenStreetName, V3, number])[] = [['noodle-stove', [-66.7, F, -1.3], 180], ['noodle-stove', [-64.5, F, -1.3], 180], ['stock-pot', [-64.3, F + 0.86, -3], 0], ['steamers', [-66.8, F + 0.86, -3], 12], ['steamer-shelf', [-68.7, F, -1.2], 180], ['pot-trolley', [-72.9, F, -5.7], 0]];
/** (all in one go would hold the game up as he comes near) */
const pause = (): Promise<void> => new Promise((done) => { setTimeout(done, 16); });
export async function load(_: Asked): Promise<Looks> {
  const sets: Set4[] = [], things: THREE.Object3D[] = []; for (const part of parts(false, true)) { const s = new Set4(); part(s); sets.push(s); await pause(); }
  things.push(...plates());
  if (typeof document !== 'undefined') try { const kit = await openFirstStation(), g = new Green(); for (const [name, at, turn, near] of HUNG()) g.at(at, turn, () => kit.put(g, name, { dirt: 0.75, ...(near === undefined ? {} : { near }) })); const m = kit.mesh(g); m.castShadow = false; things.push(m); await pause(); } catch (e) { console.warn('the station has no set:', e); }
  if (typeof document !== 'undefined') try { const kit = await openKitchenStreet(), g = new Green(); for (const [name, at, turn] of GEAR) g.at(at, turn, () => kit.put(g, name, { dirt: 0.6 })); const m = kit.mesh(g); m.castShadow = false; things.push(m); } catch (e) { console.warn('the station has no kitchen:', e); }
  return { look: { shapes: Object.fromEntries(sets.map((s, i) => [`part ${i}`, s.shape])) }, things, lamps: sets.flatMap((s) => s.shape.lamps), solids: sets.flatMap((s) => s.light), ground: { solids: [...sets.flatMap((s) => s.solids), ...floors(), /* the kitchen */ { x: -65.6, y: F + 0.5, z: -1.3, hx: 2.1, hy: 0.5, hz: 0.45, tone: 'wall' }] }, zone };
}
