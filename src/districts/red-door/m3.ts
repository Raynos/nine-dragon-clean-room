// What mission 3 opens in this district.
import type { WayOut } from '../../zone/open/ways';

/** the stair up to his room over the theatre, once he has been told of it. Its door is the side door on the terrace, so it goes with the theatre */
export const TO_ROOMS: WayOut = { id: 'to-rooms', from: 'rooms', name: 'your room', to: 'your-room', spot: 'in', after: 'm3' };
