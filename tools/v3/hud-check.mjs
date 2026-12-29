// Checks on the same street as hud.mjs. Input and observation only. Use
// --controls for the menus and counter, --film to walk to Ho, or --dev to
// inspect the explicit developer launch. No progress is needed to see Fly.
import assert from 'node:assert/strict';

export function onGlass(view, width, height, { left = 0, top = 0, right = 0, bottom = 0 } = {}) {
  const { boxes } = view;
  for (const id of ['.menu-row', '.mmo-medal', '.mmo-menu', '.mmo-disc', '.mmo-track', '#touch .button', '#touch .ring:not(.far)']) {
    for (const b of boxes[id] ?? []) {
      assert(b.w >= 44 && b.h >= 44, id + ' too small');
      assert(b.x >= left - .5 && b.y >= top - .5 && b.x + b.w <= width - right + .5 && b.y + b.h <= height - bottom + .5,
        id + ' outside safe area ' + JSON.stringify(b));
    }
  }
  const bars = boxes['.mmo-me-bars']?.[0], menu = boxes['.mmo-menu']?.[0];
  if (bars && menu) assert(bars.x + bars.w < menu.x, 'Menu covers health');
  const cut = boxes['#touch .attack']?.[0], choices = boxes['#touch .holster']?.[0];
  if (cut && choices) assert(Math.abs(choices.x + choices.w / 2 - width / 2) < Math.abs(cut.x + cut.w / 2 - width / 2), 'Techniques outward from Cut');
}

// The browser has refused just the local entry module since the reload.
// Restore the connection before using the offered button.
export async function retry({ read, send, tap, key, frame, nap, until, touch }) {
  await until('terminal load failure', () => read('!!document.querySelector("#wait button")').catch(() => false), 35);
  await nap(500);
  const view = await frame('retry');
  assert.match(view.boxes['#wait'][0].text, /Check your connection/);
  assert.doesNotMatch(view.boxes['#wait'][0].text, /https?|assets|\.js/);
  assert(!view.boxes['.menu-row'], 'Launcher still visible over recovery');
  const [button] = view.boxes['#wait button'];
  assert.equal(button.text, 'Retry from last save');
  assert(button.h >= 44 && button.w >= 44);
  await send('Network.setBlockedURLs', { urlPatterns: [] });
  await send('Network.setCacheDisabled', { cacheDisabled: false });
  if (touch) await tap(button);
  else {
    assert.equal(view.focus, button.text);
    await key('Enter', 'Enter', 13);
  }
  await until('reload', () => read('!document.querySelector("#wait button")').catch(() => false));
}

export function checkLaunch(frames, visit, width, height, touch, dev) {
  const launch = frames[visit + '-title'].boxes;
  const loading = frames[visit + '-load']?.boxes;
  const arrival = frames[visit + '-arrival'].boxes;
  const idle = frames[visit + '-idle'].boxes;
  assert(!frames[visit + '-warning'], 'Unexpected phone warning');
  for (const view of [launch, loading, arrival, idle].filter(Boolean)) {
    for (const id of ['#phone', '#rough', '#fps', '#credits', ...dev ? [] : ['#fly']]) assert(!view[id], id + ' visible');
  }
  const [play, setup, credits] = launch['.menu-row'];
  assert.deepEqual([setup.text, credits.text], ['Settings', 'Credits']);
  assert.match(play.text, visit === 'return' ? /^Play\s+Continue.*Dragon Gate Square, level 1/ : /^Play$/);
  for (const b of [play, setup, credits]) {
    assert(b.w >= 44 && b.h >= 44 && b.x >= 0 && b.y >= 0 && b.x + b.w <= width && b.y + b.h <= height, 'Launcher hit area');
  }
  if (height > width) assert(play.y >= height * .65 && setup.y === credits.y, 'Portrait picture crowded out');
  if (loading?.['.l-box']) {
    const [panel] = loading['.l-box'];
    assert(panel.h < height * .35 && panel.y + panel.h <= height);
    assert.doesNotMatch(panel.text, /pieces|shaders|files|\bMB\b/i);
    assert.match(loading['#first h1'][0].text, /Dragon Gate Square/);
    assert.match(loading['.l-lore'][0].text, /temple/);
    assert(!loading['.t-logo'], 'Title overlaps loading');
  }
  for (const id of ['.mmo-me-bars', '.mmo-keys', '.mmo-foot', '.mmo-log p', '.mmo-toast']) assert(!idle[id], id + ' remained at rest');
  for (const id of ['.mmo-disc', '.mmo-track', ...touch ? ['.mmo-medal', '.mmo-menu', '#touch .button'] : []]) {
    assert(idle[id], id + ' missing');
    if (touch) for (const box of idle[id]) assert(box.w >= 44 && box.h >= 44, id + ' too small');
  }
  assert.equal(idle['.mmo-tasks section']?.length, 1, 'Expected just the immediate story step');
  const task = idle['.mmo-track'][0].text;
  assert.match(task, /Get into the cable car/);
  assert.doesNotMatch(task, /Look for work|Zhen will come/);
  if (idle['.hint-box']) {
    const hint = idle['.hint-box'][0], track = idle['.mmo-track'][0];
    assert(hint.y >= track.y + track.h || hint.y + hint.h <= track.y || hint.x + hint.w <= track.x, 'Hint over task');
  }
  if (dev) assert(idle['#fly'], 'Explicit flight control missing');
  if (visit === 'return') assert(Math.abs(frames['before-reload'].pos.z - frames['return-idle'].pos.z) < 0.3, 'Failed to resume');
}

export async function controls({ read, send, tap, key, frame, nap, until, touch }) {
  const pick = async (selector, word = '') => {
    const box = await until(selector + ' ' + word, () => read(`Array.from(document.querySelectorAll(${JSON.stringify(selector)})).find(e=>e.offsetWidth && e.innerText.trim().startsWith(${JSON.stringify(word)}))?.getBoundingClientRect().toJSON()`));
    assert(box.width >= 44 && box.height >= 44, selector + ' too small');
    await tap(box);
  };
  const turn = async (name, anchor, letter, pane) => {
    if (touch) await pick(anchor);
    else await key('Key' + letter, letter.toLowerCase(), letter.charCodeAt(0));
    await until('open ' + name, () => read(`!!document.querySelector('${pane}.on')`));
    await nap(350);
    if (name === 'log') {
      if (touch) await pick(pane + '.on nav button', 'History');
      else {
        for (let i = 0; i < 3 && !(await read(`document.querySelector('${pane}.on nav button.on')?.innerText === "History"`)); i++)
          await key('ArrowRight', 'ArrowRight', 39);
      }
      await until('History', () => read(`document.querySelector('${pane}.on nav button.on')?.innerText === "History"`));
      await nap(250);
    }
    await frame(name);
    if (touch) await pick(pane + '.on .mmo-x');
    else await key('Escape', 'Escape', 27);
    await until('close ' + name, () => read(`!document.querySelector('${pane}.on')`));
    await nap(400);
  };
  await turn('log', '.mmo-track', 'J', '.mmo-pane.quests');
  await turn('bag', '.mmo-medal', 'I', '.mmo-bag');
  await turn('map', '.mmo-disc', 'M', '.mmo-map');
  if (!touch) {
    await key('KeyG', 'g', 71);
    await nap(450);
    assert.equal(await read('!!one.game.hero.flies'), false);
    const hold = type => send('Input.dispatchKeyEvent', { type, code: 'Tab', key: 'Tab', windowsVirtualKeyCode: 9 });
    await hold('keyDown');
    await nap(500);
    const inspect = await frame('held');
    for (const id of ['.mmo-keys', '.mmo-foot', '.mmo-me-bars']) assert(inspect.boxes[id], id + ' unavailable');
    assert(!inspect.boxes['.mmo-slot.locked'], 'Locked ability shown');
    await hold('keyUp');
    await nap(550);
    assert(!(await frame('released')).boxes['.mmo-foot']);
    await key('F3', 'F3', 114);
    await until('FPS opt-in', () => read('!!document.querySelector("#fps:not([hidden]) b")?.textContent'));
    assert((await frame('counter')).boxes['#fps']);
    await key('F3', 'F3', 114);
    await until('FPS off', () => read('!!document.querySelector("#fps[hidden]")'));
  }
}

export async function inspection({ read, send, tap, key, finger, frame, nap, until, touch }, view) {
  const w = type => send('Input.dispatchKeyEvent', { type, key: 'w', code: 'KeyW', windowsVirtualKeyCode: 87 });
  if (touch) {
    const stick = view.boxes['#touch .ring'][0], x = stick.x + stick.w / 2, y = stick.y + stick.h / 2;
    await finger('touchStart', { x, y });
    await finger('touchMove', { x, y: y - 54 });
  } else await w('keyDown');
  try {
    await until('boarding deck', () => read('one.game.hero.pos.z < 76.65 || one.game.hero.pos.y < 248 || one.game.hero.dead'), 25);
  } finally {
    if (touch) await finger('touchEnd'); else await w('keyUp');
  }
  await nap(600);
  const stop = await frame('deck');
  assert(stop.pos.y >= 248, 'Fell below the deck');
  const enter = await until('Get in', () => read(`Array.from(document.querySelectorAll('.hint-box')).find(e => e.offsetWidth && e.textContent.includes('Get in'))?.getBoundingClientRect().toJSON()`), 6);
  if (touch) await tap(enter);
  else await key('KeyE', 'e', 69);
  await until('inspection', () => read("one.visit.file.mine.live.get('beat')?.at.m1 === 'bucket' && !!one.words?.talking"), 35);
  await nap(500);
  const talk = await frame('inspection');
  for (const id of ['.mmo-disc', '.mmo-foot', '.mmo-track', '.mmo-medal', '.mmo-me-bars', '.mmo-keys', '.mmo-menu', '#touch .ring', '#touch .button', '#fly', '#fps']) assert(!talk.boxes[id], id + ' intruding on dialogue');
  for (const id of ['.talk-box', '.talk-log', '.talk-skip']) assert(talk.boxes[id], id + ' missing');
}
