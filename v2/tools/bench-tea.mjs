// PLAYWRIGHT_MODULE=/path/to/playwright node v2/tools/bench-tea.mjs URL OUT [--portrait|--landscape|--compact]
// Place a fresh courier by each stop. Use real controls, then revisit the room from a saved game.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const [, , base, dir, layout = 'desktop'] = process.argv;
const portrait = layout === '--portrait', compact = layout === '--compact';
const phone = compact || portrait || layout === '--landscape';
if (!dir || (!phone && layout !== 'desktop')) throw Error('Expected URL OUT [--portrait|--landscape|--compact]');
const viewport = compact ? {width:320,height:568} : portrait ? { width: 402, height: 874 } : phone ? { width: 844, height: 390 } : { width: 1320, height: 780 };
const url = new URL(base);
url.search = '?city=1&stack=1&go=1&dev=0&intro=0&' + (phone ? 'tier=phone&gl=1&touch=1' : 'tier=desktop');
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: [
  '--enable-unsafe-webgpu', '--autoplay-policy=no-user-gesture-required', '--disable-renderer-backgrounding',
] });
const result = { url: url.href, browser: browser.version(), viewport, visits: [], plates: [], errors: [] };
mkdirSync(dir, { recursive: true });
try {
  const context = await browser.newContext({ viewport, hasTouch: phone, deviceScaleFactor: 1 });
  // Keep the same origin alive between visits. Neither tab gets a save fixture.
  await context.newPage();
  for (const returning of [false, true]) {
    const page = await context.newPage();
    page.on('pageerror', e => result.errors.push(e.stack || e.message));
    const shot = name => page.screenshot({ path: join(dir, name + '.jpg'), quality: 91, timeout: 12000 });
    page.on('request', r => {
      if (r.url().includes('/xiangqi-')) result.plates.push(r.url().split('/').pop());
    });
    await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => window.__city?.play?.game?.time > .2, null, { timeout: 90000 });
    page.setDefaultTimeout(6000);
    const click = element => phone ? element.tap() : element.click();
    const arrive = async (x,z,label) => {
      const start=await page.evaluate(({x,z})=>{
        const w=window.__city;
        // Mover uses body yaw (+Z). Stand facing the board as Shan arrives.
        w.hero.teleport({x,y:250.11,z},.46);
        return w.play.game.time;
      },{x,z});
      await page.waitForFunction(({start,label})=>{
        const g=window.__city.play.game;
        return g.time>start+.28 && g.prompt?.text.includes(label);
      },{start,label});
    };
    const key = code => page.keyboard.press(code,{delay:72});
    const use = () => phone ? page.locator('#game button.press').tap() : key('e');
    const command = name => click(page.locator('[data-do="'+name+'"]'));
    const cell = at => click(page.locator('[data-at="'+at+'"]'));
    const state = () => page.evaluate(()=>{
      const g=window.__city.play.game, t=g.chapter.finds.table;
      return { coins:g.progress.save.coins, solved:t.count, stamped:t.stamped, delivered:g.log.flag('shot'), level:g.progress.save.level };
    });
    const capture = async name => {
      await page.waitForTimeout(225);
      const fit=await page.locator('.body.xiangqi').evaluate(b=>({
        x:b.scrollWidth-b.clientWidth, y:b.scrollHeight-b.clientHeight,
        header:b.querySelector('h4').textContent,
        cursor:document.activeElement.dataset.at
      }));
      visit.steps.push({name,...fit});
      await shot(name);
      assert.ok(fit.x<2 && fit.y<2,JSON.stringify(fit));
    };
    const visit={ returning, start:await state(), steps:[] };
    result.visits.push(visit);
    try {
      if (!returning) {
        assert.equal(result.plates.length,0,'loaded the board before opening the storeroom');
        await arrive(-72.06,-34.63,'green cord'); await use();
        await page.waitForFunction(()=>window.__city.play.game.log.flag('green-key'));
        await arrive(-75.1,-39.47,'brass key'); await use();
        await page.waitForFunction(()=>window.__city.play.game.log.flag('second-latch'));
        await arrive(-64.9,-39.35,'Pour some tea'); await use();
      } else {
        assert.deepEqual(visit.start,result.visits[0].end);
        await arrive(-64.9,-39.35,'Replay');
      }
      const seated=await page.evaluate(()=>window.__city.play.game.time);
      await page.waitForFunction(({seated,returning})=>{
        const { game,stores }=window.__city.play;
        return game.time>seated+1.3 && game.prompt?.text.includes('endgames') && stores.tea?.tops.visible &&
          stores.counter?.mask===(returning ? 7 : 0);
      },{seated,returning},{timeout:15000});
      await use();
      await page.locator('.qi-board').waitFor();
      assert.equal(new Set(result.plates).size,2);
      await capture(returning?'return':'start');
      const pocket=await state();
      if (!returning) {
        assert.equal(pocket.coins,visit.start.coins+8);
        assert.equal(pocket.level,1);
        assert.equal(pocket.delivered,false);
        await command('hint');
        assert.match(await page.locator('.qi-notes p').innerText(),/chariot/);
        await capture('hint');
        await command('hint');
        await cell(55); await cell(1);
        assert.equal(await page.locator('.escape').getAttribute('data-at'),'12');
        await capture('escape');
        await command('undo');
        assert.deepEqual(await state(),pocket);
      }
      if (phone) { await cell(55); await cell(57); }
      else {
        assert.equal(await page.evaluate(()=>document.activeElement.dataset.at),'55');
        await key('Enter'); await capture(returning?'again':'rings');
        await key('ArrowRight'); await key('ArrowRight'); await key('Enter');
      }
      await capture(returning?'replay':'chariot');
      assert.match(await page.locator('.qi-notes h4').innerText(),/Checkmate/);
      if (!returning) {
        await command('next'); await cell(33); await cell(32);
        await capture('cannon');
        await command('next'); await cell(28); await capture('horse-rings'); await cell(11);
        await capture('horse');
        assert.deepEqual(await state(),{...pocket,coins:pocket.coins+12,solved:3,stamped:true});
      } else assert.deepEqual(await state(),pocket);
      await command('book');
      await page.locator('.opened-book .horse-chop').waitFor();
      await page.waitForTimeout(240);
      await shot(returning?'returned-book':'book');
      await click(page.locator('#screen .shut'));
      await page.waitForFunction(()=>{
        const { paused,stores }=window.__city.play;
        return !paused && stores.counter?.mask===7 && stores.tea?.current===0;
      });
      visit.end=await state();
      await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
    } catch (e) {
      await shot('failure');
      console.error(await page.evaluate(()=>{
        const g=window.__city.play.game;
        return { time:g.time, prompt:g.prompt?.text, position:g.hero.pos, flags:g.log.save.flags.slice(-7), line:g.box?.now?.text, active:document.activeElement.outerHTML.slice(0,140) };
      }));
      throw e;
    }
    await page.close();
  }
  assert.deepEqual(result.errors,[]);
  console.log('Three endgames, the book seal and the return visit passed',layout);
} finally {
  writeFileSync(join(dir,'tea.json'),JSON.stringify(result,null,2));
  await browser.close();
}
