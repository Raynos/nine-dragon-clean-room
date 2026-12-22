import built from '../../project/looks.json';
import { el, newest, safe } from '../read';

/** One entry of project/looks.json. tools/ship/checks/looks.mjs holds the rules. */
export interface Look {
  id: string; row: string; title: string;
  state: 'waiting' | 'yes' | 'no' | 'shown';
  says?: string; question?: string; commit?: string;
  link?: string; film?: string; pictures?: { file: string; says: string }[];
  answer?: string; changes?: string;
}

const pictures = import.meta.glob<string>('../../project/looks/*.{jpg,png,webp}', { query: '?url', import: 'default', eager: true });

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
  const shown = (look.pictures ?? []).filter(({ file }) => pictures[`../../project/looks/${file}`]);
  if (shown.length) {
    parts.push(el('div', { className: 'pictures' }, ...shown.map(({ file, says }) => el('figure', {},
      el('img', { src: pictures[`../../project/looks/${file}`], alt: says, loading: 'lazy' }), el('figcaption', { className: 'quiet', textContent: says })))));
  }
  if (look.state === 'waiting') add('Waiting for an answer. The build carries on.', 'quiet');
  if (look.answer) add(`${look.state === 'yes' ? 'Yes' : 'No'}: ${look.answer} ${look.changes ?? ''}`, 'quiet');
  return el('article', { id: look.id }, ...parts);
}

function show(looks: Look[]) {
  // What waits comes first, then the newest.
  const sorted = [...looks].reverse().sort((a, b) => Number(b.state === 'waiting') - Number(a.state === 'waiting'));
  document.getElementById('looks')!.replaceChildren(...(sorted.length ? sorted.map(card) : [el('p', { textContent: 'Nothing to look at yet.' })]));
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

show(built as Look[]);
// An answer shows at once. A new picture has to wait until the site is published.
void newest('project/looks.json').then((text) => { if (text && text.trim() !== JSON.stringify(built)) show(JSON.parse(text)); }).catch(() => {});
