// Four Ropes, on the Kite Roofs: from the rope store up the riggers' four ropes to the highest board, the answer, and round to the dark side for the catch;
// once with each answer, and a week later. By script: the save (mission 13 is done), where a part begins, and the story taken back for the second
// answer. All else is by the keys.
export const save = 'after-mission-6', as = { level: 14, coins: 600 }, url = '?city=city&stories=all';
const ID = 'four-ropes', Y = 395.1, STORE = [167, Y, -177.4];
/** each rope: where he stands before it, a point behind the wall he climbs toward, and the board it brings him to */
const ROPES = [[[163.33, -178.7], [163.33, -181.4], 402.9], [[163.33, -185], [163.33, -182.6], 410.7], [[163.33, -179.3], [163.33, -182], 418.6], [[163.33, -181.5], [163.33, -184.4], 426.2]];
const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, r = document.querySelector('.talk-reply'), text = [...document.querySelectorAll('[class*=talk], [class*=caption]')].filter((x) => x.getBoundingClientRect().width).map((x) => x.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean)[0] ?? '';
  return { step: q.save.on[id] ?? null, done: q.done(id), chose: q.save.chose[`${id}.wing`] ?? null, talking: !!o.words?.talking, replies: !!r && r.getBoundingClientRect().width > 0, text: text.slice(0, 160), marks: o.mmo.marks.filter((m) => m.id === id).map((m) => `${m.kind} ${m.at.x.toFixed(1)} ${m.at.y.toFixed(1)} ${m.at.z.toFixed(1)}`) };
}, ID);
const till = async (w, yes, secs, does = null) => { const end = Date.now() + secs * 1000; let q = await now(w), said = ''; while (!yes(q) && Date.now() < end) { if (q.text && q.text !== said) { said = q.text; w.say('   ', said); } await does?.(q); await w.wait(150); q = await now(w); } return q; };
const talks = async (w, what, yes, answer = null) => {
  let pressed = 0; const q = await till(w, yes, 80, async (s) => {
    if (s.replies && answer) { await w.wait(500); await w.p.keyboard.down(`Digit${answer}`); for (let i = 0; i < 82; i++) await w.wait(17); await w.p.keyboard.up(`Digit${answer}`); await w.wait(300); return; }
    if (s.talking && !s.replies && Date.now() - pressed > 1100) { pressed = Date.now(); await w.key('KeyE', 60); }
  }); return w.check(what, yes(q), JSON.stringify(q));
};
const goes = async (w, what, way, near = 0.45) => { for (const [i, [x, z]] of way.entries()) { const r = await w.e.walk(x, z, near, 14, { flat: true }); if (r.d >= near + 0.5) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `${r.d.toFixed(1)} m off; ${w.text(await w.is())}`); } return w.check(what, true, w.text(await w.is())); };
/** as one does: first he turns that way where he stands, and then goes */
const faces = async (w, [x, z]) => { for (let i = 0; i < 80; i++) { const s = await w.e.see(); if (!s) { await w.wait(50); continue; } const a = Math.atan2(-(x - s.x), -(z - s.z)) - s.yaw, off = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(off) < 0.12) return; await w.e.turn(off); await w.wait(16); } };
/** up one rope: he walks at the wall, and leaps again and again until he stands on the board over it */
const climbs = async (w, n) => {
  const [foot, wall, y] = ROPES[n], c = Date.now(); let v;
  // (whoever leaps while he still turns runs past the rope: so he looks at it first, and tries again as one does)
  for (let i = 0; i < 3; i++) {
    if (!(await goes(w, `to the foot of rope ${n + 1}`, [foot], 0.3))) return false; await faces(w, wall); let last = 0;
    await w.e.walk(...wall, 0.2, 30, { flat: true, until: async () => { const q = await w.is(); if (q.st === 'move' && q.y > y - 0.15) return true; if (Date.now() - last > 700) { last = Date.now(); await w.key('Space', 90); } return false; } }); await w.wait(700); /* (he comes over the edge in a leap) */
    v = await w.is(); if (Math.abs(v.y - y) < 0.4 || v.y < y - 9) break; w.say('   not yet:', w.text(v));
  }
  return w.check(`rope ${n + 1} brings him to its board`, Math.abs(v.y - y) < 0.4 && v.hp > 0, `${((Date.now() - c) / 1000).toFixed(1)} s; ${w.text(v)}`);
};
const asks = async (w) => {
  await w.put(STORE, w.WEST, 2500); const q = await till(w, (s) => s.marks.length > 0, 30); w.check('the mark is there', q.marks.length === 1, q.marks.join()); await goes(w, 'up to Wing\'s wife', [[165.9, -177.1]]);
  const v = await w.until((s) => s.use === 'Talk', 8); if (!w.check('"Talk" is offered', v.use === 'Talk', w.text(v))) return; await w.key('KeyE', 70); await talks(w, 'she has asked him', (s) => s.step === 'climb');
};
const up = async (w) => { await goes(w, 'in under the first rope', [[164.6, -178.4]]); for (let n = 0; n < 4; n++) if (!(await climbs(w, n))) return; const v = await w.is(); w.check('and it cost him nothing', v.hp > 0, w.text(v)); };
const answers = (option, n) => async (w) => {
  const was = await w.is(); await goes(w, 'along to where Wing sits', [[163.33, -184.9]], 0.4); const v = await w.until((s) => s.use === 'Talk', 8); if (!w.check('he can speak to Wing', v.use === 'Talk', w.text(v))) return; await w.key('KeyE', 70); if (!(await talks(w, `he answers: ${option}`, (q) => q.done || q.step === 'catch', n))) return; const q = await now(w); w.check('his answer is kept', q.chose === option, String(q.chose));
  if (option === 'down') { await w.wait(4000); const v = await w.is(); w.check('it is paid', v.coins >= was.coins, `${was.coins} to ${v.coins}`); w.say('   it says:', await w.words(400)); }
};
/** round the corner, the arm out, and the hand shut when Wing comes by; then he holds */
const caught = async (w) => {
  await goes(w, 'round to the dark side', [[163.5, -190], [163.5, -194.4], [163.7, -198.5], [159.9, -198.57]]); const v = await w.until((q) => q.use === 'Hold out an arm', 6); if (!w.check('"Hold out an arm" is offered', v.use === 'Hold out an arm', w.text(v))) return; await w.key('KeyE', 70); let tries = 0, down = false, asked = '';
  const above = () => w.p.evaluate(() => { const p = window.one.playing?.prompt; let y = null; window.one.game.scene.traverse((o) => { if (o.name === 'wing' && o.visible) y = o.position.y; }); return { text: p?.text ?? null, hold: !!p && 'hold' in p, y }; });
  const q = await till(w, (s) => s.done, 90, async () => { const a = await above(); if (a.text && a.text !== asked) { asked = a.text; w.say('   it asks:', asked, String(a.y)); } if (a.hold && !down) { down = true; await w.p.keyboard.down('KeyE'); } else if (!a.hold && a.text) { if (down) { down = false; await w.p.keyboard.up('KeyE'); } tries++; await w.key('KeyE', 60); } }); if (down) await w.p.keyboard.up('KeyE');
  w.check('Wing is caught', q.done, `${tries} presses; ${JSON.stringify(q)}`); await w.wait(5000); const is = await w.is(); w.check('he stands on the last board, with his hands free', is.st === 'move' && Math.abs(is.y - 426.2) < 0.5, w.text(is)); w.say('   it says:', await w.words(400));
};
const week = (option) => async (w) => { await w.again('a week later'); await w.put(option === 'down' ? STORE : [163.4, 418.8, -188], option === 'down' ? w.WEST : w.NORTH, 2500); let heard = ''; await till(w, () => false, 14, (q) => { if (!heard.includes(q.text)) heard += ` ${q.text}`; }); w.check('something is said there a week later', heard.trim().length > 0, heard.slice(0, 300)); };

/** his level: the story opens by it */
const early = async (w, level) => { await w.p.evaluate((n) => { window.one.visit.earner.person.level = n; }, level); await w.wait(700); };
export default [
  ['roofs', 150, async (w) => { await w.open(); await w.put(STORE, w.WEST, 9000); /* (by his level it is his since 3d365a8c) */ await early(w, 13); const q = await now(w); w.check('below level 14 nobody has anything to ask', !q.marks.length, q.marks.join()); await early(w, 14); }],
  ['asks', 150, asks], ['up', 160, up], ['down', 150, answers('down', 1)], ['week', 120, week('down')],
  ['anew', 150, async (w) => { await w.p.evaluate((id) => { const s = window.one.visit.quests.save; s.over = s.over.filter((q) => q.id !== id); delete s.on[id]; delete s.chose[`${id}.wing`]; delete s.past[id]; }, ID); await asks(w); }],
  ['up-2', 160, up], ['fall', 150, answers('fall', 2)], ['catch', 150, caught], ['week-2', 120, week('fall')],
];
