// What makes the market loud: the second half of its stalls, five kitchens with a dish each, wooden galleries along its walls with people eating on them, neon
// up to the ceiling, a second net of lanterns, and a dragon of lit silk over all the lanes. Only places, in the city's metres: loud-look.ts draws them,
// people.ts puts people there, food.ts sells what the kitchens cook.
//
// Kept free, on purpose: the lions' ring on the square, the round stage's ring, and four places where the market's own gangs are to stand:
// 24, 134 (6 m), -22, 114 (5 m), -42, 70 (6 m), and x -28 to -14, z 132 to 141.
import type { Pose } from '../crowd/poses';
import type { Thing } from '../crowd/things';
import type { Stays } from './life';

type At = readonly [x: number, z: number, turn: number];
const D = Math.PI / 180;

/** more stalls (as life.ts, STALLS): the middle of its back, and where it looks (0 south, 90 east) */
export const MORE: readonly At[] = [
  // an island south of the round stage, two rows back to back, with a gap in the middle to go through
  [-3, 127.3, 180], [-6.4, 128.7, 0], [-3, 128.7, 0], [3.8, 128.7, 0], [7.2, 128.7, 0],
  // between the stage and the lanes, on both sides of the red columns
  [-9.9, 116.8, 90], [-9.9, 111.3, 90], [-11.2, 116.8, -90], [-11.2, 111.3, -90], [11.2, 117.3, -90], [12.5, 117.3, 90], [11.2, 120.7, -90],
  // the west street's northern end, the wall of the stair's house, the kitchens' street, and between its tables
  [-28, 87.2, 90], [-28, 90.6, 90], [13.4, 95.4, 0], [16.7, 95.4, 0], [21.9, 85.4, 90], [21.9, 88.7, 90], [21.9, 92, 90], [30, 91.4, -90], [30, 86.6, -90], [15.4, 113.3, 0], [18.6, 113.3, 0],
  // on the square: two islands west of the lions, and two more at its northern railing
  [-28.5, 77.6, 180], [-28.5, 78.9, 0], [-20, 78.9, 0], [22.2, 66.6, 0], [43.15, 66.6, 0],
];

export type DishLook = 'goose' | 'balls' | 'pots' | 'tofu' | 'soup';
/** The kitchens: where, what they cook (story/dishes.json), the word over them (tools/look/words.json) and its colour */
export interface Hearth { readonly id: string; readonly x: number; readonly z: number; readonly turn: number; readonly look: DishLook; readonly word: string; readonly colour: readonly [number, number, number] }
export const HEARTHS: readonly Hearth[] = [
  { id: 'goose', x: -6.4, z: 127.3, turn: 180, look: 'goose', word: '燒臘', colour: [1, 0.3, 0.05] },
  { id: 'snake-soup', x: 3.8, z: 127.3, turn: 180, look: 'soup', word: '龍', colour: [0.05, 0.85, 0.5] },
  { id: 'clay-pots', x: 7.2, z: 127.3, turn: 180, look: 'pots', word: '家', colour: [1, 0.5, 0.08] },
  { id: 'fish-balls', x: -10.4, z: 93.7, turn: -90, look: 'balls', word: '鮮', colour: [0.1, 0.8, 0.95] },
  { id: 'tofu', x: -20, z: 77.6, turn: 180, look: 'tofu', word: '夜市', colour: [1, 0.12, 0.42] },
];
/** how wide and how deep a kitchen's counter is (m) */
export const HEARTH = { wide: 2.6, deep: 0.8, high: 0.92 } as const;
/** where he stands before it, and whoever cooks behind it (m from its back) */
export const FRONT = 1.75, BEHIND = -0.5;
/** a place so far before (or behind) something that looks to `turn`, and so far to its left as one sees it */
export const off = (x: number, z: number, turn: number, out: number, along = 0): { x: number; z: number } => { const a = turn * D; return { x: x + Math.sin(a) * out + Math.cos(a) * along, z: z + Math.cos(a) * out - Math.sin(a) * along }; };

/** A gallery of boards along a wall: from there to there, how high, which way it looks out, and how deep it is */
export interface Gallery { readonly from: readonly [number, number]; readonly to: readonly [number, number]; readonly y: number; readonly turn: number; readonly deep: number; readonly word: string; readonly colour: readonly [number, number, number] }
export const GALLERIES: readonly Gallery[] = [
  // over the last row of stalls in the south, between the columns
  { from: [1.9, 145.1], to: [20.1, 145.1], y: 4.9, turn: 180, deep: 1.5, word: '海鮮酒家', colour: [0.1, 0.8, 0.95] }, { from: [22, 145.1], to: [30.1, 145.1], y: 4.9, turn: 180, deep: 1.5, word: '茶室', colour: [0.05, 0.85, 0.5] },
  { from: [-28.1, 145.1], to: [-19.9, 145.1], y: 4.9, turn: 180, deep: 1.5, word: '麻雀館', colour: [1, 0.12, 0.42] }, { from: [-18.1, 145.1], to: [-9.6, 145.1], y: 4.9, turn: 180, deep: 1.5, word: '燒臘', colour: [1, 0.5, 0.08] },
  // on both flanks of mission 1's hall, over its doors, and on the house of the stair
  { from: [-9.75, 84.2], to: [-9.75, 102.8], y: 5.6, turn: -90, deep: 1.4, word: '夜市酒家', colour: [1, 0.12, 0.42] }, { from: [12.2, 94.7], to: [20.4, 94.7], y: 5.2, turn: 0, deep: 1.4, word: '麵家', colour: [1, 0.5, 0.08] },
  // and its bare side along the kitchens' street
  { from: [21.15, 83.6], to: [21.15, 94.2], y: 5, turn: 90, deep: 1.4, word: '藥酒', colour: [0.05, 0.85, 0.5] },
];
const POSES: readonly (readonly [Pose, readonly Thing[]])[] = [['rail', []], ['bowl', ['bowl', 'sticks']], ['rail', []], ['laughs', []], ['fan', ['fan']], ['points', []], ['eat', ['bowl', 'sticks']], ['rail', []], ['talk', []], ['listen', []], ['phone', ['phone']]];
/** who eats up there, leans over the rail and looks down */
export const ABOVE: readonly Stays[] = GALLERIES.flatMap(({ from: [x0, z0], to: [x1, z1], y, turn, deep }, g) => {
  const long = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(long / 1.15);
  return Array.from({ length: n }, (_, i) => i).filter((i) => (i * 5 + g) % 7 !== 3).map((i): Stays => { const t = (i + 0.5 + (((i * 7 + g) % 5) - 2) * 0.07) / n, [pose, holds] = POSES[(i * 4 + g) % POSES.length]!, at = off(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, turn, deep - 0.42); return { ...at, y: y + 0.02, face: turn * D + (((i * 3) % 5) - 2) * 0.12, pose, holds, many: true }; });
});

/** neon on the walls over the galleries: x, y, z, the way it looks, the word, its size (m), its colour; `hangs`: out from the wall, letters under each other */
export interface Neon { readonly at: readonly [x: number, y: number, z: number]; readonly turn: number; readonly word: string; readonly size: number; readonly colour: readonly [number, number, number]; readonly hangs?: true }
const PINK = [1, 0.12, 0.42] as const, CYAN = [0.1, 0.8, 0.95] as const, JADE = [0.05, 0.85, 0.5] as const, SUN = [1, 0.5, 0.08] as const, ROSE = [1, 0.2, 0.06] as const;
export const NEON: readonly Neon[] = [
  // the southern houses, from side to side
  { at: [27.5, 11.2, 144.7], turn: 180, word: '龍城', size: 2.6, colour: ROSE }, { at: [11.5, 11.6, 144.7], turn: 180, word: '海鮮酒家', size: 2.1, colour: CYAN }, { at: [-14, 12.2, 144.7], turn: 180, word: '夜市', size: 2.6, colour: PINK }, { at: [-25, 10.6, 144.7], turn: 180, word: '麻雀館', size: 1.7, colour: JADE },
  { at: [22.6, 8.4, 144.9], turn: 180, word: '押', size: 1.9, colour: SUN, hangs: true }, { at: [18.4, 8.6, 144.9], turn: 180, word: '茶室', size: 1.5, colour: JADE, hangs: true }, { at: [4, 9.2, 144.9], turn: 180, word: '藥', size: 1.8, colour: ROSE, hangs: true }, { at: [-10.2, 8.4, 144.9], turn: 180, word: '酒家', size: 1.5, colour: PINK, hangs: true }, { at: [-19.4, 9.2, 144.9], turn: 180, word: '燒臘', size: 1.5, colour: SUN, hangs: true },
  // the western flank of the old hall, seen from the whole street along the gorge
  { at: [-9.9, 12.4, 88.5], turn: -90, word: '夜市', size: 2.6, colour: CYAN }, { at: [-9.9, 11.4, 98.6], turn: -90, word: '龍城', size: 2, colour: ROSE }, { at: [-9.8, 8.8, 93.6], turn: -90, word: '冰', size: 1.7, colour: JADE, hangs: true }, { at: [-9.8, 8.8, 102.6], turn: -90, word: '麵', size: 1.7, colour: SUN, hangs: true },
  // the stair's house, and the eastern flank beside it
  { at: [16.4, 11.2, 95], turn: 0, word: '麵家', size: 2.4, colour: PINK }, { at: [12.8, 8.4, 94.9], turn: 0, word: '布', size: 1.6, colour: CYAN, hangs: true }, { at: [20.2, 8.4, 94.9], turn: 0, word: '酒', size: 1.6, colour: JADE, hangs: true }, { at: [11.9, 10.4, 99.4], turn: 90, word: '海鮮', size: 1.9, colour: SUN },
  { at: [21.4, 10.6, 88.9], turn: 90, word: '龍城', size: 2.4, colour: PINK }, { at: [21.2, 8.6, 84.4], turn: 90, word: '茶', size: 1.6, colour: SUN, hangs: true }, { at: [21.2, 8.6, 93.6], turn: 90, word: '冰', size: 1.6, colour: CYAN, hangs: true },
];

/** a second net of lanterns, higher than the first (floor.ts, STRINGS): x, y, z from there to there */
export const NET: readonly (readonly [readonly [number, number, number], readonly [number, number, number]])[] = [
  [[-29, 9, 84], [-19, 10.2, 94]], [[-19, 10.2, 94], [-29, 9, 104]], [[-29, 9, 104], [-19, 10.2, 114]], [[-19, 10.2, 114], [-29, 9, 124]], [[-29, 9, 124], [-19, 10.2, 134]], [[-19, 10.2, 134], [-29, 9, 144]],
  [[-19, 9.4, 94], [-10, 8.8, 100]], [[-19, 9.4, 134], [-10, 8.6, 126]], [[-19, 9.4, 134], [-9, 9, 144.6]], [[1, 9.6, 134], [-9, 9, 126]], [[1, 9.6, 134], [11, 9, 126]], [[1, 9.6, 134], [1, 9, 144.6]], [[21, 9.4, 134], [11, 9, 126]], [[21, 9.4, 134], [12, 9, 144.6]],
  [[31, 9, 84], [21.4, 9.6, 94]], [[31, 9, 104], [21.4, 9.6, 95]], [[31, 9, 104], [21, 10, 114]], [[31, 9, 124], [21, 10, 114]], [[31, 9, 124], [21, 10, 134]], [[31, 9, 144], [21, 10, 134]],
];
/** The dragon: from its tail over the west street, round behind the round stage, up the kitchens' street to its head. x, height, z */
export const DRAGON: readonly (readonly [number, number, number])[] = [[-24.6, 8.4, 86], [-22.4, 11.4, 93], [-24.6, 9.8, 100], [-22, 12.2, 107], [-24.4, 10.2, 115], [-21.8, 12.4, 123], [-15.6, 10.6, 129.6], [-7, 13, 130.8], [1.4, 11.2, 128.6], [9, 13.4, 130.6], [17.4, 11, 129.4], [24.6, 12.8, 125], [26.6, 10.6, 117], [24.4, 12, 109.6], [26, 9.6, 103]];

/** steam: x, height, z, and how much (0 to 1). Few and small, for each lies before the lens as a sheet */
export const STEAMS: readonly (readonly [number, number, number, number])[] = [
  ...HEARTHS.flatMap(({ x, z, turn, look }): [number, number, number, number][] => (look === 'goose' ? [] : [[-0.6, 0.7], [0.55, 0.6]].map(([along, much]) => { const p = off(x, z, turn, 0.42, along); return [p.x, 1.25, p.z, much!]; }))),
  // a pan at some of the stalls where somebody cooks, and the noodle cart's pot
  [-16.8, 1.35, 125.72, 0.6],
  [-27.4, 1.1, 102.8, 0.45], [-11.6, 1.1, 129.8, 0.45], [14, 1.1, 127.2, 0.45], [29.4, 1.1, 106.1, 0.4], [12.9, 1.1, 117.3, 0.4],
];

/** who cooks, and who waits before each kitchen */
export const COOKS: readonly Stays[] = HEARTHS.map(({ x, z, turn }, i): Stays => ({ ...off(x, z, turn, BEHIND, i % 2 ? -0.45 : 0.45), face: turn * D, pose: i % 2 ? 'calls' : 'pot', ...(i % 2 ? {} : { holds: ['pan', 'ladle'] as const }), robe: 'white' }));
export const QUEUES: readonly Stays[] = HEARTHS.flatMap(({ x, z, turn }, i) => [[-1.15, 1.75, 'bag'], [1.2, 1.7, 'fold'], [1.55, 2.5, 'talk'], [-1.6, 2.4, 'bowl']].map(([along, out, pose], k): Stays => ({ ...off(x, z, turn, out as number, along as number), face: (turn + 180) * D + (k % 2 ? -0.3 : 0.3), pose: pose as Pose, holds: pose === 'bag' ? ['bag'] : pose === 'bowl' ? ['bowl', 'sticks'] : [], many: true, ...(i % 2 && k === 2 && { pose: 'laughs' as const }) })));
/** a noodle cart on two wheels: the middle of its back, and where it looks; who cooks at it, and who eats before it */
export const NOODLES = { x: -17.2, z: 126.1, turn: 180, wide: 1.7, deep: 0.75, high: 0.95 } as const;
const NOODLED: readonly Stays[] = [{ ...off(NOODLES.x, NOODLES.z, NOODLES.turn, -0.45), face: NOODLES.turn * D, pose: 'pot', holds: ['pan', 'ladle'], robe: 'white' }, ...([[-0.7, 1.5, 'bowl'], [0.15, 1.6, 'bowl'], [0.95, 1.9, 'talk']] as const).map(([along, out, pose], i): Stays => ({ ...off(NOODLES.x, NOODLES.z, NOODLES.turn, out, along), face: (NOODLES.turn + 180) * D + (i - 1) * 0.3, pose, holds: pose === 'bowl' ? ['bowl', 'sticks'] : [], many: true, ...(i === 1 && { child: true as const }) }))];
/** who tells his story on a rug in the south-west, and the ring of people round him, open to whoever comes from the north */
export const TELLER = { x: -22, z: 126.8, r: 2 } as const;
export const RING: readonly Stays[] = [
  ...NOODLED,
  { x: TELLER.x, z: TELLER.z, face: Math.PI, pose: 'tells', robe: 'red' }, { x: TELLER.x + 0.7, z: TELLER.z + 0.75, face: Math.PI + 0.4, pose: 'fan', holds: ['fan'], robe: 'jade' },
  ...[-128, -98, -66, -34, -4, 27, 58, 92, 124].map((deg, i): Stays => { const p = off(TELLER.x, TELLER.z, deg, TELLER.r + (i % 3) * 0.2), [pose, holds] = ([['listen', []], ['laughs', []], ['bowl', ['bowl', 'sticks']], ['fold', []], ['points', []]] as const)[i % 5]!; return { ...p, face: deg * D + Math.PI, pose, holds, many: true }; }),
  // the children stand in the first row, at the edge of his rug, where one sees them (1.18 m: behind the grown-ups nobody did)
  ...([[-138, 'points', 'gold'], [-104, 'laughs', 'red'], [-70, 'listen', null], [72, 'points', 'jade'], [106, 'listen', 'gold'], [140, 'laughs', null]] as const).map(([deg, pose, robe], i): Stays => ({ ...off(TELLER.x, TELLER.z, deg, 1.32 + (i % 2) * 0.12), face: deg * D + Math.PI, pose, child: true, many: true, ...(robe && { robe }) })),
];
