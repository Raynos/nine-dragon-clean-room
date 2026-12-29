// B07 diagnostic. Use the game's existing staged story entry, then real input only.
// Supply a local /one/ address and a fresh output folder. Never use a player's profile.
// Arguments after the folder are layout, route, optional check and optional left handedness.
// See v3/evidence/readability.md for the walks. A single activities walk covers both games.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const [base, out, layout = 'desktop', walk = 'choice', test, side] = process.argv.slice(2);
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
const checks = { choice: ['remap','cut','turn','hand'], lamps: ['round'], rivets: ['mark'] };
if (walk !== 'activities' && !Object.hasOwn(pages, walk)) throw new Error('Choose activities, ' + Object.keys(pages).join(', '));
if (test && test !== 'check' && !checks[walk]?.includes(test)) throw new Error('Unknown check for ' + walk);
if (test === 'remap' && touch) throw new Error('Remap requires the keyboard');
if (side && (side !== 'left' || !touch)) throw new Error('Use left with a touch layout');
const nap = ms => new Promise(done => setTimeout(done, ms));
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
let page, log;
try {
  page = await connect(await browserUrlAsync(session));
  page.on(m => {
    if (!log) return;
    if (m.method === 'Runtime.exceptionThrown') log.errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      const message = m.params.args.map(a => a.description ?? a.value).join(' ');
      if (!log.consoleErrors.includes(message)) log.consoleErrors.push(message);
    }
  });
  await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: touch });
  if (touch) await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const routes = walk === 'activities' ? [['lamps', touch ? 'check' : 'round'], ['rivets', 'mark']] : [[walk, test]];
  for (const [route, check] of routes) {
    const dir = routes.length > 1 ? join(out, route) : out;
    mkdirSync(dir, { recursive: true });
    const address = base + '?city=city&stories=all&from=' + pages[route];
    log = { layout, route, check, side, address, errors: [], consoleErrors: [], frames: [] };
    try {
      await play(route, check, dir, address);
      if (log.errors.length) throw new Error('Runtime exception on route');
    } catch (err) {
      log.failure = String(err);
      log.visible = await page.eval('document.body.innerText', 4000).catch(() => '');
      console.error(log.failure, log.visible?.slice(0, 700), log.errors.slice(0, 2));
      process.exitCode = 1;
    } finally {
      if (log.consoleErrors.length) console.warn('Console errors', log.consoleErrors.map(s => s.slice(0,160)));
      writeFileSync(join(dir, 'diagnostic.json'), JSON.stringify(log, null, 2));
      log = null;
    }
  }
} finally {
  page?.close();
  await closeSession(session);
}

async function play(route, check, dir, address) {
  const { send, eval: read } = page;
  const buttons = selector => read(`[...document.querySelectorAll(${JSON.stringify(selector)})].filter(b => b.getClientRects().length && !b.disabled && getComputedStyle(b).visibility !== 'hidden').map(b => {
    const {x,y,width:w,height:h} = b.getBoundingClientRect();
    return { x: x+w/2, y: y+h/2, w, h, text: b.innerText, progress: b.style.getPropertyValue('--full'), pressed: b.getAttribute('aria-pressed'), focused: b === document.activeElement, hit: b.contains(document.elementFromPoint(x+w/2,y+h/2)) };
  })`);
  const fingers = (type, ...points) => send('Input.dispatchTouchEvent', { type, touchPoints: points.map(({x,y}, i) => ({ id: i+1, x, y })) });
  const click = async ({x, y}) => {
    if (touch) { await fingers('touchStart', {x,y}); await fingers('touchEnd'); }
    else for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  };
  const key = (type, k, modifiers = 0) => send('Input.dispatchKeyEvent', {
    type, modifiers, key: k.length > 1 ? k : k.toLowerCase(), code: k.length > 1 ? k : (/\d/.test(k) ? 'Digit' : 'Key') + k,
    windowsVirtualKeyCode: ({ Tab: 9, Enter: 13, Space: 32, Escape: 27 })[k] ?? k.charCodeAt(0),
  });
  const press = async (k, ms = 95, modifiers = 0) => { await key('keyDown', k, modifiers); await nap(ms); await key('keyUp', k, modifiers); };
  const use = async (ms = 110) => {
    if (touch) { await fingers('touchStart', (await buttons('.hint-box.pressed-here'))[0]); await nap(ms); await fingers('touchEnd'); }
    else await press('E', ms);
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
    step: window.one?.visit?.quests.step('m20')?.id, film: !!window.one?.playing?.film,
    lamps: window.one?.mmo?.marks?.filter(m => m.name === 'Lamp').map(m => ({ id: m.id, rim: m.rim })),
    hook: window.one?.game?.hero.hook?.id,
    pos: window.one?.game?.hero.pos, yaw: window.one?.game?.cam.yaw, body: document.body.className, text: document.body.innerText,
    touch: matchMedia('(pointer: coarse)').matches, ready: !!window.one?.game?.hero && !one.veiled && !document.body.classList.contains('loading')
  })`);
  const shot = async (name, w = width, h = height) => {
    const v = await state();
    v.buttons = await buttons('.m20-tags button');
    log.frames.push({ name, ...v });
    console.log(name, v.beat, v.chosen, v.text.replace(/\n/g,' ').slice(-300));
    writeFileSync(join(dir, name + '.jpg'), await page.shot(w, h, 1, 88));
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
  const expect = (ok, why) => { if (!ok) throw new Error(why); };
  const pick = async pattern => {
    for (let i = 0; i < 36; i++) {
      const on = (await buttons('.menu .menu-row.on'))[0];
      if (on && pattern.test(on.text)) { await press('Enter'); return; }
      await press('Tab', 32);
    }
    throw new Error('Missing menu row ' + pattern);
  };
  const tags = async () => buttons('.m20-tags button');
  const visible = async pattern => (await state()).text.match(pattern);
  const checkButtons = async (count, w = width, h = height) => {
    const all = await tags();
    expect(all.length === count, 'Number of controls');
    const help = (await buttons('.m20-help'))[0];
    expect(help && help.x >= help.w/2 && help.y >= help.h/2 && help.x + help.w/2 <= w && help.y + help.h/2 <= h, 'Instruction is off screen');
    const other = await buttons('#menu, .mmo-menu, .mmo-journal, .mmo-disc, .mmo-pocket, body:not(.watches) #touch .button, body:not(.watches) #touch .ring');
    for (const a of other) for (const b of [...all, help]) {
      expect(Math.abs(a.x-b.x)*2 >= a.w+b.w || Math.abs(a.y-b.y)*2 >= a.h+b.h, 'HUD overlap at ' + Math.round(a.x) + ', ' + Math.round(a.y) + ' with ' + b.text);
    }
    for (const [i, b] of all.entries()) {
      expect(b.w >= 44 && b.h >= 44 && b.hit, 'Inaccessible control ' + b.text);
      expect(b.x >= b.w/2 && b.y >= b.h/2 && b.x + b.w/2 <= w && b.y + b.h/2 <= h, 'Off screen ' + b.text);
      for (const a of all.slice(i+1)) expect(Math.abs(a.x-b.x)*2 >= a.w+b.w || Math.abs(a.y-b.y)*2 >= a.h+b.h, 'Controls overlap');
    }
    return all;
  };
  const resume = async () => {
    const href = await read('location.href');
    expect(['from','stand'].every(k => !new URL(href).searchParams.has(k)), 'Staging parameters survived entry');
    await open(href);
  };
  const home = async () => {
    await until(async () => (await state()).ready && await visible(/walk to the red door/i), 'Missing red door instruction', 80);
    await nap(950); await shot('evening');
    const directions = { '↑':'W', '↗':'WD', '→':'D', '↘':'SD', '↓':'S', '↙':'SA', '←':'A', '↖':'WA' };
    const approach = async () => {
      for (let i = 0; i < 7; i++) {
        const line = (await buttons('.hint-box'))[0]?.text ?? '';
        const arrow = line.match(/[↑↗→↘↓↙←↖]/)?.[0];
        if (!arrow) return;
        await walk(directions[arrow], i ? 100 : 185); await nap(300);
      }
    };
    await approach();
    await until(() => visible(/Take the hat/), 'No reachable hat', 4);
    await shot('door'); await use(); await nap(510);
    const choice = (await state()).chosen;
    if (choice && choice !== 'hand') {
      await shot('after-hat'); await approach();
      await until(() => visible(/Who is it\?/), 'No question on the mat');
      await shot('knock'); await use();
    }
    await until(async () => (await state()).film, 'No homecoming film');
    await shot('home');
    expect(!(await buttons('.hint-box')).some(b => /walk to the red door|stand on the mat|Who is it\?/i.test(b.text)), 'Prompt on film');
  };
  await open(address);
  expect((await state()).touch === touch, 'Unexpected input profile');
  if (touch && side === 'left' && !(await state()).body.includes('left')) {
    await until(async () => (await buttons('.mmo-menu'))[0]?.hit, 'Missing menu');
    await click((await buttons('.mmo-menu'))[0]);
    await until(() => visible(/Settings/), 'Missing settings');
    await pick(/^Settings/); await pick(/^Touch buttons/);
    await until(async () => (await state()).body.includes('left'), 'Left-handed mode did not apply');
    await shot('left-handed'); await press('Escape'); await press('Escape');
    await until(async () => !(await state()).body.includes('paused'), 'Could not resume');
  }
  if (route === 'choice') {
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
    if (check) {
      await checkButtons(4);
      expect(await visible(/Hold for 1\.5 s.*Release to cancel/i), 'Missing hold instruction');
      if (touch) {
        await fingers('touchStart', (await tags())[1]); await nap(260); await fingers('touchCancel');
        await nap(300); await shot('cancelled');
        expect((await tags()).every(b => !+b.progress), 'Phone cancellation kept a press');
        const sign = (await tags())[0];
        await fingers('touchStart', sign); await nap(200);
        await fingers('touchMove', { x: sign.x, y: sign.y + sign.h + 8 }); await nap(330);
        expect((await tags()).every(b => !+b.progress && b.pressed !== 'true'), 'Sliding across a sign left a press');
        await fingers('touchEnd');
        if (side === 'left') {
          await fingers('touchStart', (await tags())[2]);
          await until(async () => +(await tags())[2]?.progress > 0.1, 'No progress before rotation', 4);
          await send('Emulation.setDeviceMetricsOverride', { width: height, height: width, deviceScaleFactor: 1, mobile: true });
          await nap(550); await fingers('touchEnd');
          await checkButtons(4, height, width); await shot('rotated', height, width);
          expect((await tags()).every(b => !+b.progress), 'Rotation carried a press');
          await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
          await nap(550); await checkButtons(4);
        }
      } else {
        for (let i = 0; i < 4; i++) {
          await press('Tab'); expect((await tags())[i].focused, 'Unexpected focus order ' + i);
        }
        await press('Tab', 95, 8); expect((await tags())[2].focused, 'Unexpected reverse focus');
        await key('keyDown','Enter'); await nap(450); await shot('focused');
        await press('P'); await key('keyUp','Enter');
        await until(async () => (await state()).body.includes('paused'), 'Pause did not open', 4);
        await shot('paused');
        if (check === 'remap') {
          await pick(/^Settings/); await pick(/^Change the keys/); await pick(/^Cycle blades/);
          await press('H'); await shot('remapped'); await press('Escape'); await press('Escape');
        }
        await press('Escape');
        await until(async () => (await tags()).length === 4, 'Pause did not close', 5);
        if (check === 'remap') {
          await until(async () => (await tags())[0]?.text.startsWith('H'), 'Old keycap after change', 4);
          await key('keyDown','1'); await nap(350);
          expect(+(await tags())[0].progress === 0, 'Old binding still chooses'); await key('keyUp','1');
          await key('keyDown','H'); await nap(450); await shot('new-binding');
          expect(+(await tags())[0].progress > 0, 'New binding failed'); await key('keyUp','H'); await nap(200);
        }
      }
      expect(!(await state()).chosen && (await tags()).every(b => !+b.progress), 'Stale press after interruption');
      await click((await tags())[3]); await nap(260);
      await click((await tags())[0]); await nap(260); await shot('confirm');
      expect(await visible(/again to confirm/i) && !(await state()).chosen && (await tags())[3]?.text === 'Cancel', 'First tap committed or failed to arm');
      await click((await tags())[3]); await nap(240);
      expect(!(await tags()).some(b => b.pressed === 'true'), 'Cancel did not clear selection');
      await click((await tags())[3]); await nap(240);
      const n = ['cut','turn','hand'].indexOf(check);
      if (check === 'remap') {
        await key('keyDown','2');
        await until(async () => !(await tags()).length, 'Turn did not start', 8);
        await key('keyUp','2');
        await until(() => visible(/↑ Walk to the lever/i), 'No way forward', 6);
        await shot('walk'); await walk('W', 590); await walk('S', 195);
        await until(() => visible(/Go back for your sword/i), 'No way back', 4);
        await shot('sword'); await walk('S', 720);
        await until(async () => (await tags()).length === 4, 'Did not get a new choice', 4);
        await shot('returned');
        expect(!(await state()).chosen && (await tags()).every(b => !+b.progress), 'Backing out kept a choice');
      }
      if (n >= 0) {
        if (check === 'cut') {
          await key('keyDown','2'); await nap(470); await shot('before-reopen'); await resume(); await key('keyUp','2');
          await until(async () => (await tags()).length === 4, 'Choices did not resume');
          await nap(500); await shot('resumed');
          expect(!(await state()).chosen && (await tags()).every(b => !+b.progress), 'Reopening remembered a partial hold');
        }
        if (check === 'hand') {
          await click((await tags())[3]); await nap(200);
          await click((await tags())[n]); await nap(300); await click((await tags())[n]);
        } else {
          if (touch) await fingers('touchStart', (await tags())[n]); else await key('keyDown',String(n+1));
          await until(async () => !(await tags()).length, 'Choice did not finish', 8);
          if (touch) await fingers('touchEnd'); else await key('keyUp',String(n+1));
        }
        if (check === 'turn') {
          await until(() => visible(/↑ Walk to the lever/i), 'Missing lever walk', 6);
          expect(!(await state()).chosen, 'Turn committed before walking');
          await shot('walk'); await walk('W', 1400);
        }
        await until(async () => (await state()).chosen === check, 'Wrong choice', 8);
        const grips = check === 'hand' ? 1 : 2;
        await until(async () => (await state()).beat === 'lever' && (await tags()).length === grips+1, 'Missing lever', 36);
        await nap(300); await shot('lever'); await checkButtons(grips+1);
        if (touch) for (const [i, button] of (await tags()).slice(0,grips).entries()) {
          const left = grips === 2 ? i === 0 : side === 'left';
          expect((left ? button.x : width - button.x) < 130 && height - button.y < 145, 'Grip left the thumb');
        }
        const pull = async down => {
          if (touch) await fingers(down ? 'touchStart' : 'touchEnd', ...down ? (await tags()).slice(0,grips) : []);
          else for (const k of 'EC'.slice(0,grips)) await key(down ? 'keyDown' : 'keyUp', k);
        };
        await pull(true);
        await until(async () => +(await tags())[0]?.progress > 0.43, 'No catch progress', 9);
        await shot('pull'); await pull(false); await nap(950);
        expect((await tags()).length === grips+1 && (await tags()).every(b => !+b.progress), 'Lever failed to reset');
        await shot('let-go');
        if (touch) {
          await click((await tags())[grips]); await nap(230);
          for (let i = 0; i < grips; i++) {
            await click((await tags())[i]); await nap(320);
            if (i+1 < grips) expect(!+(await tags())[0].progress, 'Pulled alone');
          }
          await until(async () => +(await tags())[0]?.progress > 0.15, 'Taps did not pull', 5);
          await shot('latched');
          expect((await tags())[grips].text === 'Cancel', 'No release for latches');
          await click((await tags())[grips]); await nap(900);
          expect((await tags()).every(b => !+b.progress && b.pressed !== 'true'), 'Cancel left a hand on the switch');
          await click((await tags())[grips]); await nap(240);
        }
        await pull(true);
        await until(async () => !(await tags()).length, 'Lever did not catch', 14);
        await pull(false); await shot('caught');
        await until(async () => (await state()).beat === 'evening', 'City answer did not finish', 100);
        if (check !== 'turn') {
          await until(() => visible(/walk to the red door/i), 'No task before reopen');
          await nap(1800); await resume();
          expect((await state()).chosen === check, 'Choice changed on resume');
        }
        await home();
      }
    }
  } else if (route === 'evening') {
    await until(async () => (await state()).beat === 'evening', 'Expected the homecoming');
    if (check) await home();
    else { await nap(1350); await shot('evening'); await walk('WA', 300); await nap(400); await shot('door'); }
  } else if (route === 'lamps' || route === 'rivets') {
    const cue = route === 'lamps' ? 'Light the lamps' : 'Tap along the rail';
    await until(async () => (await buttons('.hint-box')).some(b => b.text.includes(cue)), 'Missing offer ' + cue);
    await shot('offer');
    await use();
    await until(async () => (await state()).text.match(route === 'lamps' ? /any order/i : /Found /), 'Did not start');
    await shot('started');
    if (route === 'lamps' && check) {
      const lit = async (n, post) => {
        const s = await state();
        expect(s.lamps?.length === 6-n && !s.lamps.some(l => l.id.endsWith('.'+post)), 'Lamp still out at ' + post);
        expect(s.lamps.filter(l => l.rim).length === (n === 6 ? 0 : 1), 'Map should offer one bearing');
        if (n < 6) expect(/Lamp \d of 6.*[↑↗→↘↓↙←↖].*\d+ m/.test(s.text), 'Clock lost bearing');
        await shot(post);
      };
      expect(await visible(/Canopy above/i), 'No first lamp');
      await walk('D', 265); await nap(330); await shot('moved');
      await until(() => visible(/Hook up to the lamp/), 'No hook cue', 2);
      if (touch) await click((await buttons('#touch .grapple'))[0]); else await press('Q');
      await until(async () => (await state()).lamps?.length === 5, 'Canopy still out', 5);
      await nap(360); await lit(1, 'canopy');
      if (check === 'round') {
        // The terrace path in tools/walks/red-door-lamps, here by correcting the stick or keys.
        // Read position and view, never turn the camera or put him anywhere.
        const go = async (s, q, post) => {
          const x = 160.05 + 0.6795*s - 0.7337*q, z = 35.56 + 0.7337*s + 0.6795*q;
          const keys = ['W','WD','D','SD','S','SA','A','WA'];
          let last = Infinity, stuck = 0;
          for (let i = 0; i < 18; i++) {
            const { pos, yaw, lamps } = await state();
            const d = Math.hypot(x-pos.x,z-pos.z);
            if (post ? !lamps.some(l => l.id.endsWith('.'+post)) : d < 0.85) return;
            // Step round the travel stop or a passer-by, then face the lamp again.
            stuck = last - d < 0.12 ? stuck+1 : 0; last = d;
            const sector = (Math.atan2(x-pos.x,pos.z-z)+yaw)*4/Math.PI;
            const dir = Math.round(sector) + (stuck < 2 ? 0 : sector < Math.round(sector) ? -1 : 1);
            await walk(keys[(dir%8+8)%8], Math.min(320, Math.max(70, 110*d))); await nap(145);
          }
          await shot('stopped'); throw new Error('Off course at ' + s + ', ' + q);
        };
        await go(20.5,5.5); await go(25,5.7); await go(28.4,6.75); await go(30.2,10.7,'rail'); await lit(2,'rail');
        await go(31.4,8.2); await go(38.6,8.1,'south-steps'); await lit(3,'south-steps');
        for (const p of [[35.1,7.8],[32.8,7.4],[31.2,6.4],[25,5.7],[22,6],[11,4.6]]) await go(...p);
        await go(.4,5.9,'middle'); await lit(4,'middle'); await go(-3,3.6); await go(-9.6,3.7,'north-end'); await lit(5,'north-end');
        await go(-5.6,1); await go(-5,-5); await go(-3.6,-12,'passage'); await lit(6,'passage');
        await until(() => visible(/Once more/), 'Missing result');
        await shot('result');
        const best = () => read("one.visit.file.hero.live.get('races')?.best['red-door-show']");
        const time = await best(); expect(time > 0, 'No saved time');
        await pick(/^Leave/); await nap(950); await resume();
        expect(await best() === time && !(await state()).body.includes('racing'), 'Wrong race state on return');
        await shot('reopened');
      }
    } else {
      await walk('W', route === 'lamps' ? 560 : 180);
      await nap(550); await shot('moved');
      if (route === 'rivets') {
        if (check) expect(await visible(/Tap rivet \d+\/12/i), 'No selected piece');
        if ((await buttons('.hint-box')).length) { await use(); await nap(190); await shot('tested'); }
        if (check) expect(await visible(/rivet \d+ rings|dull rivet/i), 'No tap result');
        if (check === 'mark') {
          // Follow the numbers up the rail. Only the audible tap and its caption tell a player which to mark.
          const heard = new Set();
          const keys = ['W','WD','D','SD','S','SA','A','WA'];
          for (let n = 0; n < 64; n++) {
            const line = (await buttons('.hint-box'))[0]?.text ?? '';
            const at = +line.match(/rivet (\d+)/i)?.[1];
            expect(at, 'Left the beam on ' + line);
            if (line.includes('Step up')) {
              const bearing = '↑↗→↘↓↙←↖'.indexOf(line.match(/[↑↗→↘↓↙←↖]/)?.[0]);
              expect(bearing >= 0, 'No way back to the beam');
              await walk(keys[bearing], 96); await nap(260); continue;
            }
            if (/dull rivet/i.test(line)) {
              await shot('dull'); await use(1200);
              await until(() => visible(/Found 1 of/i), 'No marked rivet', 4);
              await shot('marked'); break;
            }
            if (/rings/i.test(line)) heard.add(at);
            if (!heard.has(at)) { await use(); await nap(190); continue; }
            const next = Array.from({ length: 12 }, (_, i) => i+1).find(i => !heard.has(i));
            expect(next, 'Did not hear the dull rivet');
            const turn = Math.round((Math.atan2(-.79,-7.55)+(await state()).yaw)*4/Math.PI);
            await walk(keys[((turn + (at < next ? 0 : 4))%8+8)%8], 72);
            await nap(260);
          }
          expect(await visible(/Found 1 of/i), 'No mark on the rail');
          expect(await visible(/Tap rivet/i), 'Stale result after mark');
        }
      }
    }
  } else if (route === 'kang' || route === 'gap') {
    await until(async () => (await state()).beat === route, 'Expected ' + route);
    await nap(1200);
    await shot('approach');
    await walk('W', route === 'kang' ? 110 : 475);
    let reason = false, answer = false;
    for (let i = 0; i < 19 && !(answer && reason); i++) {
      if (i && route === 'kang' && i % 3 === 0) await walk('W', 425);
      if (touch) await click((await buttons('#touch .button.attack'))[0]);
      else { await key('keyDown', 'C'); await nap(85); await key('keyUp', 'C'); }
      await nap(275);
      const words = (await buttons('.mmo-number')).map(b => b.text).join(' ');
      if (/Blocked/.test(words) && check) throw new Error('Unexplained denial');
      const hint = (await buttons('.hint-box')).map(b => b.text).join(' ');
      if (!reason && words.match(/Iron bar|Guard up|Point rising/i)) { reason = true; await shot('reason'); }
      if (!answer && hint.match(/shift his heel|rising point|watch the water/i)) { answer = true; await shot('answer'); }
      if (i === 1 || i === 8 || i === 18) await shot('strike-' + i);
    }
    if (check && !(reason && answer)) throw new Error('Did not see both explanation and controls');
  }
}
