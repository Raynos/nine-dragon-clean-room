// The one screen on the look street (row R7), for whoever opens it with ?screen: over a shop on the left, between the noodle sign and the tea sign.
//   await oneOnTheLook(stand)     in the `first` of openStand (src/look/stand/open.ts)
//
// Measured on the gorge at 1600 x 900: 46 draws without it, 51 with it (glass, box, and the box again in passes for depth and
// shadow); 180 triangles; 3.5 MB for its picture. Grey 26.9% without, 27.0% with; nearly black 32.4% and 32.3%.
import type { Stand } from '../look/stand/open';
import { oneScreen, type One } from './one';

export async function oneOnTheLook(stand: Pick<Stand, 'scene' | 'renderer' | 'ticks'>, still = false): Promise<One> {
  const one = await oneScreen(stand.renderer, { id: 'look', kind: 'panel', at: [-3.9, 3.55, -8.5], turn: 52, lean: 9, wide: 2, tall: 1.13, age: 0.35, dirt: 0.4, tint: [1, 0.97, 0.92], bright: 0.85 }, { still });
  stand.scene.add(one.group); stand.ticks.push((dt) => one.tick(dt)); return one;
}
