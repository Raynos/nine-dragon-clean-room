// People by the measure of the north road: for the lists of its three parts.
import type { Vec } from '../../core/hook';
import type { Stands } from '../../zone/people';
import type { Measure } from '../station-road/along';
import { put, Y } from './road';

/** `turn` 0 looks across the road from the gorge to the other side, 180 to the gorge, -90 onwards from Kitchen Line to Station Road, 90 back */
export const folk = (m: Measure) => {
  const at = (along: number, across: number): Vec => { const [x, z] = put(m, along, across); return { x, y: Y + .03, z }; };
  const one = (id: string, along: number, across: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(along, across), facing: put(m, along, across, turn)[2] * Math.PI / 180, does, role: 'watcher', ...more });
  /** on a bench whose middle is there and that looks to the gorge */ const sits = (id: string, along: number, across: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => one(id, along, across, 180, does, { role: 'sitter', seat: .46, ...more });
  /** a way along the road, a place every 6 m or so */ const way = (from: number, to: number, across: number): Vec[] => { const n = Math.max(1, Math.round(Math.abs(to - from) / 6)); return Array.from({ length: n + 1 }, (_, i) => at(from + (to - from) * i / n, across)); };
  return { at, one, sits, way };
};
