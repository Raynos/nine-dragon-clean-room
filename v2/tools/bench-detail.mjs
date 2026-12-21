// Compare three real submissions of one frame. Draw the packed index, then every
// triangle in its original order including the covered machinery and all
// instanced fixtures from the active neighbourhoods, then the
// packed index again at the same time.
// PLAYWRIGHT_MODULE=/path/to/playwright node v2/tools/bench-detail.mjs <game URL> <output folder> [--landscape]
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { openStackSave, driveStack } from './bench-stack.mjs';

const [, , base, dir] = process.argv;
if (!base || !dir) throw Error('Expected game URL and output directory');
mkdirSync(dir, { recursive: true });
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const url = new URL(base);
for (const key of ['city', 'stack', 'gl', 'touch', 'go']) url.searchParams.set(key, 1);
url.searchParams.set('tier', 'phone');
const viewport = process.argv.includes('--landscape') ? { width: 874, height: 402 } : { width: 402, height: 874 };
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-renderer-backgrounding'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(openStackSave);
  await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.__placed && window.__city?.play && document.body.classList.contains('playing'),
    null, { timeout: 90000 });
  await page.evaluate(`(${driveStack.toString()})(window.__city, window.detailWalk = { route: null }, 1, true, 1)`);
  const samples = await page.evaluate(() => new Promise((resolve, reject) => {
    const w = window.__city, placement = window.__placed, post = placement.look.post, draw = post.render;
    const canvas = w.renderer.domElement;
    const frames = [];
    const thresholds = [-103, -86, -67, -39, -5, 12];
    const copy = document.createElement('canvas'), ctx = copy.getContext('2d', { willReadFrequently: true });
    // A second post call in the same Three node frame only blits the cached
    // colour buffer. Open a new frame, but do not advance any game uniforms.
    function capture() {
      const { renderer } = w;
      renderer.info.reset();
      renderer.info.frame = ++renderer._nodes.nodeFrame.frameId;
      draw.call(post);
      const { drawCalls, triangles } = w.renderer.info.render;
      copy.width = canvas.width; copy.height = canvas.height;
      ctx.drawImage(canvas, 0, 0);
      return { data: ctx.getImageData(0, 0, canvas.width, canvas.height).data, drawCalls, triangles };
    }
    function difference(a, b) {
      let changed = 0, worst = 0;
      for (let i = 0; i < a.length; i += 4) {
        const delta = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i+1] - b[i+1]), Math.abs(a[i+2] - b[i+2]));
        if (delta > 0) changed++;
        if (delta > worst) worst = delta;
      }
      return { changed, worst };
    }
    function renderAll(mesh, mask, values, count) {
      const g = mesh.geometry, index = g.index;
      mesh.layers.mask = mask;
      mesh.visible = !!mask;
      g.setDrawRange(0, count);
      index.array.set(values);
      index.clearUpdateRanges();
      index.needsUpdate = true;
    }
    post.render = function () {
      if (w.hero.pos.x < thresholds[0]) return draw.call(this);
      try {
        const lots = placement.lots.filter(l => l.statics?.visible);
        const ranges = lots.flatMap(l => l.ranges ?? []).filter(r => r.detail);
        const mirror = new Set(lots.filter(l => l.mirror).flatMap(l => l.ranges ?? []));
        if (!ranges.length) throw Error('No phone detail meshes on this route');
        thresholds.shift();
        const before = capture();
        const saved = ranges.map(r => ({
          mask: r.mesh.layers.mask, count: r.mesh.geometry.drawRange.count,
          before: r.mesh.onBeforeRender, after: r.mesh.onAfterRender,
          values: r.mesh.geometry.index.array.slice(0, r.mesh.geometry.drawRange.count),
        }));
        for (const r of ranges) {
          // Disable both range selectors during the reference frame. A distant
          // block excluded by the game's normal mirror radius stays excluded.
          r.mesh.onBeforeRender = r.mesh.onAfterRender = () => {};
          renderAll(r.mesh, mirror.has(r) ? r.mask : r.mask & ~r.mirror, r.detail.source, r.detail.source.length);
        }
        const hidden = w.play.feeder.group.children.filter(m => !m.visible);
        for (const piece of hidden) piece.visible = true;
        // The active batch has its own visibility cache. Resubmit the
        // original bucket order even where a shop or the paving hid it.
        const batch = placement.batch, groups = [];
        for (const part of batch.parts.values()) {
          if (!part.cells) continue;
          const skipped = part.cells.filter(c => !c.visible);
          if (!skipped.length) continue;
          groups.push({ part, skipped });
          for (const cell of skipped) cell.visible = true;
          batch.write(part.mesh, part.cells);
        }
        const original = capture();
        for (const { part, skipped } of groups) {
          for (const cell of skipped) cell.visible = false;
          batch.write(part.mesh, part.cells);
        }
        for (const piece of hidden) piece.visible = false;
        for (const [k, r] of ranges.entries()) {
          r.mesh.onBeforeRender = saved[k].before;
          r.mesh.onAfterRender = saved[k].after;
          renderAll(r.mesh, saved[k].mask, saved[k].values, saved[k].count);
        }
        const repeat = capture();
        // Pixel equality requires a nonempty frame, including lit street detail.
        let lit = 0;
        for (let i = 0; i < before.data.length; i += 4) if (before.data[i + 1] > 32) lit++;
        const costs = ({ drawCalls, triangles }) => [drawCalls, triangles];
        frames.push({ feet: { ...w.hero.pos }, eye: { ...w.cam.eye }, width: canvas.width, height: canvas.height,
          lit, sets: ranges.length, batches: groups.length, reflected: ranges.filter(r => (r.mask & r.mirror) && mirror.has(r)).length,
          covered: hidden.map(m => m.name), packed: costs(before), full: costs(original), control: costs(repeat),
          fullDiff: difference(before.data, original.data), controlDiff: difference(before.data, repeat.data),
          picture: copy.toDataURL('image/jpeg', .9) });
        if (!thresholds.length) { post.render = draw; resolve(frames); }
      } catch (error) {
        post.render = draw;
        reject(error);
      }
    };
    setTimeout(() => reject(Error('Walk stopped before all six views')), 70000);
  }));
  const report = samples.map(({ picture, ...sample }, i) => {
    writeFileSync(join(dir, 'view-' + i + '.jpg'), Buffer.from(picture.split(',')[1], 'base64'));
    console.log(i, sample.packed, sample.full, sample.fullDiff, sample.controlDiff);
    return sample;
  });
  writeFileSync(join(dir, 'comparison.json'), JSON.stringify({ viewport, report, errors }, null, 2) + '\n');
  assert.deepEqual(errors, []);
  assert.ok(report.some(f => f.covered.length > 0), 'walk must exercise the Switch House roof');
  for (const f of report) {
    assert.ok(f.batches > 0, 'the full frame must exercise the street fixture batches');
    assert.ok(f.lit > f.width * f.height * .02);
    assert.ok(f.full[1] - f.packed[1] > 10000, 'control must submit the hidden triangles');
    assert.equal(f.controlDiff.changed, 0);
    assert.equal(f.fullDiff.changed, 0);
  }
} finally {
  await browser.close();
}
