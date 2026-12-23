// Mission 2, The Rent, in the city by real keys, from the stair of the Night Market to the envelope in car nine, and then the last talk; the page is closed and opened again before the King. Each part goes on where the one before it ended, so the whole of it is one walk.
// tests/one/m2-keys.ts plays. The mission is still shut to players: `stories=all`. No picture is drawn.
const HANDS = 'tests/one/m2-keys.ts', URL = '?city=city&stories=all';
export const save = 'night-market', url = URL, brings = [HANDS];
const story = (w) => w.p.evaluate(() => { const o = window.one, q = o?.visit?.quests; return { beat: o?.visit?.file.mine.live.get('beat')?.at.m2 ?? null, step: q?.step('m2')?.id ?? null, done: !!q?.done('m2'), talking: !!o?.words?.talking, /* (in the free city something is always `playing`: what counts is whether he has his hands) */ plays: o?.playing?.hands === 'none', black: o?.playing?.black ?? null }; });
/** (until it opens, a mission that isn't in the city yet is refused there) */ const lets = (w) => w.p.evaluate(() => { window.one.visit.quests.elsewhere = () => false; });
const plays = (from, to, secs) => [`${from} to ${to}`, secs + 40, async (w) => {
  await w.p.evaluate(async (at) => { window.him = (await import(at)).plays(); }, w.brings[HANDS]); let was = '', t = {}, men = '', n = 0; const end = Date.now() + secs * 1000, there = () => (to === 'end' ? t.over : t.beat === to);
  const IS = () => { const g = window.one.game, f = (v) => v.toFixed(1), h = g.hero.pos, near = g.fight.foes.filter((x) => x.awake && Math.hypot(x.pos.x - h.x, x.pos.z - h.z) < 14); return `he ${f(h.x)} ${f(h.y)} ${f(h.z)} ${g.hero.st} ${g.hero.hold?.id ?? ''}, ${window.one.playing?.offer?.text ?? ''} ${window.one.playing?.prompt?.text ?? ''}; ${near.map((x) => `${x.id}${x.alive ? '' : ' dead'} ${Math.round(x.hp)}`).join(', ')}`; };
  while (Date.now() < end) { await w.wait(500); if (n++ % 6 === 0) { const is = await w.p.evaluate(IS); if (is !== men) w.say(`      ${(men = is)}`); } t = await w.p.evaluate(() => window.him.told()); if (t.beat !== was) { was = t.beat; w.say(`   ${t.beat}: at ${t.at}, health ${t.hp} %, ${t.foes} enemies, ${t.keys} keys`); } if (t.broke || there()) break; }
  await w.p.evaluate(() => window.him.stop()); w.check(`by keys from ${from} to ${to}`, there() && !t.broke, `${JSON.stringify(t.took)} tries ${JSON.stringify(t.tries)}${t.broke ? ` ${t.broke}` : ''}`);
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
export default [
  ['Yun', 180, async (w) => {
    if (!(await w.open(URL))) return; await lets(w); const v = await w.until((q) => /The Rent|Yun/.test(q.use ?? ''), 40); if (!w.check('Yun waits by the stair', /The Rent|Yun/.test(v.use ?? ''), w.text(v))) return;
    await w.key('KeyE'); const from = Date.now(); let s = await story(w); while (s.beat !== 'carried' && Date.now() - from < 90_000) { await w.wait(200); s = await story(w); if (typeof s.black === 'string') w.black = s.black; } w.check('her words stand on the black', !!w.black, w.black); w.check('she has him on her back at the foot of the wall', s.beat === 'carried' && s.step === 'climb', `${((Date.now() - from) / 1000).toFixed(1)} s, ${JSON.stringify(s)}`);
  }],
  plays('carried', 'view', 200),
  ['tea', 170, async (w) => {
    let s = await story(w); for (const end = Date.now() + 60_000; Date.now() < end && (s.step !== 'tea' || s.plays);) { await w.wait(500); s = await story(w); } if (!w.check('after the view he has his hands again, by the railing', s.step === 'tea' && !s.plays, `${JSON.stringify(s)} ${w.text(await w.is())}`)) return;
    if (!(await along(w, 'he walks through the hall to the tea counter', [[160, 250.2, -19], [171, 250.2, -2], [186, 250.2, 12.9], [193, 251.4, 11.9], [198.9, 251.4, 11.9], [201.6, 251, 12.2], [203.1, 251, 14.4], [203.1, 251, 17]]))) return;
    const v = await w.until((q) => /Talk/.test(q.use ?? ''), 40); if (w.check('she can be spoken to when Shing has said his', /Talk/.test(v.use ?? ''), w.text(v))) await speaks(w, 'Mrs Fong', 'footbridge');
  }],
  ['footbridge', 170, async (w) => {
    const up = [0, 1, 2, 3, 4].flatMap((n) => { const y = 251.4 + n * 5.54; return [[198, y, 11.9], [198, y + 2.77, 17.8], [200, y + 2.77, 17.8], [200, y + 5.54, 11.9]]; });
    if (!(await along(w, "he climbs the porters' stair to the platform", [[203.1, 251, 14.4], [201.8, 251, 12.2], [200, 251.4, 11.9], ...up, [198, 279.1, 11.9], [192.5, 279.1, 11.9]]))) return;
    if (!(await along(w, 'and by the iron stair on to the footbridge', [[192.5, 279.1, 16.2], [187, 279.1, 16.2], [187, 285, 5.2], [187, 285, -3.4]]))) return;
    const v = await w.until((q) => /Talk/.test(q.use ?? ''), 10); if (w.check('Fei can be spoken to', /Talk/.test(v.use ?? ''), w.text(v))) await speaks(w, 'Fei', 'train');
  }],
  ['the drop', 90, async (w) => {
    if (!(await along(w, 'he stands at the gap in the railing', [[187, 285, -.7]]))) return; const v = await w.until((q) => /Jump/.test(q.use ?? ''), 50); if (!w.check('there is a roof under it to jump on to', /Jump/.test(v.use ?? ''), w.text(v))) return;
    await w.key('KeyE'); let s = await story(w), dark = 0; const from = Date.now(); while (Date.now() - from < 40_000 && !(s.beat === 'thieves' && !s.plays && s.black !== true)) { await w.wait(200); dark += s.black === true ? .2 : 0; s = await story(w); }
    w.check('he lands on the 6:10, and there is light again in car nine', s.beat === 'thieves' && s.step === 'king' && s.black !== true, `${dark.toFixed(1)} s of darkness, ${JSON.stringify(s)} ${w.text(await w.is())}`);
  }],
  plays('thieves', 'king', 240),
  ['again', 120, async (w) => {
    await w.wait(3000); if (!(await w.open(URL))) return; await lets(w); let s = await story(w); for (const end = Date.now() + 70_000; Date.now() < end && !(s.plays === false && s.black !== true && s.beat === 'king' && (await w.is()).y > 281.5);) { await w.wait(500); s = await story(w); }
    const v = await w.is(); w.check('opened again, he is on the roof before the King', s.beat === 'king' && s.step === 'king' && v.y > 281.5, `${JSON.stringify(s)} ${w.text(v)}`);
  }],
  plays('king', 'six-forty', 420),
  plays('six-forty', 'off', 90),
  ['the rent', 120, async (w) => {
    let s = await story(w); for (const end = Date.now() + 20_000; Date.now() < end && (s.step !== 'carried-home' || s.plays);) { await w.wait(500); s = await story(w); } const v = await w.is(); w.check('he stands on the platform with his hands free', s.step === 'carried-home' && !s.plays && Math.abs(v.y - 279.1) < 1, `${JSON.stringify(s)} ${w.text(v)}`);
    /* (the way home is a walk of its own: here he is put to the market) */ await w.put([2.6, 226.1, 94.6], w.EAST, 6000); const u = await w.until((q) => /Talk/.test(q.use ?? ''), 30); if (!w.check('Mrs Fong is at her lamp post', /Talk/.test(u.use ?? ''), w.text(u))) return;
    await w.key('KeyE'); await w.wait(900); s = await story(w); for (let n = 0; s.talking && n < 40; n++) { await w.key('Enter'); await w.wait(700); s = await story(w); } w.check('the rent is paid, and the mission is over', s.done, JSON.stringify(s));
  }],
];
