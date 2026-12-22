// How long each clip's three parts last where nobody says otherwise (s): wind-up, strike, recovery. A fight says its own.
import type { BlowName } from '../hero/anim/blows';
export const TIMES: Record<BlowName, readonly [number, number, number]> = { cut: [0.15, 0.07, 0.28], back: [0.15, 0.07, 0.28], thrust: [0.24, 0.08, 0.34], cleave: [0.36, 0.1, 0.34], rise: [0.21, 0.08, 0.32], counter: [0.12, 0.09, 0.35] };
