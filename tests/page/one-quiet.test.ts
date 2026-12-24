// The voices beside a window, a menu and a page he has left.
import { expect, it } from 'vitest';
import { Quiet } from '../../pages/one/quiet';

function page(story = false) {
  const line = () => { const l = { on: false, suspend() { l.on = false; }, resume() { l.on = true; } }; return l; }, sounds = line(), voices = line(), now = { story };
  const hears: Record<string, (() => void)[]> = {}, addEventListener = ((e: string, f: () => void) => { (hears[e] ??= []).push(f); }) as never, doc = { visibilityState: 'visible' as DocumentVisibilityState, addEventListener };
  const q = new Quiet(sounds, voices, () => now.story, doc, { addEventListener }), does = (e: string): void => { for (const f of hears[e] ?? []) f(); };
  // (the engine minds the page by itself, before this: src/audio/engine.ts)
  const sees = (v: DocumentVisibilityState): void => { doc.visibilityState = v; if (v === 'hidden') sounds.suspend(); else sounds.resume(); does('visibilitychange'); };
  does('keydown'); sounds.resume(); return { q, sounds, voices, now, does, sees };
}
it('a counter can be heard while its window is open, and the game behind it can not', () => { const p = page(); p.q.set(true, true); expect([p.voices.on, p.sounds.on]).toEqual([true, false]); p.q.set(false); expect([p.voices.on, p.sounds.on]).toEqual([true, true]); });
it('a line of the story stands still with the game, whatever he presses in the window, and goes on after it', () => {
  const p = page(true); p.q.set(true, true); expect(p.voices.on).toBe(false); p.now.story = false; p.does('keydown'); p.does('pointerdown'); expect(p.voices.on).toBe(false); p.q.set(false); expect(p.voices.on).toBe(true);
});
it('the menu silences everything, and no key wakes it', () => { const p = page(); p.q.set(true); p.does('keydown'); expect([p.voices.on, p.sounds.on]).toEqual([false, false]); p.q.set(false); expect([p.voices.on, p.sounds.on]).toEqual([true, true]); });
it('a page he has left is silent, and as he comes back a pause still is', () => {
  const p = page(); p.sees('hidden'); expect([p.voices.on, p.sounds.on]).toEqual([false, false]); p.sees('visible'); expect([p.voices.on, p.sounds.on]).toEqual([true, true]);
  p.q.set(true); p.sees('hidden'); p.sees('visible'); expect([p.voices.on, p.sounds.on]).toEqual([false, false]); p.q.set(false);
  p.q.set(true, true); p.sees('hidden'); expect(p.voices.on).toBe(false); p.sees('visible'); expect([p.voices.on, p.sounds.on]).toEqual([true, false]);
});
