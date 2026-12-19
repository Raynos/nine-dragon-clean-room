// Settles the people of the hand-built places off the main thread. It is told where the ground file is.
import { FlatNav, unpack } from '../ground/flat-nav';
import type { TownPlan } from './plan';
import { LIVES } from './places';
import { settle } from './settle';

const scope = globalThis as unknown as { postMessage(m: TownPlan | null): void; onmessage: ((e: MessageEvent<string>) => void) | null };
scope.onmessage = async ({ data }) => {
  if (LIVES.length) { const res = await fetch(data); if (!res.ok) throw new Error(`no way-finder: ${res.status}`); const nav = new FlatNav(unpack(await res.arrayBuffer())); for (const l of LIVES) scope.postMessage(settle(l, nav)); }
  scope.postMessage(null);
};
