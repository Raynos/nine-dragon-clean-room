// Put Out That Light, in the lane under Sparrow Town's street: his lamp is taken, the scarf, Sau overhead, three lamps and six men in the dark, and Sau again, once
// with each answer. By script: the save (mission 12 done), where each part begins, and the story taken back for the second answer. All else is by the keys.
export const save = 'after-mission-6', as = { level: 12, coins: 600 }, url = '?city=city&stories=all', opens = ['sparrow-town', 'lampless-lane'];
const ID = 'put-out-that-light', Y = 64.05, W = (s, q) => [190.95 + 0.0337 * s - 0.9994 * q, Y, 189 + 0.9994 * s + 0.0337 * q];
const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, h = o.game.hero.pos, r = document.querySelector('.talk-reply'), text = [...document.querySelectorAll('[class*=talk], [class*=caption]')].filter((x) => x.getBoundingClientRect().width).map((x) => x.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean)[0] ?? '';
  const lamps = []; o.game.scene.traverse((m) => { if (m.material?.name === 'Lamp on the floor' && m.visible && m.parent?.visible) lamps.push([m.position.x, m.position.z, m.rotation.y]); });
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
  await w.put(W(1, 0), w.SOUTH, 6000); let q = await till(w, (s) => s.marks.length > 0, 20); w.check('the mark is where the scarf falls, and he sees nobody', q.marks.length === 1, q.marks.join());
  await goes(w, 'down the lane', 7, 0); q = await till(w, (s) => s.step === 'scarf', 8); if (!w.check('a scarf has fallen, and it is his', q.step === 'scarf', short(q))) return;
  if (walksOn) { await goes(w, 'past it, with his lamp', 12.6, 0.2); await w.wait(3500); q = await now(w); w.check('the story still waits at the scarf', q.step === 'scarf', short(q)); await goes(w, 'and back to it', 9.6, 0.1); }
  else await goes(w, 'to it', 9, 0.1); if (!(await use(w, 'Put it on', 6))) return; await talks(w, 'Sau has said why', (s) => s.step === 'lamps' && !s.talking);
};
/** the drums and crates: s, q, half as long, half as wide (CRATES in the lane's shapes) */
const HIDES = [[17.6, -1.75, 0.6, 0.55], [22, 1.65, 0.65, 0.6], [27.4, -1.7, 0.7, 0.55], [31.6, 1.6, 0.55, 0.6]], SEES = 9;
const own = (x, z) => { const a = x - 190.95, b = z - 189; return [0.0337 * a + 0.9994 * b, 0.0337 * b - 0.9994 * a]; };
const hidden = ([s, q], [S, Q]) => HIDES.some(([cs, cq, hs, hq]) => { for (let k = 0.05; k < 1; k += 0.05) if (Math.abs(s + (S - s) * k - cs) < hs && Math.abs(q + (Q - q) * k - cq) < hq) return true; return false; });
/** the next step on the way to whoever is nearest, from behind, that no lamp falls on: as the rules' own player goes (Unseen.wise) */
const steals = (h, men) => {
  const near = [...men].sort((a, b) => Math.hypot(a.at[0] - h[0], a.at[1] - h[1]) - Math.hypot(b.at[0] - h[0], b.at[1] - h[1]))[0], goal = [near.at[0] - near.to[0] * 1.2, near.at[1] - near.to[1] * 1.2]; let best = h, least = Infinity;
  for (let i = 0; i <= 16; i++) {
    const r = i === 16 ? 0 : 1.6, a = (i / 16) * Math.PI * 2, p = [h[0] + Math.cos(a) * r, h[1] + Math.sin(a) * r]; if (p[1] < -2 || p[1] > 1.95 || HIDES.some(([cs, cq, hs, hq]) => Math.abs(p[0] - cs) < hs + 0.45 && Math.abs(p[1] - cq) < hq + 0.45)) continue;
    const danger = Math.max(0, ...men.map((m) => { const d = Math.hypot(p[0] - m.at[0], p[1] - m.at[1]); return d < SEES + 1.5 && !hidden(m.at, p) ? Math.max(0, ((p[0] - m.at[0]) * m.to[0] + (p[1] - m.at[1]) * m.to[1]) / (d || 1) - 0.35) * (SEES + 2 - d) : 0; })), c = Math.hypot(p[0] - goal[0], p[1] - goal[1]) + danger * 6; if (c < least) { least = c; best = p; }
  }
  return best;
};
const lamps = async (w) => {
  let q = await till(w, (s) => s.lamps.length > 0, 6), best = q.lamps.length, back = 0, was = q.s, last = 0; const from = Date.now(); w.check('three lamps come down the lane', best === 3, short(q));
  while (Date.now() - from < 150_000 && !(q = await now(w)).men && q.step === 'lamps') {
    const n = q.lamps.length; if (n < best) { best = n; w.say(`    ${3 - n} out after ${((Date.now() - from) / 1000).toFixed(0)} s`); } if (Math.abs(q.s - was) > 2.5) back++; was = q.s;
    if (q.asks) { if (Date.now() - last > 250) { last = Date.now(); await w.key('KeyE', 70); } else await w.wait(50); continue; } if (!n) { await w.wait(80); continue; }
    const v = await w.is(), h = own(v.x, v.z), men = q.lamps.map(([x, z, f]) => { const a = own(x, z), b = own(x + Math.sin(f), z + Math.cos(f)); return { at: a, to: [b[0] - a[0], b[1] - a[1]] }; }), to = steals(h, men);
    /* (the page's time goes on only while he waits or walks) */ if (Math.hypot(to[0] - h[0], to[1] - h[1]) < 0.1) { await w.wait(60); continue; } const [x, , z] = W(to[0], to[1]); await w.e.walk(x, z, 0.3, 0.25, { flat: true });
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
