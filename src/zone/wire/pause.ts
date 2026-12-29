// The pause can outlive a district or a hero. Only the current open city may offer this page.
import { keyName, type Keys } from '../../core/keys';
import type { Go, Page } from '../../menu/data';

interface Line {
  available(): boolean;
  keys(): Keys;
  open(): Page;
}
let here: Line | undefined;

export function connectWire(line: Line): () => void {
  here = line;
  return () => { if (here === line) here = undefined; };
}

/** Leave the spare keys of the loading screen to it. Recheck after every rebind. */
export const wireKey = (keys: Keys): string | undefined =>
  ['KeyY', 'KeyU', 'KeyH'].find(k => !Object.values(keys).includes(k));

export function wireRows(): Go[] {
  if (!here?.available()) return [];
  const code = wireKey(here.keys());
  return [{ go: 'Street Wire', note: code ? keyName(code) + ' · Local calls' : 'Local calls', open: here.open }];
}

export function callsWith(e: KeyboardEvent, keys: Keys): boolean {
  return !e.defaultPrevented && !e.repeat && !e.isComposing && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey
    && e.code === wireKey(keys) && !(e.target as Element | null)?.closest?.('input, textarea, select, [role="textbox"], [contenteditable]');
}
