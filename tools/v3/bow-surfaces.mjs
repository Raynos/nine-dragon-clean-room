// Ordinary entry, title bindings, keys in the square, Bag and pause Gear.
// node tools/v3/bow-surfaces.mjs http://127.0.0.1:54109/one/ <new directory> desktop
// No game writes, special URL, simulated clock, or prepared profile.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const [address, dir, layout = 'desktop'] = process.argv.slice(2);
const sizes = new Map([['desktop', [1440, 900]], ['portrait', [402, 874]], ['landscape', [874, 402]]]);
if (!dir || !sizes.has(layout) || !address || new URL(address).search || new URL(address).hash) throw Error('Give the normal Play URL, a new directory, and desktop, portrait or landscape');
const [width, height] = sizes.get(layout), touch = layout !== 'desktop', session = 'nine-dragon-v3-bow';
if (JSON.parse(await ab(session, 'session', 'info', '--json')).data?.active) throw Error('Bow session is already open');
mkdirSync(dir);
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const trace = { layout, width, height, touch, errors: [] };
let page;
try {
  page = await connect(await browserUrlAsync(session));
  const { eval: read, send } = page;
  page.on(m => { if (m.method === 'Runtime.exceptionThrown') trace.errors.push(m.params.exceptionDetails.text); });
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: touch ? 2 : 1, mobile: touch });
  if (touch) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const until = async (query, seconds = 10) => {
    const end = Date.now() + seconds * 1000;
    do { const v = await read(query, 30000); if (v) return v; await wait(100); } while (Date.now() < end);
    throw Error('Timed out waiting for ' + query.slice(0, 140));
  };
  const capture = async name => {
    await wait(300); // Allow the menu's entrance and Bag's opacity transition to settle.
    writeFileSync(join(dir, name + '.jpg'), await page.shot(width, height, 1, 90));
  };
  const click = async (selector, label = '') => {
    await wait(200);
    const { x, y } = await until(`(() => {
      const e = [...document.querySelectorAll(${JSON.stringify(selector)})].find(b => !b.disabled && b.getClientRects().length && b.innerText.startsWith(${JSON.stringify(label)}));
      if (!e) return;
      const r = e.getBoundingClientRect();
      return { x: r.left + r.width/2, y: r.top + r.height/2 };
    })()`);
    if (touch) {
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ id: 1, x, y }] });
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  };
  const key = async code => {
    const key = code.replace(/^(Key|Digit)/, '');
    for (const type of ['keyDown', 'keyUp']) {
      await send('Input.dispatchKeyEvent', { type, code, key: key.toLowerCase(), windowsVirtualKeyCode: key.charCodeAt(0) });
      await wait(140);
    }
  };
  await page.open(address);
  await until('!!document.querySelector("#phone button, .menu[data-page=title]")', 60);
  if (await read('!!document.querySelector("#phone button")')) await click('#phone button', 'Play');
  await until('!!document.querySelector(".menu[data-page=title]")', 40);
  await click('.menu-row', 'Settings');
  await until('!!document.querySelector(".menu[data-page=settings]")');
  {
    await wait(250);
    const p = await read('document.querySelector(".menu-rows").getBoundingClientRect().toJSON()');
    const scrolls = await read('Math.ceil(document.querySelector(".menu-rows").scrollHeight / (document.querySelector(".menu-rows").clientHeight * .6))');
    for (let n = 0; n < scrolls; ++n) {
      if (await read('[...document.querySelectorAll("button.menu-row")].some(b => b.innerText.startsWith("Change the keys") && b.getBoundingClientRect().bottom < document.querySelector(".menu-rows").getBoundingClientRect().bottom)')) break;
      await send('Input.synthesizeScrollGesture', { x: Math.round(p.x + 25), y: Math.round(p.y + p.height * .8), yDistance: -Math.round(p.height * .6), gestureSourceType: touch ? 'touch' : 'mouse', speed: 900 });
    }
  }
  await click('button.menu-row', 'Change the keys');
  trace.keys = await until('document.querySelector(".menu[data-page=keys]")?.innerText');
  await capture('keys');
  await click('.menu-back');
  await click('.menu-back');
  await click('.menu-row', 'Play');
  await until('!!window.one?.game?.hero && !one.veiled && document.body.classList.contains("mmo-on")', 120);
  trace.start = await read('({pos:one.game.hero.pos, level:one.haul.level, coarse:matchMedia("(pointer: coarse)").matches, device:one.input.device})');
  await capture('play');
  if (!touch) {
    trace.hands = [];
    for (const code of ['KeyF', 'Digit5']) {
      await key(code);
      trace.hands.push(await read('({drawn:one.game.fight.fighter.drawn, ranged:one.input.rangedMode})'));
    }
    await key('KeyI');
  } else await click('.mmo-medal');
  trace.bag = await until('document.querySelector(".mmo-bag.on .mmo-worn")?.innerText');
  trace.slots = await read('[...document.querySelectorAll(".mmo-bag.on .mmo-worn button")].map(b => Math.round(b.getBoundingClientRect().width))');
  await capture('bag');
  await click('.mmo-bag.on .mmo-x');
  if (touch) await click('.mmo-menu'); else await key('KeyP');
  await click('button.menu-row', 'Gear');
  trace.gear = await until('document.querySelector(".menu[data-page=gear]")?.innerText');
  await capture('gear');
  if (!/Strike/.test(trace.keys) || !/Blade/.test(trace.bag) || !/Sword/.test(trace.gear) || trace.start.coarse !== touch) throw Error('Missing ordinary controls or wrong layout');
  if (trace.errors.length || /ranged|reload|sights|shoot|\bbow\b/i.test([trace.keys, trace.bag, trace.gear].join('\n')) || trace.slots.length !== 4 || trace.hands?.some(h => h.drawn !== 'melee' || h.ranged)) throw Error('Inactive controls, unexpected draw or page error');
} catch (e) {
  trace.failure = e.message;
  if (page) trace.visible = await page.eval('document.body.innerText', 4000).catch(() => '');
  process.exitCode = 1;
} finally {
  page?.close();
  await closeSession(session);
  writeFileSync(join(dir, 'trace.json'), JSON.stringify(trace, null, 2) + '\n');
  console.log(trace);
}
