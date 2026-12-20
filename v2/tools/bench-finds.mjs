// PLAYWRIGHT_MODULE=/path/to/playwright node v2/tools/bench-finds.mjs URL OUT [--portrait|--landscape]
// Move to each pickup, use the ordinary controls, then open a new tab on the actual save.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { openStackSave } from './bench-stack.mjs';

const [, , base, dir, layout = 'desktop'] = process.argv;
const portrait = layout === '--portrait', phone = portrait || layout === '--landscape';
if (!dir || (!phone && layout !== 'desktop')) throw Error('Expected URL OUT [--portrait|--landscape]');
const viewport = portrait ? { width: 402, height: 874 } : phone ? { width: 844, height: 390 } : { width: 1320, height: 780 };
const url = new URL(base);
url.search = '?city=1&stack=1&go=1&dev=0&intro=0&' + (phone ? 'tier=phone&gl=1&touch=1' : 'tier=desktop');
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: [
  '--enable-unsafe-webgpu', '--autoplay-policy=no-user-gesture-required', '--disable-renderer-backgrounding',
] });
const result = { url: url.href, browser: browser.version(), viewport, visits: [], errors: [] };
mkdirSync(dir, { recursive: true });
try {
  const context = await browser.newContext({ viewport, hasTouch: phone, deviceScaleFactor: 1 });
  // Keep an empty tab alive so Chrome won't quit between visits. Only the
  // first game tab gets the fixture, the next reads the actual saved game.
  await context.newPage();
  for (const returning of [false, true]) {
    const page = await context.newPage();
    if (!returning) await page.addInitScript(openStackSave);
    page.on('pageerror', e => result.errors.push(e.stack || e.message));
    const shot = name => page.screenshot({ path: join(dir, name + '.jpg'), quality: 91, timeout: 12000 });
    await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => window.__city?.play?.game?.time > .2, null, { timeout: 90000 });
    page.setDefaultTimeout(6000);
    const click = element => phone ? element.tap() : element.click();
    const open = async () => {
      if (phone) {
        await page.locator('#game button.menu').tap();
        await page.locator('#screen [data-tab=log]').tap();
      } else await page.keyboard.press('j');
      await click(page.locator('#screen [data-journal=finds]'));
      await page.waitForFunction(() => {
        const canvas = document.querySelector('.find-book canvas');
        return canvas?.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data.some(x=>x);
      });
      await page.waitForTimeout(220);
      const offset = await page.locator('#screen .body').evaluate(e => e.scrollWidth-e.clientWidth);
      assert.ok(offset <= 1, 'Horizontal overflow '+offset);
    };
    const close = async () => {
      await click(page.locator('#screen .shut'));
      await page.waitForFunction(() => !window.__city.play.paused);
    };
    const title = () => page.locator('.find-book h3').textContent();
    const pixels = () => page.locator('.find-book canvas').evaluate(canvas => canvas.toDataURL());
    const pocket = () => page.evaluate(() => {
      const g = window.__city.play.game;
      return [g.chapter.finds.collected,g.progress.save.coins,g.save.gear.parts];
    });
    const start = await pocket();
    const marks = await page.evaluate(() => window.__city.play.stores.tins.map(m => ({
      x:m.position.x, y:m.position.y+.12, z:m.position.z
    })));
    assert.equal(marks.length,12);
    assert.equal(start[0],returning?12:0);
    const visit = { returning, start, names:[] };
    result.visits.push(visit);
    if (!returning) {
      for (const [i, mark] of marks.entries()) {
        const t = await page.evaluate(at => {
          const w=window.__city;
          w.hero.teleport(at,0);
          return w.play.game.time;
        },mark);
        await page.waitForFunction(({t,i}) => {
          const w=window.__city, g=w.play.game;
          return g.time>t+.28 && g.prompt?.text.startsWith('Open · ') && w.play.stores.tins[i].visible;
        },{t,i},{timeout:7000});
        const label=await page.evaluate(()=>window.__city.play.game.prompt.text.slice('Open · '.length));
        visit.names.unshift(label);
        if (phone) await page.locator('#game button.press').tap();
        else await page.keyboard.press('e',{delay:80});
        await page.waitForFunction(i=>{
          const w=window.__city;
          return w.play.game.chapter.finds.collected===i+1 && !w.play.stores.tins[i].visible;
        },i);
        if ([0,1,5,8,11].includes(i)) {
          await open();
          assert.equal(await title(),label);
          const old=await pixels();
          await click(page.locator('.find-book [data-yaw="1"]'));
          assert.ok(old!==await pixels(),'turn did not move the model');
          if (i===0) {
            await click(page.locator('[data-page=hint]'));
            assert.match(await page.locator('#other-tag').innerText(), /Underdeck/);
            await shot('clue');
          } else if (i%2===1) {
            await click(page.locator('[data-page=pair]'));
            assert.equal(await title(),visit.names[1]);
            await click(page.locator('[data-page=pair]'));
            assert.equal(await title(),label);
          }
          await shot('find-'+i);
          await close();
        }
      }
      assert.equal(new Set(visit.names).size,12);
      visit.end=await pocket();
      assert.deepEqual(visit.end,[12,start[1]+128,start[2]+45]);
      await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
    } else {
      assert.deepEqual(start,result.visits[0].end);
      await open();
      for (let i=0;i<marks.length;i++) {
        visit.names.push(await title());
        await click(page.locator('[data-page=next]'));
      }
      assert.deepEqual(visit.names,result.visits[0].names);
      assert.equal(await title(),visit.names[0]);
      await shot('return');
      await close();
    }
    await page.close();
  }
  assert.deepEqual(result.errors,[]);
  console.log('Checked the twelve finds and the return visit',layout);
} finally {
  writeFileSync(join(dir, 'finds.json'), JSON.stringify(result, null, 2));
  await browser.close();
}
