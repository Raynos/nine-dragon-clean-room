import type { At, LineCue, Shot, Target } from '../scene/data';
import { SCRIPT, type ChapterLine } from './dialogue';

export function dialogue(ids: readonly ChapterLine[], start: At, pauses: Partial<Record<ChapterLine, number>> = {}): LineCue[] {
  return ids.map((id, i) => ({
    id, who: SCRIPT[id][0], at: i === 0 ? start : ids[i - 1] + '$+' + (pauses[id] ?? .35),
  }));
}
export type Point = readonly [number, number, number];
export function track(t: At, name: string, at: Point, from: Point, to: Point, fov: number, tallFov = fov * 1.35): Shot {
  return { t, name, frame: [at], from, to, az: 0, el: 0, fov, tall: { fov: tallFov } };
}
export function close(t: At, name: string, who: string, az: number, el = -3, push = .93): Shot {
  return { t, name, frame: [who + ':top', who + ':chest'] as Target[], az, el, push, fov: 27, fill: .71, orbit: 4,
    tall: { fov: 33, fill: .53, lead: [0, .1] } };
}
