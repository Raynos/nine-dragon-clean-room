// The end of mission 1 where it belongs: in the hall of the Night Market, under Dragon Gate Square. The wreck, the dark and Mrs Fong (src/kit/one-wreck.ts,
// src/one/fong.ts) ask for named places, for the light and for stalls that can break; here these are the hall's own, and nothing stands beside the city.
import type { Game, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { HALL, LIES } from '../../kit/wreck-hall';
import { POST } from '../../look/market/market';
import { power } from '../../zone/city/now';
import { as } from '../../zone/stories/as';

const ID = 'night-market', at = (x: number, z: number, facing: number): Mark => ({ at: { x: x + LIES.x, y: LIES.y + 0.05, z: z + LIES.z }, facing });
const MARKS: Readonly<Record<string, Mark>> = {
  lies: at(HALL.lies.at.x, HALL.lies.at.z, HALL.lies.facing), pillar: at(HALL.pillar.at.x, HALL.pillar.at.z, HALL.pillar.facing), sergeant: at(HALL.sergeant.x, HALL.sergeant.z, -Math.PI / 2),
  stair: at(12.6, 0, -Math.PI / 2), lamp: at(POST.x - 0.75, POST.z + 0.35, Math.PI / 2),
};
/** where he stands when it is over: the hall whole again, and people in it. In the aisle, with the stair before him where Yun waits (behind the pillar, where the fight ends, a third of the picture was wall) */
export const AFTER: Mark = at(2, -.4, Math.PI / 2);
/** `says`: as for the cars, line.ts */
export const hallOf = (city: Game, says: (id: string) => void): Game => as(city, {
  id: 'market', marks: { ...city.marks, ...MARKS }, put: (m: string | Mark) => city.put(typeof m === 'string' ? MARKS[m] ?? m : m),
  talk: (id: string) => city.talk(id.includes('/') ? id : `m1/${id}`), sound: (id: string, where?: Vec) => { if (id.startsWith('m1/')) says(id); else city.sound(id, where); },
  // (the lamp post has a bulb of its own that burns only then: `spare`, src/districts/night-market/look.ts)
  light: as(city.light as unknown as Game, { blackout: () => { power(ID, false, 0.5); }, back: () => { power(ID, true, 0.5); } }) as unknown as Game['light'],
});
/** the hall as it is fought in, or as people live in it (`shows` of the district) */
export const fights = (city: Game, yes: boolean): void => { city.show('market', yes ? 'fight' : 'peace'); };
