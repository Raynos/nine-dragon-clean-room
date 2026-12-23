// The square before the hill at dawn: two rows of blankets, lanterns between them, and those who got out of the street, waiting for news. A floodlight of the
// search stands low at the side: it is what throws the long shadows over the slabs, for the sun is hardly up. In the hill's own frame (gap.ts).
import type { Game } from '../../../pages/one/types';
import type { Solid } from '../../core/place';
import { block } from '../../kit/grey';
import type { Paint, Shape } from '../../look/parts/shape';
import { THERE } from '../m6/after';
import { painted, type Put } from '../../look/terrace/furnish';
import { made } from '../m6/homes';

const ROWS = [[-12.4, 19.2], [-10, 19.5], [-7.6, 19.1], [-11.6, 21.4], [-9, 21.7], [9.4, 20], [11.7, 19.7], [10.2, 22.2], [12.6, 22]] as const;
/** the blankets, and what lies by them */
export const LAID: readonly Put[] = [
  ...ROWS.map(([x, z], i): Put => ['quilt', [x, 0, z], (i * 37) % 24 - 12, 1.25]),
  ['paper-lamp', [-8.8, 0, 20.4], 30, 1.2], ['paper-lamp', [-12.9, 0, 20.5], 80, 1], ['paper-lamp', [11, 0, 21], 10, 1.2], ['rice-cooker', [-10.9, 0, 20.5], 200], ['wood-stool', [8.4, 0, 21.4], 40], ['newspapers', [12.5, 0, 20.8], 15],
];
/** who stands there; the others sit on what they saved, behind him by the low wall */
const STAND: Readonly<Record<string, readonly [x: number, z: number, facing: number]>> = { mother: [-8.3, 18.3, Math.PI - 0.6], father: [-7.2, 18.6, Math.PI - 0.3], girl: [9.7, 18.8, Math.PI + 0.3], sister: [10.5, 19, Math.PI + 0.1] };
/** the floodlight: where it stands, and how high its lamps are */
const FLOOD = { x: 14, y: 3.1, z: 23 } as const;
export const POST: Solid = block(FLOOD.x - 0.35, FLOOD.x + 0.35, 0, 3, FLOOD.z - 0.35, FLOOD.z + 0.35);

export function drawSquare(s: Shape, iron: Paint): void {
  const { x, y, z } = FLOOD; for (const a of [0.4, 2.5, 4.6]) s.tube([[x + 0.8 * Math.cos(a), 0, z + 0.8 * Math.sin(a)], [x, 1.5, z]], 0.03, iron, 5); s.tube([[x, 1.2, z], [x, y, z]], 0.035, iron, 6);
  s.at([x, y, z], 55, () => { s.box([-0.75, -0.04, -0.04], [0.75, 0.04, 0.04], iron); for (const u of [-0.42, 0.42]) { s.box([u - 0.32, 0.05, -0.12], [u + 0.32, 0.5, 0.1], iron, { bevel: 0.02 }); s.box([u - 0.28, 0.09, -0.135], [u + 0.28, 0.46, -0.12], { scan: 'plain', tint: [0.8, 0.92, 1], glow: 1.2 }); } });
  s.lamp({ at: [x - 0.6, y + 0.25, z - 0.45], colour: [0.72, 0.86, 1], power: 520, reach: 36, kind: 'lamp' });
  for (const [a, b] of [[-8.8, 20.4], [11, 21]] as const) s.lamp({ at: [a, 0.55, b], colour: [1, 0.74, 0.42], power: 9, reach: 6, kind: 'lamp' });
}

/** the people, until the place closes */
export function wait(game: Game, wall: number): void {
  if (!painted() || there.has(game)) return; there.add(game); let gone = false, all: Awaited<ReturnType<typeof made>>['all'] | null = null;
  const e = { draw(dt: number): void { all?.tick(dt); all?.draw(dt); }, stop(): void { gone = true; there.delete(game); game.extras.delete(e); all?.stop(); } }; game.extras.add(e);
  void made(game).then((m) => {
    if (gone) { m.all.stop(); return; } for (const { who, at: [x, z], facing, how } of THERE) { if (who === 'peng') continue; const own = STAND[who]; m.all.put(who, own ? { x: own[0], y: 0, z: own[1] } : { x, y: 0, z: z + wall }, own ? own[2] : facing, how); } all = m.all;
  }, (err: unknown) => console.warn('the people before the hill do not come:', err));
}
const there = new WeakSet<Game>();
