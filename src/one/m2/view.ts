// The view: he has done the last wall, and the lens leans out over the two of them (missions/m01-m05.md, M2, "The view").
import type { Beat } from '../../../pages/one/types';
import { LINES } from '../../talk/book';
import { isSaid } from '../../talk/lines';
import type { Vec } from '../../core/hook';
import { shot } from './talks';
import { PATCH, TOWER } from './valley';
import { climbOf, HANGS } from './wall';

const NAMES: Readonly<Record<string, string>> = { yun: 'Yun', tao: 'Ren Tao' };
/** They stand on the edge of the roof. The lens leans over them, first down to the dark streets, and then across to the tower she waves at */
export const view: Beat = ({ game }) => {
  /* (in the city both are where they really are, seen from there) */ const hangs = HANGS.get(game), city = (p: Vec | undefined): Vec | null => (hangs && p ? hangs.door.from(p) : null), dark = city(hangs?.dark) ?? { x: PATCH.x * 0.5, y: 10, z: PATCH.z * 0.62 }, tower = city(hangs?.tower) ?? { x: TOWER.x, y: 34, z: TOWER.z };
  const from = (name: 'tao' | 'yun' | 'first' | 'then', or: Vec): Vec => city(hangs?.view?.[name]) ?? or, tao = from('tao', { x: -0.6, y: 46.05, z: -9.75 }), yun = from('yun', { x: 0.75, y: 46, z: -9.65 }), first = from('first', { x: -0.1, y: 49.3, z: -12.2 }), then = from('then', { x: 1.7, y: 48.1, z: -12.3 }), out = hangs ? Math.atan2(tower.x - tao.x, tower.z - tao.z) : 0;
  const climb = climbOf(game), all = LINES.m2.scenes.find((s) => s.id === 'view')!.lines.filter(isSaid), ends: number[] = []; for (const l of all) ends.push((ends.at(-1) ?? 1) + Math.max(2.6, 1.2 + l.text.length * 0.055)); climb.apart(); climb.torch = false; game.put({ at: tao, facing: out }); climb.pair.yun = { at: yun, facing: out };
  let t = 0, left = false; const at = (): number => ends.findIndex((e) => t < e), last = ends.at(-1)!;
  const said = () => { const i = at(); if (i < 0 || t < 1) return []; const l = all[i], from = i ? ends[i - 1] : 1; return [{ id: `m2/view/${l.id}`, s: { id: l.id, who: l.who, name: NAMES[l.who], line: { text: l.text }, key: `m2/view.${l.id}`, t: from, end: ends[i] }, t: t - from, words: [], far: 0 }]; };
  return {
    hands: 'none', skip() { left = true; }, stop() { climb.waves = -1; climb.torch = true; }, tick(dt) { t += dt; const i = at(); climb.waves = i === 1 && t - ends[0] > 1.3 ? t - ends[0] - 1.3 : -1; return left || t > last + 0.3 ? 'done' : 'on'; },
    scenes: { said, hold: () => 0, main: null, framed: false, dark: 0, subsTop: 0, title: null, asks: null, skips: false, given: false },
    lens() { const k = Math.min(1, Math.max(0, (t - ends[0] + 0.6) / 1.8)), e = k * k * (3 - 2 * k), out = Math.min(1, t / 3), o = out * (2 - out), mix = (a: number, b: number): number => a + (b - a) * e; return shot({ x: mix(first.x, then.x) - 0.4 * o, y: mix(first.y, then.y) + 0.25 * o, z: mix(first.z, then.z) }, { x: mix(dark.x, tower.x), y: mix(dark.y, tower.y), z: mix(dark.z, tower.z) }, mix(52, hangs ? 46 : 40)); },
  } as ReturnType<Beat>;
};
