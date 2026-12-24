// Who lives on the stairs under Red Door: two on every gallery over the gorge, from the top down, and the porters at the foot. An id never changes once it is out.
import type { People } from '../../zone/people';
import { people as porters } from './foot';
import { HOMES } from './galleries';

export const people: People = { stands: [...HOMES, ...porters.stands], rounds: [] };
