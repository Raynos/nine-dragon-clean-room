// What is painted on Goodnight Bridge: the show's old stage cloth, cut up and nailed on the flats round the studio's stair, on the low home's end wall and
// on the flats that shut the hall in the east; and Tsui's plan for the next fight in chalk, on a board where one arrives. Both are on one sheet (painted.webp):
// one texture, one mesh, one draw. The canvas and the laths behind them are in stair.ts, `flat`.
// painted.webp: the cloth on the left, 1536 x 1024, the chalk from 1536 on, 512 x 896. Both made on 22 December 2026 with GPT Astra 6.3 from words alone.
import * as THREE from 'three/webgpu';
import type { Block } from '../../look/kit/block';
import { dyed, hung, p, plain, soft, wire } from '../../look/things/make';
import { EASTERN } from './edges';
import sheetUrl from './painted.webp?url';
import { DECK, FRAMES, HOMES, MID, STAIR } from './where';

/** `at` is the left foot as one looks at it, `cut` the part of the sheet: from x to x, and down to y (points; from the top) */
export interface Picture { at: readonly [number, number, number]; turn: number; wide: number; high: number; cut: readonly [x0: number, x1: number, y1: number] }
const SHEET = [2048, 1024] as const, OFF = .012;
export const PLAN_BOARD = { x: -44.7, q: -5.1, turn: -55, wide: .92, high: 1.61, foot: .42 } as const;
const spin = (turn: number): readonly [number, number] => [Math.cos(turn * Math.PI / 180), Math.sin(turn * Math.PI / 180)];
export function pictures(): Picture[] {
  const { x0, x1, z0, z1, top } = STAIR, high = top - DECK, half = (x1 - x0) / 2, side = Math.round(half / high * 1024), { x1: end, from, to } = HOMES[0]!, wall = to - from - .25, over = Math.round(wall / 4.9 * 1024), at = 130, B = PLAN_BOARD, [c, s] = spin(B.turn);
  return [
    { at: [x0, DECK, z0], turn: -90, wide: z1 - z0, high, cut: [at, at + Math.round((z1 - z0) / high * 1024), 1024] },
    { at: [x0, DECK, z1], turn: 0, wide: half - .02, high, cut: [0, side, 1024] }, { at: [x0 + half + .02, DECK, z1], turn: 0, wide: half - .02, high, cut: [1536 - side, 1536, 1024] },
    { at: [x1, DECK, z0], turn: 180, wide: half - .02, high, cut: [1536 - side, 1536, 1024] }, { at: [x1 - half - .02, DECK, z0], turn: 180, wide: half - .02, high, cut: [360, 360 + side, 1024] },
    { at: [end + .1, DECK + .55, MID + to - .1], turn: 90, wide: wall / 2 - .02, high: 4.9, cut: [at, at + over / 2, 1024] }, { at: [end + .1, DECK + .55, MID + to - .1 - wall / 2 - .02], turn: 90, wide: wall / 2 - .02, high: 4.9, cut: [at + over / 2, at + over, 1024] },
    ...EASTERN.map(({ x, q0, q1, high: h }, i): Picture => ({ at: [x, DECK, MID + q0], turn: -90, wide: q1 - q0, high: h, cut: ([[1230, 1536, 1024], [0, 512, 1024], [512, 1024, 1024], [1024, 1536, 1024], [0, 306, 1024]] as const)[i]! })),
    { at: [B.x - c * B.wide / 2, DECK + B.foot, MID + B.q + s * B.wide / 2], turn: B.turn, wide: B.wide, high: B.high, cut: [1536, 2048, 896] },
  ];
}
export function painted(list: readonly Picture[] = pictures()): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], index: number[] = [];
  for (const { at, turn, wide, high, cut: [u0, u1, v1] } of list) { const [c, s] = spin(turn), k = pos.length / 3, z = .05 + OFF; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) { pos.push(at[0] + c * a * wide + s * z, at[1] + b * high, at[2] - s * a * wide + c * z); nor.push(s, 0, c); uv.push((u0 + 1.5 + a * (u1 - u0 - 3)) / SHEET[0], 1 - (v1 - 1.5 - b * (v1 - 3)) / SHEET[1]); } index.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); return g;
}
export async function cloths(): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return [];
  const map = await new THREE.TextureLoader().loadAsync(sheetUrl); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const paint = new THREE.MeshStandardNodeMaterial({ map, metalness: 0, roughness: .93 }); paint.name = 'painted cloths'; const mesh = new THREE.Mesh(painted(), paint); mesh.name = 'painted cloths'; mesh.receiveShadow = true; return [mesh];
}
/** what holds the great cloth towards the one who arrives: bamboo round it, tied with rope, and sandbags on its foot. And over the way beside it the crew's washing */
export function cloth(b: Block): void {
  const { x0, z0, z1, top } = STAIR, high = top - DECK, wide = z1 - z0, CANE = p('wood-planks', [1.25, .86, .42], { grime: .4, wet: .15 }), ROPE = p('wood-planks', [1.5, 1.15, .7], { grime: .5 });
  b.at([x0 - .13, DECK, z0], -90, () => {
    const s = b.walls; for (const [a, c] of [[[-.24, .06, 0], [wide + .24, .06, 0]], [[-.24, high - .05, 0], [wide + .24, high - .05, 0]], [[.02, -.02, .05], [.02, high + .3, .05]], [[wide - .02, -.02, .05], [wide - .02, high + .3, .05]]] as const) s.tube([a, c], .04, CANE, 8, true);
    for (const y of [.06, high - .05]) for (const x of [.02, wide - .02]) for (let i = 0; i < 3; i++) s.box([x - .07, y - .05 + i * .035, -.03], [x + .07, y - .03 + i * .035, .11], ROPE, { bevel: .006 });
    for (let i = 1; i < 5; i++) for (const y of [.06, high - .05]) s.box([i * wide / 5 - .025, y - .05, -.05], [i * wide / 5 + .025, y + .05, .05], ROPE, { bevel: .01 });
    for (const x of [.3, wide - .3]) soft(s, [x, .13, .3], [.52, .26, .34], p('concrete-plain', [2, 1.6, 1], { grime: .5 }), x * 7);
  });
  // a paper lamp on the table where two of the crew have a break (hands.ts, people.ts)
  b.at([-35.7, DECK + .8, MID + 5.6], 12, () => { const t = b.walls; t.box([-.085, .02, -.085], [.085, .3, .085], plain([1, .66, .3], { glow: .8 }), { bevel: .02 }); for (const y of [0, .295]) t.box([-.1, y, -.1], [.1, y + .025, .1], p('wood-dark', [.7, .5, .4]), { bevel: .005 }); });
  // from the frame's corner to the steel: shirts and a cloth
  const s = b.walls, from = [x0 - .1, DECK + high + .25, z1 + .1] as const, to = [FRAMES[0]! - .3, DECK + 4.7, MID + 4.4] as const, at = (t: number): readonly [number, number, number] => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - .34 * 4 * t * (1 - t), from[2] + (to[2] - from[2]) * t];
  wire(s, from, to, .34, .01, ROPE, 12); const turn = -Math.atan2(to[2] - from[2], to[0] - from[0]) * 180 / Math.PI;
  ([[.2, .5, .62, [.62, .56, .42]], [.34, .42, .5, [.2, .3, .42]], [.49, .62, .7, [.6, .54, .42]], [.65, .4, .56, [.26, .4, .46]], [.79, .5, .6, [.62, .57, .46]]] as const).forEach(([t, w, drop, hue], i) => { b.at(at(t), turn, () => { hung(s, [-w / 2, w / 2], -.01, drop, 0, dyed([...hue], { grime: .3 }), { folds: 2, deep: .05, seed: i * 3 + 1 }); }); });
}
/** the frame and the feet of the board with the plan */
export function planBoard(b: Block): void {
  // somebody is touching the great cloth up, by the light of a work lamp on the floor
  b.walls.box([-41.75, DECK + .02, MID - .24], [-41.6, DECK + .17, MID - .08], plain([1, .86, .64], { glow: .75 }), { bevel: .03 }); b.walls.lamp({ at: [-41.75, DECK + .5, MID - .5], colour: [1, .86, .66], power: 9, reach: 3, kind: 'lamp' });
  const { x, q, turn, wide, high, foot } = PLAN_BOARD, w = wide / 2, wood = p('wood-planks', [1.05, .62, .32], { grime: .45, wet: .15 }); b.at([x, DECK, MID + q], turn, () => {
    const s = b.walls; s.box([-w, foot, .02], [w, foot + high, .05], p('wood-dark', [.7, .7, .75]), { bevel: .004 });
    for (const [a, c, d, e] of [[-w - .06, foot - .06, -w, foot + high + .06], [w, foot - .06, w + .06, foot + high + .06], [-w, foot - .06, w, foot], [-w, foot + high, w, foot + high + .06]] as const) s.box([a, c, 0], [d, e, .085], wood, { bevel: .008 });
    for (const k of [-1, 1]) { s.tube([[k * (w + .03), foot + high * .8, .02], [k * (w + .05), 0, .3]], .024, wood, 6, true); s.tube([[k * (w + .03), foot + high * .8, .02], [k * (w - .05), 0, -.42]], .024, wood, 6, true); }
    // a clip lamp on its top edge
    s.tube([[0, foot + high + .04, .05], [0, foot + high + .26, .16], [0, foot + high + .24, .42]], .012, wood, 5); s.box([-.09, foot + high + .15, .36], [.09, foot + high + .24, .54], plain([1, .84, .6], { glow: .8 }), { bevel: .03 }); s.lamp({ at: [0, foot + high + .05, .75], colour: [1, .84, .62], power: 16, reach: 6, kind: 'lamp' });
    s.box([-w, foot - .09, .05], [w, foot - .05, .16], wood, { bevel: .006 }); for (let i = 0; i < 3; i++) s.box([-.3 + i * .17, foot - .05, .09], [-.22 + i * .17, foot - .03, .11], p('plain', i === 1 ? [.6, .12, .1] : [.7, .7, .68]));
  });
}
export const planStop = (): { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }[] => [{ x: PLAN_BOARD.x, y: DECK + 1, z: MID + PLAN_BOARD.q, hx: PLAN_BOARD.wide / 2 + .06, hy: 1, hz: .16, yaw: PLAN_BOARD.turn * Math.PI / 180 }];
