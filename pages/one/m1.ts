// Mission 1, One Hand: what the page plays for each of its beats. A beat that its owner has not brought yet is played plainly here, so that the mission
// goes from its first beat to its last; `PLAIN` names those.
import { fightOne } from '../../src/duel/beat';
import { bucket, cabinOf, leaves } from '../../src/one/cabin';
import { dark, fong, marketOf } from '../../src/one/fong';
import { car } from './car';
import { film } from './film';
import { HERE, market, readies, wreck } from './market';
import { M1, type M1Beat } from '../../src/one/m1';
import { gap, hatch, over } from '../../src/move/m1';
import * as roof from '../../src/foes/m1';
import type { Hero } from '../../src/hero/hero';
import type { Beat, Game, Mission, Playing } from './types';

/** the films, if they are here. Until then each is a short black, so that nobody sees Zhen appear out of nothing */
const films = import.meta.glob('../../src/film/one.ts')['../../src/film/one.ts'] as (() => Promise<Partial<Record<'c1' | 'c2' | 'c3', Beat>> & { people(): Promise<Map<string, { body: Hero }>> }>) | undefined;
const plays = (id: 'c1' | 'c2' | 'c3', secs: number): Beat => film(id, async (c) => { const f = (await films?.())?.[id]; if (!f) throw new Error('it is not made yet'); return f(c); }, secs);
// (the first of them is what the page opens with: its files come beside everything else, and not after the car)
void films?.().catch(() => undefined);
/** her body, one for the film before the duel, the duel and the film after it */
const zhenOf = async (game: Game): Promise<void> => { const zhen = game.zhen ? null : (await (await films?.())?.people())?.get('zhen'); if (zhen) { game.light.edge?.on(zhen.body.group); game.zhen ??= zhen.body; } };
const withHer = (beat: Beat): Beat => async (c) => { await zhenOf(c.game); return beat(c); };
/** the talk before the duel: she stands there as she will in the duel, he on his mark, and the lens sees both, him near on the right and her on the left */
const face: Beat = async (c) => {
  const { game } = c, stands = await fightOne({ ...c, fresh: true }), says = game.talk('both-hands'), him = game.marks.duel.at, her = game.marks.zhen.at;
  const eye = { x: him.x - 2.1, y: him.y + 1.62, z: him.z + 1.9 }, way = (to: typeof him): number => Math.atan2(eye.x - to.x, eye.z - to.z), look = { yaw: (way(him) + way(her)) / 2, pitch: -0.11 };
  return {
    hands: 'none', tick: (dt) => says.tick(dt), draw: (dt, between) => stands.draw?.(dt, between), stop() { says.stop(); stands.stop(); },
    // (upright on a phone the two would stand outside the picture)
    lens: () => ({ eye, look, fov: Math.max(40, Math.atan(0.4 / game.camera.aspect) * 360 / Math.PI) }),
  };
};
const { five, ho, ten, three } = roof;
const BEATS: Record<M1Beat, Beat> = {
  c1: plays('c1', 0.1), bucket, hatch: leaves(hatch), three, five, gap, over, ten, ho,
  c2: plays('c2', 1), 'both-hands': withHer(face), fight: withHer(fightOne), c3: plays('c3', 2), wreck, dark, fong,
};
/** m/s that the gorge goes by; and the last stretch, the city's own, from the film before the duel to the market (m). It comes in under the first cut of that film; whoever begins later has come so much of the way already */
const PACE = 2.5, REAL = 380, COMES: Partial<Record<string, number>> = { c2: 0, 'both-hands': 35, fight: 70, c3: 280 };

export const mission: Mission = {
  id: 'm1', beats: M1, starts: BEATS, places: { car: { build: car, mark: 'seat' }, market: { build: market, mark: 'lies' } },
  scenes: { three: 'roof', five: 'roof', gap: 'gap', over: 'gap', ten: 'gap', ho: 'ho', fight: 'fight', c2: null, c3: null }, streets: { hatch: 'street-before' }, after: 'street-after', ends: 'pillar',
  parts: { hatch: 'car', three: 'roof', five: 'plank', gap: 'gap', over: 'gap', wreck: 'wreck' },
  dusk: { c1: 0, bucket: 0, hatch: 0.03, three: 0.08, five: 0.22, gap: 0.34, over: 0.44, ten: 0.62, ho: 0.82, c2: 0.86, 'both-hands': 0.88, fight: 0.9, c3: 1 },
  async opened(game) {
    // (bodies take their time to make, the guards' and the film's people's: that is done while the first talk is on, not before the first picture and not in a fight)
    // (but whoever rides in the cabin is there from its first picture on)
    if (game.id === 'car') await cabinOf(game);
    if (game.id === 'car') setTimeout(() => { void Promise.resolve((roof as { readies?(game: Game): Promise<void> }).readies?.(game)).catch(() => undefined).then(() => zhenOf(game)); }, 1500); else { game.hat?.(false); if (HERE) await Promise.all([marketOf(game), readies(game)]); }
  },
  before(beat, fresh, drift) {
    if (fresh) drift.to = drift.speed = ['gap', 'five'].includes(beat) ? drift.to : PACE;
    const come = COMES[beat]; if (come === undefined) drift.end = undefined; else if (beat === 'c2' || drift.end === undefined || fresh) { drift.gone = Math.ceil(drift.gone / 60) * 60 + 48; drift.end = drift.gone + REAL - come; }
  },
  plain: [...(films ? [] : ['c1', 'c2', 'c3']), ...(HERE ? [] : ['wreck', 'dark', 'fong'])],
};
