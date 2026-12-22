// Whether every blow stands in the log as well. Off until he wants it; his browser keeps it, on the one safe shelf (zone/saves.ts).
import { browser } from '../../zone/saves';
const KEY = 'nine-dragon.log-blows';
let is = false, chosen = false;
// (what he chooses before the shelf is there counts, not what lay on it)
void browser().then((s) => { try { if (!chosen) is = s?.getItem(KEY) === '1'; } catch { /* off */ } });
export const blows = {
  get on(): boolean { return is; },
  set on(v: boolean) { is = v; chosen = true; void browser().then((s) => { try { s?.setItem(KEY, is ? '1' : '0'); } catch { /* it holds for this visit */ } }); },
};
