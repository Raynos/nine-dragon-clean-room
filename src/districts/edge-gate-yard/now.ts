// How things stand in the yard this moment: whoever plays there says so (src/one/stories/edge-gate-yard), and ./look.ts draws it. By itself the train waits and the cars stand.
import type { State } from './train';

export const NOW: { train: State; /** s since the cars were let go; null: they stand */ rolls: number | null; /** the brake: 0 off, 1 pulled right down */ brake: number } = { train: { how: 'there', t: 0 }, rolls: null, brake: 0 };
export function restsYard(): void { NOW.train = { how: 'there', t: 0 }; NOW.rolls = null; NOW.brake = 0; }
