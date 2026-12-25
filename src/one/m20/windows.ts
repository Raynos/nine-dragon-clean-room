// Mission 20, the way up the stair: at each window the city goes dark another piece, and those who switch it off say so in his ear. He may stop and look or walk on; the
// dark comes either way, and it never goes back. On the last flight Mok and Foreman Wu speak (the cue `last-flight`). Yun comes with him to the foot of it, and no further.
import type { Beat, Game, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { angDiff, clamp } from '../../core/rng';
import { once } from '../m2/talks';
import { YUN } from '../m4/folk';
import type { Goes } from '../plain';
import { headed, shot, Standing } from '../standing';
import { hillOf, looks, STAIR } from './stairs';

export const DARK = {
  /** how much of the hill is dark when he comes to the stair; after the first windows; after the second */ parts: [0.03, 0.46, 1] as const, /** so long each of the two takes (s) */ takes: [17, 20] as const,
  /** so near to a window he is at it (m) */ near: 2.9,
} as const;
const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);
/** never in step: a few, then many, then the last ones who had to be asked twice */
const crowd = (k: number): number => { const u = clamp(k, 0, 1); return u * u * (3 - 2 * u); };

/** where she stops: beside the way up, and out of it */ const FOOT = { x: 1.75, y: STAIR.foot.y, z: 2.7, facing: -0.7 } as const;
export const yunAtFoot = once((game: Game) => { const s = new Standing(game.scene, YUN, FOOT); s.hide(true); game.extras.add(s); if (typeof document !== 'undefined') void headed(s.body, 'yun'); return s; });

const up = (i: 0 | 1): Beat => ({ game, fresh, tries }) => {
  if (fresh || tries) game.put(i ? 'landing-end' : 'start'); game.light.reset(); const hill = hillOf(), { hero } = game, level = i ? STAIR.second : STAIR.first, end = i ? STAIR.top : STAIR.landing, at = looks(level), goal = { x: 0, y: end.y, z: end.z0 - 0.6 }, [from, to] = [DARK.parts[i], DARK.parts[i + 1]!]; let t = 0, began = -1, seen = false, out = false; const said = new Set<string>();
  /* (they say it before he goes up; whoever skips it stands at the foot of the stair and goes) */ const yun = i ? null : yunAtFoot(game); let talk: Playing | null = yun && game.talk('foot'); const line = (): string => (talk ? (game.line ?? '').split('.').pop()! : ''), spoken = (): void => { talk?.stop(); talk = null; };
  if (yun) { yun.hide(false); yun.put(FOOT.x, FOOT.z, FOOT.facing); yun.looks = () => hero.pos; yun.speaks = () => ['far', 'late'].includes(line()); }
  hill.lit.gone.value = from; for (const tower of hill.towers) tower.power.value = 1; const once_ = (n: string, does: () => void): void => { if (!said.has(n)) { said.add(n); does(); } };
  const playing: Goes & Playing & { readonly dark: number } = {
    get hands() { return talk ? 'none' as const : 'walk' as const; }, get dark() { return hill.lit.gone.value; }, get to() { return talk ? null : seen ? goal : { ...at }; }, skip() { if (talk) talk.skip?.(); else out = true; }, draw(dt, k) { talk?.draw?.(dt, k); },
    lens(dt) {
      if (!talk) return null; const own = talk.lens?.(dt); if (own) return own; const h = hero.pos, y = FOOT.y, his = line() === 'opened', [a, b] = his ? [h, FOOT] : [FOOT, h], d = flat(a, b) || 1, x = (b.x - a.x) / d, z = (b.z - a.z) / d;
      return shot({ x: a.x + x * 1.25 - z * 0.5, y: y + 1.6, z: a.z + z * 1.25 + x * 0.5 }, { x: a.x, y: y + (his ? 1.5 : 1.42), z: a.z }, 38, game.camera.aspect);
    },
    tick(dt) {
      if (talk) { hero.facing += angDiff(hero.facing, Math.atan2(FOOT.x - hero.pos.x, FOOT.z - hero.pos.z)) * Math.min(1, dt * 6); if (talk.tick(dt) === 'done') spoken(); return 'on'; }
      t += dt; const near = Math.abs(hero.pos.y - level.y) < 0.8 && flat(hero.pos, at) < DARK.near; if (near) seen = true; if (hero.pos.y > level.y + 0.6) seen = true;
      if (seen && began < 0) { began = t; game.cue(i ? 'second-windows' : 'first-windows'); game.sound('blackout_down', at); }
      if (began >= 0) hill.lit.gone.value = from + (to - from) * crowd((t - began) / DARK.takes[i]);
      if (i && hero.pos.y > level.y + 0.9) once_('last', () => { game.cue('last-flight'); });
      if (out) { hill.lit.gone.value = to; return 'done'; } return hero.grounded && hero.pos.y > end.y - 0.15 && began >= 0 ? 'done' : 'on';
    }, stop() { spoken(); yun?.hide(true); hill.lit.gone.value = to; },
  };
  return playing;
};
export const stairsOne = up(0), stairsTwo = up(1);
