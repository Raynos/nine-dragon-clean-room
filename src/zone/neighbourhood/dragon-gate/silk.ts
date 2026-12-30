// The flight belongs to the square's moving scenery. Only its market in
// the open world has someone to return the kites to and a save to keep.
import type { Vec } from '../../../core/hook';

export type Silk = 'red' | 'jade';
export interface KiteHook { at: Vec; yaw: number }
export interface KiteHand {
  pos: Vec;
  vel: Vec;
  /** Current visible canopy, used only to seat the caught ribbon for drawing. */
  crown?: Vec;
  axis?: Vec;
  open: number;
  facing: number;
  grounded: boolean;
  st: string;
}

/** A sail is 1.02 m high. The streamer starts at its foot. */
export interface KitePose {
  silk: Silk;
  at: Vec;
  right: Vec;
  up: Vec;
  normal: Vec;
  size: number;
  flutter: number;
  phase: number;
  tail: readonly Vec[];
  held: boolean;
  home: boolean;
  /** A folded parcel carried at the waist or being pulled up by the stallholder. */
  pleat?: number;
  cord?: readonly Vec[];
  /** The tip the trailing wish slips over on its way down. */
  rib?: Vec;
  /** As the cloth closes, the rising wind lifts the dangling end. */
  lift?: number;
}

export interface Keeper {
  available(silk: Silk): boolean;
  take(silk: Silk): void;
  hook(silk: Silk): KiteHook | null;
  /** Zero on the sash, then seconds into the handover. Null once hanging or if never caught. */
  parcel?(silk: Silk): number | null;
}

const keepers = new WeakMap<object, Keeper>();

export function keeperIn(scene: object): Keeper | undefined {
  return keepers.get(scene);
}

export function keepSilk(scene: object, who: Keeper): () => void {
  keepers.set(scene, who);
  return () => { if (keepers.get(scene) === who) keepers.delete(scene); };
}
