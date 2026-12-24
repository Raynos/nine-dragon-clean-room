// His arms as they hang, and the sword in the other hand (src/kit/less-body.ts), on top of his body for as long as a beat takes them from him.
import type { Game } from '../../../pages/one/types';
import type { Less } from '../../kit/less';
import { LessBody } from '../../kit/less-body';
import type { HeroBody } from '../../yard/bodies';
import { cityOf } from './where';

/** What it gives back takes it off again, and has to be called on every way out: his body goes on into the next beat */
export function arms(game: Game, less: Less): () => void {
  const { him, scene } = cityOf(game), update = Object.hasOwn(him, 'update') ? him.update : null, before = new Set(scene.children); new LessBody({ body: him, edge: () => null } as unknown as HeroBody, less, scene); const more = scene.children.filter((o) => !before.has(o));
  return () => { if (update) him.update = update; else delete (him as { update?: unknown }).update; for (const o of more) scene.remove(o); if (him.sword) him.sword.visible = true; };
}
