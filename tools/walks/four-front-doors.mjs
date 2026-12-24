// The Windows Still Dark, its last part, by keys: Mr Chiu at the rail after the ending, three doors and what each of them needs, his own room with both answers, and a week later.
// By script: the save (all missions over), the ways between the doors (he is put before each), and the story taken back for the second answer. All else is by the keys.
export const save = 'after-mission-6', as = { level: 20, coins: 600 }, url = '?city=city&stories=all';
const ID = 'the-windows-still-dark', STEPS = ['rail', 'columns', 'book', 'landing', 'round', 'doors', 'own', 'window'];
/** the four rooms as src/one/stories/city/windows/homes.ts has them: the middle of the floor, the way out, and the door's foot */
const ROOMS = [[-45.387, 21, 110.537, -1.5916, -48.986, 110.463], [222.273, 253.12, 106.836, 0.34592, 223.494, 110.222], [-181.939, 342.73, -109.226, 1.55544, -174.84, -109.117], [184.83, 398.07, -102.8, -1.5708, 181.38, -101.05]], STALL = [220.448, 111.799], RAIL = [-207.7, 250.2, 112.3];
const F = (n, x, z) => { const [mx, , mz, o] = ROOMS[n]; return [mx + Math.cos(o) * x + Math.sin(o) * z, mz - Math.sin(o) * x + Math.cos(o) * z]; };
const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, h = o.game.hero.pos, r = document.querySelector('.talk-reply'), text = [...document.querySelectorAll('[class*=talk], [class*=caption]')].filter((x) => x.getBoundingClientRect().width).map((x) => x.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean)[0] ?? '';
  return { step: q.save.on[id] ?? null, done: q.done(id), chose: q.save.chose[`${id}.window`] ?? null, homes: o.visit.won.fallen['three-front-doors'] ?? [], talking: !!o.words?.talking, replies: !!r && r.getBoundingClientRect().width > 0, text: text.slice(0, 160), use: o.playing?.use?.()?.word ?? null, prompt: o.playing?.prompt?.text ?? null, at: [h.x, h.y, h.z].map((v) => +v.toFixed(1)), xp: o.visit.earner.total };
}, ID);
const short = (q) => JSON.stringify(q), pic = (w, name) => w.shot?.(name);
const till = async (w, yes, secs, does = null) => { const end = Date.now() + secs * 1000; let q = await now(w), said = ''; while (!yes(q) && Date.now() < end) { if (q.text && q.text !== said) { said = q.text; w.say('   ', said); } await does?.(q); await w.wait(120); q = await now(w); } return q; };
const hears = async (w, says, secs, what) => { let all = ''; await till(w, () => says.every((s) => s.test(all)), secs, (q) => { if (q.text && !all.includes(q.text)) all += ` ${q.text}`; }); return w.check(what, says.every((s) => s.test(all)), all.trim()); };
const talks = async (w, what, yes, answer = null) => {
  let pressed = 0; const q = await till(w, yes, 90, async (s) => {
    if (s.replies && answer) { await w.wait(500); await w.p.keyboard.down(`Digit${answer}`); for (let i = 0; i < 82; i++) await w.wait(17); await w.p.keyboard.up(`Digit${answer}`); await w.wait(300); return; }
    if (s.use === 'Talk' && !s.talking && Date.now() - pressed > 1500) { pressed = Date.now(); await w.key('KeyE', 70); return; }
    if (s.talking && !s.replies && Date.now() - pressed > 1100) { pressed = Date.now(); await w.key('KeyE', 60); }
  }); return w.check(what, yes(q), short(q));
};
const goes = async (w, what, [x, z], near = 0.4, secs = 12) => { const r = await w.e.walk(x, z, near, secs, { flat: true }); return w.check(what, r.d < near + 0.4, `${r.d.toFixed(1)} m off, ${r.took.toFixed(1)} s`); };
/** (what is held stands as a prompt of its own) */
const use = async (w, word, ms = 70, after = 1800) => { const is = (s) => s.use === word || s.prompt === word, q = await till(w, is, 6); if (!w.check(`"${word}" is offered`, is(q), short(q))) return false; await w.key('KeyE', ms); await w.wait(after); return true; };
/** by script: every mission is over, and he is at that step (null: the story is over, with that answer) */
const ready = async (w, step, chose = null) => { await w.p.evaluate(([id, all, step, chose]) => {
  const v = window.one.visit, s = v.quests.save; s.over = s.over.filter((q) => q.id !== id && !/^m\d+$/.test(q.id)); for (let i = 1; i <= 20; i++) s.over.push({ id: `m${i}`, how: 'done' }); delete s.chose[`${id}.window`]; delete s.on[id]; if (step) { s.on[id] = step; s.past[id] = all.slice(0, all.indexOf(step)); if (step !== 'own' && step !== 'window') delete v.won.fallen['three-front-doors']; } else { s.over.push({ id, how: 'done' }); s.chose[`${id}.window`] = chose; }
}, [ID, STEPS, step, chose]); await w.again(`at ${step ?? `the end, ${chose}`}`); };
/** before that door, two metres out, and the last steps by keys */
let brings = null;
/** (four-front-doors-on-foot.mjs: he comes to every door on his own feet) */
export const onFoot = (f) => { brings = f; };
const before = async (w, n) => { if (brings) return brings(w, n); const [, , , o, x, z] = ROOMS[n], y = ROOMS[n][1] - 2.95; await w.put([x + Math.sin(o) * 1.6, y, z + Math.cos(o) * 1.6], o + Math.PI, 9000); await pic(w, `door ${n} from the street`); return goes(w, `to door ${n}`, [x, z]); };
const inn = async (w, n, word = 'Knock') => { if (!(await use(w, word))) return false; const q = await now(w); return w.check(`he is in room ${n}`, Math.abs(q.at[1] - ROOMS[n][1]) < 0.4, short(q)); };
const out = async (w, n) => { await goes(w, 'to the door', F(n, 0, 0.8)); if (!(await use(w, 'Go out'))) return false; const q = await now(w); return w.check('he is in the street again', Math.abs(q.at[1] - ROOMS[n][1] + 3) < 0.5, short(q)); };
const homes = async (w, n) => { const q = await now(w); w.check(`home ${n} has its lamp`, q.homes.includes(n), short(q)); };

const meter = async (w) => {
  if (!(await before(w, 0)) || !(await inn(w, 0))) return; await pic(w, 'her candle'); await goes(w, 'to her', F(0, 0.75, -0.25)); await talks(w, 'why the lamp stays off', (q) => !q.talking && q.use !== 'Talk' && !q.text); await pic(w, 'she holds the switch');
  await goes(w, 'to the meter', F(0, 0.05, -0.95)); if (!(await use(w, 'Unscrew the meter', 3400, 500))) return; await pic(w, 'the meter is off'); await goes(w, 'to her with it', F(0, 0.95, -0.3)); if (!(await use(w, 'Give it to her', 70, 1300))) return; await w.put([F(0, 0.1, 0.5)[0], ROOMS[0][1] + 0.05, F(0, 0.1, 0.5)[1]], ROOMS[0][3] + 2.2, 200); await pic(w, 'she turns it over'); await w.wait(1500); await pic(w, 'the drawer'); await w.wait(2600); await pic(w, 'her lamp is on'); await homes(w, 0); await out(w, 0); await pic(w, 'her window, from the street');
};
const bulb = async (w) => {
  if (!(await before(w, 1)) || !(await inn(w, 1))) return; await pic(w, 'four sockets'); await goes(w, 'to the father', F(1, 0.05, 0.35)); await hears(w, [/\S/], 8, 'he says what they did'); await pic(w, 'the family'); await w.wait(6000); await out(w, 1);
  await goes(w, 'to the stall', STALL, 0.5); await pic(w, 'the stall'); if (!(await use(w, 'Take a bulb', 70, 500))) return; await goes(w, 'back to them', [ROOMS[1][4], ROOMS[1][5]]); if (!(await inn(w, 1))) return; await goes(w, 'to him again', F(1, 0.05, 0.5)); if (!(await use(w, 'Give him the bulb', 70, 1900))) return;
  await pic(w, 'he lifts her'); await w.wait(1500); await pic(w, 'it is on'); await hears(w, [/\S/], 8, 'what the girl says'); await w.wait(4500); await pic(w, 'four under a lamp'); await homes(w, 1); await out(w, 1);
};
const chair = async (w) => {
  if (!(await before(w, 2)) || !(await inn(w, 2))) return; await pic(w, 'the chair'); await goes(w, 'to the chair', F(2, 0, 0.35)); await hears(w, [/\S/], 8, 'he wants to see somebody else first'); await w.wait(3500); if (!(await use(w, 'Sit down', 70, 2500))) return; await pic(w, 'he sits in the light');
  let q; await hears(w, [/\S/], 8, 'what he says of it'); q = await till(w, (s) => s.prompt === 'Get up', 12); w.check('he may get up', q.prompt === 'Get up', short(q)); await w.key('KeyE', 70); await w.wait(5000); await pic(w, 'he looks at the ceiling'); await homes(w, 2); await out(w, 2);
};
const answers = (chose, n) => async (w) => {
  if (!(await before(w, 3))) return; let q = await till(w, (s) => s.step === 'window', 6); w.check('he is at the fourth', q.step === 'window', short(q)); if (!(await inn(w, 3, 'Go in'))) return; await pic(w, 'his room'); await goes(w, 'to him', F(3, 0.1, -0.35)); await talks(w, `his answer: ${chose}`, (s) => s.chose === chose && !s.talking, n); await w.wait(2600); await pic(w, `${chose}, first`);
  await hears(w, [/\S/], 12, 'what is said then'); await pic(w, `${chose}, then`); q = await now(w); w.check('it is done, and paid', q.done, short(q)); if (chose === 'dark') { q = await till(w, (s) => s.prompt === 'Get up', 25); w.check('he sits beside him as long as he likes', q.prompt === 'Get up', short(q)); await w.key('KeyE', 70); await w.wait(1200); } else await w.wait(5000); await out(w, 3);
};
const later = (chose) => async (w) => { await ready(w, null, chose); if (!(await before(w, 3)) || !(await inn(w, 3))) return; await hears(w, [/\S/], 9, `a week later, ${chose}`); await pic(w, `a week later, ${chose}`); await out(w, 3); };

export { answers, bulb, chair, goes, homes, later, meter, now, pic, RAIL, ready, ROOMS, short, talks };

export default [
  ['round', 120, async (w) => { if (!(await w.open())) return; await ready(w, 'round'); await w.put([RAIL[0] - 3.5, RAIL[1], RAIL[2] + 0.6], 1.6, 3000); await pic(w, 'Chiu at the rail'); await goes(w, 'to him', [RAIL[0] - 1.1, RAIL[2]], 0.5); await talks(w, 'he asks him along', (q) => q.step === 'doors' && !q.talking); }],
  ['meter', 150, meter],
  ['anew', 90, async (w) => { await w.again('one home has its lamp', [ROOMS[0][4], 18.05, ROOMS[0][5]]); await w.wait(1500); const q = await now(w); w.check('it is kept, and nobody asks him in again', q.homes.length === 1 && q.step === 'doors' && q.use !== 'Knock', short(q)); }],
  ['bulb', 170, bulb],
  ['chair', 150, async (w) => { await chair(w); const q = await till(w, (s) => s.step === 'own', 10); w.check('three doors: now his own', q.step === 'own', short(q)); }],
  ['on', 150, answers('on', 1)],
  ['on-week', 100, later('on')],
  ['dark', 170, async (w) => { await ready(w, 'own'); await answers('dark', 2)(w); }],
  ['dark-week', 100, later('dark')],
];
