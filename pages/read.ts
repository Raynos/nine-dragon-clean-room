// Reads a file of the repository as it is on main now, so a page is right without being published
// again. When GitHub cannot be reached, the page keeps the copy it was built with.
const REPO = 'Raynos/nine-dragon-clean-room';
export const EDIT = `https://github.com/${REPO}/edit/main/`;

export async function newest(path: string): Promise<string | null> {
  const from = [
    // The first is always up to date but answers 60 times an hour. The second can be five minutes old.
    [`https://api.github.com/repos/${REPO}/contents/${path}?ref=main`, { accept: 'application/vnd.github.raw' }],
    [`https://raw.githubusercontent.com/${REPO}/main/${path}`, {}],
  ] as const;
  for (const [address, headers] of from) {
    try {
      const answer = await fetch(address, { headers, cache: 'no-store', signal: AbortSignal.timeout(8000) });
      if (answer.ok) return await answer.text();
    } catch { /* try the next one */ }
  }
  return null;
}

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, set: Partial<HTMLElementTagNameMap[K]> = {}, ...inside: (Node | string)[]) {
  const made = Object.assign(document.createElement(tag), set);
  made.append(...inside);
  return made;
}

/** Only these may be opened from text in the repository. */
export const safe = (address: string) => (/^(https:\/\/|\.\.?\/|#)/.test(address) ? address : '#');
