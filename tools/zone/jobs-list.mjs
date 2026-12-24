// Writes down every contract of the open streets for the walk that does them all (tools/walks/every-job.mjs): GitHub's walks have the game built, and can't read its sources.
//
//   node tools/zone/jobs-list.mjs        writes tools/walks/every-job.json; again whenever a street opens or a contract is changed
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
const root = join(import.meta.dirname, '../..'), { runnerImport } = await import('vite');
const code = `
const at = (p) => p.split('/').at(-2), byId = (all) => Object.fromEntries(Object.entries(all).map(([p, get]) => [at(p), get])), zones = byId(import.meta.glob('/src/districts/*/zone.ts'));
import { EVERY, settle } from '/src/zone/city/district.ts';
import { pointsOf } from '/src/zone/works.ts';
settle(() => true); const out = [], r = (v) => [v.x, v.y, v.z].map((n) => Math.round(n * 100) / 100), cards = EVERY.filter((c) => c.open && c.number > 0);
/** the middle of the street that the thief runs up and down */
const middle = ({ from: w = { x: 0, z: 0, yaw: 0 }, ends: [a, b], floor }) => { const d = (a + b) / 2, s = Math.sin(w.yaw), c = Math.cos(w.yaw); return r({ x: w.x + .4 * c + d * s, y: floor(d), z: w.z - .4 * s + d * c }); };
for (const c of cards) {
  const m = await zones[c.id]?.().catch(() => null), z = m?.zoneNow?.() ?? m?.zone; if (!z?.jobs?.length) continue; const stops = [c.id, c.partOf ?? c.id].flatMap((id) => { const k = cards.find((q) => q.id === id); return Object.keys(k?.stops ?? {}).map((s) => id + '/' + s); });
  out.push({ street: c.id, of: c.partOf ?? c.id, nr: c.number, ground: z.id, stop: stops[0] ?? null, jobs: z.jobs.map((j) => { const to = z.camps.find((k) => ['common', 'elite'].some((rank) => j.counts?.({ den: k.id, rank }))); return { id: j.id, name: j.name, of: j.of, ...(j.in ? { in: j.in } : {}), ...(j.deed ? { deed: true } : {}),
    ...(j.work ? { kind: j.work.kind, points: pointsOf(j.work).map(r), words: j.work.kind === 'bring' ? [j.work.take.word, j.work.give.word] : [j.work.word] } : to ? { kind: 'fight', camp: to.id, back: to.respawn, points: [r(to.mark)] } : j.deed === 'thief' && z.trouble ? { kind: 'thief', points: [middle(z.trouble)] } : {}) }; }) });
}
export const answer = out.sort((a, b) => a.nr - b.nr);`;
const mine = { name: 'jobs', enforce: 'pre', resolveId: (id) => (id === 'virtual:jobs' ? '\0jobs.js' : /\.css(\?|$)/.test(id) ? '\0none.js' : undefined), load: (id) => (id === '\0none.js' ? 'export default "";' : id === '\0jobs.js' ? code : undefined) };
const { module } = await runnerImport('virtual:jobs', { root, configFile: false, logLevel: 'silent', plugins: [mine] }), all = module.answer;
writeFileSync(join(root, 'tools/walks/every-job.json'), `[\n${all.map((s) => JSON.stringify(s)).join(',\n')}\n]\n`); console.log(`${all.reduce((n, s) => n + s.jobs.length, 0)} contracts in ${all.length} streets`); process.exit(0);
