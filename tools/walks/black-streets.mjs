// Black Streets, for somebody of level 10 who has mission 6 behind him: the stop is on his map, he comes by it, reads what the trader has, beats the
// pipe strippers and is paid. He lights three windows by holding the key, the page is closed and opened again, and the next window is the fourth.
// Then the three hidden things, and leaps at the river's railings, at the locked gates of the stairwells and at both ends of the street.
export const save = 'after-mission-6', as = { level: 10, coins: 600 }, opens = ['black-streets'];
/** the street */ const Y = 18.05, D = 'black-streets';

/** he holds the key until the flame has caught, and the street says how many burn */
const lights = async (w, at, n) => {
  await w.put([at[0], Y, at[1]], w.EAST, 900); await w.p.keyboard.down('KeyE'); await w.wait(1700); await w.p.keyboard.up('KeyE'); await w.wait(500);
  const says = (await w.words(4000)).match(/\d+ of 40/g) ?? []; return w.check(`window ${n} burns`, says.includes(`${n} of 40`), says.join(', ') || 'no word of it');
};

/** by the W key from point to point, corrected as he goes; false where he gets stuck */
const goes = async (w, points) => {
  let v = await w.is(); for (const [x, z] of points) {
    const far = () => Math.hypot(x - v.x, z - v.z), looks = () => w.p.evaluate((yaw) => { window.one.game.cam.yaw = yaw; }, Math.atan2(v.x - x, v.z - z)); await looks(); await w.p.keyboard.down('KeyW');
    for (const end = Date.now() + 12000; Date.now() < end && far() > .45;) { await w.wait(34); v = await w.is(); await looks(); }
    await w.p.keyboard.up('KeyW'); await w.wait(120); v = await w.is(); if (far() > 1.3) { w.say('   stuck on the way to ' + x + ', ' + z + ':', w.text(v)); return false; }
  } return true;
};
/** the well at the eighth arch: one flight up along its open side, the turn, and the other flight back to the landing above */
const ROUND = [[-54.55, 109], [-54.55, 115.7], [-56, 115.7], [-56, 108.8]], IN = [[-52.2, 108.2], [-54.6, 108.4]], back = (way) => [...way].reverse();

export default [
  ['arrive', 150, async (w) => {
    if (!await w.arrives(`${D}/stop`)) return;
  }],
  ['trader', 25, (w) => w.counter([-51.83, Y, 131.52], w.EAST, 'trader')],
  ['food', 25, (w) => w.counter([-53.75, Y, 122.66], -1.58, 'counter on the deck')],
  ['gang', 130, (w) => w.gang(`${D}.strippers`, [-53.98, Y, 101.81], w.NORTH, { men: 3 })],
  // (a dark window beside the board used to take its key)
  ['board', 25, async (w) => { await w.put([-56.31, Y, 136.13], -1.86, 1500); const v = await w.until((q) => q.use === 'Look for work', 6); return w.check('the board offers its work, not a lamp', v.use === 'Look for work', w.text(v)); }],
  ['windows', 110, async (w) => {
    await lights(w, [-51.95, 117.82], 1); await lights(w, [-49.08, 120.25], 2); await lights(w, [-48.72, 121.34], 3); await w.wait(4000);
    await w.again('among the homes'); await lights(w, [-48.66, 123.6], 4);
  }],
  ['finds', 60, async (w) => { for (const [what, x, z, facing] of [['satchel', -49.14, 114.32, 1.69], ['cane case', -58.09, 150.68, 1.18], ['iron chest', -56.32, 87.65, 1.9]]) await w.find([x, Y, z], facing, what); }],
  // (the back corner at the end of every bay: paving was drawn there and no floor lay under it)
  ['corners', 60, async (w) => {
    let held = true; for (const [i, [x, z]] of [[-56.15, 89.08], [-53.46, 96.85], [-50.97, 105.41], [-49.22, 114.53], [-49.96, 124.09], [-50.99, 133.66], [-53.73, 142.85], [-58.11, 151]].entries()) { await w.put([x, Y, z], 0, 1200); const v = await w.is(); held = w.check(`he stands at the end of bay ${i + 5}`, Math.abs(v.y - Y) < .3, w.text(v)) && held; }
    return held;
  }],
  ['leaps', 60, async (w) => {
    for (const [what, x, z, facing] of [['the first deck', -58.27, 94.61, -1.26], ['the landing at the eighth arch', -52.28, 108.14, -1.45], ['the railing of the eighth bay', -51.34, 112.76, -1.45], ['the second deck', -55.94, 130.91, -1.72], ['the landing at the twelfth arch', -57.74, 144.02, -1.96], ['the upper end', -56.2, 87, w.NORTH], ['the lower end', -60.6, 149.6, -0.4]]) await w.leaps(what, [x, Y, z], facing, 17.4);
  }],
  // the street above: up by the well with his own feet, both gangs, the hidden things, and down again
  ['above', 70, async (w) => {
    await w.put([-52.03, Y, 120.07], w.NORTH, 1200); await goes(w, [[-51.6, 112], ...IN, ...ROUND, ...back(IN)]); let v = await w.is(); const up = w.check('he walks up to the second street', Math.abs(v.y - Y - 8) < .3 && v.x > -53.5, w.text(v));
    await goes(w, [...IN, ...back(ROUND), ...back(IN)]); v = await w.is(); return w.check('and down to the first', Math.abs(v.y - Y) < .3 && v.x > -53.5, w.text(v)) && up;
  }],
  // (their contract from the board first: it is there once the first one is paid)
  ['breakers', 170, async (w) => {
    await w.put([-56.31, Y, 136.13], -1.86, 1500); const v = await w.until((q) => q.use === 'Look for work', 6); if (w.check('the board has work', v.use === 'Look for work', w.text(v))) { await w.key('KeyE'); await w.wait(900); const is = await w.press('Forty broken doors'); await w.wait(900); w.check('he takes "Forty broken doors"', is && (await w.words(4000)).includes('door breakers'), await w.words(900)); }
    return w.gang(D + '.breakers', [-55.2, Y + 8, 138.6], -.45);
  }],
  ['lookouts', 130, (w) => w.gang(D + '.lookouts', [-52.6, Y + 8, 106], 3.45, { pays: false })],
  ['high', 60, async (w) => { for (const [what, x, z, facing] of [['second satchel', -56.9, 85.95, 1.9], ['second cane case', -57.9, 150.76, 1.18]]) await w.find([x, Y + 8, z], facing, what); }],
  // (not right before the lookouts: they had him with half his health)
  ['clearers', 130, async (w) => { /* (what they carried out lies among them) */ if (await w.gang(D + '.clearers', [-51.6, Y + 8, 113.6], 0, { men: 3, pays: false })) await w.find([-49.76, Y + 8, 123.7], 1.56, 'bundle'); }],
  ['high-leaps', 70, async (w) => {
    for (const [what, x, z, facing] of [['the landing above', -52.28, 108.14, -1.45], ['the railing of the fifth bay', -58.6, 89.5, -1.2], ['the railing of the eighth bay', -51.34, 112.76, -1.45], ['the railing of the tenth bay', -52.3, 130, -1.6], ['the railing of the eleventh bay', -55, 139.2, -1.85], ['the landing at the twelfth arch', -57.74, 144.02, -1.96], ['the upper end', -56.2, 87, w.NORTH], ['the lower end', -60.6, 149.6, -.4]]) await w.leaps(what + ', in the street above', [x, Y + 8, z], facing, Y + 7.4);
  }],
];
