// This route consumes the result of a successful in-game smith visit.
// It cannot create a bow, role, entitlement, opponent, scene or reward.
const permanent = `(() => {
  const {visit:v, haul} = one, {level,xp,coins} = v.earner.person;
  const pick = (source, names) => Object.fromEntries(names.map(name => [name,source.live.get(name)]));
  return {level,xp,coins,gear:v.gear,harness:haul.harness,won:v.won,
    hero:pick(v.file.hero,['moves','habits','answers','arena','coil','jobs','clothes']),
    street:pick(v.file.mine,['beat','story','won','bosses','counter','quests'])};
})()`;
const pos = 'JSON.parse(localStorage.getItem("test-one.stood"))?.at';
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

export async function rail({ mode, trace, touch, read, check, until, state, capture, wait, use, click, choice, acts, key, pane, lock, draw, turn, trigger }) {
  trace.before = await read(permanent);
  const before = await state();
  check(before.harness.active === 'arc' && before.fitted === 'arc' && before.harness.owned.includes('arc') && before.harness.lesson, 'The fitting did not survive Continue');
  await click(choice, 'Practise');
  await click(acts, 'Practise');
  await until('!!document.querySelector(".menu[data-page=smith-practice]")');
  trace.choices = await read('document.querySelector(".menu").innerText');
  await capture('stops');
  await click('.menu-row', mode === 'car' ? '6:10 · Car nine' : '6:10 · Rail King');
  await until(`one.game.fight.fighter.arc?.rehearsal && !one.input.blocked && !document.body.classList.contains("loading")
    && one.game.hero.grounded && one.game.fight.foes.some(f=>f.awake) && !!one.game.scene.getObjectByName('the 6:10 on its way')`, 100);
  trace.boarded = await state();
  check(trace.boarded.fitted === 'arc' && trace.boarded.ammo === before.ammo && trace.boarded.pos.y > 277, 'Not wearing the earned bow on the roof or in the car');
  await lock(); await draw();
  await capture('moving', 0);
  await turn('enemy');
  await trigger(true); await wait(60); await trigger(false);
  await until('one.game.fight.fighter.ammo === ' + (before.ammo - 1), 3);
  await wait(360);
  trace.hit = await state();
  await capture('hit', 0);
  check(trace.hit.pos.x < trace.boarded.pos.x - .05 && trace.hit.enemies.some(f => {
    const was = trace.boarded.enemies.find(q=>q.id===f.id); return was && was.at.x !== f.at.x && was.hp > f.hp;
  }), 'No damage on a moving opponent from a moving origin');
  check(trace.hit.harness.rounds === before.ammo, 'A practice round spent a campaign bolt');
  trace.onLine = await read(permanent);
  check(JSON.stringify(trace.onLine) === JSON.stringify(trace.before), 'A campaign value changed on the train');
  if (mode === 'king') {
    if (touch) await click('.mmo-menu'); else await key('KeyP');
    await capture('pause');
    await click('.menu-row', 'Back to smith');
  } else if (mode === 'car') await use();
  else await until('one.game.fight.fighter.down || !one.game.fight.fighter.alive || one.game.hero.dead || !one.game.fight.fighter.arc.rehearsal', 80);
  await until(`!!document.querySelector('${pane}') && !one.game.fight.fighter.arc.rehearsal`, 80);
  trace.end = await state();
  await capture('counter');
  trace.after = await read(permanent);
  trace.position = await read(pos);
  check(JSON.stringify(trace.before) === JSON.stringify(trace.after), 'A reward, achievement, quest, gear or cash changed on return');
  check(trace.end.hp === before.hp && trace.end.ammo === before.ammo && trace.end.drawn === 'melee' && !trace.end.ranged, 'The street hero kept a wound, spent a bolt or returned with the bow drawn');
  check(far(trace.end.pos, before.pos) < .1 && far(trace.position, before.pos) < .5, 'A practice visit moved the hero or the saved position');
  check(!await read("!!one.game.scene.getObjectByName('the 6:10 on its way')"), 'The rehearsal train did not leave');
}

export async function inventory({ trace, touch, read, check, until, state, capture, click, key, pane, choice, acts, lock, draw }) {
  const before = await state();
  check(before.fitted === 'arc', 'No fitting on Continue');
  for (const [name, expected] of [['Guard brace','25%'],['Runner clasp','half']]) {
    await click(choice, name);
    const text = await read(`document.querySelector('${pane}').innerText`);
    check(text.includes(expected), 'No trade on ' + name);
    await capture(name.split(' ')[0].toLowerCase());
  }
  await click(acts, 'Buy for 60'); await until('one.haul.harness.active === "runner"');
  await click(pane + ' .mmo-x');
  await until('one.game.fight.fighter.worn.fit === "runner"');
  trace.runner = await state();
  check(trace.runner.coins + 60 === before.coins, 'Wrong price for Runner');
  if (touch) await click('.mmo-medal'); else await key('KeyI');
  await until('!!document.querySelector(".mmo-bag.on")');
  await capture('bag');
  trace.worn = await read(`[...document.querySelectorAll('.mmo-worn > div')].map(e=>[e.innerText, e.getBoundingClientRect().width])`);
  check(trace.worn.length === 5 && trace.worn.some(([name])=>name.includes('Bow')) && trace.worn.every(([,w])=>w>=44), 'Bow missing or too small in Bag');
  await click('.mmo-bag.on .mmo-x');
  if (touch) await click('.mmo-menu'); else await key('KeyP');
  await click('button.menu-row', 'Gear');
  await capture('gear');
  await click('button.menu-row', 'Smith fittings');
  await capture('fittings');
  await click('button.menu-row', 'Standard harness'); await until('!one.haul.harness.active');
  await click('button.menu-row', 'Arc crossbow'); await until('one.haul.harness.active === "arc"');
  await click('.menu-back'); await click('.menu-back'); await click('button.menu-row', 'Go on');
  await until('one.game.fight.fighter.worn.fit === "arc" && !one.input.blocked');
  await lock(); await draw();
  trace.end = await state();
  await capture('restored');
  check(trace.end.coins === trace.runner.coins && trace.end.ammo === before.ammo, 'A free fitting took ammunition or money');
}
