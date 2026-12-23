// Every mission, ended and opened again: by its own address, and by the plain one, as somebody comes back the next day. Neither may leave the dark sheet with the
// mission's name over the picture. (It did, by its address, for every mission that does not lead into the city by itself: nobody but a beat took the sheet away.)
// Nobody plays here: the mission begins at its last beat, and that beat is over at once. The end itself is the game's own.
//   node tools/walk-there.mjs after-the-end main m1,m2,m3,m4,m5,m6
const LAST = 15;
export const url = '?m=1';

/** what lies over the picture: the first sheet with the name, or the black */
const over = (w) => w.p.evaluate(() => {
  const o = window.one, first = document.getElementById('first'), black = document.getElementById('black'), seen = (e) => e && Number(getComputedStyle(e).opacity) > 0.05;
  return { sheet: first && !first.classList.contains('gone') ? first.textContent.trim() || 'without a name' : '', black: !!black?.classList.contains('on') && !!seen(black), phase: o?.run?.phase ?? null, city: document.body.classList.contains('mmo-on') && !o?.run?.beat, place: o?.game?.id ?? null };
}).catch(() => ({ sheet: 'no page', black: true }));
/** at most so many seconds until nothing lies over it any more, and it stays so */
const clear = async (w, how, secs = 60) => {
  let is = await over(w), good = 0; for (const end = Date.now() + secs * 1000; Date.now() < end && good < 4; is = await over(w)) { good = is.sheet || is.black ? 0 : good + 1; await w.wait(500); }
  return w.check(how, good >= 4, `${is.sheet ? `the sheet "${is.sheet}" lies over it` : is.black ? 'it is black' : 'the picture is free'}; ${JSON.stringify(is)}`);
};
const mission = (n) => [`m${n}`, 420, async (w) => {
  await w.open(`?m=${n}`); const last = await w.p.evaluate(() => { const { run } = window.one, id = run.beats.at(-1).id; run.begin(id); return id; });
  const v = await w.until((q) => q.beat === last && q.phase === 'on' && q.ready, 90); if (!w.check(`mission ${n} stands in its last beat, ${last}`, v.beat === last && v.phase === 'on', w.text(v))) return;
  await w.p.evaluate(() => { const { run } = window.one; run.playing?.stop(); run.playing = { tick: () => 'done', stop() { /* nothing */ } }; });
  await w.wait(4000); await clear(w, `mission ${n} is over, and the picture is free`);
  await w.open(`?m=${n}`); await clear(w, `mission ${n}, opened again by its address`);
  await w.open(''); await clear(w, `mission ${n}, and then the plain address`);
}];
export default [['opens', 120, (w) => w.open()], ...Array.from({ length: LAST }, (_, i) => mission(i + 1))];
