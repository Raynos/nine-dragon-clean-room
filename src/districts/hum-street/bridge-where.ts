// Where the Gauge's bridge lies, for the card and the camps, which load no looks.
/** its middle, the turn that lays +x along it, and how far it goes both ways; `half`: from the middle to its rails */
export const BRIDGE = { at: [46.98, 215.08, -159.77], turn: 202.83, from: -19.4, to: 27.4, half: 2.42 } as const, /** where their gate stands */ GATE = 2, /** the planks lie this high over the city's deck */ UP = .03, /** the rail on the long side of the slant begins here */ LONG = -21.4;
const A = BRIDGE.turn * Math.PI / 180, C = Math.cos(A), N = Math.sin(A);
export const TURNED = { x: 0, y: Math.sin(A / 2), z: 0, w: Math.cos(A / 2) } as const;
/** a place on it in the city's metres */
export const over = (t: number, o: number, up = 0): [number, number, number] => [BRIDGE.at[0] + C * t + N * o, BRIDGE.at[1] + up, BRIDGE.at[2] - N * t + C * o];
/** the flat trolley on the track, and the crates under their tarpaulin beside it: from, to, and to the side from, to */
export const TROLLEY = [-12.8, -11.1, -.86, .5] as const, CRATES = [-9.7, -8.1, -2.3, -1.45] as const;
/** the tea cart on the live row: from, to, and to the side from its counter's edge to the back, behind which she stands */
export const CART = { from: -17.1, to: -15.4, near: .98, far: 1.72 } as const;
/** he looks along it, away from the landing, or back to it */
export const AWAY = Math.atan2(C, -N), BACK = AWAY + Math.PI;
