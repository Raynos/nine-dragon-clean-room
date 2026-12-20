// Chrome save and restart audit for the production Stack.
// node v2/tools/save-browser.mjs <production URL> <CHAPTER_SAVE_REPORT prefix> <report.jsonl>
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
  if (fixture) {
    localStorage.setItem(saveKey, fixture);
    localStorage.setItem(settingKey, seededSettings);
    if (checkpoint) localStorage.setItem(forkKey, checkpoint);
    else localStorage.removeItem(forkKey);
  }
  const state = () => {
    const w = window.__city, game = w?.play?.game;
    if (!game) return null;
    const { hero, fight, save } = game, tracked = game.log.tracked(), p = hero.pos;
    return {
      quest: tracked?.quest.id ?? null, step: tracked?.step.text ?? null,
      quests: save.quests, progress: save.progress, gear: save.gear, weapons: save.weapons,
      lifts: save.lifts,
      hp: fight.fighter.hp, maxHp: fight.fighter.maxHp, spot: save.spot, pos: { ...p },
      grounded: hero.grounded, floor: !!w.place.phys.cast(p.x, p.y + .15, p.z, 0, -1, 0, .65, 1),
      time: game.time, seconds: save.seconds, framed: game.framed, paused: w.play.paused,
      box: !!game.box, over: game.over, settings: localStorage.getItem(settingKey),
      primary: localStorage.getItem(saveKey), fork: localStorage.getItem(forkKey),
      miniHidden: document.body.classList.contains('no-mini'),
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
async function click(tab, selector, prefixText) {
  const point = await waitFor(prefixText, () => tab.eval(`(() => {
    const title = document.querySelector('#title');
    if (title?.innerText.includes('The city did not open')) throw Error(title.innerText);
    const b = [...document.querySelectorAll(${JSON.stringify(selector)})].find(e => e.textContent.startsWith(${JSON.stringify(prefixText)}));
    if (!b) return null;
    const r = b.getBoundingClientRect();
    return r.width && r.height ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null;
  })()`));
  for (const type of ['mousePressed', 'mouseReleased']) {
    await tab.page('Input.dispatchMouseEvent', { ...point, type, button: 'left', clickCount: 1 });
  }
}

function compare(actual, raw) {
  const expected = JSON.parse(raw).state;
  for (const field of ['quests', 'progress', 'gear', 'weapons', 'lifts']) deepStrictEqual(actual[field], expected[field], field);
  deepStrictEqual(actual.settings, settings, 'settings');
  ok(actual.miniHidden, 'the kept map preference reached the HUD');
  deepStrictEqual(actual.hp, actual.maxHp, 'health on arrival at a checkpoint');
  ok(Math.hypot(actual.pos.x - actual.spot.at.x, actual.pos.y - actual.spot.at.y, actual.pos.z - actual.spot.at.z) < 1,
    'the Courier appeared at the decoded checkpoint');
}

async function play(tab, raw, fixture, fork, replay = false) {
  const { identifier } = await tab.page('Page.addScriptToEvaluateOnNewDocument', {
    source: `(${observe.toString()})(${[SAVE, SETTINGS, FORK, AUDIT, fixture ?? null, fork ?? null, settings].map(x => JSON.stringify(x)).join(',')})`,
  });
  const here = new URL(address);
  if (replay) here.searchParams.set('replay', 'finale');
  await tab.page('Page.navigate', { url: here.href });
  await click(tab, '#title .choices button', replay ? 'Replay the finale' : 'Continue');
  await tab.page('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  const start = await waitFor('the start of play', () => tab.eval('window.__p5Start'));
  compare(start, raw);
  const standing = await waitFor('solid footing', () => tab.eval(`(() => {
    const s = window.__p5State();
    return s?.grounded && s.floor ? s : null;
  })()`), 4_000);
  let control = standing.framed || standing.box ? 'story' : 'paused';
  if (!standing.framed && !standing.box && !standing.paused) {
    const walk = await tab.eval(`(() => {
      const w = window.__city, p = w.hero.pos, c = Math.cos(w.cam.yaw), s = Math.sin(w.cam.yaw);
      const dirs = [['w', -s, -c], ['s', s, c], ['d', c, -s], ['a', -c, s]];
      return dirs.find(([, x, z]) => w.play.game.nav.lineClear(p, { x: p.x + x, y: p.y, z: p.z + z }))?.[0];
    })()`);
    if (walk) {
      await key(tab, 'Key' + walk.toUpperCase(), walk, 200);
      control = 'walk';
    } else control = 'no adjacent path';
  }
  const moved = await tab.eval('window.__p5State()');
  ok(moved.time > start.time || moved.paused, 'the game ticks after Continue');
  if (!moved.paused) await key(tab, 'Escape', 'Escape');
  const paused = await waitFor('Pause', () => tab.eval('window.__p5State()?.paused && window.__p5State()'), 5_000);
  await delay(180);
  deepStrictEqual((await tab.eval('window.__p5State()')).time, paused.time, 'pause stops the gameplay clock');
  const metres = Math.hypot(moved.pos.x - standing.pos.x, moved.pos.y - standing.pos.y, moved.pos.z - standing.pos.z);
  if (control === 'walk') ok(metres > .03 || moved.framed || moved.box || moved.paused, 'ordinary movement works after Continue');
  return { start, standing, paused, metres, control };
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

const prime = JSON.parse(readFileSync(prefix + '.pursue-ma.json', 'utf8'));
const other = JSON.parse(readFileSync(prefix + '.open-gates.json', 'utf8'));
const stepText = id => id.slice(id.indexOf('/') + 1);
const cases = Object.entries(prime.steps).map(([id, raw]) => ({ id, raw, step: stepText(id) }));
for (const branch of [prime, other]) {
  for (const [id, raw] of Object.entries(branch.extra)) {
    if (id !== 'fork') cases.push({ id: `${branch.branch}/${id}`, raw });
  }
}
for (const [id, raw] of Object.entries(other.steps)) {
  if (id.startsWith('forty-thousand/') || id.includes('Decide Iron Han') || id.includes('Decide what happens') ||
      id.includes('Retrieve the plate') || id.includes('Follow Ling down to the yellow gantry')) {
    cases.push({ id: `open-gates/${id}`, raw, step: stepText(id) });
  }
}
cases.push({ id: 'open-gates/replay', raw: other.extra.fork, ending: other.extra.ending });

let chrome = await browser();
const restarted = new Set();
let failures = 0;
try {
  for (const [i, c] of cases.entries()) {
    if (process.env.SAVE_BROWSER_FILTER && !c.id.includes(process.env.SAVE_BROWSER_FILTER)) continue;
    if (process.env.SAVE_BROWSER_FROM && i < Number(process.env.SAVE_BROWSER_FROM)) continue;
    if (process.env.SAVE_BROWSER_LIMIT && i >= Number(process.env.SAVE_BROWSER_LIMIT)) break;
    let tab;
    try {
      tab = await chrome.page();
      const first = await play(tab, c.raw, c.ending ?? c.raw, c.ending ? c.raw : null, !!c.ending);
      if (c.step) deepStrictEqual(first.start.step, c.step, 'the loaded checkpoint has the authored goal');
      const event = await background(tab);
      await tab.close();
      tab = null;
      if (c.ending) {
        deepStrictEqual(event.raw, c.ending, 'the replay leaves the main save intact');
        deepStrictEqual(event.fork, c.raw, 'the replay leaves its checkpoint intact');
      } else {
        const state = JSON.parse(event.raw).state;
        for (const field of ['quests', 'progress', 'gear', 'weapons', 'lifts', 'seconds']) {
          deepStrictEqual(state[field], first.paused[field], `background saved ${field}`);
        }
      }
      const mission = c.id.split('/')[0], pid = chrome.pid;
      const restart = !restarted.has(mission);
      if (restart) {
        await chrome.close();
        chrome = await browser();
        ok(chrome.pid !== pid, 'Chrome really restarted');
      }
      tab = await chrome.page();
      const second = await play(tab, c.ending ? c.raw : event.raw, null, null, !!c.ending);
      await background(tab);
      await tab.close();
      tab = null;
      if (restart) restarted.add(mission);
      const row = { i, id: c.id, pid, restarted: restart, hidden: true, from: first.start.step,
        continued: second.start.step, control: second.control, metres: second.metres, hp: second.start.hp,
        spot: second.start.spot, seededAt: JSON.parse(c.raw).state.spot };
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
if (failures) process.exitCode = 1;
