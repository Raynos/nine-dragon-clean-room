/**
 * The trailer soundtrack, rendered offline from the game's own audio code: its
 * whole engine (src/core/audio.ts: the mix, the glue compressor and limiter,
 * the reverb, the generative score in src/core/audio/music.ts, the level
 * ambience beds and the synthesised effect recipes) on an OfflineAudioContext.
 * Nothing recorded, nothing from outside the game.
 *
 * The engine makes its own AudioContext when it is unlocked; here that
 * context is a proxy over the OfflineAudioContext whose clock (currentTime)
 * is wound by hand, so the engine schedules everything ahead, unchanged, and
 * the render plays it back. The game is not changed for this.
 *
 * Served by a Vite dev server as /tools/media/trailer/audio.html;
 * trailer/render.mjs calls `renderEdit('30', postUrl)` and the page posts a
 * 48 kHz 16-bit stereo WAV to serve.mjs. The edit (tempo, score moods and
 * effect cues by beat) is trailer/cuts.json. A cue's `sfx` is one of the
 * game's effect ids (SFX_IDS in src/core/audio/types.ts), `amb:<level>` (that
 * level's ambience bed) or `loop:<id>:<gain>` (one of the engine's loops:
 * rain, storm, wind, monorail...).
 */
import { AudioEngine, SFX_IDS, LOOP_IDS, type MusicMood, type SfxId, type LoopId } from '../../../src/core/audio';

const SR = 48000;
/** the engine is wound forward in steps this long (it schedules ahead of each step) */
const STEP = 0.05;

interface Cue { at: number; sfx: string; gain?: number; pm?: number }
interface Edit { beats: number; music: { at: number; state: string }[]; cues: Cue[] }

/** the game's own engine on `ctx`, behind a clock wound by hand, at trailer levels */
function buildSound(ctx: OfflineAudioContext): { eng: AudioEngine; setTime(t: number): void } {
  let t = 0;
  const clock = new Proxy(ctx, {
    get(target, k) {
      if (k === 'currentTime') return t;
      if (k === 'state') return 'running';
      if (k === 'resume' || k === 'suspend') return () => Promise.resolve();
      const v = Reflect.get(target, k, target);
      return typeof v === 'function' ? v.bind(target) : v;
    },
    set(target, k, v) { Reflect.set(target, k, v); return true; },
  });
  // the engine asks the page for an AudioContext when it is unlocked: hand it the proxy
  (globalThis as unknown as { AudioContext: unknown }).AudioContext = function () { return clock; };
  const eng = new AudioEngine();
  void eng.unlock();
  // the score lifted over its in-game trim (it plays under ambience there), effects just under it
  eng.setVolumes({ master: 0.9, music: 0.9, sfx: 0.75, ambience: 0.45 });
  return { eng, setTime(x) { t = x; } };
}

async function renderEdit(id: string, post: string): Promise<string> {
  const cuts = await (await fetch('./cuts.json')).json();
  const e: Edit = cuts.edits[id], beat = 60 / cuts.bpm, len = e.beats * beat;
  const ctx = new OfflineAudioContext(2, Math.ceil(SR * len), SR);
  const { eng, setTime } = buildSound(ctx);
  const missing: string[] = [];
  // every score mood and cue in time order, applied as the clock is wound through the edit
  type Ev = { at: number; f: () => void };
  const evs: Ev[] = [];
  for (const m of e.music) evs.push({ at: m.at * beat, f: () => eng.setMood(m.state as MusicMood) });
  for (const c of e.cues) {
    const at = Math.max(0, c.at * beat);
    if (c.sfx.startsWith('amb:')) evs.push({ at, f: () => eng.setAmbience(Number(c.sfx.slice(4))) });
    else if (c.sfx.startsWith('loop:')) {
      const [, lid, g] = c.sfx.split(':');
      if (!(LOOP_IDS as readonly string[]).includes(lid)) missing.push(c.sfx);
      else evs.push({ at, f: () => eng.loop(lid as LoopId, Number(g ?? 1) * (c.gain ?? 1)) });
    } else if (!(SFX_IDS as readonly string[]).includes(c.sfx)) missing.push(c.sfx);
    else evs.push({ at, f: () => eng.play(c.sfx as SfxId, { volume: c.gain ?? 1, pitch: c.pm ?? 1 }) });
  }
  evs.sort((a, b) => a.at - b.at);
  let k = 0;
  for (let t = 0; t < len; t += STEP) {
    while (k < evs.length && evs[k].at < t + STEP) { setTime(Math.max(t, evs[k].at)); evs[k].f(); k++; }
    setTime(t);
    eng.update(STEP);
  }
  const buf = await ctx.startRendering();
  // 16-bit PCM WAV
  const n = buf.length, L = buf.getChannelData(0), R = buf.getChannelData(1);
  const out = new DataView(new ArrayBuffer(44 + n * 4));
  const str = (o: number, s: string): void => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); out.setUint32(4, 36 + n * 4, true); str(8, 'WAVE'); str(12, 'fmt ');
  out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 2, true); out.setUint32(24, SR, true);
  out.setUint32(28, SR * 4, true); out.setUint16(32, 4, true); out.setUint16(34, 16, true); str(36, 'data'); out.setUint32(40, n * 4, true);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const l = Math.max(-1, Math.min(1, L[i])), r = Math.max(-1, Math.min(1, R[i]));
    peak = Math.max(peak, Math.abs(l), Math.abs(r));
    out.setInt16(44 + i * 4, l * 32767, true); out.setInt16(46 + i * 4, r * 32767, true);
  }
  await fetch(post, { method: 'POST', body: new Blob([out.buffer]) });
  return JSON.stringify({ seconds: len, peakDb: Math.round(200 * Math.log10(peak + 1e-9)) / 10, missing });
}

(window as unknown as { renderEdit: typeof renderEdit }).renderEdit = renderEdit;
