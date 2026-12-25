// What every mission's walk needs (tools/walks/<name>.mjs), once for all: each part begins from a save of its own, so that one stop hides nothing of the rest; he is played by the
// mission's own hands (tests/one/m<N>-keys.ts); his body has to be drawn where he is; and one part loses a fight, one opens the page again.
//
//   import { mission } from '../zone/mission-kit.mjs';
//   const HANDS = 'tests/one/m6-keys.ts', M = mission({ id: 'm6', hands: HANDS, begins: {
//     'exchange to cart': ['exchange', 'exchange', [171, 210.1, 47]] } });          the part: its step, the beat he is in the middle of (null: none), and where he stands
//   export const save = 'night-market', url = M.page, brings = [HANDS];
//   export default M.parts([M.opens(), M.plays('exchange', 'cart', 200), M.again('exchange', 200), M.beaten('exchange'), M.ends()]);
//
// Shut missions too: the page is asked with `stories=all`, and `from` sets the save (src/zone/stories/from.ts).
// An open one is asked as a player asks for it (`open: true`), and only a part that begins from its own save says more.
const CITY = '?city=city', ALL = '&stories=all', /** m */ APART = 3;

/** (in the page) he and those who are after him, so that a part that stops says where */
const MEN = () => { const g = window.one.game, f = (v) => v.toFixed(1), h = g.hero.pos, p = window.one.playing, near = g.fight.foes.filter((x) => x.awake && Math.hypot(x.pos.x - h.x, x.pos.z - h.z) < 14); return `he ${f(h.x)} ${f(h.y)} ${f(h.z)} ${g.hero.st} ${g.hero.hold?.id ?? ''}, ${p?.offer?.text ?? ''} ${p?.prompt?.text ?? ''} ${p?.count ?? ''}; ${near.map((x) => `${x.id}${x.alive ? '' : ' dead'} ${f(x.pos.x)} ${f(x.pos.y)} ${f(x.pos.z)} ${Math.round(x.hp)}`).join(', ')}`; };

/** by mission: where its walks begin in the middle of it, [step, beat, [x, y, z]]. tests/zone/in-the-way.test.ts lays the ways between them */ export const BEGINS = {};
export function mission({ id, hands, begins = {}, open = false }) {
  BEGINS[id] = { ...BEGINS[id], ...begins };
  const PAGE = open ? CITY : `${CITY}${ALL}`;
  /** where the story stands. (In the free city something is always `playing`: what counts is whether his hands are his) */
  const story = (w) => w.p.evaluate((m) => { const o = window.one, q = o?.visit?.quests, p = o?.playing; return { beat: o?.visit?.file.mine.live.get('beat')?.at[m] ?? null, step: q?.step(m)?.id ?? null, done: !!q?.done(m), talking: !!o?.words?.talking, plays: !!p && p.hands === 'none', black: p?.black ?? null }; }, id);
  /** he, and whether his body is drawn where he is: on Yun's back it once hung 249 m away, and no walk saw it */
  const body = (w) => w.p.evaluate(() => { const { him, hero, filmed, fight } = window.one.game, a = him?.group.position, b = hero.pos; return { far: !a || filmed ? 0 : Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), hp: fight.fighter.hp, down: fight.fighter.down || hero.dead, near: fight.foes.filter((f) => f.alive && f.awake && !f.yielded).length, time: fight.time, kinder: fight.kinder ?? 1 }; });
  const from = async (w, name) => {
    const [step, beat, at] = begins[name]; w.say(`   begins from a save of its own: step ${step}, beat ${beat ?? 'none'}`);
    if (!(await w.open(`${CITY}${ALL}&from=${id}.${step}${beat ? `.${beat}` : ''}${at ? `&stand=${at.join(',')}` : ''}`))) return false;
    /* (a step that only asks him to be there is done as the page opens, for he stands there: what goes on is the beat) */ const s = await story(w); return w.check(`the story is at ${beat ?? step}`, beat ? s.beat === beat || (s.step === step && s.plays) : s.step === step, JSON.stringify(s));
  };
  /** nothing is black for longer than 40 s, and that is looked at all the while */
  const watch = () => { let off = 0, lost = '', dark = 0, most = 0, was = Date.now(); return { async look(w, beat) { const { far } = await body(w), { black } = await story(w), now = Date.now(); off = far > APART ? off + 1 : 0; if (off === 3) lost ||= `${far.toFixed(1)} m off in ${beat}`; dark = black ? dark + (now - was) / 1000 : 0; was = now; most = Math.max(most, dark); }, says(w) { w.check('his body is drawn where he is', !lost, lost || 'all the way'); w.check('nobody sits in the dark for more than 40 s', most < 40, `${most.toFixed(1)} s at most`); } }; };
  const by = async (w, to, secs) => {
    const still = new Set(), hears = (m) => { const b = /no bed of sound for (\S+)/.exec(m.text())?.[1]; if (b) still.add(b); if (/^him: |^set in anew|what was played here broke|not made beforehand/.test(m.text())) w.say(`   the page says: ${m.text().slice(0, 400)}`); }, { p } = w; p.on('console', hears);
    await w.p.evaluate(async (at) => { window.him = (await import(at)).plays(); }, w.brings[hands]); let was = '', t = {}, men = '', n = 0; const end = Date.now() + secs * 1000, there = () => (to === 'end' ? t.over : t.beat === to), eye = watch();
    while (Date.now() < end) { await w.wait(500); await eye.look(w, was); if (n++ % 6 === 0) { const is = await w.p.evaluate(MEN); if (is !== men) w.say(`      ${(men = is)}`); } t = await w.p.evaluate(() => window.him.told()); if (t.beat !== was) { was = t.beat; w.say(`   ${t.beat}: at ${t.at}, health ${t.hp} %, ${t.foes} enemies, ${t.keys} keys`); /* (played here with pictures) */ await w.shot?.(t.beat); } if (t.broke || there()) break; }
    await w.p.evaluate(() => window.him.stop()); p.off('console', hears); eye.says(w); w.check('every beat has its sound', !still.size, [...still].join(', ') || 'all of them'); return { held: there() && !t.broke, says: `${JSON.stringify(t.took)} tries ${JSON.stringify(t.tries)}${t.missed ? `, by finger, not to be pressed ${JSON.stringify(t.missed)}` : ''}${t.broke ? ` ${t.broke}` : ''}` };
  };
  /** by the W key to x, z, corrected as he goes: how far off it he ends */
  const goes = async (w, x, z, near = .6, secs = 9) => {
    const looks = (v) => w.p.evaluate((yaw) => { window.one.game.cam.yaw = yaw; }, Math.atan2(v.x - x, v.z - z)); let v = await w.is(); await looks(v); await w.p.keyboard.down('KeyW');
    for (const end = Date.now() + secs * 1000; Date.now() < end && Math.hypot(x - v.x, z - v.z) > near;) { await w.wait(40); v = await w.is(); await looks(v); }
    await w.p.keyboard.up('KeyW'); await w.wait(100); v = await w.is(); return Math.hypot(x - v.x, z - v.z);
  };
  /** along the corners a player's mark stands at ([x, y, z], ...), until he is by the last */
  const along = async (w, what, corners) => { for (const [i, [x, y, z]] of corners.entries()) { const far = await goes(w, x, z), v = await w.is(); if (far > 1.5 || Math.abs(v.y - y) > 1.3) return w.check(what, false, `stuck before corner ${i} (${x}, ${y}, ${z}): ${w.text(v)}`); } return w.check(what, true, w.text(await w.is())); };
  /** he speaks to whoever is there, and reads every line of it on, until the story is at `step` */
  const speaks = async (w, who, step) => {
    await w.key('KeyE'); await w.wait(900); let s = await story(w), n = 0; if (!w.check(`${who} speaks with him`, s.talking, JSON.stringify(s))) return;
    while (s.talking && n++ < 40) { await w.key('Enter'); await w.wait(700); s = await story(w); } w.check(`after ${who} the story goes on`, s.step === step && !s.talking, JSON.stringify(s));
  };
  /** the page opens: the first part, which everybody's walk needs */
  const opens = (name = 'the page', secs = 120) => [name, secs, Object.assign(async (w) => { await w.open(PAGE); }, { opens: true })];
  /** by keys from one beat to another; `end`: until the mission is over */
  const plays = (beat, to, secs) => [`${beat} to ${to}`, secs + 40, async (w) => { const { held, says } = await by(w, to, secs); w.check(`by keys from ${beat} to ${to}`, held, says); }];
  /** the page is shut in the middle and opened again: he is at the same step, and his hands come back */
  const again = (name = 'opened again', secs = 120) => [name, secs, async (w) => {
    const was = await story(w); await w.wait(3000); if (!(await w.open(PAGE))) return; let s = await story(w); const eye = watch(); for (const end = Date.now() + 45_000; Date.now() < end && (s.black || s.plays);) { await w.wait(500); await eye.look(w, s.beat); s = await story(w); }
    w.check('opened again, he is at the same step', !!s.step && s.step === was.step, `${JSON.stringify(was)} then ${JSON.stringify(s)} ${w.text(await w.is())}`); eye.says(w);
  }];
  /** He loses that fight once, on purpose: one blow from the end, and he doesn't defend himself. Then he stands before foes who are awake, at the same step.
   *  `goes`: where they don't come to him by themselves, his way back to them once he is up */
  const beaten = (name = 'beaten once', secs = 120, goes = null) => [name, secs, async (w) => {
    let v = await body(w); for (const end = Date.now() + 30_000; Date.now() < end && !v.near;) { await w.wait(300); v = await body(w); } const was = await story(w); if (!w.check('somebody fights him', v.near > 0, `${JSON.stringify(v)} ${JSON.stringify(was)} ${await w.p.evaluate(MEN)}`)) return;
    let lone = 0; for (const end = Date.now() + (goes ? 80_000 : 40_000); Date.now() < end && !v.down;) { await w.p.evaluate(() => { const f = window.one.game.fight.fighter; if (f.alive) f.hp = Math.min(f.hp, 1); }); await w.wait(60); v = await body(w); /* (whoever was at him has lost him, in the dark for instance: he goes and is found again) */ lone = v.near ? 0 : lone + 1; if (goes && lone > 50 && !v.down) { lone = 0; await goes(w); v = await body(w); } } if (!w.check('he is struck down', v.down, JSON.stringify(v))) return;
    const since = Date.now(), fell = v.time; let went = false; for (await w.wait(1500), v = await body(w); Date.now() - since < 40_000 && (v.down || !v.near);) { await w.wait(200); v = await body(w); if (goes && !went && !v.down && !(await story(w)).black) { went = true; await goes(w); v = await body(w); } }
    const s = await story(w); w.check('he is up again, and they fight on', !v.down && v.near > 0 && s.step === was.step, `after ${((Date.now() - since) / 1000).toFixed(1)} s, ${JSON.stringify(v)} ${JSON.stringify(s)} ${w.text(await w.is())}`);
    /* (by the page's own time: a slow machine is not the game) */ w.check('it goes on within 20 s, and a little kinder', v.time - fell <= 20 && v.kinder < 1, `${(v.time - fell).toFixed(1)} s, a blow is worth ${v.kinder}`);
  }];
  /** it is over, the log says so, and something is named as the next goal */
  const ends = (secs = 60) => ['when it is over', secs, async (w) => {
    let s = await story(w); for (const end = Date.now() + 20_000; Date.now() < end && !s.done;) { await w.wait(500); s = await story(w); } w.check('the mission is over', s.done, JSON.stringify(s)); await w.wait(4000);
    const next = await w.p.evaluate(() => window.one.game && [...document.querySelectorAll('.mmo-track')].map((e) => e.innerText.replace(/\s+/g, ' ')).join(' | ')); w.check('the tracker names a next goal', !!next, next || 'none');
    /* (behind him may stand what he has just sat on: one way that is free is enough, and all four are told) */ const far = {}; for (const key of ['KeyS', 'KeyA', 'KeyD', 'KeyW']) { const a = await w.is(); await w.p.keyboard.down(key); await w.wait(1200); await w.p.keyboard.up(key); await w.wait(300); const b = await w.is(); far[key] = +Math.hypot(b.x - a.x, b.z - a.z).toFixed(1); }
    w.check('and he can walk on', Math.max(...Object.values(far)) > 1.5, `${JSON.stringify(far)} ${w.text(await w.is())}`);
  }];
  /** Each part goes on from the one before it if that one held; or else, and asked for by itself, from its own save. After `opens` too: there he only stands where the walk's save has him. (One that left the page somewhere else spoils nothing) */
  const parts = (all) => { let held = null; return all.map(([name, secs, play], i) => [name, secs + (begins[name] ? 60 : 0), async (w) => {
    const { check } = w; let ok = true; w.check = (what, yes, ...more) => { ok &&= !!yes; return check(what, yes, ...more); };
    try { if (!begins[name] || (i > 0 && held === all[i - 1][0] && !all[i - 1][2].opens) || (await from(w, name))) await play(w); } catch (e) { ok = false; throw e; } finally { w.check = check; held = ok ? name : null; }
  }]); };
  return { page: PAGE, story, body, from, goes, along, speaks, opens, plays, again, beaten, ends, parts };
}
