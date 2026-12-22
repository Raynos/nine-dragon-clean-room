// A lesson's words, for what he plays on. Nobody with a keyboard has a stick to lean: where a line says {aside}, it says what
// to do with his keys, his gamepad or his thumb. The keys are his own, if he has changed them.
import { keyName, type Keys } from '../core/keys';
import type { Device } from '../core/sheet';

export function words(line: string, on: Device, keys: Keys): string {
  const aside = on === 'gamepad' ? 'push the left stick to one side' : on === 'touch' ? 'push your left thumb to one side' : `hold ${keyName(keys.left)} or ${keyName(keys.right)}`;
  const toward = on === 'gamepad' ? 'push the left stick toward' : on === 'touch' ? 'push your left thumb toward' : 'walk toward';
  return line.replaceAll('{aside}', aside).replaceAll('{toward}', toward);
}
/** what the game's own prompt says, where the lesson's line in the story (story/lessons.json) names a stick, or does not say what to do */
export const PROMPTS: Readonly<Record<string, string>> = { turn: 'Parry, then {aside}', change: 'Cut, then {aside} and cut again' };
