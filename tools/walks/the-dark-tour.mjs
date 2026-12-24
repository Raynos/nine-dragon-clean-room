// The Dark Tour, on the dark stair under Sparrow Town: the guide at the cord, the walk up behind the guests, the man at the door, the hunt from the beams, the
// visitor, once with each answer, and what is left of it. By script: the save (mission 13 is done), where he stands at the beginning, and the story taken back
// for the second answer. All else is by the keys. In the hunt he stands still on the beam, lets the lamps go by under him and takes the last one; the two at the
// end he has to go to.
export const save = 'after-mission-6', as = { level: 14, coins: 100 }, url = '?city=city&stories=all', opens = ['sparrow-town'],
  /** (neither has a travel stop) */ sets = ['sparrow-town-steps', 'sparrow-town-below'].map((id) => [`src/districts/${id}/card.ts`, `id: '${id}',`, `open: true, id: '${id}',`]);
const ID = 'the-dark-tour', rise = (s) => Math.min(16, Math.max(0, Math.floor((s - 10) / 2 + 1))) * 0.125;
const LOW = (s, q, more = 0.05) => [190.95 + 0.0337 * s - 0.9994 * q, 87 + rise(s) + more, 189 + 0.9994 * s + 0.0337 * q];
/** where he is along the stair */
const along = (v) => (v.z - 189) * 0.9994 + (v.x - 190.95) * 0.0337;
const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, r = document.querySelector('.talk-reply'), text = [...document.querySelectorAll('[class*=talk], [class*=caption]')].filter((x) => x.getBoundingClientRect().width).map((x) => x.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean)[0] ?? '';
  return { step: q.save.on[id] ?? null, done: q.done(id), chose: q.save.chose[`${id}.visitor`] ?? null, talking: !!o.words?.talking, replies: !!r && r.getBoundingClientRect().width > 0, text: text.slice(0, 160), asks: o.playing?.use?.()?.word === 'Take him' ? 'Take him' : null, marks: o.mmo.marks.filter((m) => m.id === id).map((m) => `${m.at.x.toFixed(1)} ${m.at.y.toFixed(1)} ${m.at.z.toFixed(1)}`) };
}, ID);
const till = async (w, yes, secs, does = null) => { const end = Date.now() + secs * 1000; let q = await now(w), said = ''; while (!yes(q) && Date.now() < end) { if (q.text && q.text !== said) { said = q.text; w.say('   ', said); } await does?.(q); await w.wait(150); q = await now(w); } return q; };
const answers = async (w, n) => { await w.wait(500); await w.p.keyboard.down(`Digit${n}`); for (let i = 0; i < 82; i++) await w.wait(17); await w.p.keyboard.up(`Digit${n}`); await w.wait(300); };
/** he presses on through a talk, and gives his answer if he is asked */
const talks = async (w, what, yes, answer = null) => { let pressed = 0; const q = await till(w, yes, 90, async (s) => { if (s.replies && answer) { await answers(w, answer); return; } if (s.talking && !s.replies && Date.now() - pressed > 1100) { pressed = Date.now(); await w.key('KeyE', 60); } }); return w.check(what, yes(q), JSON.stringify(q)); };
const goes = async (w, s, q, near = 0.7) => { const [x, , z] = LOW(s, q); return w.e.walk(x, z, near, 14, { flat: true }); };

const cord = async (w) => {
  await w.put(LOW(1.5, 0.2), w.SOUTH, 2500); const q = await till(w, (s) => s.marks.length > 0, 30); w.check('the mark is there', q.marks.length === 1, q.marks.join());
  await goes(w, 4.6, 0.2); const on = await till(w, (s) => s.step === 'cord', 12); if (!w.check('he comes near, and the guide begins', on.step === 'cord', JSON.stringify(on))) return;
  for (const s of [12, 20, 28, 36, 42]) await goes(w, s, 0.2, 1); const v = await w.is(); w.check('he comes up behind them, and nobody of the gangs stands in the way', v.hp === v.max || !v.men, w.text(v)); await talks(w, 'the man at the door is heard', (s) => s.step === 'hunt');
};
/** up to the beams as anybody gets there: back down to the stair's foot, over the two crates by the wall, a leap each, and on to the end of the inner beam */
const climbs = async (w) => {
  for (let n = 0; n < 4; n++) {
    await goes(w, 24, -0.2, 1); await goes(w, 3.2, 0, 0.6); await goes(w, 3.4, -1.7, 0.35); let last = 0; const [x, , z] = LOW(9.6, -1.2);
    await w.e.walk(x, z, 0.4, 14, { flat: true, until: async () => { const v = await w.is(); if (v.y > 90.2 && v.st === 'move' && along(v) > 8.4) return true; if (v.st === 'move' && along(v) > 3.9 && Date.now() - last > 700) { last = Date.now(); await w.key('Space', 90); } return false; } });
    await w.wait(700); const v = await w.is(); if (v.y > 90) return v; w.say('   not up yet:', w.text(v));
  }
  return w.is();
};
/** the lamps' light on the floor, as anybody sees it: where each man stands and which way he looks */
const lamps = (w) => w.p.evaluate(() => { const all = []; window.one.game.view.scene.traverse((m) => { if (m.isMesh && m.material.name === 'Lamp on the floor' && m.parent.visible) all.push({ x: m.position.x, z: m.position.z, f: m.rotation.y }); }); return all; });
const turned = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const pair = async (w) => {
  const v = await w.is(), here = along(v), one = await lamps(w); if (one.length !== 2) return; const s = one.map(along), near = Math.abs(s[0] - here) < Math.abs(s[1] - here) ? 0 : 1, side = Math.sign(here - s[near]) || 1, waits = s[near] + side * 5.6;
  if (Math.abs(here - waits) > 0.8 && waits > 8.5 && waits < 43) { const [x, , z] = LOW(waits, -1.2); await w.e.walk(x, z, 0.4, 3, { flat: true }); return; }
  await w.wait(100); const two = await lamps(w); if (two.length !== 2) return; const pace = turned(two[0].f, one[0].f) / 0.1, at = await w.is(), to = two.map((m) => Math.atan2(at.x - m.x, at.z - m.z));
  for (let t = 0; t <= 1.5; t += 0.1) if (two.some((m, i) => Math.abs(turned(m.f + pace * t, to[i])) < 0.85)) return;
  const [x, , z] = LOW(s[near] + side * 0.8, -1.2); await w.e.walk(x, z, 0.3, 2, { flat: true, until: async () => (await now(w)).asks }); if ((await now(w)).asks) await w.key('KeyE', 60);
};
const hunt = async (w) => {
  const begun = await till(w, (s) => s.step === 'hunt', 10); if (!w.check('the hunt has begun', begun.step === 'hunt', JSON.stringify(begun))) return; await w.wait(1500); const up = await climbs(w); if (!w.check('he gets up on the beams over the crates', up.y > 90, w.text(up))) return; const from = Date.now(); let taken = 0, q = begun, idle = 0;
  while (q.step === 'hunt' && Date.now() - from < 280_000) {
    if (q.asks) { await w.key('KeyE', 60); taken++; idle = 0; await w.wait(400); }
    // (the two at the end stand back to back and turn. He waits five metres off, by the light of their lamps on the floor, and goes when it has just swept past him)
    else if (idle > 0 && (await lamps(w)).length === 2) await pair(w);
    else idle++;
    await w.wait(100); q = await now(w);
  }
  const v = await w.is(); w.check('the lamps are out, and she stands there', q.step === 'visitor' || q.done, `${taken} presses, ${((Date.now() - from) / 1000).toFixed(0)} s, ${JSON.stringify(q)}, ${w.text(v)}`);
};
const ends = (option, n) => async (w) => {
  const was = await w.is(); await goes(w, 25.2, 0.1); const q0 = await now(w); if (!q0.talking) { const v = await w.until((x) => x.use === 'Talk', 6); if (v.use === 'Talk') await w.key('KeyE', 70); }
  if (await talks(w, `the story ends: ${option}`, (s) => s.done, n)) { const q = await now(w); w.check('his answer is kept', q.chose === option, String(q.chose)); } await w.wait(9000); const v = await w.is(); w.check('it is paid', v.coins > was.coins || v.xp > was.xp, `${was.coins} to ${v.coins} coins, xp ${was.xp} to ${v.xp}`); w.say('   it says:', await w.words(400));
};
const later = (what, s) => async (w) => { await w.again(what); await w.put(LOW(s - 7, 0.4), w.SOUTH, 2500); await goes(w, s - 2, 0.4); let heard = ''; await till(w, () => heard.length > 60, 20, (q) => { if (q.text && !heard.includes(q.text)) heard += ` ${q.text}`; }); w.check(`${what}: they still have something to say`, heard.length > 8, heard.trim().slice(0, 300)); };

/** his level: the story opens by it */
const early = async (w, level) => { await w.p.evaluate((n) => { window.one.visit.earner.person.level = n; }, level); await w.wait(700); };
export default [
  ['opens', 150, async (w) => { await w.open(); await w.put(LOW(1.5, 0.2), w.SOUTH, 9000); /* (by his level it is his since 3d365a8c) */ await early(w, 13); const q = await now(w); w.check('below level 14 nobody waits at the cord', !q.marks.length, q.marks.join()); await early(w, 14); }],
  ['cord', 200, cord], ['hunt', 320, hunt], ['home', 200, ends('home', 1)], ['home-later', 120, later('after the door home', 44.2)],
  ['anew', 200, async (w) => { await w.p.evaluate((id) => { const s = window.one.visit.quests.save; s.over = s.over.filter((q) => q.id !== id); delete s.chose[`${id}.visitor`]; delete s.past[id]; window.one.visit.keep(); }, ID); /* (a page that opened with it over has not built the hunt) */ await w.again('before it is told anew'); await cord(w); }],
  ['hunt-2', 320, hunt], ['behind', 200, ends('behind', 2)], ['behind-later', 120, later('after she stays', 24)],
];
