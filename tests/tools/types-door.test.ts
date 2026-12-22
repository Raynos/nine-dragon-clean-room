// A type check alone goes past the line for memory (tools/ship/quiet.mjs `typesOnly`): one at a time, and only for as long as it lasts.
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const QUIET = join(import.meta.dirname, '../../tools/ship/quiet.mjs');
/** a check in a program of its own, as they all are; the timing lock is left out, or this test would wait for itself */
const check = (name: string): Promise<{ from: number; to: number; place: string; after: string }> => new Promise((done, wrong) => {
  const text = `const { typesOnly } = await import(${JSON.stringify(QUIET)}); let from, to, place;
    await typesOnly(async () => { from = Date.now(); place = process.env.ROOM_PLACE; await new Promise((d) => setTimeout(d, 400)); to = Date.now(); }, () => {}, ${JSON.stringify(name)}, (work) => work());
    console.log(JSON.stringify({ from, to, place, after: String(process.env.ROOM_PLACE) }));`;
  const env = { ...process.env }; delete env.ROOM_PLACE; let out = '';
  spawn(process.execPath, ['--input-type=module', '-e', text], { env, stdio: ['ignore', 'pipe', 'inherit'] }).on('error', wrong).on('close', () => { try { done(JSON.parse(out)); } catch (error) { wrong(error as Error); } }).stdout.on('data', (some) => { out += some; });
});

it('checks types one at a time, outside the line for memory', async () => {
  const all = (await Promise.all(['a', 'b', 'c'].map(check))).sort((a, b) => a.from - b.from);
  for (const one of all) expect([one.place, one.after]).toEqual(['-1', 'undefined']);
  for (const [n, one] of all.entries()) if (n) expect(one.from).toBeGreaterThanOrEqual(all[n - 1].to);
}, 40_000);
