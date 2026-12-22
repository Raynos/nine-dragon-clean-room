// Does anything in the city hang in the air? The second opinion: it sees only the finished shapes, once as they are drawn and once
// as they are solid, and never the plan. Ends with 1 when it finds something.
//
//   node tools/air.mjs                     every ground the new page has (src/page/grounds/), but no load test. Also written:
//                                          <out>/decks.json, the decks that are too thin by what they are made of
//   node tools/air.mjs slopes main-tower   only these
//   node tools/air.mjs --plan under        the planned city, before it reaches the game: city (the skeleton), upper, under, or
//                                          a folder with a built city in it, such as the joined one. Only what carries, not people
//                                          and goods, with the land. Also written:
//                                          <out>/plan-<name>.json, every fault with where it is and what the plan calls it
//   --floor 0        the world has a flat bottom at this height that is not drawn (m). --floor lowest: at its lowest thing
//   --joint 0.05     gaps up to this (m, 10 cm at most) count as touching. 0.005 without it, and 0.05 for a plan, which leaves joints open
//   --skip '^rise\\.' for a plan: say nothing of pieces with such names
//   --out <folder>   where the pictures go: .vite/air/ without it
//   --most 6         pictures of each world, worst first
//
// How it judges, and what it allows: tools/air/stand.ts. What it must refuse and must pass: tests/air/.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { createServer } from 'vite';
import { picture } from './air/picture.ts';
import { keep, listed, planned, thinDecks } from './air/plan/read.ts';
import { madeOf } from './air/made.ts';
import { Heap } from './air/shapes.ts';
import { check } from './air/stand.ts';

const ROOT = resolve(import.meta.dirname, '..');

/** the grounds of the page as shapes: { id, name, drawn, solid }, and `open`, the places he can start from: in the open air */
export async function* worlds(only = []) {
  const vite = await createServer({ root: ROOT, configFile: false, logLevel: 'error', appType: 'custom', cacheDir: join(ROOT, '.vite/air-cache'), optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, watch: null, ws: false } });
  try {
    const { allGrounds } = await vite.ssrLoadModule('/src/page/ground.ts'), { Cells, LAND } = await vite.ssrLoadModule('/src/page/cells.ts'), all = await allGrounds();
    for (const id of only) if (!all.some((g) => g.id === id)) throw new Error(`there is no ground called ${id}: ${all.map((g) => g.id).join(', ')}`);
    for (const g of all) if (only.length ? only.includes(g.id) : !g.load) { // (a load test is no place, and is looked at only when it is named)
      const built = await g.make(), { drawn, solid } = shapesOf(new Cells(built), LAND), made = madeOf(g.id); yield { id: g.id, name: g.name, open: built.stations.map(({ at }) => [at.x, at.y + 1, at.z]), drawn: { ...drawn, made }, solid: { ...solid, made } };
    }
  } finally { await vite.close(); }
}
/** what the page draws of its cells, and what the hero bumps into */
export function shapesOf(cells, LAND) {
  const drawn = new Heap(), solid = new Heap(), land = [], rest = [], boxes = new Set();
  for (const id of cells.ids) {
    const { mesh } = cells.make(id), { pos, nrm, idx, at } = mesh;
    for (let i = 0; i < idx.length; i += 3) { const out = nrm[idx[i] * 4 + 3] === LAND ? land : rest; for (let k = 0; k < 3; k++) for (let a = 0; a < 3; a++) out.push(pos[idx[i + k] * 3 + a] + at[a]); }
    for (const b of cells.solid(id).boxes) boxes.add(b);
  }
  drawn.land(land, null).triangles(rest);
  const verts = [], idx = []; for (const id of cells.ids) { const t = cells.solid(id).tris; if (!t) continue; const n = verts.length / 3; for (const v of t.verts) verts.push(v); for (const i of t.idx) idx.push(i + n); }
  solid.land(verts, idx); for (const b of boxes) solid.box(b);
  return { drawn: drawn.done(), solid: solid.done() };
}

/** said first, on every run: nobody may read a pass as "it stands" */
export const BLIND = `WHAT THIS CANNOT SEE: a large part left out of a thing that has others beside it. Take one floor, wall or leg out of the
main tower, the train or the Red Door and it says nothing (0 of 8 noticed in each, 2026-12-22). It finds what hangs in the air,
reaches too far or rests on too little. "Nothing found" does not mean "stands": only the collapse test can say that.\n`;

/** a deck that is too thin, in words */
export const deck = (w) => `${w.guessed ? 'concrete, for all we know' : w.of}, ${w.thick.toFixed(2)} m thick, carries ${Math.round(w.load)} t sideways, up to ${w.over.toFixed(1)} m, to what holds it; ${w.need.toFixed(2)} m would do`;

/** checks one world, writes its pictures and says what it found. Returns the report */
export function tell(name, shapes, { floor, open, caves, out, most = 6, say = console.log, names, joint, skip } = {}) {
  // with no land and no floor all of it hangs in the air. Say so, then go on as if its lowest thing were the ground: the rest is worth knowing
  const bare = !shapes.land && floor === undefined, r = check(shapes, { floor: bare ? 'lowest' : floor, open, caves, joint }), c = r.counts; if (bare) r.ok = false;
  if (skip) { const all = r.findings.length; r.findings = r.findings.filter((f) => !skip.test(names(r, f)[0] ?? '')); if (all > r.findings.length) say(`${all - r.findings.length} found on pieces that were asked to be left out (${skip.source})`); }
  say(`${r.ok ? 'Nothing found' : `HANGS IN THE AIR: ${r.findings.length + (bare ? 1 : 0)} found`}   ${name}   ${c.triangles.toLocaleString('en')} triangles, ${c.pieces.toLocaleString('en')} pieces, ${(r.ms / 1000).toFixed(1)} s. Ground: ${r.ground}${joint ? `. Gaps up to ${joint * 100} cm let pass` : ''}`);
  if (bare) say('   All of it: no land is drawn under it. What follows is what would still be wrong if its lowest thing stood on the ground');
  if (r.buried) say(`   ${r.buried} strips lie wholly under the land with nothing drawn beneath them: taken to lie on rock that is not drawn`);
  if (c.inverted) say(`   ${c.inverted} pieces are drawn inside out`);
  r.findings.slice(0, most).forEach((f, i) => {
    let file = ''; if (out && f.pieces.length) { mkdirSync(out, { recursive: true }); file = join(out, `${name.replace(/[^\w-]+/g, '-')}-${i + 1}.png`); writeFileSync(file, picture(shapes, r, f).png); }
    say(`   ${i + 1}. ${f.why}, at x ${f.at[0].toFixed(1)}, y ${f.at[1].toFixed(1)}, z ${f.at[2].toFixed(1)}: ${f.say}${names ? `\n      ${names(r, f).join(', ')}` : ''}${file ? `\n      ${relative(process.cwd(), file)}` : ''}`);
  });
  if (r.findings.length > most) say(`   and ${r.findings.length - most} more`);
  if (skip) r.weak = r.weak.filter((w) => !skip.test(names(r, w)[0] ?? ''));
  if (r.weak.length) say(`   WILL FAIL LATER: ${r.weak.length} ${r.weak.length === 1 ? 'deck' : 'decks'} too thin for the load, by what they are made of (concrete where nobody says: ${names ? 'tm or strong in the plan' : 'tools/air/made.ts'}). Only a warning until the list is empty`);
  r.weak.slice(0, most).forEach((w, i) => say(`      ${i + 1}. at x ${w.at.map((v) => v.toFixed(1)).join(', ').replace(', ', ', y ').replace(/, (\S+)$/, ', z $1')}: ${deck(w)}${names ? `   ${names(r, w).slice(0, 3).join(', ')}` : ''}`)); if (r.weak.length > most) say(`      and ${r.weak.length - most} more`);
  return r;
}

if (import.meta.main) {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { floor: { type: 'string' }, out: { type: 'string', default: join(ROOT, '.vite/air') }, most: { type: 'string', default: '6' }, plan: { type: 'string' }, joint: { type: 'string' }, skip: { type: 'string' } } });
  const joint = values.joint === undefined ? (values.plan === undefined ? undefined : 0.05) : Number(values.joint);
  const floor = values.floor === undefined || values.floor === 'lowest' ? values.floor : Number(values.floor); let bad = 0;
  console.log(BLIND);
  if (values.plan !== undefined) {
    const name = `plan-${basename(resolve(values.plan))}`, dir = mkdtempSync(join(tmpdir(), 'air-')); mkdirSync(values.out, { recursive: true });
    try {
      const p = planned(values.plan, dir); for (const s of p.told) console.log(s);
      const r = tell(name, p.shapes, { floor, open: p.open, caves: p.caves, out: values.out, most: Number(values.most), names: p.names, joint, skip: values.skip && new RegExp(values.skip) }); if (!r.ok) bad++;
      const l = p.lean; if (l) {
        console.log(`${l.pieces.length ? `LEANS ON ROCK THAT IS NOT THERE: ${l.pieces.length} pieces` : 'No piece leans on rock that is not there'}. Of ${l.blocks} blocks of rock the plan's collapse test is given, ${l.empty} have no land in them`);
        for (const n of l.notes.slice(0, 5)) console.log(`   ${n}`);
        l.pieces.slice(0, Number(values.most)).forEach((q, i) => console.log(`   ${i + 1}. ${q.id}, at x ${q.at[0]}, y ${q.at[1]}, z ${q.at[2]}: ${q.say}`)); if (l.pieces.length) bad++;
      }
      const found = listed(r, p), n = (...why) => found.filter((f) => why.includes(f.why)).length, sum = { floating: n('floats'), oneSide: n('too far out'), tooThin: n('its support is too thin', 'too thin for its span'), other: n('balances'), decksAsConcrete: r.weak.length, version: p.name };
      console.log(`Floating ${sum.floating}, held at one side only ${sum.oneSide}, too thin ${sum.tooThin}, on too small a seat ${sum.other}. Decks that will fail later: ${sum.decksAsConcrete}`);
      keep(join(values.out, `${name}.json`), { sum, version: p.name, found, decks: thinDecks(r, p), lean: p.lean });
    } finally { rmSync(dir, { recursive: true, force: true }); }
  } else {
    const decks = {};
    for await (const w of worlds(positionals)) for (const kind of ['drawn', 'solid']) { const r = tell(`${w.id} ${kind}`, w[kind], { floor, open: w.open, out: values.out, most: Number(values.most), joint }); if (!r.ok) bad++; if (kind === 'solid') decks[w.id] = r.weak.map(({ pieces, ...d }) => ({ ...d, pieces: pieces.length })); }
    mkdirSync(values.out, { recursive: true }); keep(join(values.out, 'decks.json'), decks);
  }
  process.exitCode = bad ? 1 : 0;
}
