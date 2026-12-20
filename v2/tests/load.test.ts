// The build takes the physics program out of its script by the look of the package's own code: a new version of the
// package may look different, and then the page is a megabyte heavier again without anybody noticing.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { expect, it } from 'vitest';
import { load } from '../tools/load';

it('the physics program comes out whole, and the script asks for the file instead', async () => {
  const dir = dirname(createRequire(import.meta.url).resolve('@dimforge/rapier3d-compat')), code = readFileSync(join(dir, 'rapier.mjs'), 'utf8');
  const files: { fileName: string; source: Uint8Array }[] = [], warned: string[] = [];
  const { handler } = (load() as any).transform, out = handler.call({ emitFile: (f: any) => files.push(f), warn: (w: string) => warned.push(w) }, code);
  expect(warned).toEqual([]);
  expect(files).toHaveLength(1);
  expect(WebAssembly.validate(files[0].source as BufferSource)).toBe(true);
  expect(Buffer.compare(files[0].source, readFileSync(join(dir, 'rapier_wasm3d_bg.wasm')))).toBe(0);
  expect(out.code.length).toBeLessThan(300_000);
  expect(out.code).toContain(files[0].fileName.replace('assets/', './'));
});
