import { streetLook } from '../../zone/rooms/street/look';
import { houses } from './rooms';
import { zone } from './zone';

export const load = streetLook(zone, houses);
