// The Wall, its second part, by keys: the noodle stall under the bricks, up to the flat, the clearing crew (lost once), the hand, the landing, and each of the two
// answers. By script: the save (mission 8 done, the first part behind him), and the story taken back for the second answer. All else is by the keys.
export const save = 'after-mission-6', as = { level: 9, coins: 600 }, url = '?city=city';
const ID = 'the-wall', MID = [-79.78, -73.03], T = (-8.3 * Math.PI) / 180;
/** along the gable and out from it, in the city's metres; and a place in the flat (src/districts/riverside/flat.ts) */
const G = (u, v) => [MID[0] + Math.cos(T) * u + Math.sin(T) * v, MID[1] - Math.sin(T) * u + Math.cos(T) * v], F = (x, z) => G(-x, -1.15 - 2.95 - z), YARD = 64, FLOOR = 73.8;
const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, h = o.game.hero.pos, r = document.querySelector('.talk-reply'), text = [...document.querySelectorAll('[class*=talk], [class*=caption]')].filter((x) => x.getBoundingClientRect().width).map((x) => x.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean)[0] ?? '';
  return { step: q.save.on[id] ?? null, done: q.done(id), chose: q.save.chose[`${id}.leung`] ?? null, talking: !!o.words?.talking, replies: !!r && r.getBoundingClientRect().width > 0, text: text.slice(0, 160), use: o.playing?.use?.()?.word ?? null, at: [h.x, h.y, h.z].map((v) => +v.toFixed(1)), hp: Math.round(o.game.fight.fighter.hp), men: o.game.fight.foes.filter((m) => m.alive && !m.yielded && Math.abs(m.pos.y - h.y) < 2 && Math.hypot(m.pos.x - h.x, m.pos.z - h.z) < 9).length, down: o.game.hero.dead, xp: o.visit.earner.total };
}, ID);
const short = (q) => JSON.stringify(q);
const till = async (w, yes, secs, does = null) => { const end = Date.now() + secs * 1000; let q = await now(w), said = ''; while (!yes(q) && Date.now() < end) { if (q.text && q.text !== said) { said = q.text; w.say('   ', said); } await does?.(q); await w.wait(120); q = await now(w); } return q; };
const talks = async (w, what, yes, answer = null) => {
  let pressed = 0; const q = await till(w, yes, 60, async (s) => {
    if (s.replies && answer) { await w.wait(500); await w.p.keyboard.down(`Digit${answer}`); for (let i = 0; i < 82; i++) await w.wait(17); await w.p.keyboard.up(`Digit${answer}`); await w.wait(300); return; }
    if (s.use === 'Talk' && !s.talking && Date.now() - pressed > 1500) { pressed = Date.now(); await w.key('KeyE', 70); return; }
    if (s.talking && !s.replies && Date.now() - pressed > 1100) { pressed = Date.now(); await w.key('KeyE', 60); }
  }); return w.check(what, yes(q), short(q));
};
const goes = async (w, what, [x, z], near = 0.5, secs = 12) => { const r = await w.e.walk(x, z, near, secs, { flat: true }); return w.check(what, r.d < near + 0.5, `${r.d.toFixed(1)} m off, ${r.took.toFixed(1)} s`); };
const use = async (w, word, secs = 6) => { const q = await till(w, (s) => s.use === word, secs); if (!w.check(`"${word}" is offered`, q.use === word, short(q))) return false; await w.key('KeyE', 70); await w.wait(1800); return true; };
/** by script: missions 7 and 8 are done, and he is at that step */
const ready = (w, step) => w.p.evaluate(([id, step]) => {
  const s = window.one.visit.quests.save; for (const m of ['m7', 'm8']) if (!s.over.some((q) => q.id === m)) s.over.push({ id: m, how: 'done' }); s.over = s.over.filter((q) => q.id !== id && q.id !== 'm9'); delete s.chose[`${id}.leung`]; s.on[id] = step; const all = ['wire', 'bricks', 'ming', 'flat', 'crew', 'arm']; s.past[id] = all.slice(0, all.indexOf(step));
}, [ID, step]);
const up = async (w) => { await w.put([...G(2.3, 3.2).slice(0, 1), YARD + 0.05, G(2.3, 3.2)[1]], T + Math.PI, 2500); await goes(w, 'to the stair', G(2.3, 1.4), 0.4); if (!(await use(w, 'Go up'))) return false; const q = await now(w); return w.check('he is up on the landing', Math.abs(q.at[1] - FLOOR) < 0.4, short(q)); };
const pic = (w, name) => w.shot?.(name);

const answers = (option, n) => async (w) => {
  await goes(w, 'out to her on the landing', F(0.62, 2.2), 0.4); await talks(w, `she has his answer: ${option}`, (q) => q.chose === option && !q.talking, n);
  if (option === 'told') {
    let q = await till(w, (s) => s.done, 10); w.check('it is done, and paid', q.done, short(q)); await goes(w, 'back into the room', F(0.3, 0.4), 0.4); for (const s of [5, 4, 4]) { await w.wait(s * 1000); await pic(w, `told ${s}`); }
    q = await till(w, (s) => /stove/i.test(s.text), 12); w.check('he comes out, and asks after the stove', /stove/i.test(q.text), short(q)); await pic(w, 'he has come out');
  } else {
    await goes(w, 'in, to the table', F(-0.2, -0.4), 0.4); await talks(w, 'what she says to the wall', (q) => q.done); await pic(w, 'the bowl is gone'); const q = await now(w); w.check('it is done, and paid', q.done && q.chose === option, short(q));
  }
  await goes(w, 'to the stair', F(0.3, 1), 0.4); await goes(w, 'and over the landing', F(-0.35, 2.4), 0.4); if (!(await use(w, 'Go down'))) return; const q = await now(w); w.check('he is in the yard again', Math.abs(q.at[1] - YARD) < 0.6, short(q));
  await goes(w, 'a few steps away', G(1, 4), 0.5); await goes(w, 'and back to the stair', G(2.3, 1.4), 0.4); if (!(await use(w, 'Go up'))) return; await goes(w, 'up there again', F(0.3, 0.6), 0.5); await w.wait(1500); await pic(w, `later, ${option}`); w.check('and nothing begins anew', (await now(w)).step === null);
};
const crew = (lose) => async (w) => {
  await pic(w, 'from the landing'); await goes(w, 'in at the open door', F(0.42, 1.2), 0.4); let q = await till(w, (s) => s.men > 0, 5); w.check('four men are in it', q.men === 4, short(q)); await w.wait(500); await pic(w, 'the crew'); w.say('   it says:', q.text);
  if (lose) { /* (he does nothing) */ q = await till(w, (s) => s.down || s.at[1] < 70, 90); w.check('whoever stands still is beaten', q.down || q.at[1] < 70, short(q)); q = await till(w, (s) => !s.down && s.hp > 50 && s.at[1] < 70, 30); await w.wait(1500); q = await now(w); w.check('and gets up outside, with the story where it was', q.at[1] < 73 && q.step === 'crew' && q.men === 0, short(q)); return; }
  for (let i = 0; i < 4 && (q = await now(w)).men > 0; i++) { const r = await w.e.fight(60); w.say('   a fight', JSON.stringify({ won: r.won, down: r.down, secs: r.secs, blows: r.blows, low: r.low, max: r.max })); await w.wait(600); if (r.down) return; }
  await goes(w, 'before the table', F(-0.4, -0.7), 0.5); q = await till(w, (s) => s.step === 'arm', 14); await w.put([F(-0.55, -0.6)[0], FLOOR + 0.05, F(-0.55, -0.6)[1]], T - 0.4, 300); await w.wait(700); await pic(w, 'the hand'); w.check('it is quiet, and the hand is there', q.step === 'arm', short(q)); await talks(w, 'she has asked him', (s) => s.step === 'leung' && !s.talking); await w.wait(600); await pic(w, 'she goes out');
};

/** what the story leaves elsewhere. By script: so many missions are over, and what he said to her; and he is put there. Her door (src/one/stories/station-road-north/her-yellow-door.ts) */
const DOOR = [121.21, -82.36];
const leaves = async (w, n, chose, at, facing, what) => {
  if (!(await w.p.evaluate(() => !!window.one)) && !(await w.open())) return false;
  await w.p.evaluate(([id, n, chose]) => { const v = window.one.visit, s = v.quests.save; delete s.on[id]; s.over = s.over.filter((q) => q.id !== id && !/^m\d+$/.test(q.id)); for (let i = 1; i <= n; i++) s.over.push({ id: `m${i}`, how: 'done' }); if (chose) { s.over.push({ id, how: 'done' }); s.chose[`${id}.leung`] = chose; } else delete s.chose[`${id}.leung`]; }, [ID, n, chose]);
  await w.put(at, facing, 1500); await w.again(what); return true;
};
/** all that is said in so many seconds */
const hears = async (w, secs) => { let all = ''; await till(w, () => false, secs, (q) => { if (q.text && !all.includes(q.text)) all += ` ${q.text}`; }); return all.trim(); };

export default [
  ['stall', 120, async (w) => {
    if (!(await w.open())) return; await ready(w, 'ming'); await w.again('mission 8 is done'); await w.put([G(1, 8)[0], YARD + 0.05, G(1, 8)[1]], T + Math.PI, 2500); await pic(w, 'the stall'); let q = await till(w, (s) => /noodles/i.test(s.text), 8); w.check('he shouts it over the yard', /noodles/i.test(q.text), short(q));
    await goes(w, 'to the cart', G(0.8, 2.9), 0.5); await talks(w, 'who he is', (s) => s.step === 'flat' && !s.talking); await goes(w, 'to the stair', G(2.3, 1.4), 0.4); if (!(await use(w, 'Go up'))) return; q = await now(w); w.check('he is up on the landing', Math.abs(q.at[1] - FLOOR) < 0.4 && q.step === 'crew', short(q));
  }],
  ['lost', 200, crew(true)],
  ['crew', 200, async (w) => { if (!(await up(w))) return; await crew(false)(w); }],
  ['told', 170, answers('told', 1)],
  ['anew', 100, async (w) => { await ready(w, 'arm'); /* (no spot is kept on a room's floor: he comes back before its door) */ await w.again('before she shows him', [G(2.3, 1.4)[0], YARD, G(2.3, 1.4)[1]]); if (!(await up(w))) return; await goes(w, 'in at the open door', F(0.42, 0.6), 0.5); await talks(w, 'she has asked him', (s) => s.step === 'leung' && !s.talking); }],
  ['kept', 170, answers('kept', 2)],
  ['door', 100, async (w) => {
    if (!(await leaves(w, 9, 'told', [117.99, 250.2, -81.19], 1.8, 'before her yellow door'))) return; await w.put([117.99, 250.2, -81.19], 1.8, 200); await pic(w, 'the yellow door'); const said = await hears(w, 9); /* (she may have asked before the page was uncovered) */ w.check('she has asked, and he says no', /\bNo\b/.test(said), said); await w.wait(4500); await pic(w, 'the door is shut');
    await w.again('she has shut it'); await w.put([117.99, 250.2, -81.19], 1.8, 1500); await pic(w, 'still shut'); const more = await hears(w, 6); w.check('and it stays shut, and nobody speaks', !/where I was/i.test(more), more); await w.e.walk(...DOOR, 0.3, 3, { flat: true }); const { at: [x, , z] } = await now(w); w.check('nobody goes through it', Math.hypot(x - DOOR[0], z - DOOR[1]) > 0.7, `${x} ${z}`);
  }],
  ...[['told', /sock/i, 'told'], ['kept', /who else/i, 'kept'], ['late', /hammer/i, null]].map(([name, says, chose]) => [`below-${name}`, 90, async (w) => { if (!(await leaves(w, 12, chose, [-67.5, 7.3, -10.4], Math.PI + 0.35, `in the First Station, ${name}`))) return; await goes(w, 'between the tables', [-67.5, -17.4]); await pic(w, `below, ${name}`); const said = await hears(w, 9); w.check('what is said there', says.test(said), said); await w.put(name === 'told' ? [-68.2, 7.3, -17] : [-67.5, 7.3, -20.4], name === 'told' ? -2.3 : -Math.PI / 2, 900); await pic(w, `below, ${name}, near`); }]),
];
