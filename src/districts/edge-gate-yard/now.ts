// How things stand in the yard this moment: whoever plays there says so (src/one/stories/edge-gate-yard), and ./look.ts draws it. By itself the train waits and the cars stand.
import type { State } from './train';

export const NOW: { train: State; /** s since the cars were let go; null: they stand */ rolls: number | null; /** the brake: 0 off, 1 pulled right down */ brake: number; /** the films in which the train goes out or is stopped: only in them the gate, the siding and the cars that stand outside the city's side are drawn */ out: boolean; /** the gate, whatever the train does: 0 shut, 1 open; null: as the train wants it */ gate: number | null } = { train: { how: 'there', t: 0 }, rolls: null, brake: 0, out: false, gate: null };
export function restsYard(): void { NOW.train = { how: 'there', t: 0 }; NOW.rolls = null; NOW.brake = 0; NOW.gate = null; NOW.out = false; }
