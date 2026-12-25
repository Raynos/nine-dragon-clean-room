// A mark in the picture gives way to what is being said: it slides along its line, the one from the middle of the picture through it, to the nearest edge of the caption's box.
export interface Frame { left: number; right: number; top: number; bottom: number }
/** half the width and half the height of a mark with its metres under it, and the air between it and the box (px) */
const HALF = 20, TALL = 26, AIR = 4;
/** the side it went out by last is kept until the other one is so much nearer (px): it does not jump to and fro over the middle of the box */
const KEEPS = 16;
export interface Moved { x: number; y: number; /** 1: away from the middle of the picture, -1: towards it, 0: it stands where it belongs */ way: -1 | 0 | 1 }
/** `mid`: the middle that the marks at the picture's edge are drawn from; `room`: how far out a mark may stand; `was`: the way it went in the last picture */
export function aside(x: number, y: number, box: Frame | null, mid: { x: number; y: number }, room: Frame, was: -1 | 0 | 1 = 0): Moved {
  if (!box) return { x, y, way: 0 };
  const l = box.left - HALF - AIR, r = box.right + HALF + AIR, t = box.top - TALL - AIR, b = box.bottom + TALL + AIR; if (x <= l || x >= r || y <= t || y >= b) return { x, y, way: 0 };
  let dx = x - mid.x, dy = y - mid.y; const far = Math.hypot(dx, dy); if (far < 1) { dx = 0; dy = -1; } else { dx /= far; dy /= far; }
  // (how far it is along the line to the side of the box that it leaves by)
  const leaves = (sx: number, sy: number): number => Math.min(sx ? ((sx > 0 ? r : l) - x) / sx : Infinity, sy ? ((sy > 0 ? b : t) - y) / sy : Infinity), out = leaves(dx, dy), back = leaves(-dx, -dy), at = (k: number, way: -1 | 1): Moved => ({ x: x + dx * k * way, y: y + dy * k * way, way });
  const o = at(out, 1), stands = o.x >= room.left && o.x <= room.right && o.y >= room.top && o.y <= room.bottom, may = back < far;
  if (!stands || !may) return stands || !may ? o : at(back, -1);
  return out - (was === 1 ? KEEPS : 0) <= back - (was === -1 ? KEEPS : 0) ? o : at(back, -1);
}
/** Out from under a large title: straight over it or under it, whichever is nearer. On an upright phone it is nearly as wide as the picture, and along the line from the middle a mark went to the edge of it */
export function clearOfTitle(x: number, y: number, box: Frame, was: -1 | 0 | 1 = 0): Moved {
  const t = box.top - TALL - AIR, b = box.bottom + TALL + AIR; if (x <= box.left - HALF || x >= box.right + HALF || y <= t || y >= b) return { x, y, way: 0 };
  return y - t - (was === -1 ? KEEPS : 0) <= b - y - (was === 1 ? KEEPS : 0) ? { x, y: t, way: -1 } : { x, y: b, way: 1 };
}

/** where a sign stands beside a boss: left or right of him at his shoulder, or lower, on that side of the hero */ export type Beside = 'left' | 'right' | 'low left' | 'low right';
/** Upright on a phone a sign over a boss's head lay on that head and on the arm he has raised, which is just what is to be read. There it stands beside him, its upper edge at his shoulder: on the side
 *  away from the hero, or on the other one; and where neither has room, at his knees, as far from the hero as the picture allows. `was`: where it stood in the last picture. There it stays for the whole
 *  blow, unless it would leave the picture. All in px; what comes back is its middle and its lower edge */
export function besideHim(his: { x: number; shoulder: number; knees: number; half: number }, hero: { x: number; half: number }, wide: number, tall: number, w: number, was: Beside | null = null): { x: number; y: number; at: Beside } {
  const inside = (x: number): number => Math.max(wide / 2 + EDGE, Math.min(w - wide / 2 - EDGE, x)), next = (side: 1 | -1): number => his.x + side * (his.half + AIR + wide / 2), low = (side: 1 | -1): number => { const off = hero.x + side * (hero.half + wide / 2); return inside(side > 0 ? Math.max(his.x, off) : Math.min(his.x, off)); };
  const out = his.x >= hero.x ? 1 : -1, name = (side: 1 | -1): 'left' | 'right' => (side > 0 ? 'right' : 'left'), stands = (x: number): boolean => inside(x) === x;
  if (was === 'low left' || was === 'low right') return { x: low(was === 'low right' ? 1 : -1), y: his.knees + tall, at: was }; if (was) { const x = next(was === 'right' ? 1 : -1); if (stands(x)) return { x, y: his.shoulder + tall, at: was }; }
  for (const side of [out, -out] as (1 | -1)[]) { const x = next(side); if (stands(x) && Math.abs(x - hero.x) >= wide / 2 + hero.half) return { x, y: his.shoulder + tall, at: name(side) }; }
  return { x: low(out), y: his.knees + tall, at: `low ${name(out)}` };
}
/** px between such a sign and the picture's edge */ const EDGE = 6;
