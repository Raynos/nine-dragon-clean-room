import builtLooks from '../../project/looks.json';
import built from '../../project/OWNER.md?raw';
import { EDIT, el, newest, safe } from '../read';

// Shows project/OWNER.md, from "# Owner's page" down to the owner's own notes. After its one link come
// the looks that wait and the things to try, straight from project/looks.json.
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

interface Look { id: string; title: string; state: string; link?: string }
let text = built, looks: Look[] = builtLooks;

function list(title: string, state: string, where: (look: Look) => string) {
  // The one link to open is not said twice.
  const some = looks.filter((look) => look.state === state && !(look.link && text.includes(look.link.replace('../', '/next/')))).reverse();
  return some.length ? [el('h2', { textContent: title }), el('ul', {}, ...some.map((look) => el('li', {}, el('a', { href: safe(where(look)), textContent: look.title }))))] : [];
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
  parts.splice(next < 0 ? parts.length : next, 0, ...list('Waiting for your eye', 'waiting', (look) => `../looks/#${look.id}`), ...list('Also to try', 'try', (look) => look.link ?? '#'));
  document.getElementById('page')!.replaceChildren(...parts);
}

show();
void newest('project/OWNER.md').then((now) => { if (now) { text = now; show(); } });
void newest('project/looks.json').then((now) => { if (now) { looks = JSON.parse(now); show(); } }).catch(() => {});
