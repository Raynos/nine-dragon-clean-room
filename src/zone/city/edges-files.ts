// All files of src/zone/city/edges, one for each city and district, in one piece: fetched one by one they would be thirty requests. Whoever adds one only puts it there.
import type { Row } from './edges';

export const FILES = import.meta.glob<readonly Row[]>('./edges/*/*.json', { eager: true, import: 'default' });
