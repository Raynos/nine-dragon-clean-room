// The heap that Red Door left, as mission 7 finds it (7.1): Mrs Fong reads her book on the boards up there, Yun doesn't believe it, and somebody knocks. Behind the boards lie two
// slabs, and under them is the way in. The heap itself is the city's own ground (src/districts/red-door/fallen.ts): the opening is drawn over it, and whoever steps before it is inside.
import type { Beat } from '../../../pages/one/types';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { type Goes, walks } from '../plain';
import { slabs, there } from './slabs';
import { chat } from './talk';
import { HEAP_MARKS, IN } from './where';

const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
export const book: Beat = ({ game }) => {
  slabs.put(false); slabs.lay(game); const c = there(game), talk = chat(game, 'book', { who: { fong: c.has('fong')!, yun: c.has('yun')! } }), { at } = HEAP_MARKS.talk!, { at: foot } = HEAP_MARKS.foot!; let near = false, steps = false;
  // (he walks up to them himself: the talk begins when he is there)
  const playing: Goes & { readonly todo: { text: string } | null } = {
    get todo() { return near ? null : { text: 'Go up to Yun' }; }, get hands() { return near ? 'none' as const : 'walk' as const; },
    // (straight at them he would come to the heap's foot: the mark leads to the treads first)
    get to() { const p = game.hero.pos; if (flat(p, foot) < 1.1 || p.y > 1) steps = true; else if (p.y < 0.3 && flat(p, foot) > 3) steps = false; return steps ? at : foot; },
    get lens() { return near ? talk.lens : undefined; }, draw: (dt, k) => talk.draw?.(dt, k), stop: () => talk.stop(), skip() { if (near) talk.skip?.(); else { near = true; game.put('talk'); } },
    tick(dt) { const p = game.hero.pos; if (near) return talk.tick(dt); near = flat(p, at) < 1.1 && Math.abs(p.y - at.y) < 1; return 'on'; },
  };
  return playing;
};
/** over the boards' back edge, before the opening: one step more, and it is dark */
export const wayIn: Beat = (c) => { slabs.put(true); slabs.lay(c.game); there(c.game, { x: 9.75, y: 5.4, z: 9.2, facing: -Math.PI / 2 }); return walks({ x: IN.x + 0.15, y: HEAP_MARKS.mouth!.at.y, z: IN.z0 + 0.3 }, undefined, { within: 0.6, from: 'talk' })(c); };

const OLD: Paint = { scan: 'concrete-stained', tint: [0.95, 0.84, 0.72], grime: 0.8 }, WOOD: Paint = { scan: 'wood-planks', tint: [0.8, 0.62, 0.46], grime: 0.7 }, IRON: Paint = { scan: 'metal-flaking', tint: [0.6, 0.42, 0.34], grime: 0.8 }, NIGHT: Paint = { scan: 'plain', tint: [0.004, 0.004, 0.005] };
/** The opening, on the slope: a black that lies `off` over the hill there (`top`: how high the hill is), beams along its sides, a lintel at its head, and broken floor round it */
export function mouth(s: Shape, top: (x: number, z: number) => number, off = 0.1): void {
  const x0 = IN.x - IN.half, x1 = IN.x + IN.half, N = 6, at = (i: number, j: number): V3 => { const x = x0 + ((x1 - x0) * i) / N, z = IN.z1 + ((IN.z0 - IN.z1) * j) / N; return [x, top(x, z) + off, z]; };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) s.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j), NIGHT);
  for (const x of [x0 - 0.08, x1 + 0.08]) s.tube([[x, top(x, IN.z1) + 0.1, IN.z1 - 0.25], [x, top(x, (IN.z0 + IN.z1) / 2) + 0.16, (IN.z0 + IN.z1) / 2], [x, top(x, IN.z0) + 0.12, IN.z0 + 0.15]], 0.11, WOOD, 6, true);
  s.tube([[x0 - 0.35, top(x0, IN.z1) + 0.24, IN.z1 - 0.1], [x1 + 0.35, top(x1, IN.z1) + 0.24, IN.z1 - 0.1]], 0.13, WOOD, 6, true);
  for (let k = 0; k < 9; k++) { const x = x0 + 0.1 + k * 0.225, y = top(x, IN.z1 - 0.3) + 0.12; s.box([x - 0.1, y - 0.1, IN.z1 - 0.62 - 0.1 * (k % 3)], [x + 0.1, y + 0.08, IN.z1 - 0.3], OLD, { bevel: 0.02 }); if (k % 2) s.tube([[x, y, IN.z1 - 0.35], [x + 0.03, y + 0.02, IN.z1 - 0.05], [x + 0.05, y - 0.14, IN.z1 + 0.16]], 0.012, IRON, 5); }
}
