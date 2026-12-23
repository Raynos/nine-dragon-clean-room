// Who Ren Tao is, body and clothes: said here and nowhere else. The game (yard/bodies.ts), the worker that makes his head
// beforehand (yard/parts.ts) and the films (film/cast.ts, film/first-frame.ts) all read it. His face is a finished head, `ren-tao` in src/faces.
import { COURIER_OUTFIT } from './garments';
import type { GangRole } from './gang';

/** (no build is named yet: seed 1 draws it, 1.57 m tall. The one written for him is COURIER in params.ts, 1.75 m) */
export const HIM: Pick<GangRole, 'params' | 'seed' | 'outfit'> = { params: {}, seed: 1, outfit: COURIER_OUTFIT };
