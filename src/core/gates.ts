// The solid half of the quest gates (the pagoda's dungeon doors): a closed gate is a static G_WORLD box
// on a body of its own (never in a world stamp). Built at boot, before the save places the Courier, so a
// loaded spot, a rescue and the open-ground check all see a closed gate (docs/SAVES.md). World draws them.
import type RAPIER from '@dimforge/rapier3d-compat';
import type { PropSpot } from '../world/ctx';
import type { Physics } from './physics';

export interface GateSpot { id: string; x: number; y: number; z: number; rot: number; w: number }

/** the gates the shafts lay out (spots of kind 'gate') */
export function gateSpots(spots: readonly PropSpot[]): GateSpot[] {
  return spots.filter((s) => s.kind === 'gate').map((s) => ({ id: s.data.id, x: s.x, y: s.y, z: s.z, rot: s.rot, w: s.data?.w ?? 3 }));
}

/** a gate is open once used, or opened by its dungeon's script */
export const gateOpen = (flags: Readonly<Record<string, boolean | number>>, id: string): boolean => !!flags[`used:${id}`] || !!flags[`open:${id}`];

export class GateSolids {
  readonly gates: GateSpot[];
  private bodies = new Map<string, RAPIER.RigidBody>();

  constructor(private phys: Physics, spots: readonly PropSpot[]) {
    this.gates = gateSpots(spots);
  }

  isOpen(id: string): boolean { return !this.bodies.has(id); }

  set(id: string, open: boolean): void {
    const gt = this.gates.find((g) => g.id === id);
    if (!gt) return;
    const body = this.bodies.get(id);
    if (!open && !body) this.bodies.set(id, this.phys.addStatic([{ x: gt.x, y: gt.y + 1.5, z: gt.z, hx: 0.2, hy: 1.5, hz: gt.w / 2, rotY: gt.rot }]));
    else if (open && body) { this.phys.world.removeRigidBody(body); this.bodies.delete(id); }
  }

  /** every gate as the progress says: closed unless used or opened */
  sync(flags: Readonly<Record<string, boolean | number>>): void {
    for (const gt of this.gates) this.set(gt.id, gateOpen(flags, gt.id));
  }
}

/**
 * The boot's solid world before any position is judged: the shared shafts and the quest gates as the
 * progress has them. Game.init calls this before placeFromSave; the tests build through it too.
 */
export function addBootSolids(phys: Physics, shafts: { colliders: Parameters<Physics['addBase']>[0]; tris?: Parameters<Physics['addBase']>[1]; spots: readonly PropSpot[] }, flags: Readonly<Record<string, boolean | number>>): GateSolids {
  phys.addBase(shafts.colliders, shafts.tris);
  const gates = new GateSolids(phys, shafts.spots);
  gates.sync(flags);
  return gates;
}
