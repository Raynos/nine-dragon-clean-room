// The build takes the physics program out of its script by the look of the package's own code: a new version of the package may
// look different, and then every page is a megabyte heavier again and slower to start without anybody noticing.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { expect, it } from 'vitest';
import { atTheRoot } from '../../tools/front-door';
import { physicsFile, up } from '../../tools/physics-file';

const run = (code: string) => { const files: { fileName: string; source: Uint8Array }[] = [], warned: string[] = [], plugin = physicsFile(['one/index.html']) as any; return { files, warned, plugin, out: plugin.transform.handler.call({ emitFile: (f: any) => files.push(f), warn: (w: string) => warned.push(w) }, code) }; };
it('the physics program comes out whole, the script asks for the file, and only the page that wants it early does so before', () => {
  const dir = dirname(createRequire(import.meta.url).resolve('@dimforge/rapier3d-compat')), { files, warned, out, plugin } = run(readFileSync(join(dir, 'rapier.mjs'), 'utf8'));
  expect(warned).toEqual([]); expect(files).toHaveLength(1); expect(WebAssembly.validate(files[0].source as BufferSource)).toBe(true);
  expect(Buffer.compare(files[0].source, readFileSync(join(dir, 'rapier_wasm3d_bg.wasm')))).toBe(0);
  expect(out.code.length).toBeLessThan(300_000); expect(out.code).toContain(files[0].fileName.replace('assets/', './'));
  const html = (path: string) => JSON.stringify(plugin.transformIndexHtml.handler('', { path }));
  expect(html('/one/index.html')).toContain(`"content":"../${files[0].fileName}"`); expect(html('/walk/index.html')).toBe('[]');
});
it('a package that looks different is told, not swallowed', () => { const { files, warned, out } = run('a.toByteArray("short").buffer'); expect([files.length, warned.length, out]).toEqual([0, 1, null]); });
it('finds the way up from any page', () => { expect([up('/index.html'), up('one/index.html'), up('/test/fight/index.html')]).toEqual(['./', '../', '../../']); });
it('the front door finds the file too, one level higher', () => { expect(atTheRoot('<meta name="physics" content="../assets/physics-1.wasm"><script src="../assets/one.js"></script>').files).toContain('next/assets/physics-1.wasm'); });
