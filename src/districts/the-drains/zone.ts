// Who is in the Drains and what there is to do, in the city's metres: the dungeon's own list (src/dungeons/drains), laid into the rock.
import { ground } from '../../dungeons/drains';
import type { Ground } from '../../zone/grounds';
import { card } from './card';
import { DRAINS, round, there } from './where';

export const zone: Ground = {
  ...ground, id: card.id, spots: card.spots,
  camps: ground.camps.map((c) => ({ ...c, mark: DRAINS.to(c.mark.x, c.mark.y, c.mark.z), box: round(c.box), bands: c.bands.map((b) => b.map((f) => ({ ...f, ...there({ at: f.at, facing: f.facing ?? 0 }) }))) })),
  jobs: ground.jobs.map((j) => ({ ...j, at: DRAINS.to(j.at!.x, j.at!.y, j.at!.z) })),
  finds: { views: [], hidden: ground.finds!.hidden.map((h) => ({ ...h, on: there(h.on!) })) },
};
