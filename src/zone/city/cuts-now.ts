// The rooms that are cut out of the city, for whatever is worked out beforehand (floors, irons, ledges): the same list as in the game (cuts.ts), but there at once. A tool's modules can't
// load anything later. Never asked by the game: the list would be built into its script.
import type { BoxCol } from '../../core/physics';
import now from '../../../pages/city/now.json';
import { cutRooms, opened, type Room } from './cut';
import { roomOfRow, type Row } from './cuts';

const FILES = import.meta.glob<readonly Row[]>('./cuts/*.json', { eager: true, import: 'default' });
export const ROOMS: readonly Room[] = (FILES[`./cuts/${now.city}.json`] ?? []).map(roomOfRow);
/** these solids as they are with all rooms open */
export function hollowed<T extends BoxCol>(solids: readonly T[], rooms: readonly Room[] = ROOMS): T[] { if (!rooms.length) return [...solids]; const all = solids.map((b) => ({ ...b })); cutRooms(all, rooms); return opened(all); }
