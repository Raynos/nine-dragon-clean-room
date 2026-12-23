// Mission 20, the way up the stair: at each window the city goes dark another piece, and those who switch it off say so in his ear. He may stop and look or walk on; the
// dark comes either way, and it never goes back. (Mok's "Shing's dead, and my guards are dark" waits for the owner: it says how Shing ended.)
import type { Beat, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clamp } from '../../core/rng';
import type { Goes } from '../plain';
import { hillOf, looks, STAIR } from './stairs';

export const DARK = {
  /** how much of the hill is dark when he comes to the stair; after the first windows; after the second */ parts: [0.03, 0.46, 1] as const, /** so long each of the two takes (s) */ takes: [17, 20] as const,
  /** so near to a window he is at it (m) */ near: 2.9, /** the captions of the last flight come one after the other (s) */ last: [0.4, 5, 11] as const,
} as const;
const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);
/** never in step: a few, then many, then the last ones who had to be asked twice */
const crowd = (k: number): number => { const u = clamp(k, 0, 1); return u * u * (3 - 2 * u); };

const up = (i: 0 | 1): Beat => ({ game, fresh, tries }) => {
  if (fresh || tries) game.put(i ? 'landing-end' : 'start'); game.light.reset(); const hill = hillOf(), { hero } = game, level = i ? STAIR.second : STAIR.first, end = i ? STAIR.top : STAIR.landing, at = looks(level), goal = { x: 0, y: end.y, z: end.z0 - 0.6 }, [from, to] = [DARK.parts[i], DARK.parts[i + 1]!]; let t = 0, began = -1, seen = false, out = false; const said = new Set<string>(), stops: (() => void)[] = [];
  hill.lit.gone.value = from; for (const tower of hill.towers) tower.power.value = 1; const once_ = (n: string, does: () => void): void => { if (!said.has(n)) { said.add(n); does(); } };
  const playing: Goes & Playing & { readonly dark: number } = {
    hands: 'walk', get dark() { return hill.lit.gone.value; }, get to() { return seen ? goal : { ...at }; }, skip() { out = true; },
    tick(dt) {
      t += dt; const near = Math.abs(hero.pos.y - level.y) < 0.8 && flat(hero.pos, at) < DARK.near; if (near) seen = true; if (hero.pos.y > level.y + 0.6) seen = true;
      if (seen && began < 0) { began = t; game.cue(i ? 'second-windows' : 'first-windows'); game.sound('blackout_down', at); }
      if (began >= 0) hill.lit.gone.value = from + (to - from) * crowd((t - began) / DARK.takes[i]);
      if (i && hero.pos.y > level.y + 0.9) once_('body', () => stops.push(game.says('m20/windows.body')));
      if (out) { hill.lit.gone.value = to; return 'done'; } return hero.grounded && hero.pos.y > end.y - 0.15 && began >= 0 ? 'done' : 'on';
    }, stop() { for (const s of stops) s(); hill.lit.gone.value = to; },
  };
  return playing;
};
export const stairsOne = up(0), stairsTwo = up(1);
