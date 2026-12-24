// The eastern cliff's piece of the north road: its line, for the card, the plan and the people. (The card is loaded by every player at the start: nothing heavy here.)
import { road } from '../north-road/road';

/** from the dam to the end of the street over the public stair (../hum-stair/plan.ts) */
export const WAY = [[87.9, -206], [87.7, -199.7], [87.5, -192.7], [87.6, -184.8], [89.8, -176.8], [94.1, -168.9], [97.2, -160.9], [98, -152.8], [97.9, -144.7], [96.5, -136.6], [92.7, -128.5], [88.9, -120.5], [87.6, -113.2]] as const;
export const M = road(WAY);
/** m along: the stall that sells what is left of the soup */ export const STALL = 48;
/** m along: the opening in the low wall, to the gardens behind the dam (../dam-gardens) */ export const GAP = [17, 20.6] as const;
