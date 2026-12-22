import built from '../../project/OWNER.md?raw';
import { EDIT, el, newest, safe } from '../read';

// Shows project/OWNER.md, from "# Owner's page" down to the owner's own notes.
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

function show(text: string) {
  const word = text.match(/[A-Za-z]+/)?.[0].toLowerCase() ?? '';
  document.getElementById('word')!.replaceChildren(
    `${SAYS[word] ?? SAYS.pause} `,
    el('a', { href: `${EDIT}project/OWNER.md`, textContent: 'Change that' }),
    ', by making the first word go, pause or stop.',
  );
  const body = (text.split(/^# .*$/m)[1] ?? '').split(/^## Notes from you/m)[0];
  document.getElementById('page')!.replaceChildren(...body.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean).map((part) =>
    part.startsWith('## ') ? el('h2', { textContent: part.slice(3) })
      : /^- /.test(part) ? el('ul', {}, ...part.split(/\n(?=- )/).map((item) => el('li', {}, ...line(item.slice(2)))))
        : el('p', {}, ...line(part))));
}

show(built);
void newest('project/OWNER.md').then((text) => { if (text) show(text); });
