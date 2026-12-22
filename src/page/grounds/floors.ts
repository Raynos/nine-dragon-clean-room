// Six floors side by side, one of each kind, to hear by walking across them (src/audio/body-sounds.ts).
import type { Floor } from '../../core/physics';
import type { Label, Solid } from '../../core/place';
import type { Built, Ground } from '../ground';

export const KINDS: readonly Floor[] = ['stone', 'wood', 'metal', 'tile', 'wet', 'dirt'];
const Y = 250, WIDE = 5, LONG = 12;
/** the middle of the strip of each kind */
export const stripAt = (i: number): { x: number; y: number; z: number } => ({ x: (i - (KINDS.length - 1) / 2) * WIDE, y: Y + 0.05, z: 0 });

export function buildFloors(): Built {
  const wide = KINDS.length * WIDE, solids: Solid[] = [], labels: Label[] = [];
  // (a stone quay before them and behind them, and the strips let in flush between)
  for (const s of [-1, 1]) solids.push({ tone: 'floor', x: 0, y: Y - 1, z: s * (LONG / 2 + 8), hx: wide / 2 + 8, hy: 1, hz: 8 });
  for (const s of [-1, 1]) solids.push({ tone: 'floor', x: s * (wide / 2 + 4), y: Y - 1, z: 0, hx: 4, hy: 1, hz: LONG / 2 });
  KINDS.forEach((floor, i) => {
    const at = stripAt(i); solids.push({ tone: i % 2 ? 'wall' : 'floor', floor, x: at.x, y: Y - 1, z: 0, hx: WIDE / 2, hy: 1, hz: LONG / 2 });
    labels.push({ text: floor, x: at.x, y: Y + 2.6, z: -LONG / 2 });
  });
  const start = { x: stripAt(0).x - WIDE, y: Y + 0.05, z: 0 };
  return { geo: { solids, anchors: [], updrafts: [], labels, spawn: start }, land: { height: () => Y - 2, x0: -64, z0: -64, x1: 64, z1: 64 }, stations: [{ id: 'side', name: 'Beside the stone', at: start, facing: Math.PI / 2 }, { id: 'front', name: 'Before them', at: { x: 0, y: Y + 0.05, z: 12 }, facing: Math.PI }] };
}
export const grounds: Ground[] = [{ id: 'floors', name: 'Six floors to hear', make: buildFloors }];
