// Controlled visits to the real local game. Set a named arrival in an isolated
// session before loading. From there only keys, pointer and touch change play.
// node tools/v3/market.mjs beads desktop <new output directory>
// "ceiling" spends down to exactly 32. "sale" trades the hero's old blade,
// sells a stack and recovers both in a second visit after reloading.
// "board" reviews, declines and takes a referral, then separately tracks it.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const [route, layout, dir] = process.argv.slice(2);
const views = new Map([['desktop', [1280, 720]], ['portrait', [390, 844]], ['landscape', [844, 390]]]);
const arrivals = new Map([['beads', 'four-towers/trader'], ['ceiling', 'four-towers/trader'], ['sale', 'dragon-gate/smith'], ['board', 'dragon-gate/start']]);
if (!dir || !views.has(layout) || !arrivals.has(route)) throw new Error('Expected route, desktop/portrait/landscape and output directory.');
const [width, height] = views.get(layout), touch = layout !== 'desktop';
const session = 'nine-dragon-v3-market', url = 'http://localhost:54108/one/?city=city&mute=1';
if (JSON.parse(await ab(session, 'session', 'info', '--json')).data?.active) throw new Error('The market session is busy.');
mkdirSync(dir);
const trace = [], errors = [], nap = ms => new Promise(resolve => setTimeout(resolve, ms));
let page;
try {
  page = await connect(await browserUrlAsync(session));
  const { send } = page;
  const read = expression => page.eval(expression, 10000);
  page.on(m => { if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); });
  const state = () => read(`(() => {
    const { game, playing, visit, mmo } = one, jobs = visit.file.hero.live.get('jobs');
    const table = document.querySelector('.dice:not([hidden])');
    return {
      at: game.hero.pos, use: playing.use?.()?.word, coins: visit.earner.person.coins, gear: visit.gear, sales: visit.file.hero.live.get('buyback')?.sold,
      night: visit.file.hero.live.get('night'), job: mmo.job, selected: jobs?.mine, accepted: jobs?.on, followed: mmo.followed,
      words: document.body.innerText, tracker: document.querySelector('.mmo-track')?.innerText, table: table?.innerText,
      choices: table && [...table.querySelectorAll('.picks button')].map(b => !b.disabled),
    };
  })()`);
  const capture = async name => {
    const s = await state();
    trace.push({ name, ...s });
    console.log(name, s.coins, s.table?.split('\n').slice(0, 5).join(' ') ?? s.use, s.job);
    writeFileSync(join(dir, name + '.jpg'), await page.shot(width, height, 1, 85));
    return s;
  };
  async function until(expr, seconds = 10) {
    for (const end = Date.now() + seconds * 1000; Date.now() < end;) {
      const result = await read(expr);
      if (result) return result;
      await nap(90);
    }
    throw new Error('Missing ' + expr);
  }
  const point = (selector, words) => until(`(() => {
    const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find(e => e.getClientRects().length && !e.disabled && e.innerText.includes(${JSON.stringify(words)}));
    if (!el) return null;
    const b = el.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2;
    return el.contains(document.elementFromPoint(x, y)) || getComputedStyle(el).pointerEvents === 'none' ? { x, y } : null;
  })()`);
  const finger = (type, p) => send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ id: 1, ...p }] : [] });
  const key = (type, code) => send('Input.dispatchKeyEvent', { type, code, key: code.replace(/^(Key|Digit)/, '').toLowerCase() });
  const tap = async code => { await key('keyDown', code); await nap(100); await key('keyUp', code); };
  const click = async (selector, words = '') => {
    const p = await point(selector, words);
    if (touch) { await finger('touchStart', p); await nap(110); await finger('touchEnd'); }
    else for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, ...p, button: 'left', clickCount: 1 });
    await nap(240);
  };
  const use = async word => {
    await until(`one.playing.use?.()?.word?.includes(${JSON.stringify(word)})`);
    if (touch) await click('.hint-box', word); else await tap('KeyE');
  };
  const walk = async (dx, dy, stop) => {
    const keys = [...dx ? [dx < 0 ? 'KeyA' : 'KeyD'] : [], ...dy ? [dy < 0 ? 'KeyW' : 'KeyS'] : []];
    if (touch) {
      const p = await point('#touch .ring', '');
      await finger('touchStart', p);
      await finger('touchMove', { x: p.x + dx * 46, y: p.y + dy * 46 });
    } else for (const k of keys) await key('keyDown', k);
    try { await until(stop, 6); }
    finally { if (touch) await finger('touchEnd'); else for (const k of keys) await key('keyUp', k); }
    await nap(450);
  };
  const open = async () => {
    await page.open(url);
    await until("!!window.one?.game?.hero && !one.veiled && document.body.classList.contains('mmo-on') && !document.body.classList.contains('loading')", 100);
    await nap(800);
  };
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: touch ? 2 : 1, mobile: touch });
  if (touch) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const saved = route === 'beads' ? {} : JSON.parse(readFileSync(new URL('../saves/square.json', import.meta.url), 'utf8')).kept;
  saved['test-one.spot'] = arrivals.get(route);
  await page.initScript(`if (location.origin === 'http://localhost:54108' && !sessionStorage.getItem('market-started')) {
    sessionStorage.setItem('market-started', '1');
    for (const [k, v] of Object.entries(${JSON.stringify(saved)})) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }`);
  await open();
  const arrival = await capture('arrival');
  const journal = async () => {
    if (touch) await click('.mmo-track:not([hidden]), .mmo-journal'); else await tap('KeyJ');
    await until("document.querySelector('.quests.on')");
    await nap(300);
  };

  if (route === 'board') {
    const job = 'red-door.no-toll', name = 'Nobody pays to climb';
    const choose = text => click('.menu-rows button', text);
    await walk(1, -1, "one.playing.use()?.word === 'Look for work' || one.game.hero.pos.z > 93.5 || one.game.hero.pos.x < -8");
    await use('Look for work');
    await choose(name);
    const review = await capture('review');
    assert.deepEqual(review.accepted, arrival.accepted);
    assert.equal(review.job, arrival.job);
    await choose('Not now');
    await nap(500);
    assert.deepEqual((await capture('declined')).accepted, arrival.accepted);
    await use('Look for work');
    await choose(name);
    await choose('Accept');
    const accepted = await capture('accepted');
    assert.equal(accepted.job, arrival.job);
    assert.equal(accepted.accepted['red-door'].id, job);
    await choose('Keep current goal');
    await nap(700);
    const untracked = await capture('untracked');
    assert.equal(untracked.selected, arrival.selected);
    assert.equal(untracked.followed, arrival.followed);
    await journal();
    await click('.quests .mmo-row', name);
    assert.match((await capture('log')).words, /Contract, Red Door/);
    await click('.quests .acts button', 'Track');
    assert.equal((await capture('chosen')).selected, job);
    await click('.quests .mmo-x');
    await nap(1300);
    await open();
    await until("document.querySelector('.mmo-track')?.innerText.includes('Nobody pays to climb')");
    const again = await capture('tracked');
    assert.equal(again.job, job);
    assert.equal(again.selected, job);
    await journal();
    await click('.quests .mmo-row', 'The Door');
    await click('.quests .acts button', 'Follow');
    await click('.quests .mmo-x');
    await nap(600);
    const switched = await capture('switched');
    assert.equal(switched.job, null);
    assert.equal(switched.selected, null);
    assert.equal(switched.accepted['red-door'].id, job);
    assert.ok(switched.words.includes('The Door'));
  }
  if (route === 'sale') {
    const trade = async () => { await use('Trade'); await until("document.querySelector('.shop.on')"); await nap(300); };
    const tab = name => click('.shop nav button', name);
    const row = name => click('.shop .mmo-row', name);
    const act = name => click('.shop .acts button', name);
    await trade();
    await row('Plain rail jian');
    await capture('stock');
    await act('Buy for 24');
    await act('Wear it');
    const bought = await capture('purchase');
    assert.equal(bought.coins, 197);
    assert.deepEqual(bought.gear.bag[0], arrival.gear.worn.blade);
    await tab('Sell');
    await row('Plain carp jian');
    assert.match((await capture('terms')).words, /Buy back for 5 coins through tomorrow/);
    await act('Sell for 5');
    const sold = await capture('sold');
    assert.equal(sold.coins, 202);
    assert.match(sold.words, /Undo sale for 5/);
    assert.deepEqual(sold.sales[0].item, arrival.gear.worn.blade);
    await tab('Sell');
    await row('Scrap');
    await act('Sell all 7 for 21');
    assert.equal((await capture('stack')).coins, 223);
    await click('.shop .mmo-x');
    await nap(850);
    await open();
    const reload = await capture('reloaded');
    assert.equal(reload.coins, 223);
    assert.equal(reload.sales.length, 2);
    await trade();
    await tab('Buy back');
    await row('Plain carp jian');
    await capture('receipt');
    await act('Buy back for 5');
    const returned = await capture('returned');
    assert.deepEqual(returned.gear.bag, bought.gear.bag);
    assert.equal(returned.coins, 218);
    await act('Buy back for 21');
    const final = await capture('restored');
    assert.deepEqual(final.gear, bought.gear);
    assert.equal(final.coins, bought.coins);
    assert.deepEqual(final.sales, []);
    await click('.shop .mmo-x');
  }

  if (route === 'ceiling') {
    await use('Trade');
    await until("document.querySelector('.shop.on')");
    for (let i = 0; i < 8; i++) {
      if (touch) await click('.shop .acts button', 'Buy');
      else await tap(await read("document.querySelector('.shop .acts button.main').innerText.includes('Wear')") ? 'KeyX' : 'Enter');
    }
    await click('.shop nav button', 'Sell');
    await click('.shop .acts button', 'Sell one');
    assert.equal((await capture('purse')).coins, 32);
    await click('.shop .mmo-x');
  }
  if (route === 'beads' || route === 'ceiling') {
    await walk(-1, 0, 'one.game.hero.pos.x > 149.5');
    await capture('stool');
    await use('beads');
    const table = '.dice:not([hidden])';
    await until("document.querySelector('.dice:not([hidden])')");
    const before = await capture('stake'), stake = route === 'ceiling' ? 4 : 3;
    assert.equal(before.coins, route === 'ceiling' ? 32 : 25);
    assert.ok(before.table.includes('Stake ' + stake) && before.table.includes('Max stake ' + stake));
    assert.deepEqual(before.choices, [true, true, true, true]);
    if (touch) await click(table + ' .picks button', 'One left'); else await tap('Digit1');
    await until("document.querySelector('.dice .says.won, .dice .says.lost')");
    const after = await capture('settled');
    assert.equal(after.night.dealt, before.night.dealt + 1);
    const net = after.table.includes('1 left.') ? Math.floor(stake * 2.85) : -stake;
    assert.equal(after.coins, before.coins + net);
    assert.equal(after.night.net, net);
    if (touch) await click(table + ' .foot button', 'Get up'); else await tap('KeyE');
    await until("!document.body.classList.contains('at-dice')");
    await nap(650);
    await open();
    const back = await capture('reloaded');
    assert.deepEqual(back.night, after.night);
    assert.equal(back.coins, after.coins);
    await use('beads');
    const again = await capture('repeat');
    if (net > 0) assert.match(again.table, /cannot cover another bead bet/);
    else assert.ok(again.table.includes('Stake 2') && again.choices.every(Boolean));
    await click(table + ' .foot button', 'Get up');
    await until("!document.body.classList.contains('at-dice')");
  }
  assert.deepEqual(errors, []);
} catch (error) {
  if (page) {
    console.error(await page.eval('document.body?.innerText.slice(-1200)', 4000).catch(() => ''));
    await page.shot(width, height).then(b => writeFileSync(join(dir, 'failure.jpg'), b)).catch(() => {});
  }
  throw error;
} finally {
  page?.close();
  await closeSession(session);
  writeFileSync(join(dir, 'trace.json'), JSON.stringify({ route, layout, trace, errors }, null, 2) + '\n');
}
