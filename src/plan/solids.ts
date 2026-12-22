// The pieces as solid boxes, for physics and for a first grey picture. Every box keeps the number of its piece, so what falls takes its box along.
import type { BoxCol } from '../core/physics';
import type { Graph } from '../fall/graph';

/** `rock`: the blocks of a hall's roof and the rock round it too. The ground itself is the caller's */
export function solids(g: Graph, rock = true): (BoxCol & { piece: number })[] {
  return g.pieces.flatMap((p, piece) => {
    if (p.kind === 'rock' && !rock) return [];
    const a = p.yaw / 2, b = p.tilt / 2, flat = Math.abs(a) < 1e-9 && Math.abs(b) < 1e-9;
    return [{ piece, x: p.x, y: p.y, z: p.z, hx: p.hx, hy: p.hy, hz: p.hz, ...(flat ? {} : { rot: { x: Math.sin(a) * Math.sin(b), y: Math.sin(a) * Math.cos(b), z: Math.cos(a) * Math.sin(b), w: Math.cos(a) * Math.cos(b) } }) }];
  });
}
