const stats = (log, k) => { const v = log.map((r) => r[k]).sort((a, b) => a - b), at = (p) => +(v[Math.min(v.length - 1, Math.floor(v.length * p))] ?? 0).toFixed(2); return { p50: at(.5), p95: at(.95), p99: at(.99), max: at(1) }; };
export const sum = (log) => ({ frames: log.length, dt: stats(log, 'dt'), js: stats(log, 'js'), step: stats(log, 'step'), solve: stats(log, 'solve'), spawn: stats(log, 'spawn'), matrices: stats(log, 'matrices'), render: stats(log, 'render'), awake: stats(log, 'awake'), draws: stats(log, 'draws'), tris: stats(log, 'tris') });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export default {
  /** someone stands under it */
  async under({ page, snap }) {
    const out = []; await page.evaluate(() => { demo.start(); demo.step(5); demo.blast(9, 2, -2, 9); });
    for (let i = 0; i < 14; i++) { await page.evaluate(() => demo.step(30)); const s = await page.evaluate(() => demo.info()); out.push([s.clock.toFixed(1), s.hero.x.toFixed(1), s.hero.y.toFixed(1), s.hero.z.toFixed(1), s.heroState, s.saved.join()].join(' ')); if (i === 3 || i === 13) await snap(i); }
    return out;
  },
  /** a clip: fixed ticks, two to a picture */
  async clip({ page, out, here }) {
    const { mkdirSync } = await import('node:fs'), dir = here + '/out/' + out + '-clip'; mkdirSync(dir, { recursive: true }); let n = 0;
    const go = async (k) => { for (let i = 0; i < k; i++) { await page.evaluate(() => demo.step(2)); await page.screenshot({ path: dir + '/' + String(n++).padStart(4, '0') + '.jpg', type: 'jpeg', quality: 82 }); } };
    await go(15); await page.evaluate(() => demo.start()); await go(75); await page.evaluate(() => demo.blast(9, 2, 8, 9)); await go(190); return { frames: n };
  },
  /** one load on top of another, four seconds each; then a house with all its rooms comes down */
  async combo({ page, snap }) {
    const ph = /tier=phone/.test(page.url()), out = {}, take = async (name, ms = 3500) => { await wait(700); await page.evaluate(() => demo.log.splice(0)); await wait(ms); const [l, i, e] = await page.evaluate(() => [demo.log.splice(0), demo.info(), { ...demo.extra }]); out[name] = { js: stats(l, 'js'), step: stats(l, 'step'), render: stats(l, 'render'), awake: stats(l, 'awake').max, draws: stats(l, 'draws').p50, tris: stats(l, 'tris').p50, dt: stats(l, 'dt'), bodies: i.bodies, colliders: i.colliders, heapMB: Math.round(i.heap / 1e6) }; await snap(name); };
    await page.evaluate(() => { demo.look(2, 33, 26, 1, 27, -30); demo.start(); }); await take('0-empty');
    await page.evaluate((ph) => demo.street(ph ? 150 : 200, ph ? 3600 : 4000), ph); await take('1-street');
    await page.evaluate((ph) => demo.levels(ph ? 25 : 48, ph ? 1200 : 2400), ph); await take('2-levels');
    const ms = await page.evaluate((ph) => { let ms = 0; for (const [o, a, b] of ph ? [['row', 4, 7], ['head', 0, 1]] : [['row', 3, 8], ['head', 0, 3], ['neighbour', 5, 9]]) ms += demo.rooms(o, a, b, ph ? 150 : 300); return ms; }, ph); await take('3-rooms');
    await page.evaluate(() => demo.level('h6')); await take('4-one-falls', 5500); await wait(3000); await page.evaluate((ph) => { for (const o of ph ? ['h5'] : ['h5', 'h7', 'h18']) demo.level(o); }, ph); await take(ph ? '5-another' : '5-three-more', 6500);
    return { roomsMs: +ms.toFixed(1), out, info: await page.evaluate(() => demo.info()) };
  },
  async seen({ page, snap }) { await snap('view'); const r = await page.evaluate(() => demo.seen()); return { ...r, info: undefined, i: await page.evaluate(() => demo.info()) }; },
  async cost({ page, snap }) { await wait(1500); await page.evaluate(() => { demo.log.length = 0; }); await wait(4000); const [l, i] = await page.evaluate(() => [demo.log.splice(0), demo.info()]); await snap('view'); return { cpu: stats(l, 'cpu'), dt: stats(l, 'dt'), i }; },
  /** k houses of the row behind lose their ground floors at once */
  async many({ page, snap }) {
    const k = Number(new URL(page.url()).searchParams.get('k') ?? 4); await wait(1200);
    await page.evaluate((k) => { demo.look(20, 95, 75, -5, 10, -60); demo.start(); for (let n = 0; n < k; n++) demo.level('h' + (n < 12 ? (n % 2 ? 6 + (n + 1) / 2 : 6 - n / 2) : n)); demo.log.splice(0); }, k);
    await wait(1200); await snap('mid0'); await wait(1600); await snap('mid'); await wait(11000); await snap('end');
    const b = await page.evaluate(() => [demo.log.splice(0), demo.info()]);
    // work per frame against how many were moving
    const by = {}; for (const r of b[0]) { const q = Math.round(r.awake / 100) * 100; (by[q] ??= []).push(r.js); } for (const q in by) { const v = by[q].sort((x, y) => x - y); by[q] = [v.length, +v[v.length >> 1].toFixed(1), +v[Math.floor(v.length * .95)].toFixed(1)]; }
    return { show: { ...sum(b[0]), info: b[1], by }, log: b[0] };
  },
  /** fixed ticks, so the pictures are the same each time */
  async frames({ page, snap }) {
    await snap('0-before'); const start = await page.evaluate(() => { const s = demo.start(); demo.step(1); return s; });
    const shots = []; const go = async (n, name) => { await page.evaluate((n) => demo.step(n), n); await snap(name); shots.push([name, await page.evaluate(() => demo.info())]); };
    await go(45, '1-float-falls'); await go(200, '2-float-down');
    const hit = await page.evaluate(() => demo.blast(9, 2, 8, 9)); // the front right feet of the tower that carries the street
    await go(10, '3-blast'); await go(35, '4'); await go(45, '5'); await go(60, '6'); await go(120, '7'); await go(500, '8-rest');
    const ms = await page.evaluate(() => { const t = demo.reset(); demo.step(2); return t; }); await snap('9-reset'); shots.push(['reset', await page.evaluate(() => demo.info())]);
    return { start, hit, resetMs: ms, shots };
  },
  /** real time: the float falls, then the tower's feet go */
  async fall({ page, snap }) {
    await wait(1500); await page.evaluate(() => { demo.start(); }); await wait(4000);
    const a = await page.evaluate(() => { const l = demo.log.splice(0); demo.blast(9, 2, 8, 9); return l; }); await wait(9000); await snap('rt-end');
    const b = await page.evaluate(() => [demo.log.splice(0), demo.info()]);
    return { show: { float: sum(a), tower: sum(b[0]), info: b[1] }, a, b: b[0] };
  },
};
