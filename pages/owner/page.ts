import built from '../../project/OWNER.md?raw';
import links from '../../project/owner-links.json';
import { type Look, looks } from '../looks/all';
import { EDIT, el, newest, safe } from '../read';

// Shows project/OWNER.md, from "# Owner's page" down to the owner's own notes. After its one link come
// what to play and what to say yes or no to (project/owner-links.json), and last the other things to try,
// straight from project/looks/. tools/owner-links.mjs opens every link of this page on the public site.
const SAYS: Record<string, string> = {
  go: 'The build is running.',
  pause: 'The build is paused. Open work is being finished and nothing new starts.',
  stop: 'The build is stopping. Each helper ends after its next commit.',
};

function line(text: string) {
  return text.split(/(\[[^\]]+\]\([^)\s]+\)|\*\*[^*]+\*\*)/).map((part) => {
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) return el('a', { href: safe(link[2]), textContent: link[1] });
    return part.startsWith('**') ? el('strong', { textContent: part.slice(2, -2) }) : part;
  });
}

let text = built;

const asked = links.ask.map(({ link }) => link), played = links.try.map(({ link }) => link);

const lines = (title: string, of: { link: string; title: string; says: string }[]) => [el('h2', { textContent: title }),
  el('ul', {}, ...of.map(({ link, title: name, says }) => el('li', {}, el('a', { href: safe(link), textContent: name }), `. ${says}`)))];

function rest() {
  // (nothing is said twice)
  const some = looks.filter((look) => look.state === 'try' && look.link && ![...asked, ...played].includes(look.link) && !text.includes(look.link.replace('../', '/next/')));
  return [el('h2', { textContent: 'More' }), el('ul', {}, el('li', {}, el('a', { href: '../looks/', textContent: 'All looks and films' })),
    ...some.map((look: Look) => el('li', {}, el('a', { href: safe(look.link!), textContent: look.title }))))];
}

function show() {
  const word = text.match(/[A-Za-z]+/)?.[0].toLowerCase() ?? '';
  document.getElementById('word')!.replaceChildren(
    `${SAYS[word] ?? SAYS.pause} `,
    el('a', { href: `${EDIT}project/OWNER.md`, textContent: 'Change that' }),
    ', by making the first word go, pause or stop.',
  );
  const body = (text.split(/^# .*$/m)[1] ?? '').split(/^## Notes from you/m)[0];
  const parts: HTMLElement[] = body.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean).map((part) =>
    part.startsWith('## ') ? el('h2', { textContent: part.slice(3) })
      : /^- /.test(part) ? el('ul', {}, ...part.split(/\n(?=- )/).map((item) => el('li', {}, ...line(item.slice(2)))))
        : el('p', {}, ...line(part)));
  const next = parts.findIndex((part) => part.tagName === 'H2' && part.textContent === 'What is next');
  parts.splice(next < 0 ? parts.length : next, 0,
    ...lines('Try it', links.try.map((one) => ({ ...one, says: one.does }))), el('p', { className: 'quiet', textContent: links.keys }),
    ...lines('Yes or no', links.ask.map((one) => ({ ...one, says: one.question }))));
  parts.push(...rest());
  document.getElementById('page')!.replaceChildren(...parts);
}

show();
void newest('project/OWNER.md').then((now) => { if (now) { text = now; show(); } });
