// The city's doors and signs that a mission's scene sets (game.show: Red Door off its hinges, the clinics' signs dark), when the page is opened in the middle of that beat, and once more out of its own save.
// The scene speaks before the houses stand: an order that no house has heard by then must come again, or he sees a shut red door behind Kang who stands in the open one.
const BEATS = [
  ['m3.door.uniform', ['door=lies', 'new door=none']], ['m3.door.hang', ['door=gone', 'new door=0.0000']], ['m4.in.favour', ['door=gone', 'new door=none']],
  ['m6.eat.supper', ['door=gone', 'new door=none']], ['m14.breaker.round', ['tooth', 'eye', 'foot', 'cold'].map((s) => `white-wards/${s}=off`)],
];

/** every order, and whether a house has heard it */
export const first = () => { const orders = window.orders = []; let one; Object.defineProperty(window, 'one', { configurable: true, get: () => one, set: (o) => { one = o; const t = setInterval(() => { const g = o?.game; if (!g) return; clearInterval(t); let its = g; while (its && !Object.hasOwn(its, 'show')) its = Object.getPrototypeOf(its); if (!its) { orders.push(['no game.show', '', false]); return; } const was = its.show; its.show = function (n, h) { const heard = was.call(this, n, h); if (orders.length < 4000) orders.push([n, String(h), heard]); return heard; }; }, 2); } }); };

/** the last answer to each order, and how each thing was last set by one that was heard */
const told = (w) => w.p.evaluate(() => { const heard = {}, stands = {}; for (const [n, h, yes] of window.orders) { heard[`${n}=${h}`] = yes; if (yes) stands[n] = h; } return { lost: Object.keys(heard).filter((k) => !heard[k]), stands, beat: window.one?.visit?.file?.mine?.live?.get('beat')?.at ?? null }; });
const looks = async (w, when, wants) => {
  let is; const right = () => wants.every((one) => { const i = one.lastIndexOf('='); return is.stands[one.slice(0, i)] === one.slice(i + 1); });
  for (const end = Date.now() + 12_000; Date.now() < end;) { is = await told(w); if (right()) break; await w.wait(500); } await w.wait(2000); is = await told(w);
  w.check(`${when}: they stand as the scene wants them`, right(), JSON.stringify(is.stands)); w.check(`${when}: no order is lost`, !is.lost.length, is.lost.join(', ')); w.say('   the beat:', JSON.stringify(is.beat));
};
export default BEATS.map(([beat, wants]) => [beat, 300, async (w) => {
  if (!await w.open(`?city=city&new=1&stories=all&from=${beat}`)) return; await looks(w, 'opened there', wants);
  if (await w.open('?city=city&stories=all')) await looks(w, 'opened again', wants);
}]);
