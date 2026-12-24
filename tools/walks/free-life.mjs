// Living in the city without the main quest: a player of that level takes work where it hangs, goes where the arrow points, fights with an ordinary hand (HANDS.fair, one sign in five missed), puts on
// what is better, and takes the next work. It says how long a level takes, what pays, how often he falls, and how long he stands with nothing to do. By keys all the way: he is set down nowhere, but for
// a place he has hung at for 15 s (that is counted and named). From district to district he goes by the travel stops, as a player does.
//
//   node tools/walk-there.mjs free-life main l4,l4a,l4b,l4c,l4d        levels 4, 7, 10 and 13: some 14 minutes of play each
import { readFileSync } from 'node:fs';
export const save = 'new-player', hand = 'fair', url = '?city=city';
const LIST = JSON.parse(readFileSync(new URL('./every-job.json', import.meta.url), 'utf8')), JOBS = new Map(LIST.flatMap((s) => s.jobs.map((j) => [j.id, { ...j, nr: s.nr, street: s.street }])));
/** where somebody of that level goes: the districts that are written for him, one after the other */
const LIVES = { 4: ['drowned-market', 'hum-street', 'the-well'], 7: ['coffin-row', 'temple-street', 'riverside'], 10: ['foundry', 'black-streets', 'first-station'], 13: ['white-wards', 'hanging-village', 'sparrow-town'] };
const GEAR = { boots: 'roof-boots', module: 'reed-hat', blade: 'rail-jian', coat: 'post-coat' };

const sees = (w) => w.p.evaluate(() => {
  const { mmo, game, visit } = window.one, p = game.hero.pos, f = game.fight, { person } = visit.earner, far = (a) => Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z), xyz = (a) => a && { x: a.x, y: a.y, z: a.z };
  const all = mmo.quests.filter((q) => q.state === 'running' && q.at), work = mmo.quests.find((q) => q.kind === 'contract' && q.state === 'running') ?? null; if (work && mmo.job !== work.id) mmo.job = work.id;
  const r = work?.at ? mmo.road(work.at) : null, men = f.foes.filter((m) => m.alive && !m.yielded && Math.hypot(m.pos.x - p.x, m.pos.z - p.z) < 14 && Math.abs(m.pos.y - p.y) < 2.5).sort((a, b) => far(a.pos) - far(b.pos));
  return { x: p.x, y: p.y, z: p.z, hp: f.fighter.hp / f.fighter.maxHp, down: !!f.fighter.down || !f.fighter.alive, fighting: !!f.fighting, level: person.level, xp: visit.earner.total, coins: person.coins, done: visit.file.hero.live.get('jobs')?.done ?? 0, area: mmo.area?.name ?? '', talk: !!window.one.words?.talking,
    work: work && { id: work.id, name: work.name, lines: work.lines.map((l) => l.text + (l.of ? ` ${l.have ?? 0}/${l.of}` : '')).join('; '), at: xyz(work.at), lead: xyz(r?.at ?? work.at), road: !!r, left: work.at ? far(work.at) : null }, near: all.filter((q) => q.kind !== 'main').map((q) => Math.round(far(q.at))).sort((a, b) => a - b).slice(0, 3),
    after: men.filter((m) => m.awake).length, men: men.slice(0, 1).map((m) => ({ ...xyz(m.pos), d: far(m.pos), name: m.name, level: m.level }))[0] ?? null };
});
const use = async (w) => (await w.is()).use;
/** the bag: whatever is better goes on, as the game itself tells him. Gives how many */
const dresses = (w) => w.p.evaluate(() => { const { mmo, visit } = window.one; let n = 0; for (let i = 0; i < 9; i++) { const t = mmo.bag?.find((x) => x.better > 0 && (x.wear || x.id)); if (!t) break; if (!(t.wear?.() ?? mmo.wear?.(t.id))) break; n++; } return { n, bag: visit.gear.bag.length, worn: Object.entries(visit.gear.worn).map(([k, i]) => `${k} ${i.grade}/${i.level}`).join(', ') }; }).catch((e) => ({ n: 0, bag: String(e).slice(0, 80) }));

const life = (level) => {
  const where = LIVES[level]; let t = null, turn = 0, quietly = null; const tried = new Map();
  const book = { paid: [], falls: [], hung: [], none: [], fights: [], rests: 0, worn: 0, far: 0 };
  const starts = ['starts', 200, async (w) => {
    if (!(await w.open())) return; await w.p.evaluate(([level, gear]) => { const { visit } = window.one, { person } = visit.earner; Object.assign(person, { level, told: level, xp: 0, extra: 0, lent: { xp: 0, level: 1 }, coins: 150 }); visit.gear.worn = Object.fromEntries(Object.entries(gear).map(([k, base], i) => [k, { id: 9001 + i, base, grade: i < 2 ? 0 : 1, level: level - 1 }])); visit.keep(); }, [level, GEAR]);
    await w.wait(700); if (!(await w.open())) return; const v = await sees(w); w.check(`he is level ${level}, without a mission`, v.level === level, JSON.stringify({ level: v.level, xp: v.xp })); await w.arrives(`${where[0]}/stop`); await w.wait(1500);
  }];
  const plays = (n) => [`plays ${n}`, 285, async (w) => {
    const end = Date.now() + 268_000; let v = await sees(w); t ??= { since: Date.now(), level: v.level, xp: v.xp, coins: v.coins, begun: Date.now() }; let still = Date.now(), was = v, taken = null, looked = 0, idle = 0;
    const paid = (now) => { if (now.done > was.done) { const secs = Math.round((Date.now() - t.since) / 1000); book.paid.push({ id: taken ?? '?', kind: JOBS.get(taken)?.kind ?? '?', secs, xp: now.xp - t.xp }); w.say(`   PAID ${taken} (${JOBS.get(taken)?.kind}) after ${secs} s, ${now.xp - t.xp} XP and ${now.coins - t.coins} coins with all he beat`); Object.assign(t, { since: Date.now(), xp: now.xp, coins: now.coins }); quietly = null; } if (now.level > was.level) w.say(`   LEVEL ${now.level} after ${Math.round((Date.now() - t.begun) / 1000)} s`); };
    while (Date.now() < end) {
      v = await sees(w); if (!v) { await w.wait(300); continue; } paid(v); if (v.done > was.done) { const d = await dresses(w); book.worn += d.n; w.say(`   ${d.n ? `puts on ${d.n}, ` : ''}wears ${d.worn}`); } was = { ...v }; if (v.work && v.work.id !== 'board') taken = v.work.id;
      if (v.down) { book.falls.push(`${taken} in ${v.area}`); w.say(`   HE FALLS: ${taken}, ${v.area}, ${v.men?.name ?? 'nobody near'} level ${v.men?.level ?? ''}`); await w.until(async () => !(await sees(w))?.down, 30); await w.wait(1500); continue; }
      if (v.talk) { await w.key('KeyE'); await w.wait(500); continue; }
      if (v.after) { const r = await w.e.fight(45); book.fights.push(r); w.say(`   a fight: ${r.won ? 'won' : r.down ? 'down' : 'neither'} in ${r.secs} s, lowest ${Math.round(100 * r.low / r.max)} %, ${r.blows} blows, ${r.answers} answers, ${r.missed} missed ${JSON.stringify(r.by)}`); if (!r.won && !r.down && !r.blows && v.men) await w.e.walk(v.men.x, v.men.z, 1.5, 4); still = Date.now(); continue; }
      if (v.hp < .5) { const from = Date.now(); await w.until(async () => { const q = await sees(w); return q.hp > .85 || q.after; }, 40); book.rests += (Date.now() - from) / 1000; still = Date.now(); continue; }
      const { work } = v;
      if (!work?.at) { // (nothing on the arrow: he waits a moment, and then goes to the next district)
        idle++; if (idle < 6) { await w.wait(1200); continue; } idle = 0; const says = work ? `${work.name}: ${work.lines}` : 'no work named'; book.none.push(`${v.area}: ${says}`); turn++; const to = where[turn % where.length]; w.say(`   NOTHING ON THE ARROW in ${v.area} (${says}), other things ${v.near.join(', ') || 'none'} m off: he travels to ${to}`); await w.arrives(`${to}/stop`); await w.wait(1500); still = Date.now(); continue;
      } idle = 0;
      if (Math.min(work.left, ...v.near) > 200) book.far++;
      const near = Math.hypot(work.at.x - v.x, work.at.z - v.z) < 2.6 && Math.abs(work.at.y - v.y) < 2, word = await use(w);
      if (work.id === 'board' && word === 'Look for work') {
        await w.key('KeyE'); await w.wait(900); const names = await w.p.evaluate(() => [...document.querySelectorAll('button, [role=button]')].filter((b) => b.getBoundingClientRect().width).map((b) => b.textContent.trim())), here = [...JOBS.values()].filter((j) => names.some((n) => n.startsWith(j.name))), pick = here.sort((a, b) => (tried.get(a.id) ?? 0) - (tried.get(b.id) ?? 0) || Math.random() - .5)[0];
        w.say(`   the board: ${names.filter((n) => here.some((j) => n.startsWith(j.name))).join(' | ').slice(0, 420)}`); if (pick) { tried.set(pick.id, (tried.get(pick.id) ?? 0) + 1); await w.press(pick.name); await w.wait(900); } else { await w.press('Not now'); await w.wait(600); if (++looked > 2) { looked = 0; book.none.push(`${v.area}: an empty board`); turn++; await w.arrives(`${where[turn % where.length]}/stop`); } } still = Date.now(); continue;
      }
      const words = JOBS.get(work.id)?.words ?? []; if (word && (words.includes(word) || (near && !['Look for work', 'Travel', 'Talk', 'Sit down'].some((x) => word.startsWith(x))))) { await w.key('KeyE'); await w.wait(700); still = Math.max(still, Date.now() - 9000); if (near) continue; }
      if (near || (v.men && v.men.d < 9 && JOBS.get(work.id)?.kind === 'fight')) { // (he is there: the men of it, if they haven't seen him yet, or he looks round)
        if (v.men) { await w.e.walk(v.men.x, v.men.z, 1.4, 4, { until: async () => (await sees(w))?.after > 0 }); await w.key('KeyC'); } else await w.wait(900);
      } else await w.e.walk(work.lead.x, work.lead.z, .5, 5, { flat: true, until: async () => { const q = await sees(w); return !q || q.after > 0 || q.down || q.done !== v.done || !q.work?.at || Math.hypot(q.work.lead.x - work.lead.x, q.work.lead.z - work.lead.z, q.work.lead.y - work.lead.y) > .7; } });
      const now = await sees(w); if (Math.hypot(now.x - v.x, now.y - v.y, now.z - v.z) > 1.2) still = Date.now(); else if (Date.now() - still > 15_000) { const name = `${work.id} at ${now.x.toFixed(1)}, ${now.y.toFixed(1)}, ${now.z.toFixed(1)}, the arrow at ${work.lead.x.toFixed(1)}, ${work.lead.y.toFixed(1)}, ${work.lead.z.toFixed(1)}, ${work.left.toFixed(0)} m, "${work.lines}", key: ${await use(w) ?? 'none'}`; book.hung.push(name); w.say(`   HE HANGS: ${name}`); const { x, y, z } = near ? work.at : work.lead; await w.put([x + (near ? 1.2 : 0), y + .1, z], 0, 1200); still = Date.now(); }
    }
    const mins = (Date.now() - t.begun) / 60_000, sum = await sees(w), told = await w.p.evaluate(() => { const { earner } = window.one.visit; return earner.share; }); w.say(`   SO FAR ${mins.toFixed(1)} min: level ${t.level} to ${sum.level} and ${Math.round(told * 100)} %, ${book.paid.length} paid, ${book.falls.length} falls, ${book.hung.length} times hung, ${book.none.length} times nothing, rested ${Math.round(book.rests)} s, put on ${book.worn}, ${sum.coins} coins, ${book.far} looks with nothing within 200 m`);
  }];
  return [starts, plays(1), plays(2), plays(3), ['the book', 60, async (w) => { for (const p of book.paid) w.say(`   ${p.id} ${p.kind} ${p.secs} s ${p.xp} XP`); for (const k of ['falls', 'hung', 'none']) for (const x of book[k]) w.say(`   ${k}: ${x}`); w.check('he was paid for some work', book.paid.length > 0, `${book.paid.length}`); }]];
};
export default Object.keys(LIVES).flatMap((l) => life(Number(l)).map(([, secs, run], i) => [`l${l}${['', 'a', 'b', 'c', 'd'][i]}`, secs, run]));
