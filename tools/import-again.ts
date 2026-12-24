// A script that breaks off on its way is asked for again in the same page. When a player's network changes (Wi-Fi goes from one mast to the next), the browser drops every
// file that is under way: some 60 scripts at once while the city opens, and the page began anew from nothing (23 December 2026). Every import() of the built page goes through
// Vite's own helper; here it gets its second try. Where a browser remembers that a script failed, all tries fail, and the page opens itself again as before (index.html).
import type { Plugin } from 'vite';

/** `get` once more after each of `waits` (ms), if it was the way here that failed and not the script itself. In the page as text: it uses nothing from outside */
export async function importAgain<T>(get: () => Promise<T>, waits: readonly number[]): Promise<T> {
  for (const ms of waits) {
    try { return await get(); } catch (e) { if (!/dynamically imported|importing a module|failed to fetch|load failed/i.test(String((e as Error | null)?.message ?? e))) throw e; }
    await new Promise((r) => { setTimeout(r, ms); }); /* (no network at all: not a try for nothing) */ while (typeof navigator === 'object' && navigator.onLine === false) await new Promise((r) => { setTimeout(r, 500); });
  }
  return get();
}
/** ms before each new try: the network is mostly back at once, and changes twice or three times in four seconds. The last is for a server that is busy (503) */
export const WAITS = [200, 1000, 3000, 8000] as const;

const HELPER = '\0vite/preload-helper.js', OWN = 'return baseModule().catch(handlePreloadError);';
/** Vite's helper with the second try in it */
export function withAgain(code: string): string {
  if (!code.includes(OWN)) throw new Error('import-again: Vite\'s preload helper has changed, and scripts would get no second try (tools/import-again.ts)');
  return `${importAgain.toString()}\n${code.replace(OWN, () => `return ${importAgain.name}(baseModule, ${JSON.stringify(WAITS)}).catch(handlePreloadError);`)}`;
}
export const importsAgain = (): Plugin => ({ name: 'import-again', apply: 'build', transform: { filter: { id: /preload-helper/ }, handler: (code, id) => (id === HELPER ? { code: withAgain(code), map: null } : null) } });
