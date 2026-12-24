import { mission } from '../zone/mission-kit.mjs';
// Mission 2, The Rent, in the city by real keys, from the stair of the Night Market to the envelope in car nine, and then the last talk; the page is closed and opened again before the King. Each part goes on where the one before it ended, so the whole of it is one walk; where one does not hold, the next begins from a save of its own.
// tests/one/m2-keys.ts plays. No picture is drawn.
const HANDS = 'tests/one/m2-keys.ts';
const M = mission({ id: 'm2', hands: HANDS, open: true, begins: {
  'carried to view': ['climb', 'carried', [8.2, 226.03, 88.55]], tea: ['tea', null, [159.4, 250.15, -19.8]], footbridge: ['footbridge', null, [203.1, 251.02, 16.6]], 'the drop': ['train', null, [187, 285.05, -3.4]],
  'thieves to king': ['king', 'thieves', [187, 285.05, -3.4]], again: ['king', 'king', [187, 285.05, -3.4]], 'beaten by the King': ['king', 'king', [187, 285.05, -3.4]], 'king to six-forty': ['king', 'king', [187, 285.05, -3.4]], 'six-forty to off': ['bag', 'six-forty', [192.5, 279.18, 8]], 'the rent': ['carried-home', null, [192.5, 279.18, 8]],
} }), { story, along, speaks, plays } = M;
export const save = 'night-market', url = M.page, brings = [HANDS];
export default M.parts([
  ['Yun', 180, async (w) => {
    if (!(await w.open(M.page))) return; const v = await w.until((q) => /The Rent|Yun/.test(q.use ?? ''), 40); if (!w.check('Yun waits by the stair', /The Rent|Yun/.test(v.use ?? ''), w.text(v))) return;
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
    await w.key('KeyE'); let s = await story(w), dark = 0; const from = Date.now(); while (Date.now() - from < 40_000 && !(s.beat === 'thieves' && s.step === 'king' && !s.plays && s.black !== true)) { await w.wait(200); dark += s.black === true ? .2 : 0; s = await story(w); }
    w.check('he lands on the 6:10, and there is light again in car nine', s.beat === 'thieves' && s.step === 'king' && s.black !== true, `${dark.toFixed(1)} s of darkness, ${JSON.stringify(s)} ${w.text(await w.is())}`);
  }],
  plays('thieves', 'king', 240),
  ['again', 120, async (w) => {
    await w.wait(3000); if (!(await w.open(M.page))) return; let s = await story(w); for (const end = Date.now() + 70_000; Date.now() < end && !(s.plays === false && s.black !== true && s.beat === 'king' && Math.abs((await w.is()).y - 282.1) < .6);) { await w.wait(500); s = await story(w); }
    const v = await w.is(); w.check('opened again, he is on the roof before the King', s.beat === 'king' && s.step === 'king' && Math.abs(v.y - 282.1) < .6, `${JSON.stringify(s)} ${w.text(v)}`);
  }],
  M.beaten('beaten by the King'),
  plays('king', 'six-forty', 420),
  plays('six-forty', 'off', 90),
  ['the rent', 120, async (w) => {
    let s = await story(w); for (const end = Date.now() + 20_000; Date.now() < end && (s.step !== 'carried-home' || s.plays);) { await w.wait(500); s = await story(w); } const v = await w.is(); w.check('he stands on the platform with his hands free', s.step === 'carried-home' && !s.plays && Math.abs(v.y - 279.1) < 1, `${JSON.stringify(s)} ${w.text(v)}`);
    /* (the way home is a walk of its own: here he is put to the market) */ await w.put([2.6, 226.1, 94.6], w.EAST, 6000); const u = await w.until((q) => /Talk/.test(q.use ?? ''), 30); if (!w.check('Mrs Fong is at her lamp post', /Talk/.test(u.use ?? ''), w.text(u))) return;
    await w.key('KeyE'); await w.wait(900); s = await story(w); for (let n = 0; s.talking && n < 40; n++) { await w.key('Enter'); await w.wait(700); s = await story(w); } w.check('the rent is paid, and the mission is over', s.done, JSON.stringify(s));
  }],
]);
