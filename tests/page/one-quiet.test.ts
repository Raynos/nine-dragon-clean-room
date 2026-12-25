// The voices beside a window, a menu and a page he has left.
import { expect, it } from 'vitest';
import { HIS, Quiet } from '../../pages/one/quiet';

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
  const p = page(true); p.q.set(true, true); expect(p.voices.on).toBe(false); p.now.story = false; for (const e of HIS) p.does(e); expect(p.voices.on).toBe(false); p.q.set(false); expect(p.voices.on).toBe(true);
});
it('the menu silences everything, and no key wakes it', () => { const p = page(); p.q.set(true); p.does('keydown'); expect([p.voices.on, p.sounds.on]).toEqual([false, false]); p.q.set(false); expect([p.voices.on, p.sounds.on]).toEqual([true, true]); });
it('a page he has left is silent, and as he comes back a pause still is', () => {
  const p = page(); p.sees('hidden'); expect([p.voices.on, p.sounds.on]).toEqual([false, false]); p.sees('visible'); expect([p.voices.on, p.sounds.on]).toEqual([true, true]);
  p.q.set(true); p.sees('hidden'); p.sees('visible'); expect([p.voices.on, p.sounds.on]).toEqual([false, false]); p.q.set(false);
  p.q.set(true, true); p.sees('hidden'); expect(p.voices.on).toBe(false); p.sees('visible'); expect([p.voices.on, p.sounds.on]).toEqual([true, false]);
});
it('a finger wakes the voices as it goes up, for iOS counts no other, and again after a call or the lock took the sound away', () => {
  for (const e of ['touchend', 'pointerup', 'click']) { const p = page(); p.voices.on = false; p.does(e); expect(p.voices.on, e).toBe(true); p.voices.on = false; p.does(e); expect(p.voices.on, `${e}, the second time`).toBe(true); }
});
it('a browser that refuses is asked again at his next touch, and nothing breaks', async () => {
  let asked = 0; const hears: Record<string, () => void> = {}, none = { suspend() {}, resume() {} }, voices = { suspend() {}, resume: () => { asked++; return Promise.reject(new Error('NotAllowedError')); } };
  new Quiet(none, voices, () => false, { visibilityState: 'visible', addEventListener() {} }, { addEventListener: ((e: string, f: () => void) => { hears[e] = f; }) as never });
  hears.touchend(); await Promise.resolve(); hears.click(); await new Promise((r) => setTimeout(r)); expect(asked).toBe(2);
});
it('is heard with the switch on silent from Play on, and only while he sees the page', () => {
  const hears: Record<string, (() => void)[]> = {}, addEventListener = ((e: string, f: () => void) => { (hears[e] ??= []).push(f); }) as never, doc = { visibilityState: 'visible' as DocumentVisibilityState, addEventListener }, line = { suspend() {}, resume() {} }, session = { type: 'auto' }, does = (e: string): void => { for (const f of hears[e] ?? []) f(); };
  const q = new Quiet(line, line, () => false, doc, { addEventListener }, session); does('touchend'); does('pageshow'); expect(session.type, 'the title').toBe('auto'); q.plays(); expect(session.type).toBe('playback');
  doc.visibilityState = 'hidden'; does('visibilitychange'); expect(session.type).toBe('auto'); doc.visibilityState = 'visible'; does('visibilitychange'); expect(session.type).toBe('playback'); does('pagehide'); expect(session.type).toBe('auto'); does('pageshow'); expect(session.type).toBe('playback');
  /* (most browsers have none) */ expect(() => { new Quiet(line, line, () => false, doc, { addEventListener }, null).plays(); }).not.toThrow();
});
