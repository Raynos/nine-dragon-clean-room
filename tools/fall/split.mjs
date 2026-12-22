// Takes a drawn city apart into houses that are worked out one by one (src/fall/asker.ts), which is ten times as fast as all of them in one sum.
// That is only right while nothing that carries runs from one to the other. So it refuses, and names the joint, as soon as one does.
//   node tools/fall/split.mjs PIECES.json OUTFOLDER d.block d.nextlow d.nexttall
import { readFileSync, writeFileSync } from 'node:fs';

/** which house a piece belongs to: its own name, or that of the rock, pad or stub under it */
export const houseOf = (id, houses) => { const name = id.replace(/^(rock|grout|stub|pad):/, ''); return houses.find((h) => name.startsWith(`${h}.`)) ?? null; };
/** the joints that carry from one house into another, or into anything else that is no ground */
export function shared(city, houses) {
  const ground = new Set(city.pieces.filter((p) => p.kind === 'ground').map((p) => p.id)); return (city.joints ?? []).filter((j) => { const a = houseOf(j.a, houses), b = houseOf(j.b, houses); return j.type !== 'none' && a !== b && !ground.has(j.a) && !ground.has(j.b); });
}
/** Joints that name many pieces at once, d.block.6.b.*. The tester skips such a line without a word, and what is not declared counts as cast: at 740 places the floors of the Red Door held to their walls as if poured in one with them.
 *  teststand.py writes them out in touching(), which has to run after export() */
export function starred(city) { const bad = (city.joints ?? []).filter((j) => `${j.a} ${j.b}`.includes('*')); if (bad.length) throw new Error(`${bad.length} joints are written with a star, which the tester leaves out: ${bad.slice(0, 3).map((j) => `${j.a} to ${j.b} (${j.type})`).join(', ')}. Write them out first (teststand.py, touching)`); return city; }
/** a city for each house, all the ground in every one of them */
export function split(city, houses) {
  starred(city);
  const bad = shared(city, houses); if (bad.length) throw new Error(`${bad.length} joints carry from one house to another, so these can't be worked out apart: ${bad.slice(0, 5).map((j) => `${j.a} to ${j.b} (${j.type})`).join(', ')}`);
  return Object.fromEntries(houses.map((h) => { const pieces = city.pieces.filter((p) => p.kind === 'ground' || houseOf(p.id, houses) === h), ids = new Set(pieces.map((p) => p.id)); if (!pieces.some((p) => p.kind !== 'ground')) throw new Error(`no piece belongs to ${h}`); const { seam, ...rest } = city; return [h, { ...rest, ...(seam?.some((i) => ids.has(i)) ? { seam: seam.filter((i) => ids.has(i)) } : {}), name: h, pieces, joints: (city.joints ?? []).filter((j) => ids.has(j.a) && ids.has(j.b)) }]; }));
}
if (process.argv[1]?.endsWith('split.mjs')) { const [, , file, out, ...houses] = process.argv, all = split(JSON.parse(readFileSync(file, 'utf8')), houses); for (const [h, c] of Object.entries(all)) { writeFileSync(`${out}/${h}.json`, JSON.stringify(c)); console.log(`${h}: ${c.pieces.length} pieces, ${c.joints.length} joints`); } }
