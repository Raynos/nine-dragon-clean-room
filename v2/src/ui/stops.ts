// Which stop, when a lift has several: a panel of stations between the thumbs while its rider stands in it at a
// landing. By thumb, by mouse, or by the number on it. Nobody has to: the lift goes on by itself (core/rides.ts).
// With one way to go there is nothing to ask, and no panel. Greybox; the real HUD keeps everything but the CSS.
import type { Ride, Rides } from '../core/rides';
import { onSettings, settings } from './settings';
import { SPRINT_R, thumbLayout, type Insets } from './thumbs';

export interface Stop {
  id: string;
  /** 1 is the lowest station of the line, open or not, so a station keeps its number for good */
  key: number;
  here: boolean;
  /** picked, and waiting for the door to be clear */
  going: boolean;
}
export interface Panel { ride: Ride; /** the highest first, as on a lift's own buttons */ stops: Stop[] }

export function panelOf(rides: Rides): Panel | null {
  const ride = rides.rides.find((r) => r.choices.length > 1);
  if (!ride) return null;
  const all = ride.spec.stops, up = all.map((_, i) => i).sort((a, b) => all[a].at.y - all[b].at.y), open = [...ride.choices, ride.at!];
  return { ride, stops: up.map((i, k) => ({ i, id: all[i].id, key: k + 1, here: i === ride.at, going: i === ride.to })).filter((s) => open.includes(s.i)).reverse().map(({ i: _, ...s }) => s) };
}
/** the button with this number; true when the lift is on its way there */
export function pickStop(p: Panel | null, key: number): boolean {
  const s = p?.stops.find((x) => x.key === key && !x.here);
  return !!s && p!.ride.send(s.id);
}

export interface Rect { x: number; y: number; w: number; h: number }
const ROW = 48, GAP = 8, WIDE = 380;
/** Two columns: over the thumbs when the phone is upright, between them when it lies. */
export function panelLayout(w: number, h: number, safe: Insets, n: number, left = false): Rect[] {
  const l = thumbLayout(w, h, safe, left), b = Object.values(l.buttons), rows = Math.ceil(n / 2);
  let x0 = safe.left + 12, x1 = w - safe.right - 12, foot: number;
  if (w < h) foot = Math.min(...b.map((d) => d.y - d.r), l.rest.y - SPRINT_R) - 16;
  else { x0 = left ? Math.max(...b.map((d) => d.x + d.r)) + 12 : l.rest.x + SPRINT_R + 12; x1 = left ? l.rest.x - SPRINT_R - 12 : Math.min(...b.map((d) => d.x - d.r)) - 12; foot = h - safe.bottom - 16; }
  const wide = Math.min(WIDE, x1 - x0), x = (x0 + x1 - wide) / 2, cw = (wide - GAP) / 2;
  return Array.from({ length: n }, (_, i) => ({ x: x + (i % 2) * (cw + GAP), y: foot - (rows - Math.floor(i / 2)) * (ROW + GAP) + GAP, w: cw, h: ROW }));
}

const CSS = `
#stops { position: fixed; inset: 0; z-index: 4; pointer-events: none; font: 600 15px/1.15 system-ui, sans-serif; }
#stops button { position: absolute; box-sizing: border-box; padding: 0 8px; font: inherit; color: #f1ece0; background: linear-gradient(#212c31f0, #0d1316f0); border: 1.5px solid #66747a; border-radius: 4px; pointer-events: auto; touch-action: none; }
#stops button.here { opacity: 0.6; border-style: dashed; } #stops button.going { background: linear-gradient(#ffe2a0, #ffc65c); color: #14191b; }
#stops b { margin-right: 8px; opacity: 0.7; } .touch #stops b { display: none; }`;

let root: HTMLElement | null = null, panel: Panel | null = null, drawn = '';
function build(): HTMLElement {
  const style = document.createElement('style'), el = document.createElement('div');
  style.textContent = CSS;
  el.id = 'stops';
  document.head.append(style);
  document.body.append(el);
  // (heard before core/input.ts hears it: on this panel 1 is a station, not a sword)
  addEventListener('keydown', (e) => {
    const key = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    if (!key || !panel || e.repeat) return;
    e.stopPropagation();
    pickStop(panel, Number(key[1]));
  }, true);
  addEventListener('resize', () => { drawn = ''; });
  onSettings(() => { drawn = ''; });
  return el;
}
function insets(): Insets {
  const s = getComputedStyle(root!), px = (side: string) => { root!.style.paddingTop = `var(--safe-${side})`; return parseFloat(s.paddingTop) || 0; };
  const out = { top: px('top'), right: px('right'), bottom: px('bottom'), left: px('left') };
  root!.style.paddingTop = '';
  return out;
}

/** Once a frame. The page needs nothing else. */
export function drawStops(rides: Rides): void {
  panel = panelOf(rides);
  const now = panel ? JSON.stringify(panel.stops) : '';
  if (now === drawn) return;
  drawn = now;
  root ??= build();
  if (!panel) { root.replaceChildren(); return; }
  const at = panelLayout(innerWidth, innerHeight, insets(), panel.stops.length, settings.left);
  root.replaceChildren(...panel.stops.map((s, i) => {
    const b = document.createElement('button'), n = document.createElement('b'), r = at[i];
    n.textContent = `${s.key}`;
    b.append(n, s.here ? `${s.id} (here)` : s.id);
    b.className = s.here ? 'here' : s.going ? 'going' : '';
    b.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`;
    // (pointerdown, not click: Safari makes no click for a second finger while the first holds the stick)
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); pickStop(panel, s.key); });
    return b;
  }));
}
