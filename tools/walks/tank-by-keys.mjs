// The Man in the Tank, its first part, by real keys: the kettle, two hooks up to the roof over the gate, the lid, the shoe, and the three guards in the water. Then it rests until mission 7.
export const save = 'after-mission-2', url = '?city=city', as = { level: 3 };
const ID = 'the-man-in-the-tank', C = [-168.4, 269.42, -15.2], KETTLE = [-168.8, 3.9], ROUND = [[-184.4, -2], [-184.4, -13], [-181, -14]], LEDGE = [-175.8, 258.35, -13.5], IRON = [-174.6, 270.75, -11.5];
const now = (w) => w.p.evaluate((id) => { const o = window.one, q = o.visit.quests, h = o.game.hero.pos, r = (v) => +v.toFixed(1); return { at: [r(h.x), r(h.y), r(h.z)], step: q.save.on[id] ?? null, talk: !!o.words.talking, use: o.playing?.use?.()?.word ?? o.playing?.prompt?.text ?? null, shown: [...o.game.extras].flatMap((e) => (e.shown ? [...e.shown] : [])), men: o.game.fight.foes.filter((m) => m.alive && !m.yielded && m.den === id).length, hp: Math.round(o.game.fight.fighter.hp), xp: o.visit.earner.total, coins: o.visit.earner.person.coins }; }, ID);
const said = (v) => JSON.stringify({ ...v, shown: v.shown.length }), until = async (w, yes, secs) => { let v = await now(w); for (let i = 0; i < secs * 4 && !yes(v); i++) { await w.wait(250); v = await now(w); } return v; };
const listens = async (w) => { for (let i = 0; i < 40 && (await now(w)).talk; i++) { await w.key('Enter'); await w.wait(400); } };
const looks = (w, [x, y, z]) => w.p.evaluate(([a, up, b]) => { const { hero, cam } = window.one.game, dx = a - hero.pos.x, dz = b - hero.pos.z; cam.yaw = Math.atan2(dx, dz) + Math.PI; cam.pitch = Math.atan2(up - hero.pos.y - 1.5, Math.hypot(dx, dz)); }, [x, y, z]);
/** his line, until he stands higher than `high`; three times at most */
const hooks = async (w, what, to, high) => { let v; for (let i = 0; i < 3; i++) { await looks(w, to); await w.wait(400); await w.key('KeyQ'); v = await until(w, (q) => q.at[1] > high, 4); if (v.at[1] > high) break; w.say('   not yet:', said(v)); } await w.wait(700); v = await now(w); return w.check(what, v.at[1] > high, said(v)); };

export default [
  ['kettle', 200, async (w) => {
    if (!(await w.arrives('kitchen-line/stop'))) return; await w.put([-168.6, 250.1, 1.2], w.SOUTH, 3000); let v = await until(w, (x) => x.shown.includes('kettle-woman'), 40); if (!w.check('she stands there with her kettle', v.shown.includes('kettle-woman'), said(v))) return;
    await w.e.walk(KETTLE[0], KETTLE[1] - 1.3, 0.5, 8); v = await until(w, (x) => x.use === 'Talk', 6); if (!w.check('she can be spoken to', v.use === 'Talk', said(v))) return; await w.key('KeyE'); await w.wait(1500); await listens(w); v = await until(w, (x) => x.step === 'tank', 8); w.check('the tank is his to open', v.step === 'tank', said(v));
  }],
  ['up', 150, async (w) => {
    for (const [x, z] of ROUND) await w.e.walk(x, z, 0.5, 14); if (!(await hooks(w, 'his line brings him to the ledge', LEDGE, 256))) return; if (!(await hooks(w, 'and to the roof', IRON, 268.5))) return;
  }],
  ['tank', 260, async (w) => {
    await w.e.walk(C[0] + 0.9, C[2] + 4.2, 0.5, 14); await w.e.walk(C[0] + 0.9, C[2] + 3.4, 0.4, 5); let v = await until(w, (x) => x.use === 'Lift', 6); if (!w.check('the lid can be lifted', v.use === 'Lift', said(v))) return; const was = v; await w.key('KeyE'); v = await until(w, (x) => x.step === 'page', 8); if (!w.check('it is open', v.step === 'page', said(v))) return;
    // (over the rim: he leaps at it, or takes the shoe from outside)
    for (let i = 0; i < 4 && (v = await now(w)).use !== 'Take the shoe'; i++) { await looks(w, C); await w.wait(200); await w.p.keyboard.down('KeyW'); await w.key('Space', 220); await w.wait(900); await w.p.keyboard.up('KeyW'); await w.wait(400); }
    if (!w.check('the shoe is within reach', v.use === 'Take the shoe', said(v))) return; await w.key('KeyE'); v = await until(w, (x) => x.men > 0, 12); w.check('guards drop into the water', v.men > 0, said(v));
    let lost = 0; for (let i = 0; i < 16 && (v = await now(w)).step === 'page'; i++) { const r = await w.e.fight(10, () => false); if (r.down) lost++; w.say(`   ${(i + 1) * 10} s:`, JSON.stringify({ blows: r.blows, low: r.low, down: r.down }), said(await now(w))); if (r.down) await w.wait(6000); await listens(w); await w.wait(600); }
    v = await until(w, (x) => x.step === 'line', 25); if (!w.check('they are beaten, and the stair stands on the roof', v.step === 'line', `lost ${lost} times, ${said(v)}`)) return; await w.wait(2000); v = await now(w); w.check('the first part is paid', v.xp > was.xp && v.coins > was.coins, `${v.xp - was.xp} xp, ${v.coins - was.coins} coins`);
  }],
];
