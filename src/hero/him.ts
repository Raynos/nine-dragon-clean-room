// Who Ren Tao is, body and clothes: said here and nowhere else. The game (yard/bodies.ts), the worker that makes his head
// beforehand (yard/parts.ts) and the films (film/cast.ts, film/first-frame.ts) all read it. His face is a finished head, `ren-tao` in src/faces.
import { COURIER_OUTFIT } from './garments';
import type { GangRole } from './gang';

/** 1.75 m, lean and strong. (`params: {}` gives the one he had until 23 December: seed 1 drew it, 1.57 m tall) */
export const HIM: Pick<GangRole, 'params' | 'seed' | 'outfit'> = { params: { height: 1.75, build: -0.15, muscle: 0.6, sex: 0, age: 24, legRatio: 0.25, square: true }, seed: 1, outfit: COURIER_OUTFIT };
