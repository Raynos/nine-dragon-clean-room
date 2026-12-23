// Kitchen Line's first street by keys: the mender's counter at the northern end, the bowls that go up to the train (src/zone/open/hoists.ts) twice, once by a steady hand and
// once by one that never lets go, the paid medal in the save, and the three who live there by the hour. The hand reads what hangs on the rope from the screen, and knows only
// how long to hold for it.
export const save = 'after-mission-6', as = { level: 6, coins: 100 };
const FOOT = 250.2, ROOF = 269.5, LIFT = [-165.6, ROOF, -6.9];
/** s he holds for each load: so that it runs on just as far as the window */
const HOLDS = { Rice: 1.65, Soup: 1.82, Buns: 1.41 };
const text = (w) => w.p.evaluate(() => window.one.playing?.prompt?.text ?? ''), count = (w) => w.p.evaluate(() => window.one.playing?.count ?? '');
async function round(w, holds) {
  await w.put(LIFT, w.SOUTH, 2500); const v = await w.until((q) => /bowls/.test(q.use ?? ''), 8); if (!w.check('the lift is offered on the roof', /bowls/.test(v.use ?? ''), w.text(v))) return ''; await w.key('KeyE'); await w.wait(900);
  let last = ''; for (const end = Date.now() + 75_000; Date.now() < end;) {
    const c = await count(w); if (c) last = c; if (/ 0 s$/.test(c)) break; const t = await text(w), load = Object.keys(HOLDS).find((l) => t.startsWith(l)); if (!c) break; if (!load) { await w.wait(50); continue; }
    await w.p.keyboard.down('KeyE'); await w.wait(holds(load) * 1000); await w.p.keyboard.up('KeyE'); for (let i = 0; i < 60 && (await text(w)); i++) await w.wait(50);
  }
  await w.wait(2600); w.say('   at the end:', last); return w.words(900);
}
const names = (w) => w.p.evaluate(() => [...new Set(document.body.innerText.match(/Signalman|Bowl washer|Bone buyer/g) ?? [])]);

export default [
  ['open', 150, (w) => w.open()],
  ['mender', 60, async (w) => { await w.counter([-149.93, FOOT + 0.05, -42.66], -2.34, 'mender'); }],
  ['sacks', 110, (w) => w.gang('kitchen-line.sack-cutters', [-150, FOOT + 0.05, -54.5], w.NORTH, { men: 3, pays: false })],
  ['bowls', 150, async (w) => {
    const was = await w.is(), says = await round(w, (l) => HOLDS[l]), v = await w.is(), n = Number(/(\d+) bowls? at the window/.exec(says)?.[1] ?? 0);
    w.check('a steady hand gets a medal, and is paid', n >= 6 && /medal/.test(says) && v.coins > was.coins, `${n} bowls, ${was.coins} to ${v.coins} coins. ${says.slice(0, 500)}`); await w.press('Leave'); await w.wait(800);
    const free = await w.until((q) => /bowls/.test(q.use ?? ''), 6); w.check('he has his hands back', /bowls/.test(free.use ?? ''), w.text(free));
  }],
  ['tips', 150, async (w) => { const was = await w.is(), says = await round(w, () => 4), v = await w.is(); w.check('who never lets go tips them over, and gets no coins', /tipped/.test(says) && v.coins === was.coins, says.slice(0, 500)); await w.press('Leave'); await w.wait(600); }],
  ['again', 150, async (w) => { await w.put([-166, FOOT + 0.05, -23.5], w.NORTH, 1500); await w.again('in the yard'); }],
  ['names', 60, async (w) => { await w.put([-164.5, FOOT + 0.05, -29.5], w.WEST, 3000); w.say('   hour', await w.p.evaluate(() => window.one.zone?.clock?.hour?.() ?? window.one.town?.clock?.hour ?? '?')); w.say('   names on the screen:', (await names(w)).join(', ') || 'none'); }],
];
