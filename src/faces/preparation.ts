// Give the scene thread the two packed tables with their sparse
// sources. Drawing this face for a second time still uses the originals.
import { atOnce } from '../core/breath';
import { unfold, type Expression, type Skin } from './expression';
import { Few } from './few';
import { listData } from './list';

export function preparedSkin(job: Expression): Skin {
  const skin = atOnce(unfold(job));
  const by = skin.by.map(d => new Few(d)), tilt = skin.tilt?.map(d => new Few(d));
  skin.listed = atOnce(listData(skin.place.length / 3, by, tilt));
  return skin;
}
