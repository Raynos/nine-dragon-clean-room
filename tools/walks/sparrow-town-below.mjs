// Sparrow Town's second street, the dark stair, and what there is to find in the first. By keys: the six finds and the view; down the city's stairwell to the
// stair, up its steps and back to the first street; the three guards on their beat and the night carriers, both contracts; and what lies on the beams.
export const save = 'after-mission-6', as = { level: 14, coins: 100 }, brings = ['src/zone/parts/jobs.ts'], opens = ['sparrow-town'],
  /** (neither has a travel stop) */ sets = ['sparrow-town-steps', 'sparrow-town-below'].map((id) => [`src/districts/${id}/card.ts`, `id: '${id}',`, `open: true, id: '${id}',`]);
/** both streets' own frame: s along it, q out from the homes to the drop */
const at = (s, q, y) => [190.95 + 0.0337 * s - 0.9994 * q, y, 189 + 0.9994 * s + 0.0337 * q], rise = (s) => Math.min(16, Math.max(0, Math.floor((s - 10) / 2 + 1))) * 0.125;
const UP = (s, q) => at(s, q, 103.05), LOW = (s, q, more = 0.05) => at(s, q, 87 + rise(s) + more), D = 'sparrow-town', B = 'sparrow-town-below';
const found = (w) => w.p.evaluate(() => (window.one.mmo.area?.found ?? []).map((f) => `${f.word} ${f.have} of ${f.of}`).join(', '));
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
const path = (w, to) => w.p.evaluate((b) => { const g = window.one.game, h = g.hero.pos, p = g.fight.nav.path({ ...h }, { x: b[0], y: b[1], z: b[2] }, 400_000); return p && p.map((q) => [q.x, q.y, q.z, !!q.drop]); }, to);
/** The stairwell's corners from the first street down to the stair, as the way-finder gives them once all floors are in (the page holds only those of the cells round him) */
const WELL = [[189, 103.12, 187.5], [189.5, 104, 183], [195.5, 103.47, 178.5], [196.5, 102.6, 178], [200, 100.67, 179.5], [198.5, 99.96, 181.5], [195.5, 97.86, 180.5], [194.5, 97.33, 178.5], [197, 95.75, 179], [200, 94, 179], [199, 93.65, 181], [194, 90.67, 181], [195, 90.5, 178.5], [200, 87.33, 179], [198.5, 86.64, 181.5], [196, 84.71, 182], [192.5, 84, 182], [189, 84.12, 184], [189.5, 87.12, 189.5]];
const cells = (w) => w.p.evaluate(() => { const n = window.one.game.fight.nav; return ['6,1,6', '6,1,7', '7,1,6', '7,1,7'].filter((id) => n.tile?.(id)).join(' '); });
/** what is shut for the way-finder round the stairwell, and whose it is; and by whose leave there would be a way */
const shutBy = (w, to) => w.p.evaluate((b) => {
  const g = window.one.game, n = g.fight.nav, all = n.closed ?? [], near = all.filter(({ min, max }) => max.x > 186 && min.x < 204 && max.z > 174 && min.z < 192 && max.y > 82 && min.y < 106), h = { ...g.hero.pos }, goes = () => n.path(h, { x: b[0], y: b[1], z: b[2] }, 400_000)?.length ?? 0; let out = `${all.length} shut, ${near.length} here`;
  n.closed = all.filter((c) => !near.includes(c)); n.open('nobody'); out += `; without them ${goes()} corners`; for (const c of near) { n.closed = all.filter((d) => d !== c); n.open('nobody'); const k = goes(); if (k) out += `; without ${c.by} ${['x', 'y', 'z'].map((a) => `${c.min[a].toFixed(1)}..${c.max[a].toFixed(1)}`).join(' ')}: ${k}`; } n.closed = all; n.open('nobody'); return out;
}, to);
/** he goes along these corners; says where he sticks, and whether the way-finder knew a way as well */
const follows = async (w, what, to, corners) => {
  const knew = await path(w, to), way = [...corners, to]; w.say(`   ${what}: the way-finder`, knew ? `knows ${knew.length} corners` : 'knows none', '; floors here:', await cells(w)); if (!knew) w.say('   ', await shutBy(w, to)); const from = await w.is();
  for (const [i, [x, y, z]] of way.entries()) { await w.e.walk(x, z, 0.6, 9, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > 1.3 || Math.abs(v.y - y) > 1.6 || v.hp <= 0) return w.check(`${what}: corner ${i} of ${way.length}`, false, `meant ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}; is ${w.text(v)}`); }
  const v = await w.is(); return w.check(`${what}: he is there`, Math.abs(v.y - to[1]) < 1 && Math.hypot(v.x - to[0], v.z - to[2]) < 1.6, `${w.text(from)} to ${w.text(v)}`);
};

/** the contract is his, as if he had taken it at the board */
const takes = (w, id) => w.p.evaluate(async ([at, d, job]) => { const { default: jobs } = await import(at); window.one.visit.file.hero.get(jobs).on = { [d]: { id: job, have: 0 } }; }, [w.brings[brings[0]], D, id]);
const use = async (w, word, secs = 6) => { const v = await w.until((q) => (q.use ?? '').startsWith(word), secs), yes = (v.use ?? '').startsWith(word); if (!w.check(`"${word}" is offered`, yes, w.text(v))) return false; await w.key('KeyE'); await w.wait(700); return true; };
const paid = async (w, was) => { const v = await w.until((q) => q.coins > was.coins, 6); w.check('it is paid', v.coins > was.coins, `${was.coins} to ${v.coins} coins`); w.say('   it says:', await w.words(300)); };
const time = (w) => w.p.evaluate(() => window.one.game.fight.time);

export default [
  ['arrive', 150, (w) => w.arrives(`${D}/stop`)],
  ['finds', 200, async (w) => {
    await w.wait(2500); w.say('   before:', await found(w));
    for (const [what, s, q] of [['bag by the bench', 2.7, -2.2], ['satchel behind the kegs', 23.6, -4.4], ['kitbag by the hammocks', 28.5, -5.45], ['valise by the beads', 32.3, -5.45], ['parcels at the door', 38.2, -2.25], ['chest behind the drum', 58, -2.15]]) await w.find(UP(s, q), w.WEST, what);
    await w.put(UP(11.1, 1.2), w.WEST, 1200); const v = await w.until((x) => /Look out/.test(x.use ?? ''), 5); w.check('there is a view over the supper beam', /Look out/.test(v.use ?? ''), w.text(v)); w.say('   after:', await found(w));
  }],
  // from the coals to the bucket on foot, through the people, before it goes dark (8 s); and round the three who are asked
  ['hot', 90, async (w) => {
    await takes(w, `${D}.hot`); await w.put(UP(18.7, -1.6), w.EAST, 1500); const was = await w.is(); if (!(await use(w, 'Take the rivet'))) return; const from = await time(w);
    for (const [s, q] of [[20, -0.4], [28, -0.4], [34, -0.6], [35.6, -0.9]]) { const [x, , z] = UP(s, q); await w.e.walk(x, z, 0.7, 9, { flat: true }); }
    w.say('   on foot:', ((await time(w)) - from).toFixed(1), 's'); if (await use(w, 'Drop it')) await paid(w, was);
  }],
  ['cone', 120, async (w) => {
    await takes(w, `${D}.cone`); const was = await w.is(); let has = false;
    for (const [s, q] of [[12.4, 0.6], [25.2, 0.6], [35.6, -1.1]]) { await w.put(UP(s, q), w.WEST, 1200); if (!(await use(w, 'Ask about the cone'))) return; await w.wait(900); has = (await w.is()).coins > was.coins; if (has) break; }
    await paid(w, was);
  }],
  ['down', 170, async (w) => { await w.put(UP(2, 0), w.NORTH, 1500); await follows(w, 'down to the stair', LOW(2.4, 0.2), WELL); }],
  ['steps', 150, async (w) => { await heals(w); await w.put(LOW(2.4, 0.2), w.SOUTH, 900); const mid = [10, 18, 26, 34].map((s) => LOW(s, 0.4)); await follows(w, 'up the steps', LOW(43, 0.4), mid); await follows(w, 'and down again', LOW(2.4, 0.2), [...mid].reverse()); }],
  ['up', 170, async (w) => { await w.put(LOW(2.4, 0.2), w.NORTH, 900); await follows(w, 'back up to the first street', UP(2, 0), [...WELL].reverse()); }],
  ['guards', 170, async (w) => { await heals(w); await w.gang(`${B}.patrol`, LOW(26, 0.2), w.NORTH); }],
  ['carriers', 220, async (w) => { await heals(w); await w.gang(`${B}.night`, LOW(43.5, 0.2), w.SOUTH); }],
  ['beams', 120, async (w) => { await w.find(LOW(39, -1.2, 3.35), w.WEST, 'valise on the beams'); await w.find(LOW(2.9, -2), w.WEST, 'bundle behind the crates'); w.say('   after:', await found(w)); }],
];
