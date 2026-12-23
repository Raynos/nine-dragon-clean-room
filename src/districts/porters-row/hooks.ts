// The one iron in Porters' Row: up to the gallery in the freight hall, whose ladder is only there to be seen. Between the bales, so that he lands on free boards.
import type { Hook } from '../../zone/hooks';
import { SHELF } from '../west-market/where';
import { GALLERY } from './finds';
import { HALL } from './plan';

export const hooks: readonly Hook[] = [{ id: 'gallery', at: [HALL.back + 2.9, SHELF + GALLERY + 1.35, HALL.z + .5], turn: 270, floor: SHELF + GALLERY, in: .95 }];
