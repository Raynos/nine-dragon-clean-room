// Four Families, One Grandmother, on the roof beside the theatre of Red Door: up by the stair, the talk, on to the coal shed with her on his back, over the
// roofs to all four doors, and the end, once with each answer; then a week later. By script: the save (missions 1 to 5 are done), where a part begins, and
// the story taken back for the second answer. All else is by the keys.
export const save = 'red-door', url = '?city=city&stories=all';
const ID = 'four-families-one-grandmother', T = 120.813 * Math.PI / 180, C = Math.cos(T), S = Math.sin(T), DEEP = Math.atan2(-0.5123, -0.8588);
/** the roof's own frame (src/districts/red-door/roof-homes.ts): x along the house to the north, z to the lane, 223 m up */
const R = (x, z, up = 0.1) => [157.445 + C * x + S * z, 223 + up, 15.577 - S * x + C * z], local = (v) => { const a = v.x - 157.445, b = v.z - 15.577; return { x: a * C - b * S, z: a * S + b * C, y: v.y - 223 }; };
/** the shed's roof and the seven after it: middle, half the size, how high. The homes are 1, 3, 5 and 7 */
const RUN = [[13.4, 5.35, 1.7, 1.45, 2.5], [6.4, 5, 2.2, 1.85, 3], [0.85, 5.1, 1.35, 1.5, 3.7], [-5.6, 4.95, 2.15, 1.85, 4.5], [-6.6, -0.25, 1.3, 1.3, 5.1], [-5.6, -5, 2.15, 1.8, 5.8], [-0.2, -5.2, 1.25, 1.4, 4.6], [5.35, -4.7, 2.45, 2.1, 3.1]];

const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, r = document.querySelector('.talk-reply'), h = o.game.hero, text = [...document.querySelectorAll('[class*=talk], [class*=caption]')].filter((x) => x.getBoundingClientRect().width).map((x) => x.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean)[0] ?? '';
  return { step: q.save.on[id] ?? null, done: q.done(id), chose: q.save.chose[`${id}.forms`] ?? null, talking: !!o.words?.talking, replies: !!r && r.getBoundingClientRect().width > 0, text: text.slice(0, 160), marks: o.mmo.marks.filter((m) => m.id === id).map((m) => `${m.kind} ${m.at.x.toFixed(1)} ${m.at.y.toFixed(1)} ${m.at.z.toFixed(1)}`), back: h.people?.length ?? 0, x: h.pos.x, y: h.pos.y, z: h.pos.z, on: h.grounded };
}, ID);
const till = async (w, yes, secs, does = null) => { const end = Date.now() + secs * 1000; let q = await now(w), said = ''; while (!yes(q) && Date.now() < end) { if (q.text && q.text !== said) { said = q.text; w.say('   ', said); } await does?.(q); await w.wait(120); q = await now(w); } return q; };
const talks = async (w, what, yes, answer = null) => {
  let pressed = 0; const q = await till(w, yes, 80, async (s) => {
    if (s.replies && answer) { await w.wait(500); await w.p.keyboard.down(`Digit${answer}`); for (let i = 0; i < 82; i++) await w.wait(17); await w.p.keyboard.up(`Digit${answer}`); await w.wait(300); return; }
    if (s.talking && !s.replies && Date.now() - pressed > 1100) { pressed = Date.now(); await w.key('KeyE', 60); }
  }); return w.check(what, yes(q), JSON.stringify(q));
};
const goes = async (w, what, [x, , z], near = 0.7) => { const r = await w.e.walk(x, z, near, 14, { flat: true }); return w.check(what, r.d < near + 0.5, `${r.d.toFixed(1)} m off; ${w.text(await w.is())}`); };
const looks = (w, [x, , z]) => w.p.evaluate(([a, b]) => { const { hero, cam } = window.one.game; cam.yaw = Math.atan2(a - hero.pos.x, b - hero.pos.z) + Math.PI; }, [x, z]);
/** forward to a place on something else: he leaps when he is so near the edge of what he stands on (m along the way), and lets go over the place */
const leaps = async (w, to, high, after, near = 0.75) => {
  const at = R(to[0], to[1]), from = local(await now(w)), long = Math.hypot(to[0] - from.x, to[1] - from.z); await looks(w, at); await w.wait(250); await w.p.keyboard.down('KeyW'); let leapt = false, v = from; const end = Date.now() + 6000;
  while (Date.now() < end) { v = local(await now(w)); const left = Math.hypot(to[0] - v.x, to[1] - v.z); if (!leapt && long - left >= after) { leapt = true; await w.key('Space', 220); } if (left < near && Math.abs(v.y - high) < 0.5) break; await looks(w, at); await w.wait(25); }
  await w.p.keyboard.up('KeyW'); await w.wait(500); v = local(await now(w)); return { ok: Math.abs(v.y - high) < 0.35, says: `${v.x.toFixed(1)}, ${v.z.toFixed(1)}, ${v.y.toFixed(1)} up; it is ${high} up` };
};
/** how far from where he stands to the edge of that roof, on the straight way to the next */
const edge = (p, [mx, mz, hx, hz], [tx, tz]) => { const dx = tx - p.x, dz = tz - p.z, l = Math.hypot(dx, dz), a = dx ? ((dx > 0 ? mx + hx : mx - hx) - p.x) / dx : 9, b = dz ? ((dz > 0 ? mz + hz : mz - hz) - p.z) / dz : 9; return Math.min(a, b) * l; };

const up = async (w) => {
  await w.put(R(-11.08, -3, -30.9), DEEP, 3000); let q = await till(w, (s) => s.marks.length > 0, 40); w.check('the mark is over the stair\'s door while he is down here', q.marks.length === 1 && Math.abs(Number(q.marks[0].split(' ')[2]) - 193) < 3, q.marks.join());
  const v = await w.until((s) => /Roof homes/.test(s.use ?? ''), 8); if (!w.check('there is a stair to the roof homes', /Roof homes/.test(v.use ?? ''), w.text(v))) return; await w.key('KeyE'); await w.until((s) => s.y > 222, 10); await w.wait(1500);
  q = await now(w); w.check('and up here it stands in the yard', q.marks.some((m) => Math.abs(Number(m.split(' ')[2]) - 223) < 2.5), q.marks.join());
};
const asks = async (w) => {
  await goes(w, 'to the mother at her door', R(5.3, 0.9)); const v = await w.until((s) => s.use === 'Talk', 6); if (!w.check('"Talk" is offered', v.use === 'Talk', w.text(v))) return; await w.key('KeyE', 70);
  if (!(await talks(w, 'the four families have asked him', (s) => s.step === 'race'))) return; const q = await till(w, (s) => s.back === 1, 8); w.check('she is on his back', q.back === 1, JSON.stringify(q));
};
const race = async (w) => {
  const tries = 4; for (let t = 0; t < tries; t++) {
    // (whoever is beaten to a door stands on the shed again, and whoever falls, on the last home he was at)
    let p = local(await now(w)); if (p.y < 2) { if (!(await goes(w, 'before the crates', R(15.75, 4.5), 0.5))) return; const a = await leaps(w, [15.76, 6.1], 0.95, 0.35); if (!w.check('up on the crates', a.ok, a.says)) return; p = local(await now(w)); const b = await leaps(w, [13.4, 5.35], 2.5, 0.05); if (!w.check('and on to the shed, with her', b.ok, b.says)) return; await w.wait(700); }
    const from = Date.now(); let k = 0, lost = false; p = local(await now(w)); k = Math.max(0, RUN.findIndex(([x, z, hx, hz, y]) => Math.abs(p.x - x) < hx + 0.3 && Math.abs(p.z - z) < hz + 0.3 && Math.abs(p.y - y) < 0.4));
    while (k < 7 && !lost) {
      p = local(await now(w)); const r = await leaps(w, RUN[k + 1], RUN[k + 1][4], Math.max(0, edge(p, RUN[k], RUN[k + 1]) - 0.45), /* (at a home the race holds him from 1.8 m on) */ k % 2 ? 0.75 : 1.9); if (k === 6 && (await now(w)).step !== 'race') { k = 7; break; } w.say(`   roof ${k + 1} to ${k + 2}: ${r.ok ? 'over' : 'NOT over'}, ${((Date.now() - from) / 1000).toFixed(1)} s, ${r.says}`); if (!r.ok) { lost = true; break; } k++;
      if (k % 2 && k < 7) { const q = await now(w); w.say(`   at a home: ${q.back} on his back; ${q.text}`); await w.wait(3400); const b = await till(w, (s) => s.back === 1, 3); if (!w.check(`she is on his back again after home ${(k + 1) / 2}`, b.back === 1, JSON.stringify(b))) return; }
    }
    if (!lost) { const q = await till(w, (s) => s.step !== 'race' || s.done, 12); w.check('she has been to all four before the inspector', q.step === 'fourth' || q.step === 'forms' || q.done, `try ${t + 1}, ${((Date.now() - from) / 1000).toFixed(1)} s; ${JSON.stringify(q)}`); return; }
    await w.wait(800);
  }
  w.check('she has been to all four before the inspector', false, `${tries} tries; ${JSON.stringify(await now(w))}`);
};
const ends = (option, n) => async (w) => {
  const was = await w.is(); if (await talks(w, `the story ends: ${option}`, (q) => q.done, n)) { const q = await now(w); w.check('his answer is kept', q.chose === option, String(q.chose)); } let heard = ''; await till(w, () => /do a cuff|full life/.test(heard), 14, (q) => { heard += ` ${q.text}`; });
  w.check('and what follows is said', option === 'one' ? heard.includes('do a cuff') : heard.includes('full life'), heard.slice(0, 200)); await w.wait(4000); const v = await w.is(); w.check('it is paid', v.coins > was.coins || v.xp > was.xp || v.level > was.level, `${was.coins} to ${v.coins} coins`); w.check('he stands on the floor with his hands free', v.st === 'move' && Math.abs(v.y - 223) < 0.5, w.text(v));
};
const week = (line) => async (w) => {
  await w.put(R(12, 2.25), DEEP, 800); await w.again('a week later'); await goes(w, 'into the yard', R(4.6, -1.1)); await w.wait(500); let heard = ''; await till(w, () => heard.includes(line), 25, (q) => { heard += ` ${q.text}`; }); w.check(`it is said: ${line}`, heard.includes(line), heard.slice(0, 300));
};
const anew = async (w) => {
  await w.p.evaluate((id) => { const s = window.one.visit.quests.save; s.over = s.over.filter((q) => q.id !== id); delete s.chose[`${id}.forms`]; delete s.past[id]; }, ID); await w.put(R(12, 2.25), DEEP, 2000); await asks(w);
};

export default [
  ['stair', 200, async (w) => { await w.open(); await up(w); }], ['asks', 150, asks], ['race', 220, race], ['one', 150, ends('one', 1)], ['week', 150, week('I loosen them')],
  ['anew', 150, anew], ['race-2', 220, race], ['four', 150, ends('four', 2)], ['week-2', 150, week('four soups')],
];
