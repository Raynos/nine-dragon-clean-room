// Mission 10, The Gate, from its first beat to its last by real key events, in parts: after each the page is closed, and opened again out of its own save.
// It is still shut in the game; ?m=10 opens it. Who plays: tests/one/m10-keys.ts.
import { part } from '../zone/by-beats.mjs';

const KEYS = 'tests/one/m10-keys.ts';
export const url = '?m=10&at=floor&new=1', brings = [KEYS];
export default [
  part(10, 'floor to the yard', 'floor', 'yard', 170, false),
  part(10, 'the yard, and Zhen at the wall', 'yard', 'comes', 240),
  part(10, 'she comes, and the way back', 'comes', 'end', 240),
];
