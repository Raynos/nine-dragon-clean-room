// Put Out That Light, in the lane under Sparrow Town's street: his lamp is taken, the scarf, Sau overhead, three lamps and six men in the dark, and Sau again, once
// with each answer. By script: the save (mission 12 done), where each part begins, and the story taken back for the second answer. All else is by the keys.
export const save = 'after-mission-6', as = { level: 12, coins: 600 }, url = '?city=city&stories=all', opens = ['sparrow-town', 'lampless-lane'];
const ID = 'put-out-that-light', Y = 64.05, W = (s, q) => [190.95 + 0.0337 * s - 0.9994 * q, Y, 189 + 0.9994 * s + 0.0337 * q];
const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, h = o.game.hero.pos, r = document.querySelector('.talk-reply'), text = [...document.querySelectorAll('[class*=talk], [class*=caption]')].filter((x) => x.getBoundingClientRect().width).map((x) => x.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean)[0] ?? '';
  const lamps = []; o.game.scene.traverse((m) => { if (m.name === 'Lamp in a hand' && m.visible && m.parent?.visible) { const e = m.matrixWorld.elements; lamps.push([e[12], e[14]]); } });
  return { step: q.save.on[id] ?? null, done: q.done(id), chose: q.save.chose[`${id}.gas`] ?? null, talking: !!o.words?.talking, replies: !!r && r.getBoundingClientRect().width > 0, text: text.slice(0, 160), asks: o.playing?.prompt?.text ?? null, s: h.z - 189 - 0.0337 * (190.95 - h.x), hp: Math.round(o.game.fight.fighter.hp), men: o.game.fight.foes.filter((m) => m.alive && !m.yielded).length, marks: o.mmo.marks.filter((m) => m.id === id).map((m) => `${m.kind} ${m.at.x.toFixed(1)} ${m.at.z.toFixed(1)}`), lamps };
}, ID);
const short = ({ lamps, ...q }) => JSON.stringify({ ...q, s: +q.s.toFixed(1), lamps: lamps.length });
/** waits until `yes`, and says every new line on the screen */
const till = async (w, yes, secs, does = null) => { const end = Date.now() + secs * 1000; let q = await now(w), said = ''; while (!yes(q) && Date.now() < end) { if (q.text && q.text !== said) { said = q.text; w.say('   ', said); } await does?.(q); await w.wait(120); q = await now(w); } return q; };
const talks = async (w, what, yes, answer = null) => {
  let pressed = 0; const q = await till(w, yes, 70, async (s) => {
    if (s.replies && answer) { await w.wait(500); await w.p.keyboard.down(`Digit${answer}`); for (let i = 0; i < 82; i++) await w.wait(17); await w.p.keyboard.up(`Digit${answer}`); await w.wait(300); return; }
    if (s.talking && !s.replies && Date.now() - pressed > 1100) { pressed = Date.now(); await w.key('KeyE', 60); }
  }); return w.check(what, yes(q), short(q));
};
const goes = async (w, what, s, q, near = 0.6) => { const [x, , z] = W(s, q), r = await w.e.walk(x, z, near, 16, { flat: true }); return w.check(what, r.d < near + 0.5, `${r.d.toFixed(1)} m off, ${r.took.toFixed(1)} s`); };
const use = async (w, word, secs, hold = 0) => { const v = await w.until((q) => q.use === word, secs); if (!w.check(`"${word}" is offered`, v.use === word, w.text(v))) return false; await w.key('KeyE', hold || 70); await w.wait(300); return true; };

const scarf = (walksOn) => async (w) => {
  await w.put(W(1, 0), w.SOUTH, 6000); let q = await now(w); w.check('the mark is where the scarf falls, and he sees nobody', q.marks.length === 1, q.marks.join());
  await goes(w, 'down the lane', 7, 0); q = await till(w, (s) => s.step === 'scarf', 8); if (!w.check('a scarf has fallen, and it is his', q.step === 'scarf', short(q))) return;
  if (walksOn) { await goes(w, 'past it, with his lamp', 12.6, 0.2); await w.wait(3500); q = await now(w); w.check('the story still waits at the scarf', q.step === 'scarf', short(q)); await goes(w, 'and back to it', 9.6, 0.1); }
  else await goes(w, 'to it', 9, 0.1); if (!(await use(w, 'Put it on', 6))) return; await talks(w, 'Sau has said why', (s) => s.step === 'lamps' && !s.talking);
};
const lamps = async (w) => {
  let q = await now(w), best = q.lamps.length, back = 0, from = Date.now(), was = q.s; w.check('three lamps come down the lane', best === 3, short(q));
  // he waits behind the first drum until one has turned round near him, and goes after him
  while (Date.now() - from < 150_000 && !(q = await now(w)).men && q.step === 'lamps') {
    if (q.asks) { await w.key('KeyE', 70); await w.wait(250); const n = (await now(w)).lamps.length; if (n < best) { best = n; w.say(`    ${3 - n} out after ${((Date.now() - from) / 1000).toFixed(0)} s`); } continue; }
    if (Math.abs(q.s - was) > 3 && q.s < 12) back++; was = q.s; const h = await w.is(), near = q.lamps.map(([x, z]) => ({ x, z, d: Math.hypot(x - h.x, z - h.z), s: z - 189 })).sort((a, b) => a.d - b.d)[0];
    const old = near && (await w.wait(90), (await now(w)).lamps.map(([x, z]) => ({ z, d: Math.hypot(x - near.x, z - near.z) })).sort((a, b) => a.d - b.d)[0]), away = old && (old.z - near.z) * (near.z - h.z) > 0.0005;
    if (near && away && near.d < 9) await w.e.walk(near.x, near.z, 0.9, 0.6, { flat: true }); else { const [x, , z] = W(15.7, -1.9); if (Math.hypot(h.x - x, h.z - z) > 0.5) await w.e.walk(x, z, 0.35, 1.2, { flat: true }); else await w.wait(80); }
  }
  w.check('all three are out', best === 0 || q.men > 0 || q.step !== 'lamps', `${short(q)}, thrown back about ${back} times`); q = await till(w, (s) => s.men > 0, 12); w.check('six men are there in the dark', q.men > 0, short(q));
  for (let i = 0; i < 8 && (q = await now(w)).step === 'lamps'; i++) { const r = await w.e.fight(60); w.say('   a fight', JSON.stringify({ won: r.won, down: r.down, secs: r.secs, blows: r.blows, low: r.low, max: r.max })); await w.wait(1500); } q = await now(w); w.check('and beaten', q.step === 'gas', short(q));
};
const ends = (option, n) => async (w) => {
  await w.put(W(9, 0), w.NORTH, 1500); await goes(w, 'to Sau by the stair', 6, -0.2); await talks(w, `she has his answer: ${option}`, (q) => (option === 'out' ? q.done : q.step === 'row'), n);
  if (option === 'brick') { await w.wait(3000); let q = await till(w, (s) => !s.talking && !s.text, 40); w.say('   he stands at', q.s.toFixed(1)); w.check('he is on the stair\'s side of the wall', q.s < 3, short(q)); await goes(w, 'to the wall', 1.9, 0); if (!(await use(w, 'Lay the last row', 30, 3400))) return; }
  const q = await till(w, (s) => s.done, 40); w.check('it is done, and paid', q.done && q.chose === option, short(q)); await w.wait(9000); w.say('   it says:', await w.words(400));
  if (option === 'brick') { await w.e.walk(...[W(6, 0)[0], W(6, 0)[2]], 0.6, 4, { flat: true }); w.check('nobody goes through the wall', (await now(w)).s < 3.2, short(await now(w))); }
};
const week = (first) => async (w) => { await w.again('a week later'); let heard = ''; const [x, , z] = first ? W(4.5, -0.5) : W(1.2, 0); await w.e.walk(x, z, 0.6, 12, { flat: true }); await till(w, () => false, 14, (q) => { if (q.text && !heard.includes(q.text)) heard += ` ${q.text}`; }); w.say('   heard:', heard); w.check('she has something to say', heard.length > 10); };
const ready = async (w) => { await w.p.evaluate((id) => { const v = window.one.visit, s = v.quests.save; if (!s.over.some((q) => q.id === 'm12')) s.over.push({ id: 'm12', how: 'done' }); s.over = s.over.filter((q) => q.id !== id); delete s.on[id]; delete s.chose[`${id}.gas`]; delete s.past[id]; }, ID); };

export default [
  ['scarf', 170, async (w) => { await w.open(); await ready(w); await scarf(true)(w); }], ['lamps', 220, lamps], ['out', 150, ends('out', 1)], ['week', 120, week(true)],
  ['anew', 120, async (w) => { await ready(w); await w.again('from the beginning'); await scarf(false)(w); }], ['lamps-2', 220, lamps], ['brick', 170, ends('brick', 2)], ['week-2', 120, week(false)],
];
