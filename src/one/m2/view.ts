// The view: he has done the last wall, and the lens leans out over the two of them (missions/m01-m05.md, M2, "The view").
import type { Beat } from '../../../pages/one/types';
import { LINES } from '../../talk/book';
import { isSaid } from '../../talk/lines';
import { shot } from './talks';
import { PATCH, TOWER } from './valley';
import { climbOf } from './wall';

const NAMES: Readonly<Record<string, string>> = { yun: 'Yun', tao: 'Ren Tao' };
/** They stand on the edge of the roof. The lens leans over them, first down to the dark streets, and then across to the tower she waves at */
export const view: Beat = ({ game }) => {
  const climb = climbOf(game), all = LINES.m2.scenes.find((s) => s.id === 'view')!.lines.filter(isSaid), ends: number[] = []; for (const l of all) ends.push((ends.at(-1) ?? 1) + Math.max(2.6, 1.2 + l.text.length * 0.055)); climb.apart(); climb.torch = false; game.put({ at: { x: -0.6, y: 46.05, z: -9.75 }, facing: 0 }); climb.pair.yun = { at: { x: 0.75, y: 46, z: -9.65 }, facing: 0 };
  let t = 0, left = false; const at = (): number => ends.findIndex((e) => t < e), last = ends.at(-1)!;
  const said = () => { const i = at(); if (i < 0 || t < 1) return []; const l = all[i], from = i ? ends[i - 1] : 1; return [{ id: `m2/view/${l.id}`, s: { id: l.id, who: l.who, name: NAMES[l.who], line: { text: l.text }, key: `m2/view.${l.id}`, t: from, end: ends[i] }, t: t - from, words: [], far: 0 }]; };
  return {
    hands: 'none', skip() { left = true; }, stop() { climb.waves = -1; climb.torch = true; }, tick(dt) { t += dt; const i = at(); climb.waves = i === 1 && t - ends[0] > 1.3 ? t - ends[0] - 1.3 : -1; return left || t > last + 0.3 ? 'done' : 'on'; },
    scenes: { said, hold: () => 0, main: null, framed: false, dark: 0, subsTop: 0, title: null, asks: null, skips: false, given: false },
    lens() { const k = Math.min(1, Math.max(0, (t - ends[0] + 0.6) / 1.8)), e = k * k * (3 - 2 * k), out = Math.min(1, t / 3), o = out * (2 - out), mix = (a: number, b: number): number => a + (b - a) * e; return shot({ x: mix(-0.1, 1.7) - 0.4 * o, y: mix(49.3, 48.1) + 0.25 * o, z: mix(-12.2, -12.3) }, { x: mix(PATCH.x * 0.5, TOWER.x), y: mix(10, 34), z: mix(PATCH.z * 0.62, TOWER.z) }, mix(52, 40)); },
  } as ReturnType<Beat>;
};
