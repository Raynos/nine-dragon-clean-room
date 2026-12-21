// Production Chrome proof using CDP touch and ordinary keyboard/mouse events.
// PLAYWRIGHT_MODULE=/path/to/playwright node tools/playtest/controls-browser.mjs <url> <journey-saves.json> <report.json> [--phone] [--aim-only] [--train-only]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import assert from 'node:assert/strict';

const [, , url, savePath, report] = process.argv;
const phone = process.argv.includes('--phone'), aimOnly = process.argv.includes('--aim-only'), trainOnly = process.argv.includes('--train-only');
const roofOnly = process.argv.includes('--roof-only'), rackOnly = process.argv.includes('--rack-only'), skipTrain = process.argv.includes('--skip-train');
const images = process.env.CONTROLS_IMAGES;
if (images) mkdirSync(images, { recursive: true });
const saves = JSON.parse(readFileSync(savePath, 'utf8'));
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const viewport = phone ? { width: 390, height: 844 } : { width: 1280, height: 720 };
const address = new URL(url);
for (const [k, v] of Object.entries({ city: 1, stack: 1, dev: 0, tier: phone ? 'phone' : 'desktop', ...(phone ? { touch: 1, gl: 1 } : {}) })) address.searchParams.set(k, v);
const data = { phone, steps: [], errors: [] };
let browser, page, session, fingers = new Map(), keys = new Set();

const state = () => page.evaluate(() => {
  const { hero, cam, rides, play, input, renderer, view } = window.__city;
  const { fight, time } = play.game, { fighter: f } = fight, r = rides.rides[0];
  const rack = rides.rides.find(r => r.spec.id === 'laundry-rack');
  return { time, backend: renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL2', pos: { ...hero.pos }, yaw: cam.yaw, pitch: cam.pitch, st: hero.st, grounded: hero.grounded,
    heading: Math.atan2(view.camera.matrixWorld.elements[8], view.camera.matrixWorld.elements[10]),
    hook: hero.hook?.id, hookCooldown: hero.hookCd, zip: hero.zip?.a.id,
    rack: rack && { v: rack.v, car: rack.aboard, stop: rack.at },
    jumps: hero.jumps, drawn: f.drawn, weapon: f.ranged, fp: f.fp, aiming: f.aiming, sights: f.sights,
    locked: input.pointerLocked, paused: play.paused, fighting: fight.fighting, held: ['attack', 'aim', 'fire', 'jump', 'grapple', 'sprint'].filter(a => input.isHeld(a)),
    move: { ...input.move }, rail: { car: r.aboard, roof: r.onTop, v: r.v, stop: r.at, next: r.to, s: r.s } };
});
const wait = async (name, condition, seconds = 6) => {
  const until = performance.now() + seconds * 1000;
  let s;
  do { s = await state(); if (condition(s)) return s; await sleep(30); } while (performance.now() < until);
  throw new Error(`${name}: ${JSON.stringify(s)}`);
};
const mark = async (name) => { const s = await state(); data.steps.push({ name, ...s }); console.log(name, s.time.toFixed(2)); return s; };
const element = (selector) => page.locator(selector).first();
const centre = async (selector) => {
  const b = await element(selector).boundingBox();
  assert(b, `${selector} should be visible`);
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
const touch = async (type, id, point) => {
  if (type === 'touchStart' || type === 'touchMove') fingers.set(id, { ...point, id });
  else if (id === null) fingers.clear(); else fingers.delete(id);
  await session.send('Input.dispatchTouchEvent', { type, touchPoints: [...fingers.values()] });
};
async function open(raw, label) {
  await browser?.close();
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu'] });
  page = await browser.newPage({ viewport, deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: phone });
  session = await page.context().newCDPSession(page);
  fingers = new Map(); keys = new Set();
  page.on('pageerror', e => data.errors.push(`${label}: ${e.message}`));
  await page.addInitScript(json => localStorage.setItem('nine-dragon.v2.dead-drop', json), raw);
  await page.goto(address.href);
  const start = page.getByRole('button', { name: /^Continue/ }).first();
  if (phone) await start.tap({ timeout: 90_000 }); else await start.click({ timeout: 90_000 });
  await page.waitForFunction(() => window.__city?.play?.game?.time > .1, undefined, { timeout: 90_000 });
  await mark(label);
}
const bindings = { holster: 'KeyF', aim: 'right', jump: 'Space', grapple: 'KeyQ' };
async function button(name, down) {
  if (phone) {
    if (down) await touch('touchStart', 2, await centre(`#touch .${name}`));
    else await touch('touchEnd', 2);
  } else if (name === 'aim') {
    if (down) await page.mouse.down({ button: 'right' }); else await page.mouse.up({ button: 'right' });
  } else if (down) await page.keyboard.down(bindings[name]); else await page.keyboard.up(bindings[name]);
}
async function tap(name) { await button(name, true); await sleep(85); await button(name, false); }
const angle = (r) => Math.atan2(Math.sin(r), Math.cos(r));
const photo = async (name) => {
  if (images) await page.screenshot({ path: join(images, `${name.replaceAll(' ', '-')}.jpg`), quality: 86 });
};

async function lens(where) {
  const before = await state();
  assert.equal(before.drawn, 'melee');
  assert.equal(before.fighting, where === 'active threat');
  await photo(`${where} melee`);
  await tap('holster');
  await wait('draw crossbow', s => s.drawn === 'ranged' && s.fp > .99);
  await button('aim', true);
  await wait('one press engages sights', s => s.sights > .95);
  await button('aim', false);
  await sleep(160);
  const sights = await mark(`${where}: crossbow sights after release`);
  assert(sights.aiming && sights.sights > .95 && !sights.held.includes('aim'));
  await photo(`${where} sights`);
  await tap('aim');
  await wait('second press leaves sights', s => !s.aiming && s.sights < .05);
  await tap('holster');
  const after = await wait('third person returns', s => s.drawn === 'melee' && s.fp < .01);
  data.steps.push({ name: `${where}: third person return`, yawDrift: Math.abs(angle(after.yaw - before.yaw)),
    headingDrift: Math.abs(angle(after.heading - before.heading)), ...after });
  assert(Math.abs(angle(after.yaw - before.yaw)) < .12, 'return preserves player heading');
  assert(Math.abs(angle(after.heading - before.heading)) < .15, 'rendered heading returns within 8.6 degrees');
  await photo(`${where} return`);
}

const stick = phone ? { x: 88, y: viewport.height - 106 } : null;
async function steer(dx, dz, yaw) {
  const want = Math.atan2(dx, -dz), d = angle(want + yaw);
  if (phone) {
    if (!fingers.has(1)) await touch('touchStart', 1, stick);
    await touch('touchMove', 1, { x: stick.x + 47 * Math.sin(d), y: stick.y - 47 * Math.cos(d) });
  } else {
    const next = new Set();
    if (Math.cos(d) > .38) next.add('KeyW');
    if (Math.cos(d) < -.38) next.add('KeyS');
    if (Math.sin(d) > .38) next.add('KeyD');
    if (Math.sin(d) < -.38) next.add('KeyA');
    for (const key of keys) if (!next.has(key)) await page.keyboard.up(key);
    for (const key of next) if (!keys.has(key)) await page.keyboard.down(key);
    keys = next;
  }
}
async function rest() {
  if (phone) { if (fingers.has(1)) await touch('touchEnd', 1); }
  else { for (const key of keys) await page.keyboard.up(key); keys.clear(); }
}
async function walk(at, radius = .32, seconds = 9) {
  const until = performance.now() + seconds * 1000;
  let s;
  do {
    s = await state();
    const dx = at.x - s.pos.x, dz = at.z - s.pos.z;
    if (Math.hypot(dx, dz) <= radius) { await rest(); return; }
    await steer(dx, dz, s.yaw);
    await sleep(45);
  } while (performance.now() < until);
  await rest();
  throw new Error(`walk to ${JSON.stringify(at)} stopped at ${JSON.stringify(s)}`);
}

async function interrupt() {
  if (phone) {
    const s = await state();
    await steer(0, 1, s.yaw);
    await button('jump', true);
    await wait('two active fingers', s => s.held.includes('jump') && Math.hypot(s.move.x, s.move.y) > .5);
    await touch('touchCancel', null);
    await wait('OS cancels both fingers', s => !s.held.includes('jump') && Math.hypot(s.move.x, s.move.y) < .01);
    await mark('touch cancel released both fingers');
    await steer(0, 1, s.yaw);
    await button('jump', true);
    await wait('two fingers reacquire controls', s => s.held.includes('jump') && Math.hypot(s.move.x, s.move.y) > .5);
    await page.setViewportSize({ width: viewport.height, height: viewport.width });
    await wait('rotation releases both fingers', s => !s.held.includes('jump') && Math.hypot(s.move.x, s.move.y) < .01);
    await touch('touchCancel', null);
    await mark('portrait to landscape release');
    await page.setViewportSize(viewport);
  } else {
    await tap('holster');
    await page.keyboard.down('KeyC');
    await page.mouse.down();
    await page.mouse.up();
    const heldAfterMouse = (await state()).held.includes('fire');
    await page.keyboard.up('KeyC');
    const baseline = process.argv.includes('--baseline');
    if (baseline) assert.equal(heldAfterMouse, false, 'baseline reproduced the lost keyboard owner');
    else assert.equal(heldAfterMouse, true, 'mouse release must leave the keyboard fire held');
    await tap('holster');
    const before = await state();
    await page.keyboard.down('KeyW');
    await wait('key is moving the hero', s => Math.hypot(s.pos.x - before.pos.x, s.pos.z - before.pos.z) > .5);
    await page.evaluate(() => document.exitPointerLock());
    const paused = await wait('browser pointer unlock pauses', s => s.paused && !s.locked);
    assert.equal(Math.hypot(paused.move.x, paused.move.y) > .01, baseline, 'the fixed pause has no stale movement');
    await page.keyboard.up('KeyW');
    await page.getByRole('button', { name: 'Close', exact: true }).first().click();
    await wait('continue leaves movement released', s => !s.paused && Math.hypot(s.move.x, s.move.y) < .01);
    data.steps.push({ name: 'pointer unlock with walk held', heldAfterMouse, ...paused });
  }
}

const platform = (index, side) => page.evaluate(([i, off]) => {
  const rail = window.__city.rides.rides[0], p = rail.spec.platforms[i], [x, y, z] = p.towards(off === 'land' ? p.edge + 1.2 : 0);
  return { x, y, z, edge: p.edge, door: p.door };
}, [index, side]);
async function openDoors(index, direction = 0) {
  await page.waitForFunction(([i, sign]) => {
    const r = window.__city.rides.rides[0];
    return r.at === i && (!sign || r.dir === sign) && r.doorOpen[1][r.spec.platforms[i].door];
  }, [index, direction], { timeout: 100_000, polling: 100 });
}
async function byTrain(from, to) {
  const before = await mark(`run to platform ${from}`);
  await walk(await platform(from, 'land'));
  await openDoors(from, Math.sign(to - from));
  await walk(await platform(from, 'train'), .44);
  const boarded = await wait('board through the open door', s => s.rail.car !== null && !s.rail.roof);
  await mark(`boarded ${from}`);
  const moving = await wait('train moves with hero aboard', s => s.rail.v > 2 && s.rail.car !== null && s.rail.next === to, 38);
  await mark(`moving ${from} to ${to}`);
  assert(Math.hypot(moving.pos.x - boarded.pos.x, moving.pos.z - boarded.pos.z) > .45);
  await openDoors(to);
  await walk(await platform(to, 'land'), .44);
  const after = await wait('exit to solid platform', s => s.rail.car === null && s.grounded);
  data.steps.push({ name: `exited ${to}`, elapsed: after.time - before.time, ...after });
  return after;
}

async function jumpAndGlide() {
  const standing = await state(), finish = { x: standing.pos.x - 6, z: standing.pos.z };
  await walk(finish);
  const ran = await state();
  data.steps.push({ name: 'run down the Station platform', seconds: ran.time - standing.time,
    distance: Math.hypot(ran.pos.x - standing.pos.x, ran.pos.z - standing.pos.z), ...ran });
  const start = await state();
  await button('jump', true);
  await wait('trusted jump becomes airborne', s => !s.grounded && s.jumps > start.jumps && s.pos.y > start.pos.y + .45);
  const gliding = await wait('holding jump deploys umbrella', s => s.st === 'glide');
  await button('jump', false);
  const after = await wait('released umbrella remains steerable', s => s.st === 'glide' && !s.held.includes('jump'));
  data.steps.push({ name: 'jump and deploy, then release umbrella', ascent: gliding.pos.y - start.pos.y, ...after });
  await wait('glide lands', s => s.grounded && s.st === 'move');
}

async function lookAtHookOnGlass(id) {
  for (let i = 0; i < 8; i++) {
    const s = await state();
    if (s.hook === id) return;
    const aim = await page.evaluate(id => {
      const h = window.__city.hero, eye = h.eye;
      const a = [...h.place.anchors.near(eye, 15), ...h.moreHooks(eye)].find(a => a.id === id);
      if (!a) throw new Error(`The ring ${id} is outside reach`);
      return { yaw: Math.atan2(eye.x - a.x, eye.z - a.z), pitch: Math.atan2(a.y - eye.y, Math.hypot(a.x - eye.x, a.z - eye.z)) };
    }, id);
    const dx = Math.max(-72, Math.min(72, angle(s.yaw - aim.yaw) / .009));
    const dy = Math.max(-72, Math.min(72, (s.pitch - aim.pitch) / .009));
    await touch('touchStart', 3, { x: 275, y: 300 });
    await touch('touchMove', 3, { x: 275 + dx, y: 300 + dy });
    await touch('touchEnd', 3);
    await sleep(70);
  }
}

async function hook() {
  await open(saves.steps['dead-drop/Reach the roof over the noodle house'], 'Continue at the kitchen hook');
  // Bring the ledge ring into view on glass. Only pointer movement changes the look.
  if (phone) await lookAtHookOnGlass('lip-9-0');
  else {
    for (let i = 0; i < 3 && !(await state()).hook; i++) {
      await page.mouse.move(viewport.width / 2 + 85 * (i + 1), viewport.height / 2 + 95 * (i + 1));
      await sleep(160);
    }
  }
  const ready = await wait('a real hook in reach', s => !!s.hook);
  await tap('grapple');
  await wait('trusted hook takes the line', s => s.st === 'zip' || s.st === 'vault');
  const after = await wait('hook completes onto solid ground', s => s.grounded && s.st === 'move' && Math.hypot(s.pos.x - ready.pos.x, s.pos.z - ready.pos.z) > 3);
  data.steps.push({ name: 'kitchen approach hook landing', seconds: after.time - ready.time, rise: after.pos.y - ready.pos.y, anchor: ready.hook, ...after });
}

async function combatLens() {
  await open(saves.extra.ending, 'Continue for active-threat lens fixture');
  // Same unmodified fight loop and collider as a camp spawn, with a repeatable starting distance.
  await page.evaluate(() => {
    const { hero, play } = window.__city, { fight } = play.game;
    const foe = fight.spawn('cleaver_boy', 2, { ...hero.pos, x: hero.pos.x - 9 }, { den: 'controls-proof', rare: false });
    foe.wake();
  });
  await wait('threat is active', s => s.fighting);
  await lens('active threat');
}

async function trainTrip() {
  const checkpoint = JSON.parse(saves.extra.ending);
  checkpoint.state.spot = { at: { x: -32, y: 261, z: -17.3 }, on: 'dragon-gate-square/s13' };
  await open(JSON.stringify(checkpoint), 'Continue on the Square platform');
  // A round trip through the middle two stations uses the same mainline in both directions.
  await byTrain(1, 2);
  await byTrain(2, 1);
}

async function roofExit() {
  await open(saves.extra.ending, 'Continue for a moving-roof contact fixture');
  await page.evaluate(() => {
    const { hero, rides, rescue } = window.__city, rail = rides.rides[0];
    if (!rail.bring(0, 35, hero.pos, 0)) throw new Error('could not position the inbound train');
    const car = rail.cars[1].pose, roof = rail.spec.car.lid;
    hero.teleport({ x: car.x, y: car.y + roof.y + roof.hy + .13, z: car.z });
    rescue.placed();
    // Log from the rendered game without assigning carriage ownership or driving the character.
    const trace = { last: { ...hero.pos }, max: 0, alive: true };
    window.__roofProof = trace;
    const sample = () => {
      if (!trace.alive) return;
      const { x, y, z } = hero.pos;
      trace.max = Math.max(trace.max, Math.hypot(x - trace.last.x, y - trace.last.y, z - trace.last.z));
      trace.last = { x, y, z };
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  const aboard = await wait('real roof collider catches the falling hero while moving', s => s.rail.roof && s.rail.v > 2);
  await mark('moving roof contact');
  await steer(10 - aboard.pos.x, -16 - aboard.pos.z, aboard.yaw);
  await button('jump', true);
  let opened = false, landed;
  const until = performance.now() + 16_000;
  while (performance.now() < until) {
    const s = await state();
    if (s.st === 'glide' && !opened) { await button('jump', false); opened = true; }
    if (opened && s.grounded && s.rail.car === null && s.pos.y < aboard.pos.y - 9) { landed = s; break; }
    await steer(10 - s.pos.x, -16 - s.pos.z, s.yaw);
    await sleep(38);
  }
  await rest();
  const maxStep = await page.evaluate(() => { window.__roofProof.alive = false; return window.__roofProof.max; });
  assert(landed, `roof to street failed: ${JSON.stringify(await state())}`);
  assert(maxStep < 3, `roof to street shifted ${maxStep.toFixed(2)} m in one frame`);
  data.steps.push({ name: 'jump and glide to Temple Court from the moving roof', maxStep, drop: aboard.pos.y - landed.pos.y, ...landed });
  console.log('roof landing', landed.time.toFixed(2), 'max step', maxStep.toFixed(2));
}

async function rackRetry() {
  assert(phone, 'Use --phone for the moving rack touch proof');
  const checkpoint = JSON.parse(saves.extra.ending);
  checkpoint.state.spot = { at: { x: -90, y: 250, z: -41 }, on: 'dragon-gate-square/S-b' };
  await open(JSON.stringify(checkpoint), 'Continue near the laundry crank');
  const path = await page.evaluate(() => {
    const { hero, play } = window.__city;
    return play.game.nav.path(hero.pos, { x: -90, y: 250, z: -41 });
  });
  assert(path, 'The approach to the laundry crank should be walkable');
  for (const point of path) await walk(point, .39);
  await lookAtHookOnGlass('rack-ring');
  await wait('show an aimable rack ring', s => s.hook === 'rack-ring');
  const label = await element('#game .press').textContent();
  assert(label.includes('Raise the laundry rack'), label);
  await element('#game .press').tap();
  const up = await wait('the rack rises from the yard', s => s.rack.v > 4.1);
  assert.equal(up.hook, 'rack-ring');
  await button('grapple', true); await button('grapple', false);
  await page.waitForFunction(() => window.__city.hero.zip?.a.id === 'rack-ring' && window.__city.hero.zip.t > .2);
  await button('jump', true); await button('jump', false);
  const letGo = await wait('jump cuts the laundry line', s => s.st === 'move' && s.hookCooldown > .16);
  const retry = await wait('rack is aimed again while the wrist recovers', s => s.hook === 'rack-ring' && s.hookCooldown <= .14 && s.hookCooldown > .04);
  await page.evaluate(() => document.addEventListener('pointerdown', e => {
    const hero = window.__city.hero;
    window.__rackTap = { earlyBy: hero.hookCd, ring: hero.hook?.id, trusted: e.isTrusted };
  }, { capture: true, once: true }));
  await button('grapple', true); await button('grapple', false);
  const tapped = await page.evaluate(() => window.__rackTap);
  assert(tapped.trusted && tapped.earlyBy > 0 && tapped.ring === 'rack-ring', JSON.stringify(tapped));
  await wait('one buffered tap catches the rack again', s => s.zip === 'rack-ring');
  const landed = await wait('land on the rack as it moves', s => s.rack.car === 0 && s.grounded && s.rack.v > 0);
  data.steps.push({ name: 'caught a moving rack again with one early touch', delay: retry.time - letGo.time, ...tapped, ...landed });
  await photo('on moving laundry rack');
}

try {
  if (!trainOnly && !roofOnly && !rackOnly) {
    await open(saves.extra.ending, 'Continue after the ending');
    await lens('quiet platform');
    await interrupt();
    if (!aimOnly) {
      await jumpAndGlide();
      await hook();
      await combatLens();
    }
  }
  if (rackOnly) await rackRetry();
  else if (roofOnly) await roofExit();
  else if (!aimOnly && !skipTrain) await trainTrip();
  assert.deepEqual(data.errors, []);
} catch (e) { data.failure = e.message; throw e; }
finally {
  writeFileSync(report, JSON.stringify(data, null, 2));
  await browser?.close();
}
