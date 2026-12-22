// The help under a test room names what he does, and never a key: '{grapple} hooks the pole.' The page writes in the key that is his
// now, so that a line cannot go stale and follows whoever has changed his keys.
import { keyName, USUAL, type Deed, type Keys } from '../core/keys';

export function keysIn(text: string, keys: Keys): string {
  return text.replace(/\{(\w+)\}/g, (_, d: string) => {
    if (!(d in USUAL)) throw new Error(`no such deed: ${d}`);
    // (he may strike with a key too, but nobody does)
    return d === 'attack' ? 'Click' : keyName(keys[d as Deed]);
  });
}
export const WALKS = '{forward} {left} {back} {right} walk, {jump} jump, {dodge} dodge and run';
