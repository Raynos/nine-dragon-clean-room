// One Tap in The Well (src/districts/the-well/event.ts), by keys: the queues stand there, he turns the water on and holds the gang off with its padlock until
// the street makes peace by itself. He is paid, travels away and back to a red tap, and opens the page again. Then, with the event made new by script: the
// padlock shuts, he breaks it and beats who comes; and once he walks past. The pictures' times at its beginning stand in the log.
export const save = 'after-mission-6', as = { level: 5, coins: 300 }, url = '?city=city&events=all', brings = ['src/districts/the-well/event.ts', 'src/zone/big.ts', 'src/zone/people.ts'];
const Y = 211.05, RAD = Math.PI / 180, on = (deg, r) => [2 + Math.sin(deg * RAD) * r, 4 + Math.cos(deg * RAD) * r], at = (deg, r) => { const [x, z] = on(deg, r); return [x, Y, z]; };
const [TX, TZ] = on(-65.4, 36.2), TAP = on(-65.4, 37.35);

/** from now on window.__e knows how it goes; asked for again after every opening of the page */
const watches = (w) => w.p.evaluate(async ([ev, big, people]) => {
  const { OneTap } = await import(ev), { Big } = await import(big), { street } = await import(people), s = window.__e = { tap: null, big: null, street }, { tick } = Big.prototype;
  Big.prototype.tick = function ticks(dt) { if (this.staged instanceof OneTap) { s.big = this; s.tap = this.staged; } return tick.call(this, dt); };
}, ['src/districts/the-well/event.ts', 'src/zone/big.ts', 'src/zone/people.ts'].map((f) => w.brings[f]));
const now = (w) => w.p.evaluate(() => {
  const { tap: t, big: b, street } = window.__e, { game } = window.one, h = game.hero.pos, all = game.fight.foes.filter((f) => f.alive && !f.yielded), lock = t?.locks && game.fight.dens.of(t.locks.den)[0];
  return { on: !!b?.on, phase: t?.phase, filled: t?.filled ?? 0, stage: t?.stage, film: !!t?.film, been: b?.been ?? null, event: street.event, x: h.x, z: h.z, men: all.filter((f) => f.awake).length, lock: lock && { x: lock.pos.x, z: lock.pos.z, k: t.locks.k }, shows: t ? Object.entries(t.things).filter(([, g]) => g.visible).map(([n]) => n).join(' ') : '', who: t?.who().length ?? 0 };
});
const until = async (w, yes, secs) => { const end = Date.now() + secs * 1000; let s = await now(w); while (!yes(s) && Date.now() < end) { await w.wait(150); s = await now(w); } return s; };
/** by keys along the way the game's own men would take: a fight may end in a side yard, with a house between him and the tap */
const back = async (w, x, z) => { const way = await w.p.evaluate(([bx, by, bz]) => { const g = window.one.game; return g.fight.nav.path({ ...g.hero.pos }, { x: bx, y: by, z: bz })?.map((q) => [q.x, q.z]) ?? null; }, [x, Y, z]); for (const q of way?.length ? way : [[x, z]]) await w.e.walk(...q, 0.7, 4); };
/** who stands within 6 m of him, and what he does: somebody hurt him while nobody was awake */
const near = (w) => w.p.evaluate(() => { const g = window.one.game, h = g.hero.pos; return JSON.stringify(g.fight.foes.filter((f) => f.alive && Math.hypot(f.pos.x - h.x, f.pos.z - h.z) < 6).map((f) => [f.id, f.kind.id, f.awake ? 'awake' : 'asleep', f.yielded ? 'yields' : '', f.act?.id ?? f.act?.tell ?? '', +Math.hypot(f.pos.x - h.x, f.pos.z - h.z).toFixed(1)])); });
const text = (s) => JSON.stringify({ phase: s.phase, filled: +s.filled.toFixed(1), stage: s.stage, been: s.been, men: s.men, lock: s.lock?.k, who: s.who, shows: s.shows });
const sign = async (w, secs = 170) => { const s = await until(w, (q) => q.phase === 'sign' && q.who >= 10, secs); return w.check('the two queues stand there', s.phase === 'sign' && s.who >= 10 && s.event === 'one-tap', text(s)); };
/* (its things are made beforehand in the graphics card, and the software one of GitHub's machines takes a minute for what a real one does in three seconds) */
/** made new, as if it had never been: only the clock and the save's word are a script's */
const anew = async (w) => { await w.p.evaluate(() => { const { big } = window.__e; delete big.kept['one-tap']; big.wait = 0; }); return sign(w); };
const opens = async (w) => {
  await w.put(at(-54.5, 35.6), -Math.PI / 2, 600); await w.e.walk(...on(-60, 35.9), 0.6, 10); await w.e.walk(TX, TZ, 0.7, 10); await w.e.free(); const v = await w.until((q) => q.use, 4); if (!w.check('he walks to the tap, and can turn it on', v.use === 'Turn on the tap', w.text(v))) return false;
  await w.key('KeyE'); const s = await until(w, (q) => q.phase === 'runs', 4); return w.check('the water runs', s.phase === 'runs', text(s));
};
/** holds the tap until it is over; `idle`: he lets the man with the padlock be */
const holds = async (w, secs, idle = false) => {
  const end = Date.now() + secs * 1000; let s = await now(w), locks = 0;
  while (s.phase === 'runs' && Date.now() < end) {
    if (s.lock?.k && !idle) { locks++; if (Math.hypot(s.x - TAP[0], s.z - TAP[1]) > 2) await back(w, ...on(-65.4, 35.8)); await w.e.free(); const v = await w.is(); if (v.use === 'Pull him off the tap') await w.key('KeyE'); else w.say('   no button at the tap', w.text(v), await near(w)); await w.wait(200); }
    else if (s.men) await w.e.fight(3); else if (Math.hypot(s.x - TX, s.z - TZ) > 3) { await back(w, TX, TZ); await w.e.free(); } else await w.wait(200);
    s = await now(w);
  }
  w.say(`   ${locks} times at the man with the padlock`, text(s)); return s;
};

export default [
  ['arrive', 150, async (w) => { await w.arrives('the-well/stop'); await watches(w); }],
  ['sign', 190, (w) => sign(w)],
  ['won', 260, async (w) => {
    const was = await w.is(); if (!await opens(w)) return; let s = await holds(w, 200); if (!w.check('at the sixtieth can the street makes peace', s.phase === 'film' || s.phase === 'after', text(s))) return; w.check('and it has the lens', s.film, text(s));
    await until(w, (q) => q.phase === 'after', 15); const v = await w.until((q) => q.coins > was.coins, 5); w.check('he is paid', v.coins > was.coins && (v.xp > was.xp || v.level > was.level), `${was.coins} to ${v.coins} coins, xp ${was.xp} to ${v.xp}, level ${v.level}`);
    s = await until(w, (q) => q.filled >= 200, 60); w.check('the water runs on to the last can, and nobody fights', s.filled >= 200 && s.men === 0 && s.been?.how === 'won', text(s));
  }],
  ['away', 170, async (w) => { await until(w, (q) => q.men === 0, 20); await w.arrives('west-market/stop'); await w.arrives('the-well/stop'); const s = await until(w, (q) => q.stage === 'won', 20); w.check('back again: the tap is red, with a bench and an awning', s.stage === 'won' && ['red', 'bench', 'roof'].every((n) => s.shows.split(' ').includes(n)) && s.who === 2, text(s)); w.check('and it does not come again at once', !s.on, text(s)); }],
  ['again', 120, async (w) => { await w.put(at(-68, 35.9), 1.2, 4000); await w.again('near the red tap'); await watches(w); const s = await until(w, (q) => q.stage === 'won', 20); w.check('the page opened again: it is still red', s.stage === 'won', text(s)); }],
  ['lost', 400, async (w) => {
    await w.put(at(-1, 37), 0); if (!await anew(w) || !await opens(w)) return; let s = await holds(w, 120, true); s = await until(w, (q) => q.been, 5); if (!w.check('nobody stops him: the padlock is on', s.been?.how === 'lost' && s.shows.split(' ').includes('chain'), text(s))) return;
    await until(w, () => false, 9); await w.e.walk(TX, TZ, 0.7, 10); await w.e.free(); await w.p.keyboard.down('KeyE'); s = await until(w, (q) => !q.shows.split(' ').includes('chain'), 6); await w.p.keyboard.up('KeyE'); w.check('he breaks it', !s.shows.split(' ').includes('chain'), text(s));
    await until(w, (q) => q.men >= 1, 8); const r = await w.e.fight(60); w.say('   the two who come', JSON.stringify({ won: r.won, down: r.down, secs: r.secs })); s = await until(w, (q) => q.been?.how === 'won', 10); w.check('it is put right', s.been?.how === 'won', text(s));
  }],
  ['left', 300, async (w) => { await w.put(at(-1, 37), 0); await until(w, (q) => q.phase === 'rest', 60); if (!await anew(w)) return; await w.arrives('west-market/stop'); await w.arrives('the-well/stop'); const s = await until(w, (q) => q.stage === 'left', 20); w.check('walked past: the line of chalk is painted anew', s.been?.how === 'left' && s.shows.split(' ').includes('bold'), text(s)); }],
];
