// The sound of a film of this page. A film is drawn picture by picture, far slower than it plays, so nothing can be heard
// while it is made: what was played is written down with its time, and laid out here in one go.
import { Bank } from '../../audio/bank';
import { RECIPES } from '../../audio/sfx';
import { S } from '../../audio/synth';
import type { PlayOpts, SfxId } from '../../audio/types';
import { VoicePool } from '../../audio/voice';

/** at this second of the film, this sound */
export type Heard = readonly [number, SfxId, PlayOpts | null];

/** a wave file of 16 bits, two sides */
export async function wave(heard: readonly Heard[], secs: number, rate = 48000): Promise<Blob> {
  const off = new OfflineAudioContext(2, Math.ceil(secs * rate), rate), glue = off.createDynamicsCompressor(), bank = new Bank(off as unknown as AudioContext), pool = new VoicePool(400, 'oldest');
  glue.connect(off.destination);
  for (const [t, id, o] of heard) {
    const r = RECIPES[id], v = pool.alloc(off, 0, t + (o?.delay ?? 0), id, Math.min(4, o?.volume ?? 1) * (r.g ?? 1));
    v.out.connect(glue); r.fn(new S(off as unknown as AudioContext, bank, v, t + (o?.delay ?? 0), o?.pitch ?? 1));
  }
  const a = await off.startRendering(), n = a.length, d = new DataView(new ArrayBuffer(44 + n * 4)), text = (at: number, s: string): void => { for (let i = 0; i < s.length; i++) d.setUint8(at + i, s.charCodeAt(i)); };
  text(0, 'RIFF'); d.setUint32(4, 36 + n * 4, true); text(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 2, true); d.setUint32(24, rate, true); d.setUint32(28, rate * 4, true); d.setUint16(32, 4, true); d.setUint16(34, 16, true); text(36, 'data'); d.setUint32(40, n * 4, true);
  const sides = [a.getChannelData(0), a.getChannelData(1)];
  let top = 0.95; for (const s of sides) for (const x of s) top = Math.max(top, Math.abs(x)); // (the loudest blow of all stays whole)
  for (let i = 0; i < n; i++) for (const s of [0, 1]) d.setInt16(44 + i * 4 + s * 2, (sides[s][i] / top) * 0.95 * 32767, true);
  return new Blob([d.buffer], { type: 'audio/wav' });
}
