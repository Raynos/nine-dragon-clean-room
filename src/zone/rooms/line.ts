// Follow the physical order of the clips. Start at the newest negative,
// near the middle of the line, and stay on this side of the red bulb.
import type { Playing } from '../../../pages/one/types';
import type { Input } from '../../core/input';
import { lerp, smooth } from '../../core/rng';
import { shot } from '../../one/standing';
import { placeIn, type RoomCard } from './card';
import { finger, reminds } from './hands';
import type { Peg } from './pegs';

export type ReaderInput = Pick<Input, 'move' | 'device' | 'consume'>;

export function onLine(
  card: RoomCard, prints: readonly Peg[], input: ReaderInput, aspect: () => number,
  still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  select?: { current: number; take(index: number): void },
): Playing {
  const slide = finger(typeof window === 'undefined' ? null : window), how = reminds();
  const pegs = prints.slice().sort((a,b) => a.x - b.x), last = pegs.length - 1;
  let chosen = pegs.indexOf(prints[select?.current ?? 0] ?? prints[0]!), from = chosen, travel = 1;
  const index = () => prints.indexOf(pegs[chosen]!);
  let t = 0, idle = 0, held = 0, repeat = 0, done = false;
  return {
    hands: 'none', speaks: true,
    get prompt() { return t > .22 ? { press: 'interact' as const, text: select && index() !== select.current ? 'Use in tray' : 'Step back' } : null; },
    tick(dt) {
      t += dt;
      idle += dt;
      const leave = input.consume('interact');
      if (done || idle > 18) return 'done';
      if (t > .22 && leave) {
        if (select && index() !== select.current) select.take(index());
        return 'done';
      }
      if (t > .22 && (Math.abs(input.move.y) > .6 || slide.y < -.65)) return 'done';
      // A swipe moves the paper across the frame. Walking moves the eye.
      const stick = input.move.x, x = stick || -slide.x;
      const dir = Math.abs(x) > .42 ? Math.sign(x) : 0;
      repeat -= dt;
      if (travel >= 1 && dir && (dir !== held || (stick && repeat <= 0))) {
        from = chosen;
        chosen = Math.max(0, Math.min(last, chosen + dir));
        if (chosen !== from) {
          travel = still ? 1 : 0;
          idle = 0;
        }
        repeat = held === dir ? .34 : .5;
        held = dir;
      } else if (!dir) held = 0;
      travel = Math.min(1, travel + dt / .31);
      const help = input.device === 'touch' ? 'Swipe along the line' : 'Look left or right';
      how.says(last && t < 4 ? help : null, last ? `Print ${chosen + 1} of ${pegs.length}` : null);
      return 'on';
    },
    lens() {
      const a = pegs[from]!, b = pegs[chosen]!, s = smooth(0, 1, travel);
      const x = lerp(a.x,b.x,s), y = lerp(a.y,b.y,s) - .073, z = lerp(a.z,b.z,s);
      const half = Math.max(.13, .094 / Math.max(.25, aspect()));
      const eye = placeIn(card, x, z + .31, y + .006);
      return { ...shot(eye, placeIn(card,x,z,y), 360/Math.PI * Math.atan(half/.31)), near: .035, hero: false };
    },
    skip() { done = true; },
    stop() { slide.stop(); how.stop(); input.consume('interact', 9); },
  };
}
