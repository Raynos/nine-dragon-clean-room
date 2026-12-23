// Three Bows, by keys and whole, once with each answer: up from the street door, the talk, the squad on the stair, the door or the count, what came of it, and
// down again. The missions before it are marked as done in the page, because nobody can play to the tenth yet.
export const save = 'after-mission-6', url = '?city=city&stories=all', as = { level: 9 };
const ID = 'three-bows', STREET = [-17.5, 250.1, 125.7], UP = 268.5;
const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, h = o.game.hero.pos, f = o.game.fight, r = (v) => +v.toFixed(1), men = f.foes.filter((m) => m.alive && !m.yielded), sit = f.foes.filter((m) => m.alive && m.yielded).length;
  return { at: [r(h.x), r(h.y), r(h.z)], step: q.save.on[id] ?? null, done: !!q.done(id), chose: q.chose(id, 'door') ?? null, shown: [...o.game.extras].flatMap((e) => (e.shown ? [...e.shown] : [])), talk: !!o.words.talking, line: o.words.line ?? null, use: o.playing?.use?.()?.word ?? null, asks: o.playing?.prompt?.text ?? null, hp: Math.round(f.fighter.hp), men: men.length, sit, low: men.length ? r(Math.min(...men.map((m) => m.pos.y))) : null, xp: o.visit.earner.total, coins: o.visit.earner.person.coins };
}, ID);
const said = (v) => JSON.stringify({ ...v, shown: v.shown.length }), until = async (w, yes, secs) => { let v = await now(w); for (let i = 0; i < secs * 4 && !yes(v); i++) { await w.wait(250); v = await now(w); } return v; };
const listens = async (w) => { for (let i = 0; i < 40 && (await now(w)).talk; i++) { await w.key('Enter'); await w.wait(400); } };

const plays = (what) => async (w) => {
  if ((await w.is()).x === undefined && !(await w.open())) return;
  await w.p.evaluate((id) => { const { quests: q } = window.one.visit; for (const m of ['m5', 'm6', 'm7', 'm8', 'm9']) if (!q.done(m)) q.save.over.push({ id: m, how: 'done' }); q.save.over = q.save.over.filter((x) => x.id !== id); for (const k of Object.keys(q.save.chose)) if (k.startsWith(`${id}.`)) delete q.save.chose[k]; delete q.save.on[id]; delete q.save.past[id]; }, ID);
  await w.put(STREET, w.WEST, 1500); let v = await until(w, (x) => x.use === 'Go up', 40); if (!w.check('the street door can be gone in at', v.use === 'Go up', said(v))) return; const was = v;
  await w.key('KeyE'); v = await until(w, (x) => x.at[1] > UP - 0.5 && x.shown.includes('brides-mother'), 12); if (!w.check('he stands on the landing, and she before the door', v.at[1] > UP - 0.5 && v.shown.includes('brides-mother'), said(v))) return; await w.wait(1200);
  await w.e.walk(1.9, 109.3, 0.5, 8); v = await until(w, (x) => x.use === 'Talk', 4); if (!w.check('she can be spoken to', v.use === 'Talk', said(v))) return;
  await w.key('KeyE'); await w.wait(1500); w.check('she speaks', (await now(w)).talk); await listens(w); v = await until(w, (x) => x.step === 'door', 6); if (!w.check('the door is his to hold', v.step === 'door', said(v))) return;
  v = await until(w, (x) => x.men > 0, 25); w.check('they come up the stair', v.men > 0 && v.low < UP + 0.3, said(v)); v = await until(w, (x) => !x.shown.includes('brides-mother'), 4); w.check('she has gone in', !v.shown.includes('brides-mother'), said(v));
  if (what === 'open') {
    let opened = false; for (let i = 0; i < 6 && !opened; i++) { const r = await w.e.fight(3, () => false); if (r.down) w.say('   he was beaten'); await w.e.walk(1, 107.5, 0.5, 5, { flat: true }); v = await until(w, (x) => !!x.asks, 2); w.say('   at the door:', said(v)); if (!v.asks) continue; await w.p.keyboard.down('KeyE'); for (let k = 0; k < 30 && !opened; k++) { await w.wait(100); const x = await now(w); opened = x.men === 0 && x.shown.includes('bride'); } await w.p.keyboard.up('KeyE'); }
    w.check('he opens it by holding the key', opened, said(await now(w)));
  } else {
    let lost = 0; for (let i = 0; i < 12; i++) { const r = await w.e.fight(8, () => false); if (r.down) lost++; v = await now(w); w.say(`   ${(i + 1) * 8} s:`, JSON.stringify({ blows: r.blows, answers: r.answers, low: r.low }), said(v)); if (v.done || v.shown.includes('bride')) break; if (r.down) await w.wait(6000); }
    w.check('he holds the landing until the bows are called', v.done || v.shown.includes('bride'), `lost ${lost} times, ${said(v)}`);
  }
  v = await until(w, (x) => x.done, 40); w.check(`it is over, and his answer is kept: ${what}`, v.done && v.chose === what, said(v)); w.check('the two of them are there, and he who came for him', v.shown.includes('bride') && v.shown.includes('sergeant'), v.shown.join(', ')); w.check('nobody strikes any more', v.men === 0, said(v));
  await w.wait(22_000); v = await now(w); w.check('it is paid', v.xp > was.xp && v.coins > was.coins, `${v.xp - was.xp} xp, ${v.coins - was.coins} coins`);
  await w.e.walk(1, 116.2, 0.5, 14, { flat: true }); v = await until(w, (x) => x.use === 'Go down', 4); if (!w.check('he can go down', v.use === 'Go down', said(v))) return; await w.key('KeyE'); v = await until(w, (x) => x.at[1] < 251, 10); await w.wait(1000); v = await now(w); w.check('he stands in the street again, and nobody of the squad is left over it', v.at[1] < 251 && v.men + v.sit === 0, said(v));
  await w.key('KeyE'); v = await until(w, (x) => x.at[1] > UP - 0.5, 10); await w.wait(1500); v = await now(w); w.check('up there is nobody any more', v.at[1] > UP - 0.5 && !v.shown.includes('bride') && !v.shown.includes('brides-mother'), said(v));
};
export default [['the door opened', 200, plays('open')], ['the door kept', 260, plays('shut')]];
