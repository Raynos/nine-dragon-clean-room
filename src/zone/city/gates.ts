// The closed gates of the open part's border (edge.ts), as a look: a steel shutter in its frame across each way out, with a board on it that
// says so. It has one side only, turned to those who may not go out.
import { grilleFrame, shutter } from '../../look/kit/wreck';
import { Shape } from '../../look/parts/shape';
import type { Looks, Way } from './district';
import { gateSolid } from './edge';

/** the board: m wide and tall, and how high its lower edge hangs */
const BOARD = { wide: 2.4, tall: 0.62, up: 1.75 } as const;
export const gatesOf = (ways: readonly Way[]): Looks => ({
  look: { shapes: Object.fromEntries(ways.map(({ at, facing, wide, high }, i) => {
    const s = new Shape(), o = { seed: i + 1, wide, high }, k = Math.min(1, (wide - 0.6) / BOARD.wide);
    s.at([at.x, at.y, at.z], (facing * 180) / Math.PI + 180, () => { shutter(s, o); grilleFrame(s, o); s.board({ id: 'no-way', at: [(-BOARD.wide * k) / 2, BOARD.up, 0.16], wide: BOARD.wide * k, tall: BOARD.tall * k, glow: 0.3 }); });
    return [`gate ${i}`, s];
  })) },
  solids: ways.map(({ at, facing, wide, high }) => ({ x: at.x, y: at.y + high / 2, z: at.z, hx: wide / 2, hy: high / 2, hz: 0.1, yaw: facing })), lamps: [], ground: { solids: ways.map(gateSolid) },
});
