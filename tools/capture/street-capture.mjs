#!/usr/bin/env node
// Run the fixed look loop against tools/look/vite.config.ts, using a fresh headless
// Chrome profile. PLAYWRIGHT_PATH may point to a separate Playwright installation.
//   node tools/capture/street-capture.mjs --tag=road-a --views=street,street-back
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');
const opts = Object.fromEntries(process.argv.slice(2).map(s => s.replace(/^--/, '').split('=')));
const stand = opts.stand || 'street', tag = opts.tag || 's1', base = opts.url || 'http://127.0.0.1:47341/';
const out = opts.out || join(homedir(), '.cache', 'nine-dragon-look', 'street');
const tiers = (opts.tiers || 'desktop,phone').split(',');
mkdirSync(out, { recursive: true });
for (const mode of tiers) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu'] });
  try {
    const tier = mode === 'desktop' ? mode : 'phone', [width, height, deviceScaleFactor] =
      tier === 'desktop' ? [1440, 900, 1] : mode === 'landscape' ? [874, 402, 2] : [402, 874, 2];
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor });
    const errors = [];
    page.on('pageerror', e => { errors.push(String(e)); console.error(e); });
    page.on('console', m => { if (m.type() === 'error' || opts.verbose) console.error(m.text().slice(0, 800)); });
    const params = new URLSearchParams({ stand, tier, still: '1', dpr: String(deviceScaleFactor) });
    for (const key of ['cold', 'gl', 'sun', 'dress', 'haze', 'people', 'hero', 'grade', 'stack', 'cast', 'gear']) if (opts[key]) params.set(key, opts[key]);
    const url = base + '?' + params;
    const t0 = Date.now();
    const response = await page.goto(url);
    if (!response.ok()) throw new Error('Failed to load ' + url + ' (' + response.status() + ')');
    await page.waitForFunction(() => !!window.__look?.ready, null, { timeout: 120000 });
    const loadMs = Date.now() - t0;
    const views = opts.views?.split(',') ?? await page.evaluate(s => window.__look.cams.filter(c => c.group === s).map(c => c.id), opts.cast ? 'cast' : stand);
    const shots = [];
    for (const id of views) {
      const { data, ...shot } = await page.evaluate(async ({ id, time }) => {
        const app = window.__look;
        app.pose(id);
        const { renderer, look, camera } = app, device = renderer.backend.device;
        const wait = () => device?.queue.onSubmittedWorkDone();
        for (let i = 0; i < (look.tier.traa ? 16 : 2); i++) app.frame(time);
        await wait();
        app.frame(time);
        const target = document.createElement('canvas');
        target.width = renderer.domElement.width;
        target.height = renderer.domElement.height;
        const ctx = target.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(renderer.domElement, 0, 0);
        const pix = ctx.getImageData(0, 0, target.width, target.height).data;
        let mean = 0, dark = 0, white = 0;
        for (let i = 0; i < pix.length; i += 4) {
          const l = (pix[i] * .299 + pix[i + 1] * .587 + pix[i + 2] * .114) / 255;
          mean += l; dark += +(l < .15); white += +(l > .95);
        }
        const pct = n => +(400 * n / pix.length).toFixed(2);
        return { id, time, actor: app.play?.cast?.metrics(), eye: camera.position.toArray(), q: camera.quaternion.toArray(), fov: camera.fov,
          data: target.toDataURL('image/jpeg', .95), stats: app.stats(), backend: look.isGL ? 'WebGL2' : 'WebGPU',
          mean: pct(mean), dark: pct(dark), white: pct(white), timings: look.timings, pool: look.tier.lights, lamps: look.lamps.lamps.length, cell: look.lamps.cell, sky: look.lamps.skyAtPoint(...camera.position.toArray()), grid: [look.lamps.nx, look.lamps.ny, look.lamps.nz] };
      }, { id, time: Number(opts.time ?? 1.2) });
      const file = join(out, tag + '-' + mode + '-' + id + '.jpg');
      writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));
      console.log(file, shot.backend, loadMs + 'ms', shot.stats.draws + ' draws', shot.stats.tris + ' tris', shot.mean + '% grey', shot.dark + '% dark', shot.white + '% white');
      if (shot.mean < 1) throw new Error('Black frame ' + file);
      shots.push(shot);
    }
    const throughput = opts.bench ? await page.evaluate(n => window.__look.measure(n), Number(opts.bench)) : null;
    writeFileSync(join(out, tag + '-' + mode + '.json'), JSON.stringify({ url, width, height, deviceScaleFactor, loadMs, shots, throughput, errors }, null, 2));
    if (!shots.length || errors.length) throw new Error('Street capture failed');
  } finally {
    await browser.close();
  }
}
