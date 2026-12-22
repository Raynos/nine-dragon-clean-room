// tools/ship/pack.py: files take less room on the disk, and every tool reads the same bytes as before.
import { spawnSync } from 'node:child_process';
import { linkSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';

const pack = (...what: string[]) => spawnSync('python3', ['-I', join(import.meta.dirname, '../../tools/ship/pack.py'), ...what], { encoding: 'utf8' }).stdout;

test.runIf(process.platform === 'darwin')('packs large old files, and leaves new, small, linked and already packed ones alone', () => {
  const at = mkdtempSync(join(tmpdir(), 'nd-pack-')), text = JSON.stringify(Array.from({ length: 90_000 }, (_, i) => ({ name: `d.${i % 97}`, at: [i, 2, 3] })));
  const file = (name: string, old = true) => { const p = join(at, name); writeFileSync(p, text); if (old) utimesSync(p, 1.7e9, 1.7e9); return p; };
  try {
    const old = file('pieces.json'), fresh = file('fresh.json', false), film = file('film.mp4'), twice = file('twice.json'); linkSync(twice, join(at, 'its-second-name.json'));
    symlinkSync(old, join(at, 'link.json')); const room = (p: string) => statSync(p).blocks * 512, before = room(old);
    expect(pack(at)).toMatch(/^1 files packed/);
    expect(room(old)).toBeLessThan(before / 2); expect(readFileSync(old, 'utf8')).toBe(text); expect(statSync(old).mtimeMs).toBe(1.7e12);
    for (const p of [fresh, film, twice]) expect(room(p)).toBe(before);
    expect(pack(at)).toMatch(/^0 files packed/); expect(readdirSync(at).filter((n) => n.includes('packing'))).toEqual([]);
  } finally { rmSync(at, { recursive: true, force: true }); }
});
