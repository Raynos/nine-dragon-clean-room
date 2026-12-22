// A page may not gain a link that leads nowhere on main. Links that were broken before are left be.
import { brokenLinks } from '../links.mjs';

export default function links(changed, { tree, git }) {
  const pages = changed.filter(({ path, to, text }) => to && text !== null && path.endsWith('.md'));
  if (!pages.length) return [];
  const files = new Set(['.']);
  for (const path of git(['ls-tree', '-r', '--name-only', '-z', tree]).split('\0')) {
    files.add(path);
    for (let i = path.lastIndexOf('/'); i > 0; i = path.lastIndexOf('/', i - 1)) files.add(path.slice(0, i));
  }
  const reach = { has: (path) => files.has(path), read: (path) => git(['show', `${tree}:${path}`]) };
  return pages.flatMap(({ path, text, before }) => {
    const old = new Set(before() ? brokenLinks(path, before(), reach) : []);
    return brokenLinks(path, text, reach).filter((link) => !old.has(link))
      .map((link) => `${path}: the link ${link} leads nowhere on main. If you made its file, ship them together.`);
  });
}
