// What people in the city say of him (src/zone/open/news.ts): nobody speaks of the toll while the gang stands there; he beats it with real keys, walks 50 m up
// the street, and there somebody who stands near and is seen says that one can walk through there now. The save is of level 6, with six missions behind him.
export const save = 'after-mission-6', as = { level: 6, coins: 100 }, opens = ['west-market'];
const TOLL = 'west-market.toll', OF = [/walk through there now/, /left their stools/, /quiet at the corner/];
/** what is said now, by whom and how far from him, and what stands on the screen */
const said = (w) => w.p.evaluate(() => { const { game, mmo } = window.one, s = mmo.spoken, h = game.hero.pos, el = document.querySelector('.mmo-spoken'); return { text: s?.text ?? null, id: s?.id ?? null, far: s ? +Math.hypot(s.at.x - h.x, s.at.y - h.y, s.at.z - h.z).toFixed(1) : null, on: !!el?.classList.contains('on'), shown: el?.textContent ?? '', fights: game.fight.fighting }; });
/** listens for so many seconds, or until somebody says that; everything he hears, each once */
const hears = async (w, secs, until = null) => { const all = []; for (let t = 0; t < secs; t += 0.25) { const s = await said(w); if (s.text && s.text !== all.at(-1)?.text) { all.push(s); w.say('   somebody says', JSON.stringify(s)); if (until?.some((r) => r.test(s.text))) break; } await w.wait(250); } return all; };
const toll = (all) => all.find((s) => OF.some((r) => r.test(s.text)));

export default [
  ['arrive', 150, async (w) => { await w.arrives('west-market/stop'); }],
  ['before', 100, async (w) => { const all = await hears(w, 60); w.check('people say something as he stands there', all.length > 0, `${all.length} lines`); w.check('and nobody speaks of the toll', !toll(all)); w.check('the words stand on the screen', all.every((s) => s.on && s.shown.endsWith(s.text)), JSON.stringify(all[0] ?? null)); w.check('whoever speaks is near', all.every((s) => s.far < 9)); }],
  ['deed', 170, async (w) => {
    const at = await w.p.evaluate(() => { const m = window.one.game.marks['west-market/toll'].at; return [m.x, m.y, m.z]; }); await w.put(at, 2.89, 500); w.say('   he stands at the toll', JSON.stringify(at));  await w.gang(TOLL, at, 2.89, { pays: false });
  }],
  ['heard', 230, async (w) => {
    const from = await w.is(), stop = await w.p.evaluate(() => { const m = window.one.game.marks['west-market/stop'].at; const s = window.one.game.marks['west-market/story'].at; return [m.x, m.z, m.x + (s.x - m.x) * 0.55, m.z + (s.z - m.z) * 0.55]; }); await w.e.walk(stop[0], stop[1], 2, 45); await w.e.walk(stop[2], stop[3], 2, 20); const v = await w.is(), far = Math.hypot(v.x - from.x, v.z - from.z); w.check('he walks some way by keys', far > 45, `${far.toFixed(0)} m, ${w.text(v)}`);
    const all = await hears(w, 170, OF), one = toll(all); w.check('somebody speaks of the toll', !!one, one ? JSON.stringify(one) : `${all.length} others`); w.check('not in a fight', all.every((s) => !s.fights));
  }],
];
