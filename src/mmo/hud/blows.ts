// Whether every blow stands in the log as well. Off until he wants it; his browser keeps it.
const KEY = 'nine-dragon.log-blows';
const read = (): boolean => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
let is = read();
export const blows = {
  get on(): boolean { return is; },
  set on(v: boolean) { is = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* it holds for this visit */ } },
};
