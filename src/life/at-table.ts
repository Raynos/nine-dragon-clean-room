// He sits at a table in the street (src/life/table-look.ts): his body on the stool, the lens over his shoulder, his keys the table's own until he gets up.
import type { Playing } from '../../pages/one/types';
import { M } from '../metrics';
import { shot } from '../one/standing';
import type { Zone } from '../zone/open';
import { placed, seatOf, STOOL, TOP, type TableAt } from './table-look';

export interface AtTable { /** true: he gets up */ tick(dt: number): boolean; /** a pad: to the next button so many, 0 presses it */ pad(by: number): void; stop(): void }
/** False: something else is played just now */
export function sitsDown(o: Zone, spot: TableAt, does: AtTable): boolean {
  const { game, input } = o, seat = seatOf(spot); let sat = 0, turned = 0;
  const playing: Playing = {
    hands: 'none', use: () => null,
    tick(dt) {
      input.blocked = true; sat += dt; const up = does.tick(dt);
      if (input.device === 'gamepad') { const pad = navigator.getGamepads?.().find((p) => p?.connected), x = Math.abs(pad?.axes[0] ?? 0) > 0.5 ? Math.sign(pad!.axes[0]!) : pad?.buttons[15]?.pressed ? 1 : pad?.buttons[14]?.pressed ? -1 : pad?.buttons[0]?.pressed && sat > 0.4 ? 9 : 0; if (x && x !== turned) does.pad(x === 9 ? 0 : x); turned = x; }
      return up ? 'done' : 'on';
    },
    lens: () => { const tall = game.camera.aspect < 1, s = tall ? 0.42 : 0.62; return shot(placed(spot, 0.86 + (tall ? 0.52 : 0.2), tall ? 1.95 : 1.62, s), placed(spot, -0.12, tall ? 0.62 : TOP - 0.06, -0.04), tall ? 52 : 50, game.camera.aspect); },
    body: () => ({ pos: { ...seat.at }, facing: seat.facing, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'sit', seat: STOOL, armed: false, action: null, clip: null, blow: null, lookAt: placed(spot, 0, TOP, 0) }),
    stop() { does.stop(); input.letGo(); input.blocked = false; input.consume('interact', 9); if (input.device === 'desktop') input.lock(); },
  };
  if (!o.plays(playing)) return false;
  game.put({ at: placed(spot, 0.92, M.bodySkin, 0), facing: seat.facing }); input.letGo(); input.blocked = true; if (document.pointerLockElement) document.exitPointerLock(); return true;
}
