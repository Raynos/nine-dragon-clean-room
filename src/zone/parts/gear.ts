import { newGear, readGear, type Gear } from '../../game/items';
import type { Part } from '../saves';

/** what he wears and carries */
const part: Part<Gear> = { id: 'gear', of: 'hero', fresh: newGear, read: (raw) => readGear(raw) };
export default part;
