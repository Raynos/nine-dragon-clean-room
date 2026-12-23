// Mission 11, The Count, from its first beat to its last by real key events, in parts: after each the page is closed, and opened again out of its own save.
// It is still shut in the game; ?m=11 opens it. Who plays: tests/one/m10-keys.ts.
import { part } from '../zone/by-beats.mjs';

const KEYS = 'tests/one/m10-keys.ts';
export const url = '?m=11&at=dark&new=1', brings = [KEYS];
export default [
  part(11, 'the dark riverside', 'dark', 'forks', 170, false),
  part(11, 'the drains', 'forks', 'drop', 170),
  part(11, 'the shaft', 'drop', 'door', 240),
  part(11, 'the door, and out', 'door', 'end', 240),
];
