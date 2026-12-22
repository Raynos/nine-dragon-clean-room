// The scenes he has seen, to see again. What he has not seen is not named.
import list from '../../../story/scenes.json';
import type { Page, Row } from '../data';
import { hasFilm } from '../watch';

export const scenesPage = (seen: readonly string[], watch: (id: string) => void): Page => ({
  id: 'scenes', title: 'Scenes seen', han: '重溫',
  rows: () => {
    const has = list.filter((s) => seen.includes(s.id));
    return has.length ? has.map((s): Row => (hasFilm(s.id) ? { act: s.name, note: 'Watch', do: () => watch(s.id) } : { act: s.name, note: 'Not filmed yet', off: true, do: () => {} })) : [{ text: 'None yet. What you have seen can be watched again here.', quiet: true }];
  },
});
