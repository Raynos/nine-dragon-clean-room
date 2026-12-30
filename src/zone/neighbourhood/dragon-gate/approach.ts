import type { SpringCamera } from '../../../actors/camera';
import type { Vec } from '../../../core/hook';
import { G_PLATFORM, G_SHELL, G_WORLD, type Physics } from '../../../core/physics';
import { angDiff, lerp, smooth } from '../../../core/rng';
import { M } from '../../../metrics';
import type { Lens } from '../../../../pages/one/types';
import { followWishes } from './show';
import { peg } from './kite-stall';
import type { Silk } from './silk';

type Camera = Pick<SpringCamera, 'eye' | 'look' | 'near' | 'roll' | 'fov' | 'heroShown'>;
type Sweep = Pick<Physics, 'sweepBall'>;

// From the street the eyepiece is on top of a post. Rise over the
// viewer's shoulder, cross the rail, then settle just beyond the glass.
function arc(a: Vec, b: Vec, k: number, rise: number): Vec {
  const bend = 4 * k * (1 - k);
  return { x: lerp(a.x, b.x, k) + bend * .42, y: lerp(a.y, b.y, k) + bend * rise, z: lerp(a.z, b.z, k) };
}

function clear(a: Vec, b: Vec, phys: Sweep): number {
  for (const height of [.49, .98, .19]) {
    let prev = a, safe = true;
    for (let i = 1; i <= 9; i++) {
      const p = arc(a, b, i / 9, height);
      const x = p.x - prev.x, y = p.y - prev.y, z = p.z - prev.z, d = Math.hypot(x, y, z);
      if (d > .0001 && phys.sweepBall(M.lensRadius + .02, prev.x, prev.y, prev.z, x / d, y / d, z / d, d, G_WORLD | G_SHELL | G_PLATFORM) + .0001 < d) {
        safe = false; break;
      }
      prev = p;
    }
    if (safe) return height;
  }
  return 0;
}

function bridge(home: Camera, view: Lens, k: number, rise: number): Lens {
  if (k === 1) return view;
  const { eye, look } = home;
  return {
    eye: arc(eye, view.eye, k, rise),
    look: {
      yaw: look.yaw + angDiff(look.yaw, view.look.yaw) * k,
      pitch: lerp(look.pitch, view.look.pitch, k),
    },
    fov: lerp(home.fov, view.fov, k), roll: home.roll * (1 - k),
    near: lerp(home.near, .1, k), hero: k < .94 && home.heroShown,
  };
}

/** Push in slowly enough to find the tiny marks on a contact print.
 * Frame the paper, including the keeper's clip, in any aspect ratio. */
export function printView(aspect: number, width: number, height: number, t: number): Lens {
  const long = Math.max(width,height);
  const w = .289 * width / long + .016, h = .289 * height / long + .03;
  const approach = smooth(0,1.74,t);
  const d = .72 - .104*approach, side = .135 - .071*smooth(0,3.55,t);
  const lift = .085 - .029*approach;
  const span = Math.max(h+.09, (w+.09) / Math.max(.32,aspect));
  return {
    eye: { x:-13.303+d, y:251.585-h*.5+lift, z:113.0006+side },
    look: { yaw:Math.atan2(d,side), pitch:-Math.atan2(lift-.01,Math.hypot(d,side)) },
    near:.05, fov:Math.atan(span/(2*.63))*360/Math.PI, hero:false,
  };
}

const roof = { x: -10.06, y: 273.66, z: 114 };

/** From the roof the moving tips span bearings .67 to 1.75 radians.
 * Follow the second bird only as the first begins to go out. Without
 * a time the photographer stays still and needs both full wings. */
export function swallowView(aspect: number, t?: number): Lens {
  const tall = smooth(1.20, .46, aspect), narrow = smooth(1.60, 1.07, aspect);
  const aim = t === undefined ? 1.21 : 1.042 + .163 * smooth(3.02,4.4,t) + .19 * smooth(4.84,5.65,t);
  const follow = t === undefined ? .5 : smooth(3.72, 4.86, t);
  const span = t === undefined ? .692 : .646;
  const fov = Math.max(48, Math.min(116, Math.atan(span / Math.max(.33, aspect)) * 360 / Math.PI));
  return {
    eye: { ...roof }, look: { yaw: lerp(1.258, aim, narrow), pitch: .069 + tall * (.024 - .052 * follow) },
    fov, hero: false,
  };
}

/** The striped stall, then both swallows over the western ridge.
 * Stay inside the line of lanterns at x -9.5 on the way up and back.
 * If the player has walked round the back of the stall a cloth or a
 * wall can be in the way. Leave the view in their hands in that case. */
export function kiteView(home: Camera, phys: Sweep, aspect: number, silk: Silk | 'pair') {
  if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return null;
  // In portrait a full view of the stall puts the first catch on the
  // very edge and a passing shopper between the lens and the counter.
  // Step inside the foot traffic to follow the occupied hook instead.
  const hook = silk === 'pair' ? null : peg[silk].at;
  const close = hook ? smooth(1.075, .56, aspect) : 0;
  const x = roof.x - .93 * close, y = 251.46 - .19 * close, z = hook ? lerp(116.15, hook.z + 2.05, close) : 116.15;
  const stall = hook ? lerp(.988, Math.atan2(x - hook.x, z - hook.z), close) : .988;
  const bend = clear(home.eye, { x, y, z }, phys);
  if (!bend) return null;
  // From street level the upper storeys on the west block both tails.
  // Travel diagonally so the clear roof view also centres the two birds.
  const height = roof.y - y, across = roof.z - z, length = Math.hypot(height, across);
  const high = !hook && phys.sweepBall(M.lensRadius + .04, x, y, z, 0, height / length, across / length, length, G_WORLD | G_SHELL | G_PLATFORM) >= length;
  const tall = smooth(1.20, .46, aspect);
  const field = lerp(39 + 50 * tall, 64, close);
  const secs = high ? 9.34 : 3.18;
  function at(t: number): Lens {
    const bank = smooth(0, 1.09, t) * (1 - smooth(secs - 1.09, secs, t));
    const up = high ? smooth(1.34, 3.91, t) * (1 - smooth(5.67, 8.24, t)) : 0;
    const head = high ? smooth(1.31, 2.98, t) * (1 - smooth(5.93, 8.1, t)) : 0;
    const sky = swallowView(aspect, t);
    return bridge(home, {
      eye: { x, y: y + up * height, z: z + up * across },
      look: { yaw: lerp(stall, sky.look.yaw, head), pitch: lerp(-.039, sky.look.pitch, head) },
      fov: lerp(field, sky.fov, head), hero: false,
    }, bank, bend);
  }
  return { at, secs };
}

/** Five seconds including the approach and pullback. Keep the ordinary
 * lens running beneath the shot so the last frame matches its exact pose. */
export function approach(home: Camera, phys: Sweep): (at: Vec, t: number) => Lens {
  if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return followWishes;
  let rise: number | undefined;
  return (at, t) => {
    const view = followWishes(at, t + .94 * smooth(1.48, 4.05, t));
    if (rise === undefined) {
      const turn = angDiff(home.look.yaw, view.look.yaw);
      rise = Math.abs(turn) > 2.44 ? 0 : clear(home.eye, view.eye, phys);
    }
    if (!rise) return followWishes(at, t);
    const k = smooth(0, 1.06, t) * (1 - smooth(3.87, 4.94, t));
    return bridge(home, view, k, rise);
  };
}
