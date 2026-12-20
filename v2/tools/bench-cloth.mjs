// Repeatable round trip with the real spring, actor pool, controls and HUD.
// PLAYWRIGHT_MODULE=/path/to/playwright node v2/tools/bench-cloth.mjs <url> <file.json> [--phone]
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const [, , base, file] = process.argv;
if (!base || !file) throw Error('Expected game URL and result file');
const phone = process.argv.includes('--phone');
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ channel:'chrome', headless:true, args:[
  '--enable-unsafe-webgpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
] });
try {
  const viewport = phone ? { width:402, height:874 } : { width:1440, height:900 };
  const page = await browser.newPage({ viewport, deviceScaleFactor:1, hasTouch:phone });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const url = new URL(base);
  for (const [k,v] of Object.entries({
    city:1, stack:1, dev:0, go:1, intro:0, mute:1, quest:'red-pole', ratio:1,
    ...(phone ? {tier:'phone', touch:1, gl:1} : {tier:'desktop'}),
  })) url.searchParams.set(k,v);
  await page.goto(url.href,{waitUntil:'domcontentloaded', timeout:60000});
  await page.waitForFunction(() => window.__city?.play?.game.time > .4, null, { timeout:90000 });
  const backend = await page.evaluate(() => {
    const w = window.__city;
    w.hero.teleport({x:-88,y:255.1,z:17.25},0);
    w.cam.turn(w.cam.yaw-Math.PI, w.cam.pitch+.072);
    const draw = w.view.draw.bind(w.view);
    const rows = window.routeFrames = [];
    w.view.draw = (...args) => {
      const ms = performance.now(), result = draw(...args);
      if (!window.leg) return result;
      const {x,y,z} = w.hero.pos, info = w.renderer.info.render;
      let nearby = 0, cloth = 0;
      for (const a of w.town.crowd.awake) {
        if (Math.hypot(a.pos.x-x, a.pos.y-y, a.pos.z-z) > 18) continue;
        nearby++;
        if (a.who.id.includes('/silk-')) cloth++;
      }
      rows.push({leg:window.leg,ms,x,y,z,nearby,cloth,calls:info.drawCalls,tris:info.triangles});
      return result;
    };
    return w.renderer.backend.isWebGLBackend ? 'WebGL2' : 'WebGPU';
  });
  // A real turn resets the idle camera. Assigning yaw directly leaves the
  // follow timer running and can steer the Courier into the last booth.
  await page.waitForTimeout(1100);
  for (const leg of [1,-1]) {
    if (leg < 0) {
      await page.evaluate(() => { const {cam} = window.__city; cam.turn(cam.yaw,cam.pitch+.011); });
      await page.waitForTimeout(660);
    }
    await page.evaluate(dir => { window.leg = dir; },leg);
    await page.keyboard.down('w');
    try {
      await page.waitForFunction(dir => {
        const z = window.__city.hero.pos.z;
        return dir > 0 ? z >= 68 : z <= 18;
      }, leg, {timeout:30000});
    } finally {
      await page.keyboard.up('w');
      await page.evaluate(() => { window.leg = 0; });
    }
  }
  const rows = await page.evaluate(() => window.routeFrames);
  const summaries = [];
  for (const leg of [1,-1]) {
    const path = rows.filter(r => r.leg === leg);
    const band = path.filter(r => r.z >= 21 && r.z <= 64);
    if (!band.length || path.some(r => Math.abs(r.x + 88) > .75)) throw Error('Departed from Cloth Way');
    const gaps = band.slice(1).map((r,i) => r.ms-band[i].ms).sort((a,b) => a-b);
    const mean = k => Math.round(band.reduce((sum,r) => sum+r[k],0)/band.length);
    const residents = [33,39].map(z => band.find(r => Math.abs(z-r.z) < .26)?.nearby);
    summaries.push({leg,frames:band.length,calls:mean('calls'),tris:mean('tris'),residents,
      p95:+gaps[Math.floor(gaps.length*.95)].toFixed(2),over50:gaps.filter(g=>g>50).length});
  }
  console.info(JSON.stringify({backend, summaries, errors:errors.slice(0,3)}));
  writeFileSync(file,JSON.stringify({backend,viewport,summaries,errors,rows}));
  if (errors.length) process.exitCode = 1;
} finally {
  await browser.close();
}
