// Vite's entry is a build input. The public package has one HTML file at its root.
import { existsSync, readFileSync, readdirSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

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
  // Normalize an explicit index before the game captures a continuation.
  const canonical = `<link rel="canonical" href="./">
<script>
if (location.pathname.endsWith('/index.html')) {
  history.replaceState(history.state, '', './' + location.search + location.hash)
}
</script>`;
  return { html: moved.replace('<head>', '<head>\n' + canonical), files };
}

/** Fail closed if a test page ever slips into the public build. */
export function publishGame(out: string): void {
  const entry = FROM + 'index.html';
  const pages = readdirSync(out, { recursive: true, encoding: 'utf8' })
    .filter(file => /\.html?$/i.test(file)).map(file => file.replaceAll('\\', '/'));
  if (pages.length !== 1 || pages[0] !== entry) throw new Error('Expected just the game entry. Found ' + pages.join(', '));
  const door = atTheRoot(readFileSync(join(out, entry), 'utf8'));
  for (const file of door.files) if (!existsSync(join(out, file))) throw new Error(`The game asks for ${file}, and there is no such file`);
  writeFileSync(join(out, 'index.html'), door.html);
  unlinkSync(join(out, entry));
  if (!readdirSync(join(out, FROM)).length) rmdirSync(join(out, FROM));
}
