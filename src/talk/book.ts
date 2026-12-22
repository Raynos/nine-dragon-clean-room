// Everything that is said, found by folder: a new talk or a new face is a new file, and no list is edited.
import people from '../../story/people.json';
import type { People, TalkData } from './data';
import type { LinesData } from './lines';

const files = import.meta.glob<TalkData>('../../story/talks/*/*.json', { eager: true, import: 'default' });
const outside = import.meta.glob<LinesData>('../../story/lines/*.json', { eager: true, import: 'default' });
const faces = import.meta.glob<string>('../../story/portraits/*.webp', { eager: true, import: 'default', query: '?url' });

export const TALKS: Readonly<Record<string, TalkData>> = Object.fromEntries(Object.values(files).map((t) => [t.id, t]));
/** what is said outside the box, by quest */
export const LINES: Readonly<Record<string, LinesData>> = Object.fromEntries(Object.values(outside).map((l) => [l.quest, l]));
export const PEOPLE = people as People;
/** `tao`, or `tao.hurt`; the plain face when that one is not made yet */
export function portrait(who: string, face?: string): string | null {
  const name = PEOPLE[who]?.portrait;
  if (!name) return null;
  return (face && faces[`../../story/portraits/${name}.${face}.webp`]) || faces[`../../story/portraits/${name}.webp`] || null;
}
