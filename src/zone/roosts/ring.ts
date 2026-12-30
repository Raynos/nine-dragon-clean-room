import rooms from '../parts/rooms';
import { streetLife } from '../street-life';
import type { Visit } from '../visit';

// The mark is per visitor. Seed comes from the existing one-off loft
// reward, including an older save in which he has already fed her.
export const loft = 'against-the-wind';
export const ring = 'secret/engine-row/nineteen';
export const knows = (v: Visit):boolean => streetLife(v).read(ring)?.result === 'won';
export const fed = (v: Visit):boolean => v.file.hero.get(rooms).took.includes(`engine-row/${loft}.do`);
