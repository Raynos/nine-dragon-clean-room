// The Eleventh Guard, in the medicine yard under the arch: down the back stair to Cheuk, his round, the porter, the cat and nobody, five men over the wall, and the nurse, once
// with each answer. By script: the save (mission 7 done), where each half begins, and the story taken back for the second answer. All else is by the keys.
export const save = 'after-mission-6', as = { level: 8, coins: 600 }, url = '?city=city';
const ID = 'the-eleventh-guard', LANDING = [-117, 180.05, -42.4];
/** the round, in the city (ROUND and ZERO of the yard's where.ts) */ const ROUND = [[.2, 5.2], [4.6, 4.6], [4.6, -4.4], [-.4, -4.9], [-4.8, -4.4], [-4.9, 4.2], [.2, 5.2]].map(([x, z]) => [-130 + x, -61.5 + z]);
/** from the landing down the back stair; round to the way down, and in at the gate; and the same back */
const TO_HIM = [[-118.3, -43.3], [-124.6, -43.4], [-125.7, -43.1]], TO_YARD = [[-128.5, -46.5], [-136.7, -50.2], [-136.7, -53.6], [-130.2, -53.6], [-129.6, -55.4]], HOME = [[-129.6, -55], [-130, -53.6], [-136.7, -53.6], [-136.7, -50.2], [-128.6, -44.2], [-127.2, -43.1]];
const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, h = o.game.hero.pos, r = document.querySelector('.talk-reply'), text = [...document.querySelectorAll('[class*=talk], [class*=caption]')].filter((x) => x.getBoundingClientRect().width).map((x) => x.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean)[0] ?? '';
  return { step: q.save.on[id] ?? null, done: q.done(id), chose: q.save.chose[`${id}.nurse`] ?? null, talking: !!o.words?.talking, replies: !!r && r.getBoundingClientRect().width > 0, text: text.slice(0, 160), x: +h.x.toFixed(1), y: +h.y.toFixed(1), z: +h.z.toFixed(1), hp: Math.round(o.game.fight.fighter.hp), /* (those in the yard, and not a gang of the row below) */ men: o.game.fight.foes.filter((m) => m.alive && !m.yielded && Math.abs(m.pos.y - 173) < 5 && Math.hypot(m.pos.x + 130, m.pos.z + 61.5) < 16).length };
}, ID);
const short = (q) => JSON.stringify(q);
/** waits until `yes`, and says every new line on the screen */
const till = async (w, yes, secs, does = null) => { const end = Date.now() + secs * 1000; let q = await now(w), said = ''; while (!yes(q) && Date.now() < end) { if (q.text && q.text !== said) { said = q.text; w.say('   ', said); } await does?.(q); await w.wait(120); q = await now(w); } return q; };
const talks = async (w, what, yes, answer = null) => {
  let pressed = 0; const q = await till(w, yes, 70, async (s) => {
    if (s.replies && answer) { await w.wait(500); await w.p.keyboard.down(`Digit${answer}`); for (let i = 0; i < 82; i++) await w.wait(17); await w.p.keyboard.up(`Digit${answer}`); await w.wait(300); return; }
    if (s.talking && !s.replies && Date.now() - pressed > 1100) { pressed = Date.now(); await w.key('KeyE', 60); }
  }); return w.check(what, yes(q), short(q));
};
const goes = async (w, what, way, near = .55) => { let r = { d: 0 }; for (const [i, [x, z]] of way.entries()) { r = await w.e.walk(x, z, near, 12, { flat: true }); if ((await now(w)).talking) break; /* (she speaks to him first) */ if (r.d > near + .6) return w.check(`${what}, corner ${i + 1}`, false, `${r.d.toFixed(1)} m off, ${short(await now(w))}`); } return w.check(what, true, short(await now(w))); };
const use = async (w, word, secs, hold = 0) => { /* (what is held is a prompt and no use) */ const says = () => w.p.evaluate(() => window.one.playing?.prompt?.text ?? window.one.playing?.use?.()?.word ?? null); let is = null; for (let i = 0; i < secs * 8 && (is = await says()) !== word; i++) await w.wait(120); if (!w.check(`"${word}" is offered`, is === word, `${is}, ${w.text(await w.is())}`)) return false; await w.key('KeyE', hold || 70); await w.wait(300); return true; };

const stair = async (w) => {
  await w.put(LANDING, w.WEST, 6000); if (!(await goes(w, 'down the back stair', TO_HIM))) return; const v = await w.until((q) => q.use === 'Talk', 8); if (!w.check('Cheuk can be spoken to', v.use === 'Talk', w.text(v))) return; await w.key('KeyE');
  await talks(w, 'Cheuk has said what he wants', (s) => s.step === 'yard' && !s.talking);
};
const round = async (w) => {
  if (!(await goes(w, 'round, down, and in at the gate', TO_YARD))) return; let calls = 0, n = 0; const end = Date.now() + 110_000;
  while (Date.now() < end) { const v = await w.is(); if ((await now(w)).men) break; if (v.use === 'Call out') { calls++; await w.wait(500); await w.key('KeyE', 70); await w.wait(2800); w.say(`   called out, ${calls}:`, (await now(w)).text); continue; } const [x, z] = ROUND[n % ROUND.length], r = await w.e.walk(x, z, .7, 5, { flat: true, until: async () => (await w.is()).use === 'Call out' || (await now(w)).men > 0 }); if (r.d < 1.3) n++; }
  let q = await till(w, (s) => s.men >= 5, 10); w.check('he has called out three times, and five men come over the wall', calls === 3 && q.men === 5, `${calls} times, ${short(q)}`); await w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
  for (let i = 0; i < 6 && (q = await now(w)).step === 'yard'; i++) { const r = await w.e.fight(60); w.say('   a fight', JSON.stringify({ won: r.won, down: r.down, secs: r.secs, blows: r.blows, low: r.low, max: r.max })); await w.wait(1500); } q = await now(w); w.check('and are beaten', q.step === 'nurse', short(q));
};
const nurse = (option, n) => async (w) => {
  await goes(w, 'to the wall', [[-134.6, -58], [-134.6, -65.6], [-130.6, -65.4]].slice((await now(w)).x < -128 ? 0 : 2), .8); await talks(w, `she has his answer: ${option}`, (q) => q.chose === option && !q.talking, n);
};
const ends = (option) => async (w) => {
  const first = await now(w); w.check('the story still waits for his last words', !first.done, short(first));
  if (option === 'through') { await w.wait(1200); if (!(await use(w, 'Do up the bootlace', 12, 6500))) return; const q = await till(w, (s) => s.step === 'keep-it', 60); w.check('they have been to the store and are over the wall again', q.step === 'keep-it', short(q)); }
  else { await w.wait(9000); w.say('   ', (await now(w)).text); }
  await goes(w, 'out at the gate, up, and to him', [[-134.6, -65.4], [-134.6, -57.6], ...HOME]); const v = await w.until((q) => q.use === 'Talk', 6); if (v.use === 'Talk') await w.key('KeyE'); await talks(w, 'the last words', (s) => s.done); await w.wait(5000); const q = await now(w); w.check('it is done, and paid', q.done && q.chose === option, short(q)); w.say('   it says:', await w.words(400));
};
const week = (option) => async (w) => { await w.again('a week later'); let heard = ''; await goes(w, 'to him', option === 'back' ? [[-128.6, -46.5], ...TO_YARD.slice(1, 4)] : [[-131, -44.6], [-133.4, -43.4]], .6); await till(w, () => false, 9, (q) => { if (q.text && !heard.includes(q.text)) heard += ` ${q.text}`; }); w.say('   heard:', heard); w.check('he has something to say', heard.length > 10); };
const ready = async (w) => { await w.p.evaluate((id) => { const v = window.one.visit, s = v.quests.save; if (!s.over.some((q) => q.id === 'm7')) s.over.push({ id: 'm7', how: 'done' }); s.over = s.over.filter((q) => q.id !== id); delete s.on[id]; delete s.chose[`${id}.nurse`]; delete s.past[id]; }, ID); };

export default [
  ['stair', 200, async (w) => { await w.open(); await ready(w); await stair(w); }], ['round', 260, round], ['back', 110, nurse('back', 1)], ['they-came', 150, ends('back')], ['week', 120, week('back')],
  ['anew', 150, async (w) => { await ready(w); await w.again('from the beginning'); await stair(w); }], ['round-2', 260, round], ['through', 110, nurse('through', 2)], ['lace', 190, ends('through')], ['week-2', 120, week('through')],
  ['leaps', 60, async (w) => { for (const [what, at, to, low] of [['the west wall of the yard', [-136.4, 173.05, -62], w.WEST, 172], ['the west wall of the court', [-136.4, 176.05, -46], w.WEST, 175], ['the back stair', [-120.5, 178.6, -42.9], w.SOUTH, 175], ['the landing', [-117, 180.05, -42.4], w.EAST, 175]]) await w.leaps(what, at, to, low); }],
];
