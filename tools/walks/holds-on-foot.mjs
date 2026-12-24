// The chain's own walk of mission 15, on foot from the save mission 14 left, with a count of who made the large arrays as soon as the page holds over 3 GB: put on the square by
// tools/walks/holds.mjs he finds 1.3 GB there, and on foot it was 3.2, 4.9 and 7 (24 December 2026).
import { copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { COUNT, WATCH } from './holds.mjs';

// (the chain's walk reads its save and its mission as it is loaded. Only at GitHub, so that nothing is laid into anybody's folder)
const SAVES = join(import.meta.dirname, '../saves'); if (process.env.GITHUB_ACTIONS) copyFileSync(join(SAVES, 'after-mission-14.json'), join(SAVES, 'left.json')); Object.assign(process.env, { MISSION: 'm15', COMMIT: 'main' });
const chain = await import('./the-chain.mjs'), [page, plays] = chain.default, MUCH = 3000;
export const save = 'after-mission-14', { url, brings } = chain;

const tells = async (w, what) => { const v = await w.p.evaluate(COUNT); w.say(`${what}: ${v.bodies} bodies (${v.hidden} hidden), ${v.extras} extras, ${v.list} on three's list, ${v.pictures} pictures; in the scene, MB: ${v.kinds}`); w.say(`   of ${v.sum} MB it is known who made them:`); for (const l of v.top) w.say(`      ${l}`); };
export default [
  [page[0], page[1], async (w) => { await page[2](w); await w.p.evaluate(WATCH); }],
  [plays[0], plays[1], async (w) => { const { holds } = w; let told = 0; w.holds = async () => { const mb = await holds(); if (mb > MUCH && told < 2) { told++; await tells(w, `THE PAGE HOLDS ${mb} MB`); } return mb; }; await plays[2](w); }],
];
