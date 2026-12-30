// The water runs downhill. Two drops leave the lower corner as the
// sheet clears the bath. The player's actual lift triggers both.
import type { AudioEngine } from '../../audio/engine';

export function rinse(audio: AudioEngine | undefined, pan: number, strength: number, lift = false): void {
  if (!audio) return;
  audio.play(lift ? 'bath-paper' : 'bath-wave', { pan, volume: strength, delay: 0 });
  if (!lift) return;
  audio.play('bath-drip', { pan, delay: .162, volume: 1 });
  audio.play('bath-drip', { pan, delay: .265, volume: .59, pitch: 1.18 });
}
