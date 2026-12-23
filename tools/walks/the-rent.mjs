// Mission 2, The Rent, in the city by real keys, from the stair of the Night Market to the envelope in car nine, and then the last talk; the page is closed and opened again before the King. Each part goes on where the one before it ended, so the whole of it is one walk; where one does not hold, the next begins from a save of its own.
// tests/one/m2-keys.ts plays. The mission is still shut to players: `stories=all`. No picture is drawn.
const HANDS = 'tests/one/m2-keys.ts', PAGE = '?city=city&stories=all';
export const save = 'night-market', url = PAGE, brings = [HANDS];
const story = (w) => w.p.evaluate(() => { const o = window.one, q = o?.visit?.quests; return { beat: o?.visit?.file.mine.live.get('beat')?.at.m2 ?? null, step: q?.step('m2')?.id ?? null, done: !!q?.done('m2'), talking: !!o?.words?.talking, /* (in the free city something is always `playing`: what counts is whether he has his hands) */ plays: o?.playing?.hands === 'none', black: o?.playing?.black ?? null }; });
/** (until it opens, a mission that isn't in the city yet is refused there) */ const lets = (w) => w.p.evaluate(() => { window.one.visit.quests.elsewhere = () => false; });
const plays = (from, to, secs) => [`${from} to ${to}`, secs + 40, async (w) => {
  await w.p.evaluate(async (at) => { window.him = (await import(at)).plays(); }, w.brings[HANDS]); let was = '', t = {}, men = '', n = 0, off = 0, lost = ''; const end = Date.now() + secs * 1000, there = () => (to === 'end' ? t.over : t.beat === to);
  const IS = () => { const g = window.one.game, f = (v) => v.toFixed(1), h = g.hero.pos, near = g.fight.foes.filter((x) => x.awake && Math.hypot(x.pos.x - h.x, x.pos.z - h.z) < 14); return `he ${f(h.x)} ${f(h.y)} ${f(h.z)} ${g.hero.st} ${g.hero.hold?.id ?? ''}, ${window.one.playing?.offer?.text ?? ''} ${window.one.playing?.prompt?.text ?? ''}; ${near.map((x) => `${x.id}${x.alive ? '' : ' dead'} ${Math.round(x.hp)}`).join(', ')}`; };
  while (Date.now() < end) { await w.wait(500); if (n++ % 6 === 0) { const is = await w.p.evaluate(IS); if (is !== men) w.say(`      ${(men = is)}`); } /* (his body is drawn where he is: on her back it once hung at twice his place, and nobody carried anybody) */ const far = await w.p.evaluate(() => { const { him, hero, filmed } = window.one.game, a = him?.group.position, b = hero.pos; return !a || filmed ? 0 : Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); }); off = far > 3 ? off + 1 : 0; if (off === 3) lost = `${far.toFixed(1)} m off in ${was}`; t = await w.p.evaluate(() => window.him.told()); if (t.beat !== was) { was = t.beat; w.say(`   ${t.beat}: at ${t.at}, health ${t.hp} %, ${t.foes} enemies, ${t.keys} keys`); } if (t.broke || there()) break; }
  await w.p.evaluate(() => window.him.stop()); w.check('his body is drawn where he is', !lost, lost || 'all the way'); w.check(`by keys from ${from} to ${to}`, there() && !t.broke, `${JSON.stringify(t.took)} tries ${JSON.stringify(t.tries)}${t.broke ? ` ${t.broke}` : ''}`);
}];
/** by the W key to x, z, corrected as he goes: how far off it he ends */
const goes = async (w, x, z, near = .6, secs = 9) => {
  const looks = (v) => w.p.evaluate((yaw) => { window.one.game.cam.yaw = yaw; }, Math.atan2(v.x - x, v.z - z)); let v = await w.is(); await looks(v); await w.p.keyboard.down('KeyW');
  for (const end = Date.now() + secs * 1000; Date.now() < end && Math.hypot(x - v.x, z - v.z) > near;) { await w.wait(40); v = await w.is(); await looks(v); }
  await w.p.keyboard.up('KeyW'); await w.wait(100); v = await w.is(); return Math.hypot(x - v.x, z - v.z);
};
/** along the corners a player's mark stands at, until he is by the last */
const along = async (w, what, corners) => { for (const [i, [x, y, z]] of corners.entries()) { const far = await goes(w, x, z), v = await w.is(); if (far > 1.5 || Math.abs(v.y - y) > 1.3) return w.check(what, false, `stuck before corner ${i} (${x}, ${y}, ${z}): ${w.text(v)}`); } return w.check(what, true, w.text(await w.is())); };
/** he speaks to whoever is there, and reads every line of it on */
const speaks = async (w, who, step) => {
  await w.key('KeyE'); await w.wait(900); let s = await story(w), n = 0; if (!w.check(`${who} speaks with him`, s.talking, JSON.stringify(s))) return;
  while (s.talking && n++ < 40) { await w.key('Enter'); await w.wait(700); s = await story(w); } w.check(`after ${who} the story goes on`, s.step === step && !s.talking, JSON.stringify(s));
};
/** Where each part begins if the one before it did not hold: the step of the story, the beat he is in the middle of, and where he stands. So one stop hides nothing of the rest */
const STEPS = ['climb', 'tea', 'footbridge', 'train', 'king', 'bag', 'carried-home'], BEGINS = {
  'carried to view': ['climb', 'carried', [8.2, 226.03, 88.55]], tea: ['tea', null, [159.4, 250.15, -19.8]], footbridge: ['footbridge', null, [203.1, 251.02, 16.6]], 'the drop': ['train', null, [187, 285.05, -3.4]],
  'thieves to king': ['king', 'thieves', [187, 285.05, -3.4]], again: ['king', 'king', [187, 285.05, -3.4]], 'beaten by the King': ['king', 'king', [187, 285.05, -3.4]], 'king to six-forty': ['king', 'king', [187, 285.05, -3.4]], 'six-forty to off': ['bag', 'six-forty', [192.5, 279.18, 8]], 'the rent': ['carried-home', null, [192.5, 279.18, 8]],
};
/** the save is written anew, on a page of the same address where no game runs (a script, shown as its text), and the game is opened out of it */
const begins = async (w, name) => {
  const [step, beat, [x, y, z]] = BEGINS[name]; w.say(`   begins from a save of its own: step ${step}, beat ${beat ?? 'none'}`); let open = true; try { void w.p; } catch { open = false; } if (!open && !(await w.open(PAGE))) return false;
  await w.p.evaluate(() => { dispatchEvent(new Event('pagehide')); }); await w.p.goto(new globalThis.URL(w.brings[HANDS], w.p.url()).href);
  const kept = await w.p.evaluate(({ step, beat, at, past }) => {
    let n = 0; for (const k of Object.keys(localStorage)) {
      const who = /\.(mine|hero)\.1(\.was)?$/.exec(k)?.[1]; if (!who) continue; const v = JSON.parse(localStorage.getItem(k)), { parts } = v; n++;
      if (who === 'hero') { Object.assign(parts.spot, { on: 'city', at, ride: null }); Object.assign(parts.person, { level: Math.max(3, parts.person.level), told: Math.max(3, parts.person.told) }); }
      else { const { story } = parts; story.on = { ...story.on, m2: step }; story.over = story.over.filter((o) => o.id !== 'm2'); story.past.m2 = past; parts.beat.at = beat ? { m2: beat, 'm2 amid': 'yes' } : {}; }
      localStorage.setItem(k, JSON.stringify(v));
    }
    for (const k of Object.keys(localStorage)) if (/\.stood$/.test(k)) localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)), place: 'city', at })); return n;
  }, { step, beat, at: { x, y, z }, past: STEPS.slice(0, STEPS.indexOf(step)) });
  if (!w.check('its save is written', kept > 1, `${kept} parts`) || !(await w.open(PAGE))) return false; await lets(w); const s = await story(w); return w.check(`the story is at ${step}`, s.step === step, JSON.stringify(s));
};
/** the last part that held: only the one right after it goes on from there. Asked for by itself, a part begins from its own save as well */
let held = null;
const inTurn = ([name, secs, plays], i, all) => [name, secs + (BEGINS[name] ? 90 : 0), async (w) => {
  const { check } = w; let ok = true; w.check = (what, yes, ...more) => { ok &&= !!yes; return check(what, yes, ...more); };
  try { if (!BEGINS[name] || held === all[i - 1][0] || (await begins(w, name))) await plays(w); } catch (e) { ok = false; throw e; } finally { w.check = check; held = ok ? name : null; }
}];
export default [
  ['Yun', 180, async (w) => {
    if (!(await w.open(PAGE))) return; await lets(w); const v = await w.until((q) => /The Rent|Yun/.test(q.use ?? ''), 40); if (!w.check('Yun waits by the stair', /The Rent|Yun/.test(v.use ?? ''), w.text(v))) return;
    await w.key('KeyE'); const from = Date.now(); let s = await story(w); while (s.beat !== 'carried' && Date.now() - from < 90_000) { await w.wait(200); s = await story(w); if (typeof s.black === 'string') w.black = s.black; } w.check('her words stand on the black', !!w.black, w.black); w.check('she has him on her back at the foot of the wall', s.beat === 'carried' && s.step === 'climb', `${((Date.now() - from) / 1000).toFixed(1)} s, ${JSON.stringify(s)}`);
  }],
  plays('carried', 'view', 200),
  ['tea', 170, async (w) => {
    let s = await story(w); for (const end = Date.now() + 60_000; Date.now() < end && (s.step !== 'tea' || s.plays);) { await w.wait(500); s = await story(w); } if (!w.check('after the view he has his hands again, by the railing', s.step === 'tea' && !s.plays, `${JSON.stringify(s)} ${w.text(await w.is())}`)) return;
    if (!(await along(w, 'he walks through the hall to the tea counter', [[160, 250.2, -19], [171, 250.1, -2], [177, 250.1, 9], [180, 250.1, 12], [188.5, 250.2, 12], [191.2, 251.4, 12], [192.4, 251.4, 13], [194.8, 251.4, 13], [196, 251.4, 11.9], [198.9, 251.4, 11.9], [201.6, 251, 12.2], [202.1, 251, 13.4], [202.2, 251, 14.6], [203.1, 251, 16.6]]))) return;
    const v = await w.until((q) => /Talk/.test(q.use ?? ''), 40); if (w.check('she can be spoken to when Shing has said his', /Talk/.test(v.use ?? ''), w.text(v))) await speaks(w, 'Mrs Fong', 'footbridge');
  }],
  ['footbridge', 170, async (w) => {
    const up = [0, 1, 2, 3, 4].flatMap((n) => { const y = 251.4 + n * 5.54; return [[198, y, 11.9], [198, y + 2.77, 17.8], [200, y + 2.77, 17.8], [200, y + 5.54, 11.9]]; });
    if (!(await along(w, "he climbs the porters' stair to the platform", [[202.2, 251, 14.6], [202.1, 251, 13.4], [201.6, 251, 12.2], [200, 251.4, 11.9], ...up, [198, 279.1, 11.9], [192.5, 279.1, 11.9]]))) return;
    if (!(await along(w, 'and by the iron stair on to the footbridge', [[192.5, 279.1, 16.9], [189.4, 279.1, 16.9], [187, 279.1, 16.2], [187, 285, 5.2], [187, 285, -4]]))) return;
    const v = await w.until((q) => /Talk/.test(q.use ?? ''), 10); if (w.check('Fei can be spoken to', /Talk/.test(v.use ?? ''), w.text(v))) await speaks(w, 'Fei', 'train');
  }],
  ['the drop', 90, async (w) => {
    if (!(await along(w, 'he stands at the gap in the railing', [[187, 285, -.7]]))) return; const v = await w.until((q) => /Jump/.test(q.use ?? ''), 50); if (!w.check('there is a roof under it to jump on to', /Jump/.test(v.use ?? ''), w.text(v))) return;
    await w.key('KeyE'); let s = await story(w), dark = 0; const from = Date.now(); while (Date.now() - from < 40_000 && !(s.beat === 'thieves' && !s.plays && s.black !== true)) { await w.wait(200); dark += s.black === true ? .2 : 0; s = await story(w); }
    w.check('he lands on the 6:10, and there is light again in car nine', s.beat === 'thieves' && s.step === 'king' && s.black !== true, `${dark.toFixed(1)} s of darkness, ${JSON.stringify(s)} ${w.text(await w.is())}`);
  }],
  plays('thieves', 'king', 240),
  ['again', 120, async (w) => {
    await w.wait(3000); if (!(await w.open(PAGE))) return; await lets(w); let s = await story(w); for (const end = Date.now() + 70_000; Date.now() < end && !(s.plays === false && s.black !== true && s.beat === 'king' && Math.abs((await w.is()).y - 282.1) < .6);) { await w.wait(500); s = await story(w); }
    const v = await w.is(); w.check('opened again, he is on the roof before the King', s.beat === 'king' && s.step === 'king' && Math.abs(v.y - 282.1) < .6, `${JSON.stringify(s)} ${w.text(v)}`);
  }],
  ['beaten by the King', 90, async (w) => {
    /* (one blow from the end, and he doesn't defend himself) */ const is = () => w.p.evaluate(() => { const { fight, hero } = window.one.game, king = fight.foes.find((f) => /king/i.test(f.name ?? '')); return { hp: Math.round(fight.fighter.hp), down: fight.fighter.down, dead: hero.dead, king: king ? { awake: king.awake, hp: Math.round(king.hp) } : null }; });
    let v = await is(); for (const end = Date.now() + 20_000; Date.now() < end && !v.king?.awake;) { await w.wait(300); v = await is(); } await w.p.evaluate(() => { window.one.game.fight.fighter.hp = 1; });
    for (const end = Date.now() + 30_000; Date.now() < end && !v.down && !v.dead;) { await w.wait(60); v = await is(); } if (!w.check('the King strikes him down', v.down || v.dead, JSON.stringify(v))) return;
    const from = Date.now(); await w.wait(1500); v = await is(); for (; Date.now() - from < 20_000 && !(v.king?.awake && !v.down && !v.dead);) { await w.wait(200); v = await is(); }
    const s = await story(w), at = await w.is(); w.check('he is up again before him, and the King fights on', !!v.king?.awake && !v.down && !v.dead && s.beat === 'king' && Math.abs(at.y - 282.1) < .6, `after ${((Date.now() - from) / 1000).toFixed(1)} s, ${JSON.stringify(v)} ${JSON.stringify(s)} ${w.text(at)}`);
  }],
  plays('king', 'six-forty', 420),
  plays('six-forty', 'off', 90),
  ['the rent', 120, async (w) => {
    let s = await story(w); for (const end = Date.now() + 20_000; Date.now() < end && (s.step !== 'carried-home' || s.plays);) { await w.wait(500); s = await story(w); } const v = await w.is(); w.check('he stands on the platform with his hands free', s.step === 'carried-home' && !s.plays && Math.abs(v.y - 279.1) < 1, `${JSON.stringify(s)} ${w.text(v)}`);
    /* (the way home is a walk of its own: here he is put to the market) */ await w.put([2.6, 226.1, 94.6], w.EAST, 6000); const u = await w.until((q) => /Talk/.test(q.use ?? ''), 30); if (!w.check('Mrs Fong is at her lamp post', /Talk/.test(u.use ?? ''), w.text(u))) return;
    await w.key('KeyE'); await w.wait(900); s = await story(w); for (let n = 0; s.talking && n < 40; n++) { await w.key('Enter'); await w.wait(700); s = await story(w); } w.check('the rent is paid, and the mission is over', s.done, JSON.stringify(s));
  }],
].map(inTurn);
