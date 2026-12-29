// The ordinary title twice, with the save made by the first visit. Use a fresh
// output directory and a local production build. No scene, time or save writes.
// node tools/v3/hud.mjs http://127.0.0.1:54107/one/ <output> desktop|portrait|landscape
// --tour checks retry, controls, boarding and dialogue. --options checks
// saved preferences on glass. --dev uses its own fresh profile for flight.
// --market records the route. --faces adds the V08 close-face checks.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

import { checkLaunch, controls, inspection, onGlass, retry } from './hud-check.mjs';
import { checkOptions, options } from './hud-options.mjs';

const [address, output, layout, mode] = process.argv.slice(2);
const modes = ['--check', '--controls', '--film', '--dev', '--retry', '--options', '--tour', '--faces', '--market'];
if (mode && !modes.includes(mode)) throw new Error('Use one of ' + modes.join(', '));
const views = new Map([['desktop', [1440, 900]], ['portrait', [402, 874]], ['landscape', [874, 402]],
  ['narrow', [320, 568]], ['short', [568, 320]], ['inset', [375, 667, { top: 24, bottom: 21 }]],
  ['side', [667, 331, { left: 44, bottom: 21 }]]]);
const url = new URL(address);
if (!views.has(layout) || !output || !['127.0.0.1', 'localhost'].includes(url.hostname) || url.search || url.hash)
  throw new Error('Use an ordinary local game URL, output directory and one of ' + [...views.keys()].join(', '));
const session = 'nine-dragon-v3-hud', [width, height, insets] = views.get(layout), touch = layout !== 'desktop';
if (mode === '--options' && !touch) throw new Error('Use a touch layout for --options');
if (JSON.parse(await ab(session, 'session', 'info', '--json')).data?.active) throw new Error('HUD browser already open');
const dir = join(output, layout);
mkdirSync(output, { recursive: true });
mkdirSync(dir);
const nap = ms => new Promise(done => setTimeout(done, ms));
const frames = {}, errors = [], faces = {};
let page;
async function until(what, read, seconds = 15) {
  for (const end = Date.now() + seconds * 1000; Date.now() < end;) {
    const result = await read();
    if (result) return result;
    await nap(80);
  }
  throw new Error('Missing ' + what);
}

// Accessible text alone includes elements at opacity zero. Also record the
// boxes the player actually sees, including their ancestors' visibility.
function measure() {
  const boxes = {};
  for (const key of ['#phone', '.t-logo', '.menu-row', '#first h1', '.l-lore', '.l-box', '#wait', '#wait button', '#credits', '#rough', '#fly', '#fps',
    '.mmo-me-bars', '.mmo-medal', '.mmo-keys', '.mmo-foot', '.mmo-slot.locked', '.mmo-disc', '.mmo-zone', '.mmo-track',
    '.mmo-tasks section', '.mmo-menu', '.mmo-pane.on nav button', '.mmo-x',
    '.mmo-toast', '.mmo-log p', '.talk-box', '.talk-log', '.talk-skip', '.mmo-pane.on', '.mmo-bag.on', '.mmo-map.on', '.hint-box', '.caption.on',
    '.mmo-round', '#touch .ring', '#touch .ring:not(.far)', '#touch .button', '#touch .attack', '#touch .holster']) {
    for (const el of document.querySelectorAll(key)) {
      const { x, y, width: w, height: h } = el.getBoundingClientRect();
      if (!w || !h) continue;
      let alpha = 1;
      for (let e = el; e; e = e.parentElement) {
        const style = getComputedStyle(e);
        alpha *= style.visibility === 'visible' ? Number(style.opacity) : 0;
      }
      if (alpha > 0.05) (boxes[key] ??= []).push({ x, y, w, h, text: el.innerText ?? el.getAttribute('aria-label') });
    }
  }
  const hero = window.one?.game?.hero;
  return { boxes, coarse: matchMedia('(pointer: coarse)').matches, focus: document.activeElement?.innerText?.slice(0, 70),
    place: document.title, pos: hero && { x: hero.pos.x, y: hero.pos.y, z: hero.pos.z }, flies: hero?.flies };
}

try {
  page = await connect(await browserUrlAsync(session));
  const { send, eval: read } = page;
  page.on(m => { if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text); });
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: touch ? 2 : 1, mobile: touch });
  if (touch) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  if (insets) await send('Emulation.setSafeAreaInsetsOverride', { insets });
  async function frame(name) {
    const view = frames[name] = await read('(' + measure + ')()');
    if (view.coarse !== touch) throw new Error('Wrong input mode');
    writeFileSync(join(dir, name + '.jpg'), await page.shot(width, height, touch ? 0.5 : 1, 88));
    console.log(name, Object.keys(view.boxes).join(' '), view.pos ?? '');
    return view;
  }
  const finger = (type, point) => send('Input.dispatchTouchEvent', { type, touchPoints: point ? [{ id: 1, ...point }] : [] });
  const tap = async box => {
    await finger('touchStart', { x: box.x + (box.w ?? box.width) / 2, y: box.y + (box.h ?? box.height) / 2 });
    await finger('touchEnd');
  };
  const key = async (code, key, windowsVirtualKeyCode) => {
    for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode });
  };
  const title = () => read('!!document.querySelector(".menu.title[data-page=title] button.menu-row")');
  const input = { read, send, tap, key, finger, frame, nap, until, touch, width, height };
  for (const visit of mode === '--film' || mode === '--dev' ? ['first'] : ['first', 'return']) {
    if (visit === 'return' && (mode === '--retry' || mode === '--tour')) {
      const entry = await read('document.querySelector(\'script[type="module"][src]\').src');
      if (!entry || new URL(entry).origin !== url.origin) throw new Error('No local game script');
      await send('Network.enable');
      await send('Network.setCacheDisabled', { cacheDisabled: true });
      await send('Network.setBlockedURLs', { urlPatterns: [{ urlPattern: entry, block: true }] });
    }
    await page.open(mode === '--dev' ? address + '?dev=1' : address);
    if (visit === 'return' && (mode === '--retry' || mode === '--tour')) await retry(input);
    await until('title', async () => await title() || read('!!document.querySelector("#phone button")'), 45);
    if (await read('!!document.querySelector("#phone button")')) {
      await frame(visit + '-warning');
      await tap(await read('document.querySelector("#phone button").getBoundingClientRect().toJSON()'));
      await until('title after warning', title);
    }
    await read('document.fonts.ready.then(() => true)');
    await nap(1100);
    const launch = await frame(visit + '-title');
    if (mode === '--options' && visit === 'first') await options(input);
    const play = launch.boxes['.menu-row']?.[0];
    if (!play || !/^Play|^Continue/.test(play.text)) throw new Error('No primary action');
    if (touch) await tap(play); else await key('Enter', 'Enter', 13);
    await until('Play', async () => !(await title()));
    if (await read('!!document.querySelector("body.loading #load")')) await frame(visit + '-load');
    await until('playable street', () => read('!!window.one?.game?.hero && !one.veiled && !!document.querySelector(".mmo.on") && !document.body.classList.contains("loading")'), 90);
    if (mode === '--market' || mode === '--faces') {
      const { market } = await import('./hud-faces.mjs');
      await market(input, visit, faces, mode === '--faces');
      continue;
    }
    await nap(1500);
    await frame(visit + '-arrival');
    await nap(5000);
    const rest = await frame(visit + '-idle');
    if (touch && mode) for (const view of [launch, frames[visit + '-arrival'], rest]) onGlass(view, width, height, insets);
    if (mode === '--options') checkOptions(frames, visit, width);
    else if (mode) checkLaunch(frames, visit, width, height, touch, mode === '--dev');
    if (mode === '--dev') {
      // A fresh diagnostic profile only. Toggle back on the same spot.
      const toggle = view => touch ? tap(view.boxes['#fly'][0]) : key('KeyG', 'g', 71);
      await toggle(rest);
      await until('developer flight', () => read('!!one.game.hero.flies'));
      await toggle(await frame('dev-flight'));
      await until('leave developer flight', () => read('!one.game.hero.flies'));
      break;
    }
    if (mode === '--film') { await inspection(input, rest); break; }
    if (visit === 'return' && ['--controls', '--options', '--tour'].includes(mode)) await controls(input);
    if (visit === 'return' && mode === '--tour') await inspection(input, rest);
    if (visit === 'first') {
      if (touch) {
        const stick = rest.boxes['#touch .ring'][0], x = stick.x + stick.w / 2, y = stick.y + stick.h / 2;
        await finger('touchStart', { x, y }); await finger('touchMove', { x, y: y - 54 });
        await nap(450); await finger('touchEnd');
      } else {
        const w = { key: 'w', code: 'KeyW', windowsVirtualKeyCode: 87 };
        await send('Input.dispatchKeyEvent', { type: 'keyDown', ...w }); await nap(450);
        await send('Input.dispatchKeyEvent', { type: 'keyUp', ...w });
      }
      await until('walk from the start', () => read('one.game.hero.pos.z < 119.8 && one.game.hero.grounded'));
      await nap(1200);
      await frame('before-reload');
    }
  }
  if (errors.length) throw new Error('Page exceptions');
} catch (e) {
  errors.push(e.message);
  if (page) console.error(await page.eval('document.body.innerText.slice(0, 600)', 2500).catch(() => ''));
  throw e;
} finally {
  page?.close();
  await closeSession(session);
  if (Object.keys(faces).length) writeFileSync(join(dir, 'faces.json'), JSON.stringify(faces) + '\n');
  writeFileSync(join(dir, 'hud.json'), JSON.stringify({ layout, mode, width, height, insets, frames, errors }, null, 2) + '\n');
}
