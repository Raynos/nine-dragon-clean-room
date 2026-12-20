// Matched lens on the ordinary street plane and on the active lower level.
// PLAYWRIGHT_MODULE=/path/to/playwright node v2/tools/bench-paving.mjs <game URL> <output folder> [--day|--night]
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const [, , base, dir, light = ''] = process.argv;
if (!base || !dir || !['', '--day', '--night'].includes(light)) throw Error('Expected URL, output directory and optional light');
mkdirSync(dir, { recursive: true });
// Name, feet, lens, aim, vertical field of view, expected mirror height. Y is relative to the Square.
const poses = [
  ['warm',[-67,-44,7],[-67,-42.35,6],[-66.7,-42.1,18],59,206],
  ['tanks',[-30,-44,16.5],[-25.80435,-42.904,16.61],[-39,-41.5,14.28],52,206],
  ['valves',[-59,-44,16],[-59,-42.3,16],[-35,-43,14],60,206],
  ['works',[-36,-44,28],[-36,-42.2,28],[-20,-39,44],65,206],
  ['apron',[19,-60,53],[22,-58.45,53],[-8,-54,50],61,190],
  ['press',[38,-60,54],[38,-58.3,54],[46,-58,48],58,190],
  ['span',[24,-35,53],[20,-33,53],[39,-33,53],62,250],
  ['start',[-103,0,-28],[-106,1.72,-28.5],[-84,1.9,-28.5],60,250],
];
const url = new URL(base);
for (const [k, v] of Object.entries({ city:1, stack:1, dev:0, go:1, mute:1, intro:0, quest:'forty-thousand' })) url.searchParams.set(k, v);
if (light) url.searchParams.set('day', light === '--night' ? '.12' : '1');
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ channel:'chrome', headless:true, args:['--enable-unsafe-webgpu',
  '--disable-background-timer-throttling','--disable-renderer-backgrounding'] });
try {
  const page = await browser.newPage({ viewport:{width:1320,height:780}, deviceScaleFactor:1 });
  const errors = [], results = [];
  page.on('pageerror', e => errors.push(e.stack ?? e.message));
  await page.goto(url.href, { waitUntil:'domcontentloaded', timeout:60000 });
  await page.waitForFunction(() => window.__city?.play?.game?.time > .2, null, { timeout:90000 });
  const backend = await page.evaluate(() => {
    const w = window.__city, paving = window.__placed.paving;
    const follow = paving.follow.bind(paving), oldEye = w.play.eye.bind(w.play);
    // Hold quest time, keeping the live renderer and its independent street motion.
    paving.follow = p => follow(window.holdSquare ? { x:-104, y:250.8, z:-28 } : p);
    w.play.tick = () => { w.rides.still(); w.place.phys.step(); };
    w.play.eye = (...args) => window.fixed ? w.play.seen = window.fixed : oldEye(...args);
    return w.renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL2';
  });
  await page.addStyleTag({ content:'#game,#touch,#tag{display:none!important}' });
  for (const [name, feet, eye, aim, fov, height] of poses) {
    await page.evaluate(([h,e,a,fov]) => {
      const w = window.__city;
      w.hero.teleport({ x:h[0], y:h[1]+250.106, z:h[2] });
      const [dx,dy,dz] = a.map((v,i) => v - e[i]);
      window.fixed = { eye:{x:e[0], y:e[1]+250, z:e[2]}, roll:0, fov, heroShown:false,
        look:{yaw:Math.atan2(-dx,-dz), pitch:Math.atan2(dy,Math.hypot(dx,dz))} };
    }, [feet,eye,aim,fov]);
    for (const control of [true,false]) {
      const reading = await page.evaluate(async control => {
        window.holdSquare = control;
        const intervals = [], calls = [], triangles = [];
        let last = performance.now();
        for (let i=0; i<53; i++) {
          await new Promise(requestAnimationFrame);
          const now = performance.now(), r = window.__city.renderer.info.render;
          if (i >= 19) { intervals.push(now-last); calls.push(r.drawCalls); triangles.push(r.triangles); }
          last = now;
        }
        const median = a => a.sort((a,b) => a-b)[a.length >> 1];
        const look = window.__placed;
        return { plane:look.look.ground.target.position.y, origin:look.look.opts.footprints.origin.toArray(),
          eye:look.page.view.camera.position.toArray(), calls:median(calls), triangles:median(triangles), ms:median(intervals) };
      }, control);
      const tag = name + (control ? '-square' : '-active');
      await page.screenshot({ path:join(dir,tag+'.jpg'), quality:91 });
      results.push({ tag, ...reading });
      console.log(tag, reading.plane, reading.calls, reading.triangles);
      assert.ok(Math.abs(reading.plane - (control ? 250 : height) - .03) < .001);
      if (!control) assert.deepEqual(reading.eye, results.at(-2).eye);
    }
  }
  writeFileSync(join(dir,'comparisons.json'), JSON.stringify({ backend, url:url.href, poses, results, errors }, null, 2)+'\n');
  assert.deepEqual(errors, []);
  assert.equal(backend,'WebGPU');
} finally {
  await browser.close();
}
