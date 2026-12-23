// One Bed, Two Men, in the First Station's hall: Shum asks, three blankets in three, Kau, and Shum again, once with each answer; then a week later, and his own bunk.
// By script: the save (mission 12 and two contracts done), where each part begins, and the story taken back for the second answer. All else is by the keys.
export const save = 'after-mission-6', as = { level: 12, coins: 600 }, url = '?city=city&stories=all';
const ID = 'one-bed-two-men', Y = 7.25;
const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, r = document.querySelector('.talk-reply'), text = [...document.querySelectorAll('[class*=talk], [class*=caption]')].filter((x) => x.getBoundingClientRect().width).map((x) => x.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean)[0] ?? '';
  return { step: q.save.on[id] ?? null, done: q.done(id), chose: q.save.chose[`${id}.men`] ?? null, talking: !!o.words?.talking, replies: !!r && r.getBoundingClientRect().width > 0, text: text.slice(0, 160), marks: o.mmo.marks.filter((m) => m.id === id).map((m) => `${m.kind} ${m.at.x.toFixed(1)} ${m.at.z.toFixed(1)}`) };
}, ID);
/** waits until `yes`, and says every new line on the screen */
const till = async (w, yes, secs, does = null) => { const end = Date.now() + secs * 1000; let q = await now(w), said = ''; while (!yes(q) && Date.now() < end) { if (q.text && q.text !== said) { said = q.text; w.say('   ', said); } await does?.(q); await w.wait(150); q = await now(w); } return q; };
/** he presses through the talk that is open; at the choice he holds the answer of that number */
const talks = async (w, what, yes, answer = null) => {
  let pressed = 0; const q = await till(w, yes, 60, async (s) => {
    // (held in small steps: the talk counts no time without pictures, and one long wait is a burst of them and then none)
    if (s.replies && answer) { await w.wait(500); await w.p.keyboard.down(`Digit${answer}`); for (let i = 0; i < 82; i++) await w.wait(17); await w.p.keyboard.up(`Digit${answer}`); await w.wait(300); return; }
    if (s.talking && !s.replies && Date.now() - pressed > 1100) { pressed = Date.now(); await w.key('KeyE', 60); }
  }); return w.check(what, yes(q), JSON.stringify(q));
};
const goes = async (w, what, x, z, near = 0.6) => { const r = await w.e.walk(x, z, near, 16, { flat: true }); return w.check(what, r.d < near + 0.5, `${r.d.toFixed(1)} m off, ${r.took.toFixed(1)} s`); };
/** the button with that word, pressed */
const use = async (w, word, secs, hold = 0) => { const v = await w.until((q) => q.use === word || (hold && q.use === null), secs); if (!hold && !w.check(`"${word}" is offered`, v.use === word, w.text(v))) return false; await w.key('KeyE', hold || 70); await w.wait(300); return true; };

const asks = async (w) => {
  await w.put([-51.2, Y, -50.8], w.NORTH, 1500); await goes(w, 'up to the end of the table', -51.7, -53.9); const before = await now(w); w.say('   the mark:', before.marks.join(', ') || 'none');
  if (!(await use(w, 'Talk', 40))) return; await talks(w, 'Shum has asked him', (q) => q.step === 'bunks');
};
const search = async (w) => {
  await w.put([-75.5, Y, -23], w.SOUTH, 1500); const q = await now(w); w.check('the mark is before the rows, and not at the right bed', q.marks.length === 1 && !q.marks[0].endsWith('-10.0'), q.marks.join(', '));
  for (const [what, z] of [['the first in three', -18], ['one in two', -12], ['the third in three', -10]]) {
    await goes(w, `to ${what}`, -77, z, 0.5); await w.wait(400); const has = await w.p.evaluate(() => window.one.playing?.prompt?.text ?? null); w.check(`"Look" is offered at ${what}`, has === 'Look', String(has)); await w.key('KeyE', 1400); await w.wait(700); w.say('    then:', JSON.stringify(await now(w)));
  }
  await talks(w, 'Kau has come for his tin', (s) => s.step === 'men');
};
const ends = (option, n) => async (w) => {
  await w.put([-51.2, Y, -50.8], w.NORTH, 1500); await goes(w, 'back to Shum', -51.7, -53.9); if (!(await use(w, 'Talk', 10))) return;
  if (await talks(w, `the story ends: ${option}`, (q) => q.done, n)) { const q = await now(w); w.check('his answer is kept', q.chose === option, String(q.chose)); } await w.wait(14000); w.say('   it says:', await w.words(400));
};
const week = (says) => async (w) => {
  await w.again('a week later'); if (says.at) await w.put(says.at, w.WEST, 200); let heard = ''; await till(w, () => heard.includes(says.last), 25, (q) => { heard += ` ${q.text}`; });
  for (const line of [says.first, says.last]) w.check('it is said: ' + line, heard.includes(line)); await w.wait(16000); if (!says.at) await w.put([-76.6, Y, -14], w.SOUTH, 800); await goes(w, 'to his own bunk', -77.2, -10, 0.5);
  // (his health comes back by itself as well, in seven seconds or so: the bed has to be quicker)
  const v0 = await w.until((q) => q.use === 'Lie down', 6); if (!w.check('"Lie down" is offered', v0.use === 'Lie down', w.text(v0))) return; await w.p.evaluate(() => { window.one.game.fight.fighter.hp = 5; }); await w.key('KeyE'); let slept = false, v = {};
  for (let i = 0; i < 60; i++) { const was = v.hp ?? 5; v = await w.is(); if (v.hp - was > 150) slept = true; if (slept) break; await w.wait(60); } w.check('he lies down, and is well again at once', slept && v.hp > 400, w.text(v));
};

export default [
  ['hall', 150, async (w) => {
    await w.open(); await w.p.evaluate(() => { const v = window.one.visit, j = v.file.hero.get({ id: 'jobs' }); v.quests.save.over.push({ id: 'm12', how: 'done' }); (j.paid ??= {})['first-station.table'] = 1; }); await w.put([-51.2, Y, -50.8], w.NORTH, 9000);
    let q = await now(w); w.check('with one job done nobody has anything to ask', !q.marks.length, q.marks.join()); await w.p.evaluate(() => { window.one.visit.file.hero.get({ id: 'jobs' }).paid['first-station.tag'] = 1; }); q = await till(w, (s) => s.marks.length > 0, 30); w.check('with two the mark is there', q.marks.length === 1, q.marks.join());
  }],
  ['asks', 120, asks], ['search', 120, search], ['told', 120, ends('told', 1)], ['week', 150, week({ at: [-76.6, Y, -12.5], first: 'He snores', last: 'nobody told me' })],
  ['anew', 120, async (w) => { await w.p.evaluate((id) => { const s = window.one.visit.quests.save; s.over = s.over.filter((q) => q.id !== id); delete s.chose[`${id}.men`]; delete s.past[id]; const l = window.one.visit.looked.save; l.at = l.at.filter((x) => x !== 'three-folds-bunk'); }, ID); await asks(w); }],
  ['search-2', 120, search], ['not-found', 120, ends('not-found', 2)], ['week-2', 150, week({ first: 'If you do hear of anyone', last: 'leaving biscuits here' })],
];
