// The Windows Still Dark, its first part, by real keys: he comes along the street, three men have the meter reader over the rail, and then the old man shows his columns. It rests until mission 9.
export const save = 'after-mission-2', url = '?city=city', as = { level: 3 };
const ID = 'the-windows-still-dark', FROM = [-207.5, 250.2, 99.9], RAIL = [-207.7, 112.3], HIM = [-208.7, 112.4];
const now = (w) => w.p.evaluate((id) => { const o = window.one, q = o.visit.quests, h = o.game.hero.pos, r = (v) => +v.toFixed(1); return { at: [r(h.x), r(h.y), r(h.z)], step: q.save.on[id] ?? null, talk: !!o.words.talking, use: o.playing?.use?.()?.word ?? null, shown: [...o.game.extras].flatMap((e) => (e.shown ? [...e.shown] : [])), men: o.game.fight.foes.filter((m) => m.alive && !m.yielded && m.den === id).length, awake: o.game.fight.foes.filter((m) => m.alive && m.awake && m.den === id).length, hp: Math.round(o.game.fight.fighter.hp), xp: o.visit.earner.total, coins: o.visit.earner.person.coins }; }, ID);
const said = (v) => JSON.stringify({ ...v, shown: v.shown.length }), until = async (w, yes, secs) => { let v = await now(w); for (let i = 0; i < secs * 4 && !yes(v); i++) { await w.wait(250); v = await now(w); } return v; };
const listens = async (w) => { for (let i = 0; i < 60 && (await now(w)).talk; i++) { await w.key('Enter'); await w.wait(400); } };

export default [
  ['rail', 260, async (w) => {
    if (!(await w.arrives('west-market/stop'))) return; await w.put(FROM, w.SOUTH, 3000); let v = await until(w, (x) => x.shown.includes('mr-chiu'), 40); if (!w.check('they have him there', v.shown.includes('mr-chiu'), said(v))) return; const was = v;
    await w.e.walk(...RAIL, 5.5, 12, { flat: true, until: async () => (await now(w)).step === 'rail' }); v = await until(w, (x) => x.step === 'rail', 6); if (!w.check('it begins as he comes near', v.step === 'rail', said(v))) return;
    let lost = 0; for (let i = 0; i < 16 && (v = await now(w)).step === 'rail'; i++) { /* (they turn on him from 3 m) */ await w.e.walk(...RAIL, 2, 6, { flat: true, until: async () => (await now(w)).awake > 0 }); const r = await w.e.fight(10, () => false); if (r.down) lost++; w.say(`   ${(i + 1) * 10} s:`, JSON.stringify({ blows: r.blows, low: r.low, down: r.down }), said(await now(w))); if (r.down) { await w.wait(6000); await w.e.walk(...RAIL, 4, 12, { flat: true }); } await listens(w); await w.wait(600); }
    /* (he may have shown them already, while the last blow was still being told) */ const past = (x) => x.step === 'columns' || x.step === 'book'; v = await until(w, past, 20); if (!w.check('they are beaten', past(v), `lost ${lost} times, ${said(v)}`)) return; await listens(w);
    await w.e.walk(...HIM, 1.2, 8, { flat: true }); v = await until(w, (x) => x.use === 'Talk' || x.talk || x.step === 'book', 10); if (v.use === 'Talk') await w.key('KeyE'); await w.wait(1500); await listens(w); v = await until(w, (x) => x.step === 'book' && !x.talk, 20); if (!w.check('he has shown his columns', v.step === 'book', said(v))) return;
    await w.wait(2500); v = await now(w); w.check('the first part is paid', v.xp > was.xp && v.coins > was.coins, `${v.xp - was.xp} xp, ${v.coins - was.coins} coins`);
  }],
];
