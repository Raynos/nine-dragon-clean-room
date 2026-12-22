// Where a room's own words go on glass: what is said, over every button and the prompt on an upright phone, and between the
// thumbs on one that lies. One place for all the kit's rooms, with a fight or without (pages/kit, pages/bout).
import { SPRINT_R, thumbLayout, type Insets, type ThumbLayout } from '../ui/thumbs';
import { subtitleBox } from '../scene/subtitles';
import { promptPlace } from '../ui/prompt';
import { onSettings, settings } from '../ui/settings';
import { safeArea } from '../ui/touch';

/** px from the edges of the picture; it grows upwards from `bottom`, to `lines` lines at most */
export interface SaysBox { left: number; right: number; bottom: number; px: number }
export const LEADING = 1.3;
/** the prompt's two lines (ui/prompt.ts), the bars of health and breath in the corner, and the air between two things */
const PROMPT = 60, BARS = 34, AIR = 8;

export function saysPlace(w: number, h: number, safe: Insets, l: ThumbLayout): SaysBox {
  const b = subtitleBox(w, h, safe, l, SPRINT_R, 'normal'), p = promptPlace(w, h, l);
  let left = b.x, right = w - b.x - b.w, bottom = h - b.bottom;
  if (w < h) bottom = Math.max(bottom, p.bottom + PROMPT + AIR);
  else {
    bottom = Math.max(bottom, safe.bottom + BARS);
    // (the prompt hangs over the buttons, and may reach in further than they do)
    if (l.left) left = Math.max(left, p.side + p.wide + AIR); else right = Math.max(right, p.side + p.wide + AIR);
  }
  return { left, right, bottom, px: b.px };
}

/** From now on, whichever way the phone is turned and whichever hand it is in */
export function saysClear(): void {
  const put = (): void => {
    const w = innerWidth, h = innerHeight, safe = safeArea(), at = saysPlace(w, h, safe, thumbLayout(w, h, safe, settings.left)), to = document.body.style;
    for (const k of ['left', 'right', 'bottom', 'px'] as const) to.setProperty(`--says-${k}`, `${at[k]}px`);
  };
  put(); addEventListener('resize', put); onSettings(put);
  // (iOS names the new insets a moment after it turns)
  addEventListener('orientationchange', () => setTimeout(put, 300));
}
