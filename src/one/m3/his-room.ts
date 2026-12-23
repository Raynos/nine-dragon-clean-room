// Between the fallen street and his one room there (src/rooms/stair-room.ts): the door with the hat, and back out of it.
import type { WayOut } from '../../zone/open/ways';

export const TO_HIS_ROOM: WayOut = { id: 'to-his-room', from: 'his-door', name: 'your room', to: 'room-on-the-stair', spot: 'in' };
export const OUT: Omit<WayOut, 'from'> = { id: 'out', name: 'the stair', to: 'stair-street', spot: 'his-door' };
