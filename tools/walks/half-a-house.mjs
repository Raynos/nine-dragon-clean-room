// Half a House, on Goodnight Bridge: the messages over the line, out and down the steps to the wire, the mat, and the end, once with each answer; then a week later,
// and the bed. By script: the save (mission 12 is done), where a part begins, and the story taken back for the second answer. All else is by the keys.
export const save = 'after-mission-6', as = { level: 13, coins: 600 }, url = '?city=city&stories=all';
const ID = 'half-a-house', Y = 337.8, DOOR = [-53.7, Y, -60.2];
/** out by the door, along the street, down the steps in the railing, and along the net */
const OUT = [[-53.7, -56.4], [-53.7, -59], [-40.2, -58.6], [-39, -51.8], [-39, -49.5], [-40.7, -49.55], [-41.9, -49.8]];
const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, r = document.querySelector('.talk-reply'), text = [...document.querySelectorAll('[class*=talk], [class*=caption]')].filter((x) => x.getBoundingClientRect().width).map((x) => x.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean)[0] ?? '';
  return { step: q.save.on[id] ?? null, done: q.done(id), chose: q.save.chose[`${id}.tongs`] ?? null, talking: !!o.words?.talking, replies: !!r && r.getBoundingClientRect().width > 0, text: text.slice(0, 160), marks: o.mmo.marks.filter((m) => m.id === id).map((m) => `${m.kind} ${m.at.x.toFixed(1)} ${m.at.y.toFixed(1)} ${m.at.z.toFixed(1)}`), shown: [...o.game.extras].flatMap((e) => (e.shown ? [...e.shown] : [])) };
}, ID);
const till = async (w, yes, secs, does = null) => { const end = Date.now() + secs * 1000; let q = await now(w), said = ''; while (!yes(q) && Date.now() < end) { if (q.text && q.text !== said) { said = q.text; w.say('   ', said); } await does?.(q); await w.wait(150); q = await now(w); } return q; };
const talks = async (w, what, yes, answer = null) => {
  let pressed = 0; const q = await till(w, yes, 70, async (s) => {
    if (s.replies && answer) { await w.wait(500); await w.p.keyboard.down(`Digit${answer}`); for (let i = 0; i < 82; i++) await w.wait(17); await w.p.keyboard.up(`Digit${answer}`); await w.wait(300); return; }
    if (s.talking && !s.replies && Date.now() - pressed > 1100) { pressed = Date.now(); await w.key('KeyE', 60); }
  }); return w.check(what, yes(q), JSON.stringify(q));
};
const goes = async (w, what, way, near = 0.6) => { for (const [i, [x, z]] of way.entries()) { const r = await w.e.walk(x, z, near, 16, { flat: true }); if (r.d >= near + 0.5) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `${r.d.toFixed(1)} m off; ${w.text(await w.is())}`); } return w.check(what, true, w.text(await w.is())); };
const use = async (w, word, secs) => { const v = await w.until((q) => q.use === word, secs); if (!w.check(`"${word}" is offered`, v.use === word, w.text(v))) return false; await w.key('KeyE', 70); await w.wait(300); return true; };

const asks = async (w) => {
  await w.put(DOOR, 0, 2500); const q = await till(w, (s) => s.marks.length > 0, 30); w.check('the mark is there', q.marks.length === 1, q.marks.join()); await goes(w, 'in by the door and up to the line', [[-53.7, -57], [-53.6, -54.4], [-52.9, -53.7]], 0.5);
  if (!(await use(w, 'Talk', 12))) return; await talks(w, 'their messages are carried', (s) => s.step === 'wire');
};
/** he watches the two ends, and presses when both hang still: whoever only hammers at it never joins them */
const wire = async (w) => {
  const before = await now(w); w.check('the mark leads out by the door, and not through the wall', before.marks.some((m) => { const [, x, , z] = m.split(' ').map(Number); return Math.abs(x + 53.7) < 1 && z < -56 && z > -61; }), before.marks.join()); if (!(await goes(w, 'out, along the street, down the steps and along the net', OUT))) return; if (!(await use(w, 'Take the two ends', 6))) return;
  await w.wait(800); w.say('   it asks:', String(await w.p.evaluate(() => window.one.playing?.prompt?.text ?? null))); const all = () => w.p.evaluate(() => { const l = []; window.one.game.scene.traverse((o) => { if (o.name.startsWith('end of the wire')) l.push({ n: o.name.at(-1), on: o.visible, p: [o.position.x, o.position.y, o.position.z] }); }); return l; }), ends = async () => (await all()).filter((e) => e.on).sort((a, b) => (a.n < b.n ? -1 : 1)).flatMap((e) => e.p); let was = await ends(), still = 0, presses = 0, q = await now(w); for (let i = 0; i < 900 && q.step === 'wire'; i++) { await w.wait(50); const is = await ends(); still = is.length === 6 && is.every((v, k) => Math.abs(v - was[k]) < 0.012) ? still + 1 : 0; was = is; if (still > 3 && (await w.p.evaluate(() => !!window.one.playing?.prompt))) { presses++; still = 0; await w.key('KeyE', 60); await w.wait(300); } if (i % 6 === 0) q = await now(w); }
  w.check('the wire is joined', q.step === 'tongs', `${presses} presses; ${JSON.stringify(q)}`); await w.wait(1500); const v = await w.is(); w.check('he stands in the net again, with his hands free', v.st === 'move' && Math.abs(v.y - 336.35) < 0.4, w.text(v));
};
const ends = (option, n) => async (w) => {
  if (!(await goes(w, 'back up and in', [...OUT].reverse()))) return; await goes(w, 'to the mat', [[-53.8, -53.6]], 0.5); if (!(await use(w, 'Talk', 10))) return; const was = await w.is();
  if (await talks(w, `the story ends: ${option}`, (q) => q.done, n)) { const q = await now(w); w.check('his answer is kept', q.chose === option, String(q.chose)); } await w.wait(14000); const v = await w.is(); w.check('it is paid', v.coins >= was.coins, `${was.coins} to ${v.coins}`); w.say('   it says:', await w.words(400));
};
/** what they say a week later belongs to the answer he gave */
const LATER = { told: ["Tell her that's thirteen"], kept: ['Ask him if it wobbles', "Tell her it doesn't"] };
const week = (option) => async (w) => {
  // (he goes out first: whoever comes back into the page at the mat hears them at once, while the page still opens)
  await w.put(DOOR, 0, 1500); await w.again('a week later'); await goes(w, 'in by the door', [[-53.7, -57], [-52.6, -55.9]], 0.5); let heard = ''; await till(w, () => heard.includes(LATER[option].at(-1)), 25, (q) => { heard += ` ${q.text}`; });
  for (const line of LATER[option]) w.check(`it is said: ${line}`, heard.includes(line)); await w.wait(6000); await goes(w, 'to the bed', [[-50.4, -56.2]], 0.5);
  const v0 = await w.until((q) => q.use === 'Lie down', 6); if (!w.check('"Lie down" is offered', v0.use === 'Lie down', w.text(v0))) return; await w.p.evaluate(() => { window.one.game.fight.fighter.hp = 5; }); await w.key('KeyE'); let slept = false, v = {};
  for (let i = 0; i < 60 && !slept; i++) { const was = v.hp ?? 5; v = await w.is(); slept = v.hp - was > 150; await w.wait(60); } w.check('he lies down, and is well again at once', slept, w.text(v));
};

/** his level: the story opens by it */
const early = async (w, level) => { await w.p.evaluate((n) => { window.one.visit.earner.person.level = n; }, level); await w.wait(700); };
export default [
  ['house', 150, async (w) => { await w.open(); await w.put(DOOR, 0, 9000); /* (by his level it is his since 3d365a8c) */ await early(w, 12); const q = await now(w); w.check('below level 13 nobody has anything to ask', !q.marks.length, q.marks.join()); await early(w, 13); }],
  ['asks', 150, asks], ['wire', 200, wire], ['told', 170, ends('told', 1)], ['week', 150, week('told')],
  ['anew', 150, async (w) => { await w.p.evaluate((id) => { const s = window.one.visit.quests.save; s.over = s.over.filter((q) => q.id !== id); delete s.chose[`${id}.tongs`]; delete s.past[id]; }, ID); await asks(w); }],
  ['wire-2', 200, wire], ['kept', 170, ends('kept', 2)], ['week-2', 150, week('kept')],
];
