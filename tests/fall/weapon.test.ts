// The player's build holds no trace of the weapon (B10a): the falling block's page is built as it is published, and searched. This runs with
// NODE_ENV=test, in which import.meta.env.DEV is true in a build too: a weapon behind that one is found here.
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { build } from 'vite';
import { expect, it } from 'vitest';
import { MARK } from '../../src/fall/charge';

const ROOT = resolve(import.meta.dirname, '../..'), made = async (armed = false): Promise<string> => {
  const out = mkdtempSync(join(tmpdir(), 'nine-dragon-weapon-'));
  try { await build({ configFile: false, root: resolve(ROOT, 'pages'), base: './', logLevel: 'error', publicDir: false, plugins: armed ? [{ name: 'as-on-a-development-server', enforce: 'pre', transform: (code: string, id: string) => id.endsWith('pages/fall/page.ts') ? code.replace('import.meta.hot', 'true') : null }] : [], worker: { format: 'es' }, build: { target: 'es2022', outDir: out, emptyOutDir: true, minify: false, reportCompressedSize: false, rolldownOptions: { input: resolve(ROOT, 'pages/fall/index.html') } } });
    return readdirSync(out, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => `${f.name}\n${readFileSync(join(f.parentPath, f.name), 'latin1')}`).join('\n'); } finally { rmSync(out, { recursive: true, force: true }); }
};
it('the published page has the falling building, and nothing to blow it up with', async () => { const all = await made(); expect(all).toContain('Red Door block'); for (const word of [MARK, '__charge', 'F blows up', 'KeyG']) expect(all.includes(word), word).toBe(false); }, 120_000);
it('and the search would find it: a developer build has it', async () => { const all = await made(true); expect(all).toContain(MARK); expect(all).toContain('KeyG'); }, 120_000);
