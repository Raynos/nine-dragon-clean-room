// A real-time browser walk through Dead Drop and the streets after its ending.
// PLAYWRIGHT_MODULE=/path/to/playwright node tools/playtest/physics-journey.mjs <production URL> <output directory>
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const [, , base, out] = process.argv;
if (!base || !out) throw Error('Expected a production URL and an output directory');
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const seconds = Number(process.env.PHYSICS_SECONDS || 1800);
if (!Number.isFinite(seconds) || seconds <= 0) throw Error('PHYSICS_SECONDS must be a positive duration');
const phone = process.env.PHYSICS_PHONE === '1';
const audio = process.env.PHYSICS_AUDIO === '1';
const viewport = phone
  ? (process.env.PHYSICS_LANDSCAPE === '1' ? { width: 874, height: 402 } : { width: 402, height: 874 })
  : { width: 1440, height: 900 };
mkdirSync(out, { recursive: true });
const frames = join(out, 'frames.jsonl'), ticks = join(out, 'ticks.jsonl');
writeFileSync(frames, '');
writeFileSync(ticks, '');

// Installed in the game after startup. The only input writes go through Stranger's Hand.
function audit(opposite) {
  const w = window.__city, { play, view, rides } = w, g = play.game, hero = g.hero;
  const driver = play.bot, think = driver.think.bind(driver), phys = w.place.phys;
  const rail = rides.get('monorail'), cars = view.lines[rides.rides.indexOf(rail)].cars;
  const t = window.__physicsJourney = { frames: [], steps: [], jams: [], detours: [], key: '', when: 0, over: false };
  const groups = n => ((0xffff << 16) | n) >>> 0;
  const street = groups(1), platform = groups(16), enemy = groups(4);
  const veil = groups(32), shell = groups(64);
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const body = new hero.cap.collider.shape.constructor(hero.cap.halfH, hero.cap.radius - .04);
  const eyeBall = phys.ball(.045), center = { x: 0, y: 0, z: 0 };
  const railSolids = new Map();
  rail.cars.forEach(({ body: car }, i) => {
    for (let j = 0; j < car.numColliders(); j++) railSolids.set(car.collider(j).handle, [i, j]);
  });
  const hit = (at, shape, mask) => phys.world.intersectionWithShape(at, identity, shape, undefined, mask);
  function trainContact(collider) {
    const piece = railSolids.get(collider.handle);
    if (!piece) return 1; // visible or ordinary platform
    const [i, j] = piece, art = cars[i], { b } = rail.boxes[i][j];
    if (j === 1) return +!art.roof.visible + 1;
    if (j >= 2 && j < rail.lidAt) return +!art.sides[b.x > 0 ? 0 : 1].wall.visible + 1;
    if (j > rail.lidAt && b.y > .1) {
      const range = art.shell.drawRange, clipped = b.z < 0 ? range.start > 0 : range.start + range.count < art.shell.index.count;
      if (Math.abs(b.z) >= rail.spec.car.hz - .8 && clipped) return 2;
      if (Math.abs(b.z) < rail.spec.car.hz - .8 && Math.abs(b.x) > .85 && b.hz > .35) return 4; // bench's full-height movement envelope
    }
    return 1;
  }
  let camera = null, lens = null, lastFrame = performance.now(), jam = null, phase = '';
  const lastBody = { ...hero.pos, time: g.time, slow: false };
  const aim = play.eye.bind(play), after = play.after.bind(play);
  const fmt = (v, n = 3) => +v.toFixed(n);
  play.eye = (...args) => { lens = aim(...args); camera = lens.eye; return lens; };
  play.after = dt => {
    after(dt);
    if (!camera) return;
    const now = performance.now(), p = hero.pos;
    const cp = hero.cap.body.translation();
    center.x = cp.x; center.y = cp.y + .06; center.z = cp.z;
    const bodies = +!!hit(center, body, street) | (+!!hit(center, body, platform) << 1) | (+!!hit(center, body, enemy) << 2);
    const staticEye = !!hit(camera, eyeBall, street);
    let train = 0;
    if (hit(camera, eyeBall, platform)) {
      phys.world.intersectionsWithShape(camera, identity, eyeBall, c => { train |= trainContact(c); return true; }, undefined, platform);
    }
    const push = Math.hypot(driver.hand.move.x, driver.hand.move.y);
    const moving = !play.paused && !g.box && !g.framed && !g.fight.fighting && !g.fight.fighter.down && !g.riding && hero.grounded && hero.st === 'move' && push > .35;
    const elapsed = g.time - lastBody.time;
    const slow = moving && (elapsed > 0 ? Math.hypot(p.x - lastBody.x, p.y - lastBody.y, p.z - lastBody.z) < .18 * elapsed : lastBody.slow);
    if (slow && !jam) jam = { t: g.time, at: { ...p }, step: t.key };
    if (!slow && jam) { if (g.time - jam.t >= .2) t.jams.push({ ...jam, until: g.time }); jam = null; }
    // Renderer counters are valid here, just after the production draw.
    // Preserve the first 24 columns for earlier physics reports.
    const { render } = w.renderer.info;
    const stops = +!!hit(camera, eyeBall, veil) | (+!!hit(camera, eyeBall, shell) << 1);
    t.frames.push([fmt(g.time), fmt(now, 1), fmt(now - lastFrame, 1), fmt(p.x), fmt(p.y), fmt(p.z),
      fmt(camera.x), fmt(camera.y), fmt(camera.z), bodies, +staticEye, train, +g.framed, +g.riding,
      +hero.grounded, +play.paused, +g.fight.fighting, +!!g.box, +moving, +slow, hero.st,
      +g.fight.frozen, g.fight.fighter.act?.move.id ?? '', fmt(Math.hypot(hero.push.x, hero.push.z)),
      render.drawCalls, render.triangles, fmt(lens.look.yaw), fmt(lens.look.pitch), +lens.heroShown,
      g.street, stops, w.renderer.domElement.width, w.renderer.domElement.height, fmt(g.fight.fighter.fp, 4)]);
    Object.assign(lastBody, p, { time: g.time, slow });
    lastFrame = now;
  };
  const steer = (at, speed) => {
    const x = at.x - hero.pos.x, z = at.z - hero.pos.z, d = Math.hypot(x, z);
    const f = Math.min(speed, d * 1.2) / Math.max(.001, d), c = Math.cos(driver.look.yaw), s = Math.sin(driver.look.yaw);
    driver.hand.move.x = (x * c - z * s) * f;
    driver.hand.move.y = (-x * s - z * c) * f;
  };
  let line = null, until = 0, nextPlan = 0, stop = null, walk = [], walkI = 0;
  const destinations = {
    'Dragon Gate Square': ['dragon-gate-square:clock', 'dragon-gate-square:seven'],
    'Through-Tower Station': ['through-tower-station:station', 'through-tower-station:dispatch', 'through-tower-station:platform'],
    'West Market': ['west-market:fork', 'west-market:platform'],
    'Eighteen Steps': ['eighteen-steps:chase-3', 'eighteen-steps:chase-6'],
  };
  function afterStory() {
    driver.hand.release('interact');
    if (g.riding) {
      const door = rail.at === null ? null : driver.door(rail, hero.pos);
      if (door) {
        const station = rail.spec.stops[rail.at].id;
        const boundary = Math.hypot(door.sill.x - hero.pos.x, door.sill.z - hero.pos.z) > .5;
        if (!stop) t.detours.push({ at: g.time, place: station, act: 'leave the train' });
        stop = station; steer(boundary ? door.sill : door.out, .7);
      }
      return;
    }
    if (!stop) stop = rail.spec.stops[rail.at ?? rail.to ?? 0].id;
    const choices = destinations[stop] ?? [];
    if (!choices.length) return;
    if (!line || until <= g.time) {
      const id = choices[walkI++ % choices.length];
      line = g.at(id); until = g.time + 24; nextPlan = 0; walk = [];
      t.detours.push({ at: g.time, place: stop, act: id });
    }
    if (Math.hypot(hero.pos.x - line.x, hero.pos.y - line.y, hero.pos.z - line.z) < 1.7) { line = null; return; }
    if (!walk.length && g.time >= nextPlan) {
      nextPlan = g.time + .8;
      walk = g.nav.path(hero.pos, line, 10000) ?? [];
    }
    while (walk.length && Math.hypot(hero.pos.x - walk[0].x, hero.pos.y - walk[0].y, hero.pos.z - walk[0].z) < 1.15) walk.shift();
    if (walk.length) steer(walk[0], .75);
    else if (g.nav.lineClear(hero.pos, line)) steer(line, .75);
  }
  let spoken = null, ends = 0;
  const voice = g.voice;
  g.voice = word => { const length = voice(word); if (g.box) { spoken = word; ends = g.time + length + .25; } return length; };
  driver.think = () => {
    think();
    const tracked = g.log.tracked(), q = tracked?.quest.id, goal = tracked?.step.goal, box = g.box;
    if (box && !box.choices && box.now === spoken && g.time < ends) { driver.hand.consume('interact', 1); driver.hand.release('interact'); }
    if (opposite && box?.choices?.some((c, j) => j !== box.pick && ['han-finished', 'hawk-finished', 'open-gates', 'day-no'].includes(c.flag))) {
      driver.hand.move.x = 1; driver.hand.consume('interact');
    }
    phase = q === 'forty-thousand' ? g.chapter.escape.state.phase : '';
    const key = [q, tracked?.step.text, phase].join(' / ');
    if (key !== t.key) { t.key = key; t.when = g.time; t.steps.push({ at: g.time, key, pos: { ...hero.pos } }); }
    t.over ||= g.log.isDone('forty-thousand');
    if (g.box || g.framed || g.fight.fighting || g.fight.fighter.down) return;
    if (t.over) return afterStory();
    if (goal?.do === 'carriage' || (goal?.do === 'scene' && goal.id === 'carriage-three')) {
      const at = g.chapter.carriage.aim;
      if (goal.do === 'carriage' && goal.at === 'cab' && g.prompt?.text === 'Ask Pang to open West Market') {
        driver.hand.move.x = driver.hand.move.y = 0; driver.hand.tap('interact');
      } else if (at && (g.riding || Math.hypot(at.x - hero.pos.x, at.y - hero.pos.y, at.z - hero.pos.z) < 7)) steer(at, .7);
    } else if (['platform', 'broadcast', 'finale'].includes(phase)) {
      const at = g.chapter.escape.objective?.at;
      if (g.prompt?.text === 'Broadcast the order') { driver.hand.move.x = driver.hand.move.y = 0; driver.hand.press('interact'); }
      else if (at && (g.riding || Math.hypot(at.x - hero.pos.x, at.y - hero.pos.y, at.z - hero.pos.z) < 7)) steer(at, .65);
    }
  };
  t.begin = performance.now(); t.firstTick = g.time;
}

const url = new URL(base);
for (const [key, value] of Object.entries({ city: '1', stack: '1', dev: '0', bot: '1', go: '1', tier: phone ? 'phone' : 'desktop' })) url.searchParams.set(key, value);
if (phone) { url.searchParams.set('touch', '1'); url.searchParams.set('gl', '1'); }
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', ...(audio ? ['--autoplay-policy=no-user-gesture-required'] : []), '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport, hasTouch: phone, deviceScaleFactor: 1 });
  page.on('pageerror', e => errors.push(e.stack || String(e)));
  await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.__city?.play?.bot && window.__city.play.game.time > .1, null, { timeout: 90000 });
  const environment = await page.evaluate(async enable => {
    const w = window.__city, sound = w.sound.audio;
    if (enable) {
      sound.setMuted(false);
      await sound.unlock();
      if (!sound.unlocked) throw Error('Audio failed to unlock');
    }
    return { backend: w.renderer.backend.isWebGLBackend ? 'WebGL2' : 'WebGPU',
      entry: document.querySelector('script[type="module"][src]')?.src,
      audioState: sound.stats().state, timeToPilot: performance.now() };
  }, audio);
  writeFileSync(join(out, 'environment.json'), JSON.stringify({
    ...environment, url: url.href, window: viewport, browser: browser.version(), audio, phone, bowLens: true,
    choice: process.env.PHYSICS_OTHER === '1' ? 'alternate' : 'default',
  }, null, 2));
  await page.evaluate(audit, process.env.PHYSICS_OTHER === '1');
  let key = '', last = -100;
  for (;;) {
    await page.waitForTimeout(1800);
    const sample = await page.evaluate(() => {
      const w = window.__city, g = w.play.game, t = window.__physicsJourney;
      return { frames: t.frames.splice(0), elapsed: (performance.now() - t.begin) / 1000, played: g.time - t.firstTick,
        key: t.key, over: t.over, down: g.downs, pos: { ...g.hero.pos }, street: g.street,
        audio: w.sound.audio.stats(), heap: performance.memory?.usedJSHeapSize,
        textures: w.renderer.info.memory?.textures, geometry: w.renderer.info.memory?.geometries,
        paused: w.play.paused, rescue: g.rescue.last, jams: t.jams.length, lost: w.play.bot.lost.length };
    });
    if (audio && sample.audio.state !== 'running' && !sample.paused)
      errors.push('Audio ' + sample.audio.state + ' during ' + sample.key);
    if (sample.frames.length) appendFileSync(frames, sample.frames.map(row => JSON.stringify(row)).join('\n') + '\n');
    delete sample.frames;
    appendFileSync(ticks, JSON.stringify(sample) + '\n');
    if (key !== sample.key || sample.played > last + 25) {
      console.log(`${sample.played.toFixed(1)}s ${sample.key} · ${sample.street} · ${sample.down} downs · ${sample.lost} lost`);
      key = sample.key; last = sample.played;
    }
    if (sample.over && sample.paused) {
      const explore = page.locator('.end.on [data-do="walk"]');
      if (await explore.isVisible()) await explore.click();
    }
    if ((sample.played >= seconds && sample.elapsed >= seconds && sample.over) || sample.elapsed > 3300 || errors.length > 6) {
      const trail = await page.evaluate(() => {
        const { play } = window.__city, t = window.__physicsJourney;
        return { steps: t.steps, jams: t.jams, detours: t.detours, lost: play.bot.lost, flags: play.game.log.save.flags };
      });
      writeFileSync(join(out, 'trail.json'), JSON.stringify({ url: url.href, ...sample, ...trail, errors }, null, 2));
      console.log(JSON.stringify({ ...sample, errors: errors.length }));
      if (!sample.over || sample.played < seconds || errors.length) process.exitCode = 1;
      break;
    }
  }
} finally {
  await browser.close();
}
