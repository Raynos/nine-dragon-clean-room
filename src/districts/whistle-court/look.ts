import { streetLook } from '../../zone/rooms/street/look';
import { houses } from './shapes';
import { zone } from './zone';

export const load = streetLook(zone, houses);
