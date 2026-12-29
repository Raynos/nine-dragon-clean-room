// Exercise the title's real menus on touch, including a vertical drag in
// Settings. No calls into the game or its settings store.
import assert from 'node:assert/strict';

export async function options({ read, finger, tap, until, nap, frame }) {
  const landed = async name => {
    await until(name, () => read(`!!document.querySelector('.menu.title[data-page=${name}]')`));
    await nap(400);
  };
  async function press(selector, text = '') {
    for (let attempt = 0; attempt < 9; attempt++) {
      const { b, area } = await read(`(() => {
        const el = Array.from(document.querySelectorAll(${JSON.stringify(selector)}))
          .find(e => e.offsetWidth && e.innerText.trim().startsWith(${JSON.stringify(text)}));
        return { b: el?.getBoundingClientRect().toJSON(), area: el?.closest('.menu-rows')?.getBoundingClientRect().toJSON() };
      })()`);
      assert(b && b.width >= 44 && b.height >= 44, selector + ' ' + text);
      const y = b.y + b.height / 2;
      if (!area || y > area.top && y < area.bottom) {
        await tap(b);
        await nap(180);
        return;
      }
      const x = area.x + 12, start = area.top + area.height * .8;
      const dy = Math.min(area.height * .6, y - area.top - area.height * .45);
      await finger('touchStart', { x, y: start });
      for (let i = 1; i <= 10; i++) {
        await finger('touchMove', { x, y: start - dy * i / 10 });
        await nap(18);
      }
      await nap(150);
      await finger('touchEnd');
      await nap(240);
    }
    throw new Error('Cannot reach ' + text);
  }
  await press('.menu-row', 'Credits');
  await landed('credits');
  assert.match(await read(`document.querySelector('.menu-rows').innerText`), /Built with Fish Audio/);
  await frame('credits');
  await press('.menu-back');
  await landed('title');
  await press('.menu-row', 'Settings');
  await landed('settings');
  for (const [name, value] of [['Captions', 'Large'], ['Small map', 'Off'], ['Health and breath', 'Always'], ['FPS counter', 'On'], ['Touch buttons', 'On the left']]) {
    const pick = `.picks[aria-label="${name}"] button`;
    await press(pick, value);
    assert.equal(await read(`document.querySelector('${pick}[aria-pressed=true]').innerText`), value);
  }
  await frame('settings');
  await press('.menu-back');
  await landed('title');
}

export function checkOptions(frames, visit, width) {
  const idle = frames[visit + '-idle'].boxes;
  for (const id of ['#fps', '.mmo-me-bars', '.mmo-disc', '.mmo-track', '#touch .ring', '#touch .attack']) assert(idle[id], id + ' absent');
  assert(!idle['.mmo-round'] && !idle['#fly'] && !idle['#rough']);
  assert(idle['#touch .ring'][0].x > width / 2 && idle['#touch .attack'][0].x < width / 2);
  const [map] = idle['.mmo-disc'];
  assert(map.w >= 44 && map.h >= 44 && map.w < 72);
  if (visit === 'return') assert(Math.abs(frames['before-reload'].pos.z - frames['return-idle'].pos.z) < .3);
}
