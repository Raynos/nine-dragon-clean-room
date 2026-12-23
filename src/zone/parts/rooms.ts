import { bag, strings, type Part } from '../saves';

/** What he has taken out of rooms (src/zone/open/rooms.ts), as `<district>/<room>.<what>`. Nothing else about a room changes, so nothing else is kept */
const part: Part<{ took: string[] }> = { id: 'rooms', of: 'hero', fresh: () => ({ took: [] }), read: (raw) => ({ took: strings(bag(raw).took) }) };
export default part;
