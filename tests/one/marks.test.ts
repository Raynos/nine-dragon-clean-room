// Every task that stands on the screen says where to go. A new player read "Get up to the roof" and walked about the cabin for 134 s, because nothing marked the
// hatch (23 December 2026; that mission plays in the city now, and its story says where to go: src/zone/stories). So whoever gives a mission a beat with a task on the screen writes here how he finds it: `to` or `todo.at` on what the beat plays
// (the page draws the mark and the metres, src/mmo/page.ts), somebody to fight, or a scene in which he goes nowhere. OWED may only get shorter.
import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

/** he walks, and a mark leads him */
const MARKED: Readonly<Record<string, string>> = {
  m2: 'carried burnt fair alone platform bridge drop bag home', m3: 'climb down old-stair slit roar to-kang hang knock',
  m4: 'glide queue leaves home passage seat', m5: 'gallery lights glide house goodnight', m6: 'door race platform wall',
  m7: 'slabs way-in sill roll-call good-news faces forty glide frame', m8: 'roofs lamp', m10: 'yard', m11: 'dark way pit six forks drop door click',
  m12: 'rim gate bunks wen lamps cable', m13: 'climb relay desk glide clinics', m17: 'cloud coat stair ho doors long-cell before',
};
/** somebody comes at him: their names and the arrows to them are the marks */
const FIGHT: Readonly<Record<string, string>> = { m2: 'king', m3: 'wardrobe kang mat', m4: 'rain squad backstage', m5: 'gate wu', m6: 'exchange free cart one-stair', m8: 'shek', m9: 'ride handle himself', m10: 'lo wall comes cheek', m12: 'yip', m13: 'shaft beam', m14: 'lin', m15: 'sze', m17: 'footbridge cut draw' };
/** a talk, a film, or a deed on the spot: he goes nowhere, or the way is one alone and pulls him along */
const STAYS: Readonly<Record<string, string>> = {
  m2: 'view rent fei late-fee', m4: 'coat-off regulars stream late count-out eighty-eight last', m6: 'supper open-room well corridor old-floors theatre another-hand', m7: 'way-down', m8: 'flowers sit carry',
  m9: 'cup take', m10: 'floor bench before under', m11: 'queue sealed rope', m12: 'took-ages five-seconds', m13: 'fall lift tea slowly', m14: 'bags', m15: 'anchor chopsticks', m17: 'hold figure chorus',
};
/** something on the ground leads him, and a mark would spoil it: the drops of blood */
const FOLLOWS: Readonly<Record<string, string>> = { m14: 'trail hound' };
/** he walks, and only words tell him where: a mark is owed. These missions are still shut; whoever builds them puts the marks in, and moves the name up */
const OWED: Readonly<Record<string, string>> = { m8: 'temple', m9: 'stair out leave', m14: 'counters round bench', m15: 'path under supper out' };
const MOST = 11;
/** missions still being written: their beats come and go, so nothing is asked of them yet. When one can be played to its end, its name goes out here and its beats go in above */
const WRITTEN = new Set(['m16', 'm18', 'm19', 'm20']);

interface Listed { id: string; step?: string; goal?: string }
const FILES = (m: string): string[] => [`src/one/${m}.ts`, `src/one/${m}/beats.ts`, `src/one/${m}/index.ts`];
/** the beats of a mission while words of its story stand on the screen */
function shown(m: string): string[] {
  const text = FILES(m).filter((f) => existsSync(f)).map((f) => readFileSync(f, 'utf8')).find((t) => /goal: true/.test(t)); if (!text) return [];
  const steps = (JSON.parse(readFileSync(`story/quests/${m}.json`, 'utf8')) as { steps: { text: string }[] }).steps, out: string[] = []; let k = 0, on = false;
  for (const [, id, rest] of text.matchAll(/\{ id: '([^']+)'([^}]*)\}/g)) { const b: Listed = { id: id!, step: /step: '([^']+)'/.exec(rest!)?.[1], goal: /goal: (true|false)/.exec(rest!)?.[1] }; if (b.goal) on = b.goal === 'true'; if (on && steps[k]?.text) out.push(b.id); if (b.step) { k++; on = false; } }
  return out;
}
const ids = (all: Readonly<Record<string, string>>, m: string): string[] => (all[m] ?? '').split(' ').filter(Boolean);
it('every task on the screen has a mark, somebody to fight, or nowhere to go', () => {
  const now = Array.from({ length: 20 }, (_, i) => `m${i + 1}`).map((m) => [m, shown(m)] as const); expect(now[2]![1]).toContain('climb');
  for (const [m, beats] of now) if (!WRITTEN.has(m)) expect([MARKED, FIGHT, STAYS, FOLLOWS, OWED].flatMap((all) => ids(all, m)).sort(), `${m}: how does he find it?`).toEqual([...beats].sort());
});
it('and what is owed only gets less', () => { expect(Object.keys(OWED).flatMap((m) => ids(OWED, m)).length).toBeLessThanOrEqual(MOST); });
