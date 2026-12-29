// B07 diagnostic. Use the game's existing staged story entry, then real input only.
// Supply a local /one/ address and a fresh output folder. Never use a player's profile.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const [base, dir, layout = 'desktop', route = 'choice'] = process.argv.slice(2);
const session = 'nine-dragon-v3-readability';
const layouts = { desktop: [1280, 720], portrait: [390, 844], landscape: [844, 390] };
const [width, height] = layouts[layout], touch = layout !== 'desktop';
if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname)) throw new Error('Use a local test server.');
if (JSON.parse(await ab(session, 'session', 'info', '--json')).data?.active) throw new Error('Readability session in use.');
const pages = {
  choice: 'm20.zhen.choice&stand=-188,400.11,-196.4',
  evening: 'm20.home.evening&stand=174.5,192.05,64',
  gap: 'm20.duel.gap&stand=-188,400.11,-196.4',
  kang: 'm3.one-step.kang&stand=168.8,192.05,49.7',
  lamps: 'm2.climb&stand=167.017,192.05,51.324',
  rivets: 'm19.streets&stand=-224.9,450.04,-108.6',
};
if (!Object.hasOwn(pages, route)) throw new Error('Choose ' + Object.keys(pages).join(', '));
const address = base + '?city=city&stories=all&from=' + pages[route];
const nap = ms => new Promise(done => setTimeout(done, ms));
const log = { layout, route, address, errors: [], frames: [] };
const started = Date.now();
async function until(ask, why, seconds = 25) {
  const end = Math.min(started + 230000, Date.now() + seconds * 1000);
  do {
    const found = await ask();
    if (found) return found;
    await nap(100);
  } while (Date.now() < end);
  throw new Error(why);
}
let page;
try {
  page = await connect(await browserUrlAsync(session));
  const { send, eval: read } = page;
  page.on(m => { if (m.method === 'Runtime.exceptionThrown') log.errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); });
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: touch });
  if (touch) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const buttons = selector => read(`[...document.querySelectorAll(${JSON.stringify(selector)})].filter(b => b.getClientRects().length && !b.disabled).map(b => {
    const {x,y,width:w,height:h} = b.getBoundingClientRect();
    return { x: x+w/2, y: y+h/2, w, h, text: b.innerText, progress: b.style.getPropertyValue('--full') };
  })`);
  const fingers = (type, ...points) => send('Input.dispatchTouchEvent', { type, touchPoints: points.map(({x,y}, i) => ({ id: i+1, x, y })) });
  const click = async ({x, y}) => {
    if (touch) { await fingers('touchStart', {x,y}); await fingers('touchEnd'); }
    else for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  };
  const key = (type, k) => send('Input.dispatchKeyEvent', { type, key: k.toLowerCase(), code: (/\d/.test(k) ? 'Digit' : 'Key') + k, windowsVirtualKeyCode: k.charCodeAt(0) });
  const use = async () => {
    if (touch) await click((await buttons('.hint-box'))[0]);
    else { await key('keyDown', 'E'); await nap(100); await key('keyUp', 'E'); }
  };
  const walk = async (keys, ms) => {
    if (touch) {
      const stick = (await buttons('#touch .ring'))[0];
      await fingers('touchStart', stick);
      await fingers('touchMove', { x: stick.x + (keys.includes('A') ? -52 : keys.includes('D') ? 52 : 0), y: stick.y + (keys.includes('W') ? -52 : keys.includes('S') ? 52 : 0) });
    } else for (const k of keys) await key('keyDown', k);
    await nap(ms);
    if (touch) await fingers('touchEnd');
    else for (const k of keys) await key('keyUp', k);
  };
  const state = () => read(`({
    beat: window.one?.visit?.file.mine.live.get('beat')?.at[${JSON.stringify(pages[route].split('.')[0])}],
    chosen: window.one?.visit?.quests.chose('m20','zhen') ?? null,
    pos: window.one?.game?.hero.pos, yaw: window.one?.game?.cam.yaw, body: document.body.className, text: document.body.innerText,
    touch: matchMedia('(pointer: coarse)').matches, ready: !!window.one?.game?.hero && !one.veiled && !document.body.classList.contains('loading')
  })`);
  const shot = async name => {
    const v = await state();
    v.buttons = await buttons('.m20-tags button');
    log.frames.push({ name, ...v });
    console.log(name, v.beat, v.chosen, v.text.replace(/\n/g,' ').slice(-300));
    writeFileSync(join(dir, name + '.jpg'), await page.shot(width, height, 1, 88));
  };
  const open = async url => {
    await page.open(url);
    let last = 0;
    await until(async () => {
      const v = await state();
      if (v.ready) return true;
      if (Date.now()-last > 2000) {
        const play = (await buttons('button')).find(b => /Play|Continue/.test(b.text));
        if (play) { await click(play); last = Date.now(); }
      }
    }, 'City did not open', 110);
  };
  await open(address);
  if (route === 'choice') {
    const tags = async () => buttons('.m20-tags button');
    await until(async () => (await tags()).length >= 3, 'Missing choices');
    await nap(550);
    await shot('before');
    if (touch) await fingers('touchStart', (await tags())[0]);
    else await key('keyDown','1');
    await until(async () => +(await tags())[0]?.progress > 0.15, 'Hold did not fill', 4);
    await shot('partial');
    if (touch) await fingers('touchEnd');
    else await key('keyUp','1');
    await nap(400);
    await shot('released');
    if ((await state()).chosen || +(await tags())[0]?.progress !== 0) throw new Error('Release left a choice.');
  } else if (route === 'evening') {
    await until(async () => (await state()).beat === 'evening', 'Expected the homecoming');
    await nap(1350);
    await shot('evening');
    await walk('WA', 300);
    await nap(400);
    await shot('door');
  } else if (route === 'lamps' || route === 'rivets') {
    const cue = route === 'lamps' ? 'Light the lamps' : 'Tap along the rail';
    await until(async () => (await buttons('.hint-box')).some(b => b.text.includes(cue)), 'Missing offer ' + cue);
    await shot('offer');
    await use();
    await until(async () => (await state()).text.match(route === 'lamps' ? /any order/i : /Found /), 'Did not start');
    await shot('started');
    await walk('W', route === 'lamps' ? 560 : 180);
    await nap(550);
    await shot('moved');
    if (route === 'rivets' && (await buttons('.hint-box')).length) { await use(); await nap(150); await shot('tested'); }
  } else if (route === 'kang' || route === 'gap') {
    await nap(900);
    await shot('approach');
    await walk('W', route === 'kang' ? 175 : 490);
    for (let i = 0; i < 9; i++) {
      await key('keyDown', 'C'); await nap(100); await key('keyUp', 'C'); await nap(260);
      if (i === 1 || i === 4 || i === 8) await shot('strike-' + i);
    }
  }
} catch (err) {
  log.failure = String(err);
  console.error(log.failure);
  if (page) log.visible = await page.eval('document.body.innerText', 4000).catch(() => '');
  console.error(log.visible?.slice(0, 700), log.errors.slice(0, 2));
  process.exitCode = 1;
} finally {
  page?.close();
  await closeSession(session);
  writeFileSync(join(dir, 'diagnostic.json'), JSON.stringify(log, null, 2));
}
