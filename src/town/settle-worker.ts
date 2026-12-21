// Settles the people of the hand-built places off the main thread. It is told where the ground file is.
import { FlatNav, unpack } from '../ground/flat-nav';
import type { TownPlan } from './plan';
import { stackLives } from './stack-lives';
import { LIVES } from './places';
import { settle } from './settle';

const scope = globalThis as unknown as { postMessage(m: TownPlan | null): void; onmessage: ((e: MessageEvent<{ url: string; stack: boolean }>) => void) | null };
scope.onmessage = async ({ data }) => {
  const lives = data.stack ? stackLives() : LIVES;
  if (lives.length) { const res = await fetch(data.url); if (!res.ok) throw new Error(`no way-finder: ${res.status}`); const nav = new FlatNav(unpack(await res.arrayBuffer())); for (const l of lives) scope.postMessage(settle(l, nav)); }
  scope.postMessage(null);
};
