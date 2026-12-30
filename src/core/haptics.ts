import type { Input } from './input';

type Hand = Pick<Input, 'device'> & Partial<Pick<Input, 'blocked' | 'vibration'>>;

/** Phones can vary the length of a pulse. Shorten each knock at its tail
 * so that the rhythm still matches what is heard. */
export function tap(hand: Hand, pattern: readonly number[]): void {
  const level = hand.vibration ?? 1;
  if (hand.device !== 'touch' || hand.blocked || !level || globalThis.document?.hidden) return;
  const beats = [...pattern];
  for (let i = 0; i < beats.length; i += 2) {
    const ms = Math.round(beats[i]! * level);
    if (i + 1 < beats.length) beats[i + 1]! += beats[i]! - ms;
    beats[i] = ms;
  }
  try { globalThis.navigator?.vibrate?.(beats); } catch { /* Device policy can disable vibration. */ }
}
