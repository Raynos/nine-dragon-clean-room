// The mallet returns from the six glass panes across the stair.
// Mirror the strike through their plane. The line back to the listener
// either meets a pane or misses the screen entirely.
import type { Vec } from '../../../core/hook';
import { Y } from '../../../districts/new-tower/plan';
import { card as court } from '../../../districts/sunken-court/card';
import { MID, SCREEN } from '../../../districts/sunken-court/plan';
import { stands } from '../../city/now';
import type { Scenery } from '../scenery';
import { closed, period, taken } from './fitter';
import { district } from './stops';

export const mallet = { x: 62.87, y: Y + .025 + 1.141, z: 147.088 };
export const strikes = [8.04, 8.401, 8.915];

export function reflection(ear: Vec) {
  const { x, y, z } = mallet, glass = SCREEN.z - .012;
  if (ear.z >= glass) return;
  const t = (glass - z) / (glass * 2 - z - ear.z);
  const at = { x: x + (ear.x - x) * t, y: y + (ear.y - y) * t, z: glass };
  // The mount leaves a 30 mm joint between each pair of panes.
  const u = at.x - MID + SCREEN.wide / 2, v = at.y - SCREEN.from;
  const height = SCREEN.to - SCREEN.from;
  if (u < 0 || u > SCREEN.wide || v < 0 || v > height) return;
  const seam = (d: number, span: number) => Math.abs(d - span * Math.round(d / span)) < .015;
  if (seam(u, SCREEN.wide / 3) || seam(v, height / 2)) return;
  const back = Math.hypot(ear.x - x, ear.y - y, 2 * glass - z - ear.z);
  const direct = Math.hypot(ear.x - x, ear.y - y, z - ear.z);
  return { at, delay: (back - direct) / 343 };
}

export function taps(street: Scenery, working: () => boolean) {
  const { o } = street;
  let before = -Infinity, echo: { at: Vec; due: number } | undefined;
  street.each((now, hour) => {
    if (now === before) return;
    const dt = now - before;
    before = now;
    if (dt > .2 || closed(hour) || !o.calm || !o.near(mallet, 16) ||
        !working() || taken(o.visit.quests) || !stands(district('bench'))) {
      echo = undefined;
      return;
    }
    if (echo && now >= echo.due) {
      if (stands(court.id)) o.game.sound('table_tap', echo.at);
      echo = undefined;
    }
    const t = now % period;
    if (!strikes.some(hit => t - dt < hit && t >= hit)) return;
    o.game.sound('table_tap', mallet);
    const q = reflection(o.game.camera.position);
    if (q) echo = { at: q.at, due: now + q.delay };
  });
}
