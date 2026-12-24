// The dam of the north road: its line and its edges, for the card, the plan and the people. (The card is loaded by every player at the start: nothing heavy here.)
import { DAM, road } from '../north-road/road';

export const WAY = [[-105.9, -208.1], [-96.8, -213.2], [-88.9, -217.3], [-80.8, -221.1], [-72.5, -224.7], [-64.1, -227.8], [-55.5, -230.6], [-46.7, -233], [-37.8, -234.9], [-28.8, -236.4], [-19.7, -237.4], [-10.6, -237.9], [-1.4, -237.9], [7.7, -237.4], [16.8, -236.4], [25.8, -234.9], [34.7, -233], [43.5, -230.6], [52.1, -227.8], [60.5, -224.7], [68.8, -221.1], [76.9, -217.3], [84.8, -213.2], [93.9, -208.1]] as const;
export const M = road(WAY);
/** m along: where a line of the road comes past an x */
const alongAt = (x: number, across: number): number => { let a = 0; while (M.on(a, across).at[0] < x) a += .05; return a; };
/** the valve house stands on the dam's northern half (x, z of its walls), and leaves 4 m of road before its door */
export const HOUSE = { x: [-7.9, 5.1], z: [-243.15, -236.65], high: 5.1 } as const;
/** m along: from where to where the wall runs over the city (the roads on the cliffs come in at its ends), and where the house interrupts the one over the sea */
export const CITY = [alongAt(-96.6, DAM), alongAt(83.7, DAM)] as const, SEA = [alongAt(HOUSE.x[0] - .3, -DAM), alongAt(HOUSE.x[1] + .3, -DAM)] as const;
/** m along: the counter with the warm soup, the two stalls, and the middle of the gang's ground */
export const SOUP = 136, STALLS = [88, 168] as const, CAMP = 50, MIDDLE = alongAt(-10, 0);
