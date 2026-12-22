// The films there are, by name, and the shows made of them. Each is ours: a painted still, a voice made from words alone, and
// an open model that moved his face to it (films/SOURCE.txt). The words are the story's own lines.
import said from './films/said.json';
import type { Film, Said } from './show';

const files = import.meta.glob<string>('./films/*.mp4', { eager: true, import: 'default', query: '?url' });
export const FILMS: Readonly<Record<string, Film>> = Object.fromEntries(Object.entries(said as unknown as Record<string, { secs: number; says: Said[] }>).flatMap(([id, f]) => { const url = files[`./films/${id}.mp4`]; return url ? [[id, { id, url, ...f }]] : []; }));
export const films = (...ids: string[]): Film[] => ids.map((id) => { const f = FILMS[id]; if (!f) throw new Error(`no film ${id}`); return f; });
