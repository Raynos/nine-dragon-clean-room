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
