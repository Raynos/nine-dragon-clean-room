// A save as he has it after mission N, for a run of the main quest that begins in the middle (chain.yml, `run` = made). It is MADE, and says so (`made`): only where no run has left one yet.
// It grows out of a save that a run really left: the missions after that one are put down as done, step by step as the script has them, with their flags and what they give him; he is of the
// level that comes after mission N, with things of that level, and stands where the mission ends. The moves they teach he gets from the game itself, when the page opens.
//   node tools/chain/make.mjs <a left.json> m8 tools/chain/made/m8.json
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [from, last, to] = process.argv.slice(2), N = +last.slice(1), quest = (n) => JSON.parse(readFileSync(join(import.meta.dirname, `../../story/quests/m${n}.json`), 'utf8'));
/** where each of them ends, and which way he looks */
const ENDS = { m3: [[169.2, 192.15, 49.5], 0, 'Red Door'], m4: [[169.2, 192.15, 49.5], 0, 'Red Door'], m5: [[169.2, 192.15, 49.5], 0, 'Red Door'], m6: [[173.13, 192.05, 62.02], 0, 'Red Door'], m7: [[185.92, 192.05, 75.25], 0, 'Red Door'], m8: [[-148.04, 110.05, 39.22], 0, 'Temple Street'], m10: [[-70.7, 65.1, 84.6], 0, 'The Foundry'], m12: [[-64, 7.25, -55.2], 0, 'The First Station'], m13: [[-1, 337.85, -121.8], 0, 'White Wards'], m15: [[-179.4, 325.08, -66], 0, 'Hanging Village'], m16: [[-174, 353.2, -167.4], 0, 'Kite Roofs'], m17: [[238.1, 421.75, -64.1], 0, 'Cloud Gardens'], m19: [[185.92, 192.05, 75.25], 0, 'Red Door'], m20: [[1.2, 250.1, 87.6], 0, 'Dragon Gate Square'] }[last]; if (!ENDS) throw new Error(`where ${last} ends is not known here`);
const [[x, y, z], facing, name] = ENDS, left = JSON.parse(readFileSync(from, 'utf8')), had = left.is.over.length, all = (o, k) => (o && typeof o === 'object' ? [...(k in o ? [o[k]] : []), ...Object.values(o).flatMap((v) => all(v, k))] : []);
const kept = Object.fromEntries(Object.entries(left.kept).filter(([k]) => !k.endsWith('.was')));
for (const [k, v] of Object.entries(kept)) {
  if (/\.stood$/.test(k)) Object.assign(v, { at: { x, y, z }, facing, name });
  if (/\.mine\.1$/.test(k)) {
    const { story, beat } = v.parts; beat.at = {};
    for (let n = had + 1; n <= N; n++) { const q = quest(n); delete story.on[q.id]; story.over.push({ id: q.id, how: 'done' }); story.past[q.id] = q.steps.map((s) => s.id); for (const f of all(q, 'flags').flat()) if (!story.flags.includes(f)) story.flags.push(f); for (const g of all(q, 'gives')) if (!story.carry.includes(g)) story.carry.push(g); story.carry = story.carry.filter((c) => !all(q, 'takes').includes(c)); }
    if (N >= 6) story.chose['m6.stair'] = 'clear'; // (one of its two answers: he helps to clear the stair)
    if (N < 20) { const next = quest(N + 1); story.on[next.id] = next.steps[0].id; } else { story.chose['m20.zhen'] = 'cut'; story.past.m20 = story.past.m20.filter((s) => s !== 'lever-shared'); } // (after the last one there is none; he has cut)
  }
  if (/\.hero\.1$/.test(k)) { const { person, gear, spot } = v.parts, level = Math.min(20, N + 1); Object.assign(person, { level, told: level, xp: 0, coins: person.coins + 120 * (N - had) }); for (const g of Object.values(gear.worn)) if (g) g.level = level; Object.assign(spot, { at: { x, y, z } }); }
}
writeFileSync(to, JSON.stringify({ row: 'Continue', after: last, made: `from the save really left after m${had}`, is: null, kept }));
