// The Goddess Wants Duck, behind the temple on Dragon Gate Square, by keys and whole, once with each answer: the keeper, up over two cages into the net, to the door without a noise or with three,
// seven men in the net, Choi comes down or stays up; opened again in the middle of the fight, a week later, and too late.
// By script: the save, where he begins, and the story taken back for the next answer. In the climb the lens is turned to where he goes, as a mouse would.
export const save = 'after-mission-6', url = '?city=city&stories=all', as = { level: 5, coins: 100 };
const ID = 'the-goddess-wants-duck', Y = 250.05, NET = 256.7, KEEPS = [-4.4, 126.5];
const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, h = o.game.hero.pos, f = o.game.fight, r = (v) => +v.toFixed(1), t = document.querySelector('.talk-reply'), men = f.foes.filter((m) => m.alive && !m.yielded && m.den === id);
  return { at: [r(h.x), r(h.y), r(h.z)], step: q.save.on[id] ?? null, done: !!q.done(id), noise: q.chose(id, 'noise') ?? null, chose: q.chose(id, 'thief') ?? null, shown: [...o.game.extras].flatMap((e) => (e.shown ? [...e.shown] : [])).filter((x) => /choi|keeper-yee|good-coat|temple-|queue-|man-\d/.test(x)), talk: !!o.words.talking, asks: !!t && t.getBoundingClientRect().width > 0, line: o.words.line?.text ?? o.words.line ?? null, use: o.playing?.use?.()?.word ?? null, hp: Math.round(f.fighter.hp), men: men.length, fell: (o.visit.won.fallen['good-coat-seven'] ?? []).length, xp: o.visit.earner.total, coins: o.visit.earner.person.coins };
}, ID);
const said = (v) => JSON.stringify(v), until = async (w, yes, secs, does = null) => { let v = await now(w); for (let i = 0; i < secs * 5 && !yes(v); i++) { await does?.(v); await w.wait(200); v = await now(w); } return v; };
const hears = (w, yes, secs = 60) => { let n = 0; return until(w, yes, secs, async (v) => { if (v.talk && !v.asks && n++ % 4 === 3) await w.key('Enter', 60); }); };
const holds = async (w, key, secs) => { await w.p.keyboard.down(key); for (let i = 0; i < secs * 59; i++) await w.wait(17); await w.p.keyboard.up(key); };
/** the lens to that place; how far it is */
const turns = (w, x, z) => w.p.evaluate(([x, z]) => { const { hero: { pos }, cam } = window.one.game; cam.yaw = Math.atan2(x - pos.x, z - pos.z) + Math.PI; return Math.hypot(x - pos.x, z - pos.z); }, [x, z]);
/** goes there and no farther, without a step aside */
const steps = async (w, x, z, near = 0.25, secs = 6) => { let d = await turns(w, x, z), on = false; for (let i = 0; i < secs * 30 && d > near; i++) { if (!on) { on = true; await w.p.keyboard.down('KeyW'); } await w.wait(33); d = await turns(w, x, z); } if (on) await w.p.keyboard.up('KeyW'); await w.wait(100); return d < near + 0.3; };
/** a jump that way, the key let go once he is over it */
const jumps = async (w, x, z) => { await turns(w, x, z); await w.p.keyboard.down('Space'); let on = false; for (let i = 0; i < 60; i++) { const goes = (await turns(w, x, z)) > 0.35; if (goes !== on) { on = goes; await w.p.keyboard[on ? 'down' : 'up']('KeyW'); } if (i === 12) await w.p.keyboard.up('Space'); await w.wait(33); } if (on) await w.p.keyboard.up('KeyW'); await w.wait(300); };
/** from the lane behind the temple up to the way into the net */
const climbs = async (w) => {
  for (let n = 0; n < 4; n++) {
    let y = (await w.is()).y; if (y > NET - 0.4) return true;
    // (south of the houses: through the passage under them; on something half high: down from it)
    const at = await w.is(); if (at.z > 150.8 && y < 254) { if (y > 251) { await steps(w, 1, 161, 0.6, 8); await w.wait(900); } await w.e.walk(1, 158.6, 0.5, 8, { flat: true }); await w.e.walk(1, 148.6, 0.6, 12, { flat: true }); y = (await w.is()).y; }
    if (y < 251) { await w.e.walk(-8.7, 148.4, 0.3, 14, { flat: true }); await jumps(w, -8.7, 150.4); y = (await w.is()).y; w.say(`   the first cage: y ${y.toFixed(2)}`); if (y < 252) continue; }
    if (y < 254) { await jumps(w, -6.3, 150.3); y = (await w.is()).y; w.say(`   the second cage: y ${y.toFixed(2)}`); if (y < 254) continue; }
    await jumps(w, -3.4, 147); y = (await w.is()).y; w.say(`   the net: y ${y.toFixed(2)}`);
  }
  return (await w.is()).y > NET - 0.4;
};

let there = false;
const back = async (w, over = []) => {
  if (!there) { if (!(await w.arrives('dragon-gate/stop'))) return false; there = true; }
  await w.p.evaluate(([id, more]) => { const v = window.one.visit, s = v.quests.save; s.over = s.over.filter((x) => x.id !== id); for (const m of more) if (!v.quests.done(m)) s.over.push({ id: m, how: 'done' }); s.flags = s.flags.filter((f) => !f.startsWith(id)); for (const k of Object.keys(s.chose)) if (k.startsWith(`${id}.`)) delete s.chose[k]; delete s.on[id]; delete s.past[id]; delete v.won.fallen['good-coat-seven']; for (const [k, all] of Object.entries(v.won)) if (Array.isArray(all)) v.won[k] = all.filter((x) => x !== 'good-coat-seven'); }, [ID, over]);
  await w.put([-4.2, Y, 124.6], w.SOUTH, 2500); await w.p.evaluate(() => window.one.visit.keep()); return w.again(over.length ? 'too late' : 'before the temple');
};
/** he fights till the seven are down. Whoever falls through the net, or is beaten, climbs up again */
const fights = async (w, yes, most) => {
  let lost = 0, fell = 0; const end = w.left() - most;
  while (w.left() > Math.max(end, 60)) {
    const v = await now(w); if (yes(v)) return { v, lost, fell }; if (v.hp <= 0) { lost++; w.say(`   beaten, ${v.fell} of 7 down`); await until(w, (x) => x.hp > 0, 15); await w.wait(2500); continue; }
    if (v.at[1] < NET - 1) { fell++; w.say(`   below at ${v.at}, up again, ${v.fell} of 7 down`); if (fell > 14) break; if (v.at[0] > -7 && v.at[1] < 251 && v.at[2] < 150.8) await w.e.walk(-7.5, 147.6, 0.6, 12, { flat: true }); await climbs(w); continue; }
    const r = await w.e.fight(8, (s) => s.y < NET - 1); w.say(`   ${JSON.stringify({ blows: r.blows, answers: r.answers, low: r.low })} ${said(await now(w))}`);
  }
  return { v: await now(w), lost, fell };
};
const plays = (noise, key, what) => async (w) => {
  if (!(await back(w))) return; const was = await now(w); let v = await until(w, (q) => q.shown.includes('keeper-yee') && q.shown.includes('good-coat'), 30); w.check('the keeper is there, and the queue, and the men at its end', v.shown.includes('keeper-yee') && v.shown.includes('temple-old-woman') && v.shown.includes('good-coat'), said(v));
  await w.e.walk(...KEEPS, 0.5, 10, { flat: true }); v = await until(w, (q) => q.use === 'Talk', 8); if (!w.check('she can be spoken to', v.use === 'Talk', said(v))) return; await w.key('KeyE'); v = await hears(w, (q) => q.step === 'climb' && !q.talk); if (!w.check('she sends him up', v.step === 'climb', said(v))) return;
  await w.e.walk(-9, 131.5, 0.6, 12, { flat: true }); await w.e.walk(-8.7, 147.6, 0.6, 14, { flat: true }); if (!w.check('over the two cages into the net', await climbs(w), said(await now(w)))) return; v = await now(w); w.check('so far nobody has heard him', v.step === 'climb' && v.noise === null, said(v));
  if (noise === 'quiet') {
    for (const [x, z] of [[-1.1, 146.1], [0.8, 146.8], [2.9, 147.6], [4.1, 148.2], [5, 147.4]]) await steps(w, x, z); v = await now(w); if (!w.check('to the door without three noises', v.use === 'Look behind the door' && v.noise === null, said(v))) return;
    await w.key('KeyE'); v = await until(w, (q) => q.step === 'choi', 5); w.check('he has looked behind it', v.noise === 'quiet', said(v)); v = await hears(w, (q) => q.step === 'fight' && !q.talk, 60); if (!w.check('Choi says what he has done', v.step === 'fight', said(v))) return;
    v = await until(w, (q) => q.men > 0, 25); w.check('the good coat folds his coat, and they come', v.men > 0, said(v));
  } else {
    for (let i = 0; i < 6 && (await now(w)).noise === null; i++) { await steps(w, -2.4, 148.7); await w.wait(900); await steps(w, -2.5, 147.1); await w.wait(1200); }
    v = await until(w, (q) => q.men > 0, 25); if (!w.check('three noises, and they come at once', v.noise === 'heard' && v.step === 'fight' && v.men > 0, said(v))) return;
  }
  // two of them down: the page is closed and opened again, and those two stay down
  let f = await fights(w, (q) => q.fell >= 2 || q.step !== 'fight', 150); v = f.v; if (!w.check('the first two are beaten', v.fell >= 2, `beaten ${f.lost} times, fell ${f.fell} times, ${said(v)}`)) return;
  const had = v.fell; await w.p.evaluate(() => window.one.visit.keep()); await w.open(); await w.wait(3000); v = await now(w); w.say(`   opened again: he stands at ${v.at}`); w.check('opened again in the net, he stands on firm ground near it', v.hp > 0 && Math.hypot(v.at[0] - 1, v.at[2] - 146) < 20, said(v)); await climbs(w); v = await until(w, (q) => q.men > 0, 25); w.check('the page is opened again: whoever is beaten stays so, and the others come', v.step === 'fight' && v.fell >= had && v.men > 0, said(v));
  f = await fights(w, (q) => q.step !== 'fight', 300); v = f.v; if (!w.check('all seven are beaten', v.step !== 'fight', `beaten ${f.lost} times, fell ${f.fell} times, ${said(v)}`)) return;
  // the talk begins beside him
  v = await until(w, (q) => q.talk, 4); if (!v.talk) { if (v.at[1] < NET - 1) await climbs(w); await steps(w, 5, 148.1, 0.4); v = await until(w, (q) => q.talk || q.use === 'Talk', 5); if (!v.talk) await w.key('KeyE'); }
  v = await hears(w, (q) => q.asks, 70); if (noise === 'heard') w.say(`   he has told him first: ${said(v)}`); if (!w.check('Choi asks what is to be done', v.step === 'thief' && v.asks, said(v))) return;
  for (let i = 0; i < 3 && !v.chose; i++) { await w.wait(700); await holds(w, key, 1.8); v = await until(w, (q) => !!q.chose, 3); } if (!w.check(`his answer is kept: ${what}`, v.chose === what, said(v))) return;
  if (what === 'down') { v = await until(w, (q) => q.shown.includes('choi') && q.at[1] < 251, 25); w.check('they are down before the temple', v.at[1] < 251, said(v)); v = await hears(w, (q) => q.done, 60); }
  else {
    v = await until(w, (q) => q.step === 'keeper' && !q.talk, 15); if (!w.check('he is to tell the keeper', v.step === 'keeper', said(v))) return;
    await steps(w, -3.4, 147, 0.4, 8); await steps(w, -5.6, 147, 0.4, 4); v = await until(w, (q) => q.at[1] < 251, 12); w.check('down again, alive', v.at[1] < 251 && v.hp > 0, said(v)); await w.e.walk(-9, 146, 0.6, 10, { flat: true }); await w.e.walk(-9, 131.5, 0.6, 14, { flat: true }); await w.e.walk(...KEEPS, 0.5, 12, { flat: true });
    v = await until(w, (q) => q.use === 'Talk' || q.talk, 8); if (!w.check('she waits below', v.use === 'Talk' || v.talk, said(v))) return; if (!v.talk) await w.key('KeyE'); v = await hears(w, (q) => q.done, 40);
  }
  if (!w.check('it is over', v.done, said(v))) return; await w.wait(7000); v = await now(w); w.check('it is paid', v.xp > was.xp && v.coins > was.coins, `${v.xp - was.xp} xp, ${v.coins - was.coins} coins`); w.check('and the soft shoes are his', await w.p.evaluate(() => window.one.visit.gear.rewards.includes('soft-shoes')));
  await w.put([-4.2, Y, 124.6], w.SOUTH, 2500); await w.p.evaluate(() => window.one.visit.keep()); await w.again('a week later'); v = await until(w, (q) => q.shown.includes('choi'), 25);
  const y = await w.p.evaluate(() => { for (const e of window.one.game.extras) { const c = e.all?.get?.('choi'); if (c) return c.pos.y; } return null; }); w.check(what === 'down' ? 'Choi sits below before the temple' : 'Choi is still up in the net', v.shown.includes('choi') && v.shown.includes('keeper-yee') && y !== null && (what === 'down' ? y < 251 : y > 256), `y ${y}, ${said(v)}`);
  const solid = await w.p.evaluate(() => window.one.visit.streets.at('net-temple')); w.check(what === 'down' ? 'the net is down' : 'the net is mended, with lanterns', solid.includes(what === 'down' ? 'net-down' : 'net-mended'), said(solid));
  if (what === 'up') { await w.e.walk(-9, 131.5, 0.6, 12, { flat: true }); await w.e.walk(-8.7, 147.6, 0.6, 14, { flat: true }); w.check('and it still bears him', await climbs(w), said(await now(w))); }
};
/** mission 18 is over, and nobody has asked who she is */
const late = async (w) => { if (!(await back(w, Array.from({ length: 18 }, (_, i) => `m${i + 1}`)))) return; const v = await until(w, () => false, 8), at = await w.p.evaluate(() => window.one.visit.streets.at('net-temple')); w.check('too late: the red box stands there, the net is gone, and nobody asks him anything', at.includes('red-box') && !v.shown.includes('choi') && v.use !== 'Talk', `${said(at)} ${said(v)}`); };
export default [['down', 760, plays('quiet', 'Digit1', 'down')], ['up', 760, plays('heard', 'Digit2', 'up')], ['late', 120, late]];
