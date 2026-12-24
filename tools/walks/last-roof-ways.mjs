// The ways to Under the Last Roof by keys, for somebody of level 20: the board on Engine Row, the Governor's contract taken there, the travel stop before the door, what the place says of itself, and the pay
// once the Governor lies. By script: nine contracts are behind him already, so that he chooses at the board, and the hall is reached at once (the climb is the walk last-roof).
export const save = 'after-mission-6', as = { level: 20, coins: 900 }, brings = ['src/zone/parts/jobs.ts'];
const X = -213.05, Z = -153.45, at = (a, y, c) => [X + a, y, Z + c];
const tasks = (w) => w.p.evaluate(() => window.one.mmo.tasks.map((t) => `${t.name}: ${t.lines.map((l) => `${l.text}${l.of ? ` ${l.have}/${l.of}` : ''}`).join(', ')}`).join(' | '));
const place = (w) => w.p.evaluate(() => { const z = document.querySelector('.mmo-zone'); return { says: z?.innerText.replace(/\s+/g, ' ') ?? '', red: !!z?.classList.contains('above') }; });
export default [
  ['board', 200, async (w) => {
    if (!(await w.open())) return; await w.p.evaluate(async (at) => { const { default: jobs } = await import(at); const j = window.one.visit.file.hero.get(jobs); j.done = 9; delete j.on['engine-row']; }, w.brings[brings[0]]);
    if (!(await w.arrives('engine-row/stop'))) return; await w.wait(2500); w.say('   on his way in he has:', await tasks(w)); await w.shot?.('street');
    await w.e.walk(-229.3, -146.5, .5, 14); const v = await w.until((q) => q.use, 6); if (!w.check('the board has something for him', !!v.use, w.text(v))) return; await w.shot?.('board'); await w.key('KeyE'); await w.wait(1500); const hangs = await w.words(700); w.say('   it says:', hangs); w.check('what drives the wheels hangs there', /What drives the wheels/.test(hangs), hangs.slice(0, 300)); await w.shot?.('choice');
    for (let i = 0; i < 6 && !/What drives the wheels/.test(await tasks(w)); i++) { const b = w.p.locator('button', { hasText: 'What drives the wheels' }).first(); if (await b.count()) await b.click({ timeout: 4000 }).catch(() => {}); await w.wait(700); }
    const has = await tasks(w); w.check('and he has taken it', /What drives the wheels/.test(has), has);
  }],
  ['stop', 120, async (w) => {
    if (!(await w.arrives('last-stair/shelf'))) return; await w.wait(2000); const v = await w.is(); w.check('he comes out on the rock before the door', Math.hypot(v.x + 204, v.z + 168) < 4 && Math.abs(v.y - 400) < 1.2, w.text(v)); await w.shot?.('shelf');
    await w.e.walk(-200.1, -160.6, .5, 10); await w.e.walk(X + 13.05, Z + 1.4, .5, 10); await w.wait(1500); const p = await place(w); w.check('the place says its name and level 20', /Under the Last Roof/.test(p.says) && /Level 20/.test(p.says) && !p.red, JSON.stringify(p)); const has = await tasks(w); w.check('the contract goes on in here', /What drives the wheels/.test(has), has); await w.shot?.('door');
  }],
  ['pay', 200, async (w) => {
    const was = await w.is(); await w.put(at(19, 472, 11), w.WEST, 1500); await w.until((q) => q.hp > 1100, 60); const dir = w.EAST, stand = at(6, 480, 11.4); await w.put(stand, dir, 1500); await w.until((q) => q.men, 40, 'last-roof.governor');
    if (!(await w.gang('last-roof.governor', stand, dir, { men: 1, pays: false }))) return; await w.wait(2500); const v = await w.is(), has = await tasks(w); w.check('the Governor\'s contract is paid and off his list', v.coins > was.coins && !/What drives the wheels/.test(has), `${was.coins} to ${v.coins}; ${has}`);
  }],
];
