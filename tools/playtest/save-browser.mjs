// Chrome save and restart audit for the production Stack.
// node tools/playtest/save-browser.mjs <production URL> <CHAPTER_SAVE_REPORT prefix> <report.jsonl>
import { deepStrictEqual, ok } from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { appendFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const [, , url, prefix, report] = process.argv;
if (!url || !prefix || !report) throw Error('Expected production URL, fixture prefix and report path');
const SAVE = 'nine-dragon.v2.dead-drop', SETTINGS = 'nine-dragon.v2.settings';
const FORK = SAVE + '.before-finale';
const AUDIT = SAVE + '.audit-events';
const address = new URL(url);
address.searchParams.set('tier', 'phone');
address.searchParams.set('touch', '1');
if (!address.searchParams.has('gl')) address.searchParams.set('gl', '1');
const html = await fetch(address).then(r => r.text());
const icon = /rel="icon" href="([^"]+)"/.exec(html)?.[1];
if (!icon) throw Error('The production title has no icon document for the navigation check');
const inactive = new URL(icon, address);
const settings = JSON.stringify({ captions: 'large', mini: false, master: .4 });
const profile = mkdtempSync(join(tmpdir(), 'nd-save-browser-'));

async function waitFor(label, read, limit = 90_000) {
  const until = Date.now() + limit;
  for (;;) {
    const value = await read();
    if (value) return value;
    if (Date.now() >= until) throw Error(`Timed out waiting for ${label}`);
    await delay(90);
  }
}

async function browser() {
  const active = join(profile, 'DevToolsActivePort');
  rmSync(active, { force: true });
  const chrome = spawn(process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--enable-unsafe-webgpu',
    '--no-first-run', '--mute-audio', '--use-mock-keychain', '--password-store=basic',
    '--window-size=610,910', 'about:blank',
  ], { stdio: 'ignore' });
  const stopped = new Promise(resolve => chrome.once('exit', resolve));
  let ws;
  try {
    const lines = await waitFor('Chrome debug port', () => {
      try { return readFileSync(active, 'utf8').trim().split('\n'); } catch { return null; }
    }, 15_000);
    ws = new WebSocket(`ws://127.0.0.1:${lines[0]}${lines[1]}`);
    await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  } catch (e) {
    chrome.kill();
    await stopped;
    throw e;
  }
  const running = new Map(), sessions = new Map();
  let next = 0;
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = ++next;
    running.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id) {
      const call = running.get(m.id);
      running.delete(m.id);
      if (m.error) call?.reject(Error(m.error.message));
      else call?.resolve(m.result);
    } else sessions.get(m.sessionId)?.(m);
  };
  ws.onclose = () => {
    for (const call of running.values()) call.reject(Error('Chrome disconnected'));
    running.clear();
  };
  return {
    pid: chrome.pid,
    async page() {
      const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
      const page = (method, params) => send(method, params, sessionId);
      const errors = [], exits = [];
      sessions.set(sessionId, m => {
        if (m.method === 'Runtime.bindingCalled' && m.params.name === '__p5Exit') {
          exits.push(JSON.parse(m.params.payload));
        }
        if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
      });
      await page('Page.enable');
      await page('Runtime.enable');
      await page('Runtime.addBinding', { name: '__p5Exit' });
      await page('Page.bringToFront');
      return {
        page, errors, exits,
        async eval(expression) {
          const result = await page('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
          if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
          return result.result.value;
        },
        async close() {
          await send('Target.closeTarget', { targetId });
          sessions.delete(sessionId);
        },
      };
    },
    async close() {
      await Promise.race([send('Browser.close').catch(() => {}), stopped]);
      await stopped;
      ws.close();
    },
  };
}

function observe(saveKey, settingKey, forkKey, auditKey, fixture, checkpoint, seededSettings) {
  localStorage.removeItem(auditKey);
  if (fixture && !new URLSearchParams(location.search).has('replay')) {
    localStorage.setItem(saveKey, fixture);
    localStorage.setItem(settingKey, seededSettings);
    if (checkpoint) localStorage.setItem(forkKey, checkpoint);
    else localStorage.removeItem(forkKey);
  }
  const state = () => {
    const w = window.__city, game = w?.play?.game;
    if (!game) return null;
    const { hero, fight, save } = game, tracked = game.log.tracked(), p = hero.pos;
    const courier = w.play.courier;
    const hasParcel = socket => courier.sockets[socket].children.some(o => o.name === 'sealed-case');
    const { boss } = fight;
    return {
      quest: tracked?.quest.id ?? null, step: tracked?.step.text ?? null,
      quests: save.quests, progress: save.progress, gear: save.gear, weapons: fight.fighter.keepWeapons(),
      lifts: save.lifts,
      hp: fight.fighter.hp, maxHp: fight.fighter.maxHp, spot: save.spot, pos: { ...p },
      boss: boss.foe?.awake ? { den: boss.foe.den, part: boss.part, hp: boss.foe.hp } : null,
      grounded: hero.grounded, floor: !!w.place.phys.cast(p.x, p.y + .15, p.z, 0, -1, 0, .65, 1),
      time: game.time, seconds: save.seconds, framed: game.framed, paused: w.play.paused,
      box: !!game.box, reply: game.box?.now?.id ?? null, choosing: !!game.box?.choices,
      prompt: game.prompt?.text ?? null, over: game.over, settings: localStorage.getItem(settingKey),
      caseMount: hasParcel('hook') ? 'hook' : hasParcel('back') ? 'back' : null,
      wornModel: courier.meshes.some(m => m.name === 'fittings'),
      primary: localStorage.getItem(saveKey), fork: localStorage.getItem(forkKey),
      miniHidden: document.body.classList.contains('no-mini'),
      captionScale: document.getElementById('game')?.style.getPropertyValue('--words'),
    };
  };
  window.__p5State = state;
  document.addEventListener('nine-dragon:play', () => {
    window.__p5Start = structuredClone(state());
  });
  document.addEventListener('nine-dragon:ready', () => {
    const events = [];
    const record = e => {
      const type = e.type;
      const changed = { type, hidden: document.hidden, trusted: e.isTrusted };
      events.push(changed);
      localStorage.setItem(auditKey, JSON.stringify(events));
      window.__p5Exit(JSON.stringify(changed));
    };
    document.addEventListener('visibilitychange', record);
    window.addEventListener('pagehide', record);
  });
}

async function key(tab, code, value, ms = 0) {
  await tab.page('Input.dispatchKeyEvent', { type: 'keyDown', code, key: value });
  if (ms) await delay(ms);
  await tab.page('Input.dispatchKeyEvent', { type: 'keyUp', code, key: value });
}

async function walk(tab, near = null) {
  const step = await tab.eval(`(() => {
    const w = window.__city, p = w.hero.pos, game = w.play.game;
    const c = Math.cos(w.cam.yaw), s = Math.sin(w.cam.yaw);
    const dirs = [['w', -s, -c], ['s', s, c], ['d', c, -s], ['a', -c, s]];
    const destination = ${JSON.stringify(near)};
    if (destination) {
      const q = game.at(destination);
      const toward = ([, x, z]) => x * (q.x - p.x) + z * (q.z - p.z);
      dirs.sort((a, b) => toward(b) - toward(a));
    }
    return dirs.find(([, x, z]) => game.nav.lineClear(p, { x: p.x + x, y: p.y, z: p.z + z }))?.[0];
  })()`);
  if (!step) return false;
  await key(tab, 'Key' + step.toUpperCase(), step, 200);
  return true;
}

async function click(tab, selector, prefixText = '') {
  const point = await waitFor(prefixText || selector, () => tab.eval(`(() => {
    const title = document.querySelector('#title');
    if (title?.innerText.includes('The city did not open')) throw Error(title.innerText);
    const b = [...document.querySelectorAll(${JSON.stringify(selector)})].find(e => e.textContent.startsWith(${JSON.stringify(prefixText)}));
    if (!b || b.disabled) return null;
    b.scrollIntoView({ block: 'nearest' });
    const r = b.getBoundingClientRect();
    return r.width && r.height ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null;
  })()`), prefixText.startsWith('Continue') || prefixText.startsWith('Replay') ? 90_000 : 5000);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await tab.page('Input.dispatchMouseEvent', { ...point, type, button: 'left', clickCount: 1 });
  }
}

function compare(actual, raw) {
  const expected = JSON.parse(raw).state;
  for (const field of ['quests', 'progress', 'gear', 'weapons', 'lifts']) deepStrictEqual(actual[field], expected[field], field);
  deepStrictEqual(actual.settings, settings, 'settings');
  ok(actual.miniHidden, 'the kept map preference reached the HUD');
  deepStrictEqual(actual.captionScale, '1.35', 'the kept caption size reached the HUD');
  deepStrictEqual(actual.hp, actual.maxHp, 'health on arrival at a checkpoint');
  if (expected.quests.done.includes('forty-thousand')) ok(actual.over, 'the completed city opens for further exploration');
  ok(Math.hypot(actual.pos.x - actual.spot.at.x, actual.pos.y - actual.spot.at.y, actual.pos.z - actual.spot.at.z) < 1,
    'the Courier appeared at the decoded checkpoint');
}

async function watch(tab, fixture, fork) {
  return tab.page('Page.addScriptToEvaluateOnNewDocument', {
    source: `(${observe.toString()})(${[SAVE, SETTINGS, FORK, AUDIT, fixture ?? null, fork ?? null, settings].map(x => JSON.stringify(x)).join(',')})`,
  });
}

async function play(tab, raw, fixture, { replay = false, coat, reply, boss } = {}) {
  const { identifier } = await watch(tab, fixture, null);
  await tab.page('Page.navigate', { url: address.href });
  await click(tab, '#title .choices button', replay ? 'Replay the finale' : 'Continue');
  if (replay) {
    await waitFor('the finale replay', () => tab.eval(`new URLSearchParams(location.search).get('replay') === 'finale'
      && window.__p5Start`).catch(error => {
      if (/context/i.test(error.message)) return false;
      throw error;
    }));
  }
  await tab.page('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  const start = await waitFor('the start of play', () => tab.eval('window.__p5Start'));
  compare(start, raw);
  const standing = await waitFor('solid footing', () => tab.eval(`(() => {
    const s = window.__p5State();
    return s?.grounded && s.floor ? s : null;
  })()`), 4_000);
  if (!standing.framed) {
    const mount = start.quests.flags.includes('shot') ? 'hook' : 'back';
    await waitFor('the case on the Courier', () => tab.eval(`window.__p5State()?.caseMount === ${JSON.stringify(mount)}`), 4000);
  }
  if (start.gear.worn.coat) {
    await waitFor('the worn coat mounted on the Courier', () => tab.eval('window.__p5State()?.wornModel'), 4000);
  }
  if (boss) {
    const resumed = await waitFor('the saved boss phase', async () => {
      const b = await tab.eval('window.__p5State()?.boss');
      if (b?.den === boss.den) return b.part === boss.part ? b : null;
      await walk(tab, boss.den);
      return null;
    }, 9000);
    deepStrictEqual(resumed.hp, boss.hp, 'the opponent has the correct checkpoint health');
  }
  let control = standing.framed || standing.box ? 'story' : 'paused';
  if (reply) {
    await resumeReply(tab, reply);
    control = 'reply';
  } else if (!standing.framed && !standing.box && !standing.paused) {
    control = await walk(tab) ? 'walk' : 'no adjacent path';
  }
  const moved = await tab.eval('window.__p5State()');
  ok(moved.time > start.time || moved.paused, 'the game ticks after Continue');
  if (coat) await equipCoat(tab, coat);
  if (!moved.paused) await key(tab, 'Escape', 'Escape');
  const paused = await waitFor('Pause', () => tab.eval('window.__p5State()?.paused && window.__p5State()'), 5_000);
  await delay(180);
  deepStrictEqual((await tab.eval('window.__p5State()')).time, paused.time, 'pause stops the gameplay clock');
  const metres = Math.hypot(moved.pos.x - standing.pos.x, moved.pos.y - standing.pos.y, moved.pos.z - standing.pos.z);
  if (control === 'walk') ok(metres > .03 || moved.framed || moved.box || moved.paused, 'ordinary movement works after Continue');
  return { start, standing, paused, metres, control };
}

async function equipCoat(tab, item) {
  const worn = `window.__p5State()?.gear.worn.coat?.id === ${JSON.stringify(item)}`;
  await key(tab, 'KeyI', 'i');
  await click(tab, `#screen .grid [data-thing="${item}"]`);
  if (!await tab.eval(worn)) await click(tab, '#screen [data-do="wear"]');
  await waitFor('the coat equipped from the Bag', () => tab.eval(worn), 4000);
  await click(tab, '#screen .shut');
}

async function resumeReply(tab, reply) {
  await waitFor('Shan nearby', async () => {
    if (await tab.eval(`['Talk to Shan', 'Sit down with Shan'].includes(window.__p5State()?.prompt)`)) return true;
    await walk(tab, 'dragon-gate-square:qiao');
    return false;
  }, 6000);
  await key(tab, 'KeyE', 'e');
  const heard = await waitFor('the resumed answer', () => tab.eval('window.__p5State()?.box && window.__p5State()'), 4000);
  deepStrictEqual(heard.reply, reply, 'the spoken answer survived refresh');
  ok(!heard.choosing, 'Shan did not ask for the answer again');
}

async function background(tab) {
  await tab.page('Page.navigate', { url: inactive.href });
  const event = await waitFor('the inactive document', () => tab.eval(`location.href === ${JSON.stringify(inactive.href)} && ({
    raw: localStorage.getItem(${JSON.stringify(SAVE)}),
    fork: localStorage.getItem(${JSON.stringify(FORK)}),
    events: JSON.parse(localStorage.getItem(${JSON.stringify(AUDIT)}) ?? '[]')
  })`), 5_000);
  deepStrictEqual(tab.errors, [], 'page exceptions');
  ok(event.events.some(e => e.type === 'visibilitychange' && e.hidden && e.trusted),
    `trusted hidden event: ${JSON.stringify({ stored: event.events, binding: tab.exits })}`);
  ok(event.events.some(e => e.type === 'pagehide' && e.trusted), 'trusted pagehide');
  return event;
}

function keptEnding(event, ending, checkpoint) {
  ok(event.raw === ending, 'the original ending stayed byte-for-byte intact');
  ok(event.fork === checkpoint, 'the replay checkpoint stayed byte-for-byte intact');
}

const prime = JSON.parse(readFileSync(prefix + '.pursue-ma.json', 'utf8'));
const other = JSON.parse(readFileSync(prefix + '.open-gates.json', 'utf8'));
const stepText = id => id.slice(id.indexOf('/') + 1);
const cases = Object.entries(prime.steps).map(([id, raw]) => ({ id, raw, step: stepText(id) }));
for (const branch of [prime, other]) {
  for (const [id, raw] of Object.entries(branch.extra)) {
    const reply = id === 'shan-answer' ? branch.branch === 'pursue-ma' ? 'you.fishing' : 'you.nothing' : null;
    if (id !== 'fork') cases.push({ id: `${branch.branch}/${id}`, raw, reply });
  }
}
for (const [id, raw] of Object.entries(other.steps)) {
  if (id.startsWith('forty-thousand/') || id.includes('Decide Iron Han') || id.includes('Decide what happens') ||
      id.includes('Retrieve the plate') || id.includes('Follow Ling down to the yellow gantry')) {
    cases.push({ id: `open-gates/${id}`, raw, step: stepText(id) });
  }
}
cases.push({ id: 'open-gates/replay', raw: other.extra.fork, ending: other.extra.ending });
const earnedCoat = JSON.parse(other.extra.ending).state.gear.bag.find(item => item.base === 'plate-coat');
if (earnedCoat) cases.push({ id: 'open-gates/wear-earned-coat', raw: other.extra.ending, coat: earnedCoat.id });
for (const { raw, ...boss } of prime.bosses ?? []) {
  cases.push({ id: `${boss.den}/retry-phase-${boss.part + 1}`, raw, boss });
}

let chrome = await browser();
const restarted = new Set();
const filters = process.env.SAVE_BROWSER_FILTER?.split(',');
let failures = 0;
let tested = 0;
try {
  for (const [i, c] of cases.entries()) {
    if (filters && !filters.some(filter => c.id.includes(filter))) continue;
    if (process.env.SAVE_BROWSER_FROM && i < Number(process.env.SAVE_BROWSER_FROM)) continue;
    if (process.env.SAVE_BROWSER_LIMIT && i >= Number(process.env.SAVE_BROWSER_LIMIT)) break;
    let tab;
    tested++;
    try {
      tab = await chrome.page();
      const replay = !!c.ending;
      if (replay) {
        const { identifier } = await watch(tab, c.ending, c.raw);
        await tab.page('Page.navigate', { url: address.href });
        await waitFor('the original ending’s title', () => tab.eval(`document.querySelector('#title .choices button')?.textContent.startsWith('Continue')`));
        await tab.page('Page.removeScriptToEvaluateOnNewDocument', { identifier });
        keptEnding(await background(tab), c.ending, c.raw);
        await tab.close();
        tab = await chrome.page();
      }
      const first = await play(tab, c.raw, replay ? null : c.raw, { replay, coat: c.coat, boss: c.boss });
      if (c.step) deepStrictEqual(first.start.step, c.step, 'the loaded checkpoint has the authored goal');
      const event = await background(tab);
      await tab.close();
      tab = null;
      if (c.ending) {
        keptEnding(event, c.ending, c.raw);
      } else {
        const state = JSON.parse(event.raw).state;
        for (const field of ['quests', 'progress', 'gear', 'weapons', 'lifts', 'seconds']) {
          deepStrictEqual(state[field], first.paused[field], `background saved ${field}`);
        }
      }
      const mission = c.id.split('/')[0], pid = chrome.pid;
      const restart = replay || !!c.coat || !!c.boss || !restarted.has(mission);
      if (restart) {
        await chrome.close();
        chrome = await browser();
        ok(chrome.pid !== pid, 'Chrome really restarted');
      }
      tab = await chrome.page();
      const second = await play(tab, c.ending ? c.raw : event.raw, null, { replay, reply: c.reply, boss: c.boss });
      deepStrictEqual(second.start.maxHp, first.paused.maxHp, 'the loaded build has the same maximum HP');
      if (c.coat) ok(second.start.maxHp > first.start.maxHp, 'the earned coat changes actual health');
      const returned = await background(tab);
      if (replay) keptEnding(returned, c.ending, c.raw);
      await tab.close();
      tab = null;
      if (restart) restarted.add(mission);
      const row = { i, id: c.id, pid, continuedPid: chrome.pid, restarted: restart, hidden: true, from: first.start.step,
        continued: second.start.step, control: second.control, metres: second.metres, hp: second.start.hp,
        spot: second.start.spot, seededAt: JSON.parse(c.raw).state.spot, caseMount: second.standing.caseMount,
        ...(c.coat ? { coat: second.start.gear.worn.coat } : {}), ...(c.reply ? { reply: c.reply } : {}),
        ...(c.boss ? { boss: c.boss } : {}) };
      appendFileSync(report, JSON.stringify(row) + '\n');
      console.log(`${i + 1}/${cases.length} ${c.id}${restart ? ' · Chrome restarted' : ''}`);
    } catch (error) {
      failures++;
      appendFileSync(report, JSON.stringify({ i, id: c.id, error: error.stack }) + '\n');
      console.error(`${i + 1}/${cases.length} ${c.id}: ${error.message}`);
      if (tab) await tab.close().catch(() => {});
      if (process.env.SAVE_BROWSER_FAILFAST) throw error;
    }
  }
} finally {
  await chrome.close();
  rmSync(profile, { recursive: true, force: true });
}
ok(tested > 0, 'no cases matched the requested filter');
if (failures) process.exitCode = 1;
