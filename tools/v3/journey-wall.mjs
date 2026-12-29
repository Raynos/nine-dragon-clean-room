// Reopen the actual M11 warm-wall recording taken after 812 but before
// room release. No rewriting the quest journal or staging a destination.
// node tools/v3/journey-wall.mjs http://127.0.0.1:54102/one/ new-folder
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { init, inspectRecord } from './journey-resume.mjs';

const [base, dir] = process.argv.slice(2);
const raw = JSON.parse(readFileSync(new URL('../../tests/v3/journey/kept/m11.json', import.meta.url), 'utf8'));
const record = inspectRecord(raw), session = process.env.JOURNEY_SESSION || 'nine-dragon-v3-firstwalk';
if (!dir || !/^http:\/\/(?:127\.0\.0\.1|localhost):\d+\/one\/$/.test(base) ||
    record.n !== 11 || record.active !== 'warm') throw Error('Expected a local /one/ and the old warm-wall recording');
if (JSON.parse(await ab(session, 'session', 'info', '--json')).data?.active) throw Error('Session in use');
mkdirSync(dir);
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const report = { samples: [], presses: 0, errors: [], warnings: [] };
const playing = () => {
  const { game, visit, playing, words, screen } = window.one;
  const { x, y, z } = game.hero.pos, { xp, coins, level } = visit.earner.person;
  const at = visit.file.mine.live.get('beat')?.at;
  return {
    pos: [x, y, z], xp, coins, level, hp: game.fight.fighter.hp, grounded: game.hero.grounded,
    difficulty: game.fight.ease.id,
    count: visit.counter.of('all'), m11: at?.m11, amid: at?.['m11 amid'], m12: at?.m12,
    done: visit.quests.save.over.filter(e => e.id === 'm11' && e.how === 'done').length,
    step: visit.quests.step('m12')?.id, talking: !!words.talking, roams: playing?.roams,
    use: playing?.use?.()?.word, gpu: !!screen.renderer.backend.isWebGPUBackend,
  };
};
let page;
const save = () => writeFileSync(join(dir, 'report.json'), JSON.stringify(report, null, 2));
const hard = setTimeout(async () => {
  report.failure = 'Time limit'; save(); page?.close();
  await closeSession(session); process.exit(1);
}, 110000);
try {
  page = await connect(await browserUrlAsync(session));
  const { send, eval: read } = page;
  page.on(({ method, params }) => {
    if (method === 'Runtime.exceptionThrown') report.errors.push(params.exceptionDetails.text);
    if (method === 'Runtime.consoleAPICalled' && ['warning', 'error'].includes(params.type))
      report[params.type === 'warning' ? 'warnings' : 'errors'].push(params.args.map(a => a.value ?? a.description).join(' '));
  });
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await page.initScript(init(raw.kept));
  await page.open(base);
  const end = Date.now() + 76000;
  while (!await read('!!window.one?.game?.hero && !one.veiled')) {
    if (Date.now() > end) throw Error('No game');
    if (!report.play) {
      const b = await read(`(() => {
        const b = [...document.querySelectorAll('button')].find(b =>
          b.getClientRects().length && !b.disabled && /Play/.test(b.innerText));
        if (!b) return;
        const r = b.getBoundingClientRect();
        return { x: r.x+r.width/2, y: r.y+r.height/2, text: b.innerText, restored: window.journeyRestored };
      })()`);
      if (b) {
        if (!b.restored || !/Continue/.test(b.text)) throw Error('No restored Continue on the title');
        report.play = b;
        for (const type of ['mousePressed', 'mouseReleased'])
          await send('Input.dispatchMouseEvent', { type, x: b.x, y: b.y, button: 'left', clickCount: 1 });
      }
    }
    await wait(120);
  }
  if (!report.play) throw Error('No Continue');
  for (let i = 0; i < 27; i++) {
    await wait(650);
    if (await read('!!one.veiled')) continue;
    const p = await read('(' + playing + ')()');
    report.samples.push(p);
    if (report.samples.length === 1)
      writeFileSync(join(dir, 'opening.jpg'), await page.shot(1280, 720, 1, 90));
    if (p.use === 'Knock' && p.grounded && !p.amid && !p.talking) break;
    if (p.talking && !p.roams && p.m11 === 'warm' && !p.m12) {
      for (const type of ['keyDown', 'keyUp']) {
        await send('Input.dispatchKeyEvent', { type, code: 'KeyE', key: 'e', windowsVirtualKeyCode: 69 });
        if (type === 'keyDown') await wait(85);
      }
      report.presses++;
    }
  }
  writeFileSync(join(dir, 'exit.jpg'), await page.shot(1280, 720, 1, 90));
  const last = report.samples.at(-1);
  console.log(JSON.stringify(last));
  if (!last?.gpu || report.errors.length || last.difficulty !== 'normal' || !last.hp || !last.grounded || last.amid || last.m11 || last.m12 ||
      last.step !== 'past' || last.use !== 'Knock' || last.count !== 812 || last.done !== 1 ||
      Math.hypot(last.pos[0] + 64, last.pos[1] - 7.2, last.pos[2] + 93) > 2.5 ||
      ['xp', 'coins', 'level'].some(id => last[id] !== raw.player[id])) throw Error('Did not reach the intact exit');
} catch (e) {
  report.failure = String(e); console.error(report.failure); process.exitCode = 1;
} finally {
  clearTimeout(hard);
  save(); page?.close(); await closeSession(session);
}
