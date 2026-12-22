// Finds links in Markdown that lead nowhere: a file that is not in the repository, or a heading that
// is not in the file.
import { posix } from 'node:path';

const withoutCode = (text) => text.replace(/^(```|~~~)[^]*?^\1/gm, (code) => code.replace(/[^\n]/g, '')).replace(/`[^`\n]*`/g, '');

/** The anchors GitHub gives a page's headings. */
export function anchors(text) {
  const found = new Set(), seen = new Map();
  for (const [, title] of text.replace(/^(```|~~~)[^]*?^\1/gm, '').matchAll(/^#{1,6}\s+(.+?)\s*#*$/gm)) {
    const slug = title.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*]/g, '').toLowerCase()
      .replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '').trim().replace(/\s/g, '-');
    const again = seen.get(slug) ?? 0;
    seen.set(slug, again + 1);
    found.add(again ? `${slug}-${again}` : slug);
  }
  for (const [, id] of text.matchAll(/<a\s+(?:id|name)="([^"]+)"/g)) found.add(id);
  return found;
}

/** Every link target in a page: [inline](x), ![picture](x) and [name]: x. */
export function targets(text) {
  const plain = withoutCode(text), found = [];
  for (const match of plain.matchAll(/\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) found.push(match[1]);
  for (const match of plain.matchAll(/^\s*\[[^\]^]+\]:\s*<?(\S+?)>?\s*$/gm)) found.push(match[1]);
  // A [name][label] whose label is nowhere defined shows up as plain brackets. A list of sources
  // written as "- [SKY] where it came from" is not meant as a link.
  const labels = new Set([...plain.matchAll(/^\s*(?:\[([^\]^]+)\]:|- \[([^\]^]+)\] )/gm)].map((match) => (match[1] ?? match[2]).toLowerCase()));
  for (const [, name, label] of plain.matchAll(/\[([^\][]+)\]\[([^\][]*)\]/g)) {
    if (!labels.has((label || name).toLowerCase())) found.push(`[${label || name}]`);
  }
  return [...new Set(found)];
}

/** Links that do not open. `has(path)` says whether a file or folder exists, `read(path)` gives its text. */
export function brokenLinks(path, text, { has, read }) {
  return targets(text).filter((target) => {
    if (target.startsWith('[')) return true;
    if (/^[a-z][a-z+.-]*:/i.test(target)) return false;
    let [file, anchor] = target.split('#');
    try { file = decodeURIComponent(file.split('?')[0]); } catch { return true; }
    const at = file === '' ? path : posix.normalize(file.startsWith('/') ? file.slice(1) : posix.join(posix.dirname(path), file)).replace(/\/$/, '');
    if (at.startsWith('..') || !has(at)) return true;
    if (!anchor || !at.endsWith('.md')) return false;
    return !anchors(at === path ? text : read(at)).has(decodeURIComponent(anchor).toLowerCase());
  });
}
