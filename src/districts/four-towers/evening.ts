// What one wears in the ballroom, and the crowd that wears it. The city's own bodies are cut in street coats, with satchels and head cloths, and no dye
// makes evening dress of that. So these are cut for the hall: a pressed jacket and shoes that shine, a gown down to the floor, hair that somebody has combed.
// They are made when he first comes near, and asleep while he is further off than AWAKE.
import { FloorShade } from '../../crowd/floor-shade';
import { wanted, type Wanted } from '../../crowd/cut';
import { Things } from '../../crowd/things';
import { inCity } from '../../crowd/sky';
import { CrowdView } from '../../crowd/view';
import { nightDye } from '../../crowd/wardrobe';
import type { Vec } from '../../core/hook';
import { hairOf, type CutName } from '../../hero/cuts';
import type { Outfit } from '../../hero/garments';
import type { Extra, Game } from '../../../pages/one/types';
import type { Ball } from './guests';
import { HALL, LANE, ROCK } from './plan';

const SHOE: Outfit['boots']['col'] = [.012, .01, .01], GILT: Outfit['boots']['col'] = [.42, .27, .08], PEARL: [number, number, number] = [.55, .5, .4];
const NOTHING = { towel: null, scarf: null, satchel: null, buttons: null, apron: null, bracers: null, wraps: null, hat: null, cap: null, band: null, hood: null, pigtail: null } as const;
/** a slot of the street's list (crowd/cut.ts, ROSTER), for the face; how tall, how heavy, how old; the hair; and of a gown how far the sleeve goes. The first of each look comes first: the far figures are cut from it */
const WHO: readonly (readonly [slot: number, tall: number, build: number, age: number, hair: CutName, grey: number, sleeve?: number])[] = [
  [0, 1.8, 0, 38, 'back', .1], [1, 1.66, -.4, 27, 'knot', 0, .45], [5, 1.76, .1, 33, 'side', 0], [4, 1.62, .35, 50, 'perm', .25, 1.5], [3, 1.71, .55, 64, 'thin', .75], [2, 1.57, .15, 70, 'knot', .95, 1.8], [7, 1.7, -.45, 30, 'bob', 0, .3],
  [13, 1.86, -.1, 41, 'side', .15], [12, 1.67, -.2, 34, 'perm', 0, .5], [8, 1.74, -.3, 28, 'back', 0], [16, 1.63, -.35, 25, 'knot', 0, 1.1], [17, 1.78, .3, 47, 'back', .35], [19, 1.69, -.3, 36, 'bob', 0, .45], [11, 1.75, -.1, 61, 'back', .8],
];
export const evening = (): Wanted[] => WHO.map(([slot, height, build, age, hair, grey, sleeve]): Wanted => {
  const o = wanted(slot), she = sleeve !== undefined, { coat } = o.outfit;
  return { ...o, key: `ball ${slot}`, arms: .4, pleats: she ? .5 : .12, loose: she ? undefined : .35, params: { ...o.params, height, build, age, legRatio: she ? .3 : .1 },
    outfit: { ...o.outfit, ...NOTHING, hair: hairOf(hair, grey), boots: { col: she ? GILT : SHOE, top: she ? 1.96 : 1.8, sole: .014, polished: true }, ...(!she && { buttons: PEARL }),
      coat: { ...coat, sleeves: undefined, sash: null, belt: null, pressed: true, ...(she ? { hem: .13, flare: .055, sleeve, wide: .55, collar: .012 } : { hem: .83, flare: .008, sleeve: 1.9, wide: .6 }) } } };
});

/** he is so near that they are cut, and so near that they dance (m). In the servants' lane he is on his way up already */
const MADE = 45, AWAKE = 28, below = (p: Vec): boolean => p.y < ROCK + 6 && p.x > LANE.x0 + 8 && p.z > LANE.z0 && p.z < LANE.z1;
const off = (p: Vec): number => Math.hypot(...(['x', 'y', 'z'] as const).map((k) => Math.max(HALL.min[k] - p[k], 0, p[k] - HALL.max[k])));
export function dances(game: Game, ball: Ball, phone: boolean): Extra & { /** may he come in? */ there(): boolean } {
  let view: CrowdView | null = null, ready = false, over = false, t = 0, still = false;
  return {
    draw(dt) {
      const far = off(game.hero.pos); if (over) return;
      if (!view) { if (far > MADE && !below(game.hero.pos)) return; view = inCity(() => new CrowdView(game.scene, game.camera, { bodies: phone ? 8 : WHO.length, roster: evening(), most: 44, dye: nightDye, night: true, shade: new FloorShade(), things: new Things(48) })); view.group.name = 'ball'; const v = view; void inCity(() => v.make()).then(() => { ready = true; if (over) v.stop(); }); return; }
      const awake = ready && !still && far < AWAKE; view.group.visible = awake; if (!awake) return; t += dt; view.draw(dt, t, game.camera.position, ball.now(dt, game.hero.pos), null);
    },
    there: () => ready, sleeps(yes) { still = yes; if (view) view.group.visible = !yes; }, stop() { over = true; if (ready) view?.stop(); },
  };
}
