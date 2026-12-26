/**
 * The trailer's soundtrack, rendered offline from the game's own audio: its music (src/sound/made.ts), its recorded effects
 * (src/sound/files/effects), its computed ones (src/audio/sfx.ts) and its voices (story/voices), on an OfflineAudioContext. Nothing from outside the game.
 *
 * Served by a Vite dev server as /tools/media/trailer/audio.html; trailer/render.mjs calls `renderEdit('trailer-30', postUrl)` and the page posts a
 * 48 kHz 16-bit stereo WAV to serve.mjs. The edit (tempo, music and cues by beat) is trailer/cuts.json. A cue's `sfx` is one of
 *   'hook-bite'               a recorded effect without its number; `n` picks which of its takes
 *   'made:crit'               a computed one (RECIPES)
 *   'voice:kwok/before.once.1'  a spoken line
 * with gain, pm (its speed), pan (-1..1), from and to (seconds of the recording), and room (how much of the hall it gets).
 */
import { Bank } from '../../../src/audio/bank';
import { RECIPES } from '../../../src/audio/sfx';
import { S } from '../../../src/audio/synth';
import { Voice } from '../../../src/audio/voice';
import type { SfxId } from '../../../src/audio/types';
import { made, RATE, render } from '../../../src/sound/made';

const SR = 48000;
interface Cue { at: number; sfx: string; n?: number; gain?: number; pm?: number; pan?: number; from?: number; to?: number; room?: number }
interface Music { at: number; state: string; layers?: string[]; gain?: number; from?: number; fade?: number }
interface Edit { beats: number; bpm?: number; music: Music[]; cues: Cue[] }

const FILES = {
  ...import.meta.glob<string>('../../../src/sound/files/effects/*.m4a', { query: '?url', import: 'default', eager: true }),
  ...import.meta.glob<string>('../../../story/voices/{m1,kwok,tsang,luk,m2}/*.m4a', { query: '?url', import: 'default', eager: true }),
};
/** the address of a recorded cue, or nothing */
function fileOf(c: Cue): string | undefined {
  if (c.sfx.startsWith('voice:')) return FILES[`../../../story/voices/${c.sfx.slice(6)}.m4a`];
  return FILES[`../../../src/sound/files/effects/${c.sfx}.${c.n ?? 1}.m4a`];
}

/** the same grains and spreads in every render */
function seeded(): void { let a = 0x9e3779b9; Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** a hall: noise that dies away, its high end first */
function hall(ctx: BaseAudioContext, secs: number): AudioBuffer {
  const n = Math.round(secs * SR), b = ctx.createBuffer(2, n, SR);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let low = 0; for (let i = 0; i < n; i++) { const k = i / n; low += (Math.random() * 2 - 1 - low) * (0.6 - 0.5 * k); d[i] = low * (1 - k) ** 3 * Math.min(1, i / 400); } }
  return b;
}

async function renderEdit(id: string, post: string): Promise<string> {
  seeded();
  const cuts = await (await fetch('./cuts.json')).json() as { bpm: number; edits: Record<string, Edit> };
  const e = cuts.edits[id]!, beat = 60 / (e.bpm ?? cuts.bpm), len = e.beats * beat;
  const ctx = new OfflineAudioContext(2, Math.ceil(SR * len), SR), bank = new Bank(ctx), missing: string[] = [];
  const music = ctx.createGain(), dry = ctx.createGain(), wet = ctx.createConvolver(), back = ctx.createGain();
  music.gain.value = 1; dry.gain.value = 1; back.gain.value = 0.5; wet.buffer = hall(ctx, 1.8);
  music.connect(ctx.destination); dry.connect(ctx.destination); wet.connect(back).connect(ctx.destination);

  // the music: each state from its beat to the next one's, and a state that goes on goes on where it was
  const states = [...e.music].sort((a, b) => a.at - b.at), kept = new Map<string, AudioBuffer>();
  const layer = (state: string, name: string): AudioBuffer => {
    const k = `${state}/${name}`, has = kept.get(k); if (has) return has;
    const x = render(state, name), b = ctx.createBuffer(1, x.length, RATE); b.copyToChannel(x, 0); kept.set(k, b); return b;
  };
  let since = 0;
  for (const [i, m] of states.entries()) {
    if (states[i - 1]?.state !== m.state) since = m.at;
    const piece = made(m.state), at = m.at * beat, until = i + 1 < states.length ? states[i + 1]!.at * beat : len, runs = states[i + 1]?.state === m.state, fade = m.fade ?? 0.25;
    for (const name of m.layers ?? piece.layers) {
      const src = ctx.createBufferSource(), g = ctx.createGain(), pan = ctx.createStereoPanner(); src.buffer = layer(m.state, name); src.loop = true;
      pan.pan.value = ({ tune: 0.12, bed: -0.06, drums: 0, bass: 0 } as Record<string, number>)[name] ?? 0;
      const level = m.gain ?? 1; g.gain.setValueAtTime(level, at); g.gain.setValueAtTime(level, Math.max(at, until - 0.01)); g.gain.linearRampToValueAtTime(0, until + (runs ? 0 : fade));
      src.connect(g).connect(pan).connect(music); const send = ctx.createGain(); send.gain.value = name === 'drums' ? 0.12 : 0.35; pan.connect(send).connect(wet);
      src.start(at, ((m.at - since) * beat + (m.from ?? 0) * beat) % piece.secs); src.stop(Math.min(len, until + fade + 0.05));
    }
  }

  // the cues
  const read = new Map<string, AudioBuffer>();
  for (const c of e.cues) {
    const at = Math.max(0, c.at * beat), out = ctx.createGain(), pan = ctx.createStereoPanner(), send = ctx.createGain();
    pan.pan.value = c.pan ?? 0; send.gain.value = c.room ?? 0.3; pan.connect(dry); pan.connect(send).connect(wet); out.connect(pan);
    if (c.sfx.startsWith('made:')) {
      const rec = RECIPES[c.sfx.slice(5) as SfxId] as (typeof RECIPES)[SfxId] | undefined; if (!rec) { missing.push(c.sfx); continue; }
      out.gain.value = (c.gain ?? 1) * (rec.g ?? 1) * 1.6; rec.fn(new S(ctx, bank, new Voice(out, at, c.sfx), at, c.pm ?? 1)); continue;
    }
    const url = fileOf(c); if (!url) { missing.push(c.sfx); continue; }
    let b = read.get(url); if (!b) { b = await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer()); read.set(url, b); }
    const src = ctx.createBufferSource(); src.buffer = b; src.playbackRate.value = c.pm ?? 1; const from = c.from ?? 0, secs = ((c.to ?? b.duration) - from) / (c.pm ?? 1);
    out.gain.setValueAtTime(c.gain ?? 1, at); if (c.to !== undefined) { out.gain.setValueAtTime(c.gain ?? 1, Math.max(at, at + secs - 0.12)); out.gain.linearRampToValueAtTime(0, at + secs); }
    src.connect(out); src.start(at, from, secs * (c.pm ?? 1));
  }

  const buf = await ctx.startRendering();
  // 16-bit PCM WAV
  const n = buf.length, L = buf.getChannelData(0), R = buf.getChannelData(1), out = new DataView(new ArrayBuffer(44 + n * 4));
  let peak = 0; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(L[i]!), Math.abs(R[i]!));
  const k = peak > 0.98 ? 0.98 / peak : 1, str = (o: number, s: string): void => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); out.setUint32(4, 36 + n * 4, true); str(8, 'WAVE'); str(12, 'fmt ');
  out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 2, true); out.setUint32(24, SR, true);
  out.setUint32(28, SR * 4, true); out.setUint16(32, 4, true); out.setUint16(34, 16, true); str(36, 'data'); out.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) { out.setInt16(44 + i * 4, L[i]! * k * 32767, true); out.setInt16(46 + i * 4, R[i]! * k * 32767, true); }
  await fetch(post, { method: 'POST', body: new Blob([out.buffer]) });
  return JSON.stringify({ seconds: len, peakDb: Math.round(200 * Math.log10(peak + 1e-9)) / 10, missing });
}

(window as unknown as { renderEdit: typeof renderEdit }).renderEdit = renderEdit;
