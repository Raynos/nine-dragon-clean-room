// "Phone check" in the settings, on phones only: how the game runs on this one, to be read off or copied (src/ui/phone-check.ts).
import { lines } from '../../ui/phone-check';
import type { Page, Row } from '../data';

export const phoneCheck = (): Page => {
  let copied = ''; const { now, last } = lines(window), all = [...now, `Last visit: ${last.text}`].join('\n');
  return {
    id: 'phone-check', title: 'Phone check',
    rows: (): Row[] => [
      { head: 'The visit before this one' }, { text: last.text, bad: last.bad },
      { head: 'This visit' }, ...now.map((text): Row => ({ text })),
      { act: 'Copy all of it', note: copied || undefined, main: true, do: () => { copied = 'Sent to your clipboard'; void Promise.resolve(navigator.clipboard?.writeText(all)).catch(() => { copied = 'Your browser did not allow it'; }); if (!navigator.clipboard) copied = 'Your browser does not allow it'; } },
      { text: 'Nothing of this leaves your phone by itself.', quiet: true },
    ],
  };
};
