// The game's page lives at next/one. The front door is the same page, one level higher: only the addresses inside its html
// change. page.ts keeps whatever address it was opened at, so going on to the next mission stays at the front door.
const FROM = 'next/one/';

/** the page for the root, and every file it names */
export function atTheRoot(html: string): { html: string; files: string[] } {
  const files: string[] = [];
  const up = (path: string): string => {
    const file = new URL(path, `file:///${FROM}`).pathname.slice(1);
    files.push(file);
    return `./${file}`;
  };
  const moved = html
    .replace(/\b(src|href|content)="(\.\.?\/[^"#?]*)/g, (_, what: string, path: string) => `${what}="${up(path)}`)
    // a script in the page itself may ask for a file before the game's own scripts are read
    .replace(/\bfetch\('(\.\.?\/[^'#?]*)/g, (_, path: string) => `fetch('${up(path)}`);
  if (!files.some((file) => file.endsWith('.js'))) throw new Error('the page next/one names no script: has the build changed?');
  return { html: moved, files };
}
