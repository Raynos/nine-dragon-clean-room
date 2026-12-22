// The night market as the mission's page opens it: the place itself, its painted signs, the cooked-food
// stalls and small things of the art catalogue, and what must be done once a frame.
//
//   const parts = await nightMarket();      // PlaceParts of pages/one/types.ts, and `states` and `grille` for the beats
import type * as THREE from 'three/webgpu';
import { LAID, STANDS, marketProps } from '../catalogue/market-props';
import { uniform } from '../tsl';
import type { Solid } from '../../core/place';
import { marketBetween, type MarketPlace } from './market';
import { printed } from './prints';

export interface NightMarket extends MarketPlace { things: THREE.Object3D[]; /** `lit`: how much of the market's light is on, 0 to 1 */ draw(dt: number, light: { readonly lit?: number }): void }
export async function nightMarket(): Promise<NightMarket> {
  const m = await marketBetween(), power = uniform(1), [signs, props] = await Promise.all([printed(m.prints, power), marketProps(STANDS, LAID)]);
  m.states.takes(props.kept);
  m.ground.solids.push(...props.solids.map(({ yaw, ...q }): Solid => ({ tone: 'wall', ...q, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } }))); m.solids.push(...props.solids);
  return Object.assign(m, { things: [signs, props.mesh], draw(_dt: number, light: { readonly lit?: number }) { power.value = light.lit ?? 1; } });
}
