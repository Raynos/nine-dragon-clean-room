// The first page, and the three places to keep a hero.
import type { Shelf } from '../../zone/saves';
import { forget, howLong, lastSlot, slots, type SlotView } from '../slots';
import type { Page, Row } from '../data';
import { credits } from './credits';
import { settingsPage } from './settings';

export interface TitleDoes { shelf: Shelf | null; /** plays this slot, new or not */ play: (slot: string) => void }
const says = (s: SlotView): string => (s.shut ? 'From a newer game' : s.empty ? 'Empty' : `Level ${s.level} · ${howLong(s.played)}${s.quest ? ` · ${s.quest}` : ''}`);

export const title = (o: TitleDoes): Page => ({
  id: 'title', title: 'Both Hands', han: '九龍 · 雙手', first: true,
  rows: () => {
    const all = slots(o.shelf), last = lastSlot(o.shelf, all), free = all.find((s) => s.empty), some = all.some((s) => !s.empty);
    return [
      ...(last ? [{ act: 'Continue', note: `Level ${last.level}`, main: true, do: () => o.play(last.slot) }] : []),
      ...(free ? [{ act: 'New game', main: !last, do: () => o.play(free.slot) }] : []),
      ...(some ? [{ go: 'Saves', open: () => savesPage(o) }] : []),
      { go: 'Settings', open: settingsPage },
      { go: 'Credits', open: credits },
    ];
  },
});

export const savesPage = (o: TitleDoes): Page => ({
  id: 'saves', title: 'Saves', han: '存檔',
  rows: () => [
    ...slots(o.shelf).map((s): Row => (s.empty ? { act: `Place ${s.slot}`, note: 'Empty. Begin here', do: () => o.play(s.slot) } : { go: `Place ${s.slot}`, note: says(s), off: s.shut, open: () => savePage(o, s) })),
    { text: 'All three live in the same city. Each has a story of his own.', quiet: true },
  ],
});
const savePage = (o: TitleDoes, was: SlotView): Page => ({
  id: 'save', title: `Place ${was.slot}`,
  rows: () => {
    const s = slots(o.shelf).find((x) => x.slot === was.slot)!;
    return s.empty ? [{ text: 'It is empty now.' }, { act: 'Begin here', main: true, do: () => o.play(s.slot) }] : [
      { text: `${says(s)} · ${s.coins} coins` },
      { act: 'Play', main: true, do: () => o.play(s.slot) },
      { act: 'Forget this hero', hold: 1.5, note: 'Hold. It cannot be undone', do: () => forget(o.shelf, s.slot) },
    ];
  },
});
