// Mission 19's choice in Hum Street, "Cut her down" or "Hand her a can", made by the mouse; fongs-choice-touch.mjs has a finger do it. The chain's player only ever uses keys.
// It wants 1.5 s of holding: a short tap must not make it, and whoever holds must see it go. (REAL=1 lets the time run as it likes)
const PAGE = '?city=city&stories=all&from=m19.valves.last-wheel', REPLY = 1;

const stands = (w) => w.p.evaluate(() => [...document.querySelectorAll('.asks .talk-reply')].map((e) => { const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, on = document.elementFromPoint(x, y); return { text: e.textContent, x, y, w: Math.round(r.width), h: Math.round(r.height), free: on === e || e.contains(on) }; })).catch(() => []);
const told = (w) => w.p.evaluate(() => { const { visit, words } = window.one, q = visit.quests; return { step: q.step('m19')?.id ?? null, beat: visit.file.mine.live.get('beat')?.at.m19 ?? null, talks: !!words?.talking, chose: { ...q.save.chose } }; }).catch(() => null);

/** `by`: what presses there and lets go again */
export const chooses = (name, by) => [['the page', 240, (w) => w.open(PAGE)], [name, 240, async (w) => {
  let all = []; for (const end = Date.now() + 200_000; Date.now() < end && !all.length;) { all = await stands(w); if (all.length) break; if ((await told(w))?.talks) await w.key('KeyE'); await w.wait(500); }
  if (!w.check('the choice stands there', all.length === 2, JSON.stringify(all.length ? all : await told(w)))) return; const { x, y, w: wide, h: high, free } = all[REPLY];
  w.check(`${name} can reach it`, free && high >= 28, `${wide} by ${high} pixels, ${free ? 'nothing' : 'something'} lies over it`);
  const holds = async (most) => { const from = Date.now(); await by.down(w, x, y); while (Date.now() - from < most && (await stands(w)).length) await w.wait(100); const gone = !(await stands(w)).length, secs = ((Date.now() - from) / 1000).toFixed(1); await by.up(w); return { gone, secs }; };
  await by.down(w, x, y); await w.wait(200); await by.up(w); await w.wait(400); if (!w.check(`a tap of 0.2 s doesn't make it`, (await stands(w)).length === 2)) return;
  // (who has tapped reads "Hold" and presses there again at once: the talk is deaf to a second press at the same place for 1.2 s, and that must not cost him the whole hold)
  let it = await holds(4000); w.check(`held by ${name} 0.6 s after the tap, it is made`, it.gone, `after ${it.secs} s`);
  if (!it.gone) { await w.wait(1500); it = await holds(10_000); w.check(`held by ${name} once more, 1.5 s after letting go, it is made`, it.gone, `after ${it.secs} s`); }
  // (it is written down when the talk is over: he hears it out)
  let is = await told(w); for (const end = Date.now() + 40_000; Date.now() < end && !Object.keys(is?.chose ?? {}).length; is = await told(w)) { await w.wait(1500); if (is?.talks) await w.key('KeyE'); }
  w.check('and it was the one he pressed', /can/.test(JSON.stringify(is?.chose)), JSON.stringify(is));
}]];
export default chooses('the mouse', { down: async (w, x, y) => { await w.p.mouse.move(x, y); await w.p.mouse.down(); }, up: (w) => w.p.mouse.up() });
