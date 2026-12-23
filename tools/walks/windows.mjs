// Mission 16, Their Windows, from its first beat to its last by real key events, in parts: after each the page is closed, and opened again out of its own save.
// It is still shut in the game; ?m=16 opens it. Who plays: tests/one/m10-keys.ts, m16-player.ts.
import { part } from '../zone/by-beats.mjs';

const KEYS = 'tests/one/m10-keys.ts';
export const url = '?m=16&at=ridge&new=1', brings = [KEYS];
export default [
  part(16, 'the ridge, and Siu', 'ridge', 'cable', 200, false),
  part(16, 'the cable and the door', 'cable', 'beach', 200),
  part(16, 'the sun', 'beach', 'count', 220),
  part(16, 'nine o\'clock', 'count', 'end', 200),
];
