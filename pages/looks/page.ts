import built from '../../project/looks.json';
import { el, newest, safe } from '../read';

/** One entry of project/looks.json. tools/ship/checks/looks.mjs holds the rules. */
export interface Look {
  id: string; row: string; title: string;
  state: 'waiting' | 'yes' | 'no' | 'try' | 'shown';
  says?: string; question?: string; commit?: string;
  link?: string; film?: string; pictures?: { file: string; says: string }[];
  answer?: string; changes?: string;
}

const pictures = import.meta.glob<string>(['../../project/looks/*.{jpg,png,webp}', '../../docs/mockups/both-hands/cast/sheets/*.jpg'], { query: '?url', import: 'default', eager: true });

const picture = (file: string) => pictures[file.startsWith('docs/') ? `../../${file}` : `../../project/looks/${file}`];

function card(look: Look) {
  const parts: Node[] = [el('h2', { textContent: look.title })];
  const add = (text: string | undefined, className = '') => { if (text) parts.push(el('p', { textContent: text, className })); };
  add(look.question, 'question');
  add(look.says);
  if (look.link) parts.push(el('p', {}, el('a', { className: 'open', href: safe(look.link), textContent: 'Open it' })));
  if (look.film) {
    // The site's own copy first: Safari cannot play the release file. tools/films.mjs puts it there.
    const from = [`../films/${look.film.split('/').pop()}`, safe(look.film)];
    parts.push(el('video', { controls: true, playsInline: true, preload: 'metadata' }, ...from.map((src) => el('source', { src }))));
  }
  const shown = (look.pictures ?? []).filter(({ file }) => picture(file));
  if (shown.length) {
    parts.push(el('div', { className: 'pictures' }, ...shown.map(({ file, says }) => el('figure', {},
      el('img', { src: picture(file), alt: says, loading: 'lazy' }), el('figcaption', { className: 'quiet', textContent: says })))));
  }
  if (look.state === 'waiting') add('Waiting for an answer. The build carries on.', 'quiet');
  if (look.answer) add(`${look.state === 'yes' ? 'Yes' : 'No'}: ${look.answer} ${look.changes ?? ''}`, 'quiet');
  return el('article', { id: look.id }, ...parts);
}

function show(looks: Look[]) {
  // What waits comes first, then things to try, then the rest. The newest is first in each.
  const newestFirst = [...looks].reverse(), some = (state: string) => newestFirst.filter((look) => look.state === state);
  const tries = some('try').map((look) => el('li', { id: look.id }, el('a', { href: safe(look.link!), textContent: look.title }), `. ${look.says ?? ''}`));
  const rest = newestFirst.filter(({ state }) => state !== 'waiting' && state !== 'try');
  const parts: Node[] = some('waiting').map(card);
  if (tries.length) parts.push(el('article', {}, el('h2', { textContent: 'To try' }), el('ul', {}, ...tries)));
  parts.push(...rest.map(card));
  document.getElementById('looks')!.replaceChildren(...(parts.length ? parts : [el('p', { textContent: 'Nothing to look at yet.' })]));
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

show(built as Look[]);
// An answer shows at once. A new picture has to wait until the site is published.
void newest('project/looks.json').then((text) => { if (text && text.trim() !== JSON.stringify(built)) show(JSON.parse(text)); }).catch(() => {});
