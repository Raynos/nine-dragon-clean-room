// The solid half of the quest gates: a closed gate is a static box on a body of its own (never in a world
// stamp). Built at boot, before the save places the Courier, so a loaded spot, a rescue and the open-ground
// check all see a closed gate (project/archive/v1/SAVES.md). The city draws them.
import type RAPIER from '@dimforge/rapier3d-compat';
import { turn, type Physics } from './physics';

/** a gate's foot, its turn about y, and its width along its own z */
export interface GateSpot { id: string; x: number; y: number; z: number; rot: number; w: number }
type Flags = Readonly<Record<string, boolean | number>>;

/** a gate is open once used, or opened by its dungeon's script */
export const gateOpen = (flags: Flags, id: string): boolean => !!flags[`used:${id}`] || !!flags[`open:${id}`];

export class GateSolids {
  private bodies = new Map<string, RAPIER.RigidBody>();

  constructor(private phys: Physics, readonly gates: readonly GateSpot[]) {}

  isOpen(id: string): boolean { return !this.bodies.has(id); }

  set(id: string, open: boolean): void {
    const gt = this.gates.find((g) => g.id === id);
    if (!gt) return;
    const body = this.bodies.get(id);
    if (!open && !body) this.bodies.set(id, this.phys.addStatic([{ x: gt.x, y: gt.y + 1.5, z: gt.z, hx: 0.2, hy: 1.5, hz: gt.w / 2, rot: turn('y', gt.rot) }]));
    else if (open && body) { this.phys.world.removeRigidBody(body); this.bodies.delete(id); }
  }

  /** every gate as the progress says: closed unless used or opened */
  sync(flags: Flags): void {
    for (const gt of this.gates) this.set(gt.id, gateOpen(flags, gt.id));
  }
}
